import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  ageLabelFromDob,
  deriveMemberCategory,
  generateChildHealthCardId,
  suggestNextCheckupDue,
} from '@/lib/child-nutrition';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required.' },
        { status: 400 }
      );
    }

    const members = await prisma.familyMember.findMany({
      where: { userId },
      include: {
        visits: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            worker: { select: { fullName: true, workerId: true } },
          },
        },
        appointments: {
          where: {
            status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED', 'COMPLETED'] },
          },
          orderBy: [{ preferredDate: 'asc' }, { createdAt: 'desc' }],
          take: 15,
          include: {
            worker: {
              select: {
                id: true,
                workerId: true,
                fullName: true,
                designation: true,
                phone: true,
                serviceArea: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({
      success: true,
      familyMembers: members,
    });
  } catch (error: any) {
    console.error('Fetch family members error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch family members.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      userId,
      fullName,
      age,
      gender,
      relationship,
      bloodGroup,
      phone,
      pregnant,
      highRisk,
      healthId,
      notes,
      // Newborn / child fields
      isNewborn,
      dateOfBirth,
      guardianName,
      guardianPhone,
      birthWeight,
      feedingType,
      memberCategory: categoryInput,
    } = body;

    const newbornMode =
      Boolean(isNewborn) ||
      String(relationship || '')
        .trim()
        .toLowerCase() === 'newborn';

    const missing: string[] = [];
    if (!userId) missing.push('user account');
    if (!fullName?.trim()) missing.push('full name');
    if (!gender?.trim()) missing.push('gender');
    if (!relationship?.trim() && !newbornMode) missing.push('relationship');
    // Age is optional when newborn + DOB, or when DOB alone can derive age
    if (!age && !dateOfBirth && !newbornMode) missing.push('age or date of birth');

    if (missing.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Please fill: ${missing.join(', ')}.`,
        },
        { status: 400 }
      );
    }

    if (newbornMode && !dateOfBirth) {
      return NextResponse.json(
        { success: false, error: 'Date of birth is required for newborn registration.' },
        { status: 400 }
      );
    }

    if (newbornMode && !guardianName?.trim()) {
      return NextResponse.json(
        { success: false, error: 'Guardian name is required for newborn registration.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Household user not found.' },
        { status: 404 }
      );
    }

    const resolvedRelationship = newbornMode
      ? 'Newborn'
      : String(relationship || '').trim() || 'Child';

    if (resolvedRelationship.toLowerCase() === 'self') {
      const existingSelf = await prisma.familyMember.findFirst({
        where: {
          userId,
          relationship: { equals: 'Self', mode: 'insensitive' },
        },
      });
      if (existingSelf) {
        return NextResponse.json(
          {
            success: false,
            error: 'You are already registered as the primary household member (Self).',
            member: existingSelf,
          },
          { status: 400 }
        );
      }
    }

    const resolvedName = String(fullName || '').trim() || (newbornMode ? 'Baby (temporary)' : '');
    const existingMember = await prisma.familyMember.findFirst({
      where: {
        userId,
        fullName: { equals: resolvedName, mode: 'insensitive' },
        relationship: { equals: resolvedRelationship, mode: 'insensitive' },
      },
    });

    if (existingMember) {
      return NextResponse.json(
        {
          success: false,
          error: `A family member named "${resolvedName}" with relationship "${resolvedRelationship}" is already registered.`,
          member: existingMember,
        },
        { status: 400 }
      );
    }

    const memberCategory =
      (categoryInput as string) ||
      deriveMemberCategory(dateOfBirth || null, age || (newbornMode ? '0' : null));

    const isChildTrack =
      newbornMode ||
      ['NEWBORN', 'INFANT', 'CHILD'].includes(memberCategory) ||
      ['child', 'newborn', 'infant', 'son', 'daughter'].includes(
        String(relationship).trim().toLowerCase()
      );

    const resolvedAge =
      ageLabelFromDob(dateOfBirth || null, age ? String(age).trim() : '') ||
      (newbornMode ? '0 mo (newborn)' : String(age).trim());

    // Official ABHA only when caller supplies it — never auto-generate fake ABHA numbers
    const officialAbha = healthId?.trim() || null;

    const childHealthCardId = isChildTrack ? generateChildHealthCardId() : null;
    const nextCheckupDue = isChildTrack ? suggestNextCheckupDue(dateOfBirth || null) : null;

    const member = await prisma.familyMember.create({
      data: {
        userId,
        fullName: resolvedName,
        age: resolvedAge || '0',
        gender: String(gender || 'Female').trim(),
        relationship: resolvedRelationship,
        bloodGroup: bloodGroup?.trim() || null,
        phone: phone?.trim() || guardianPhone?.trim() || null,
        pregnant: Boolean(pregnant) && !isChildTrack,
        highRisk: Boolean(highRisk),
        healthId: officialAbha,
        notes: notes?.trim() || null,
        dateOfBirth: dateOfBirth?.trim() || null,
        memberCategory,
        guardianName: guardianName?.trim() || (isChildTrack ? user.fullName : null),
        guardianPhone: guardianPhone?.trim() || (isChildTrack ? user.phone : null),
        birthWeight: birthWeight?.trim() || null,
        childHealthCardId,
        feedingType: feedingType?.trim() || (newbornMode ? 'exclusive_breastfeeding' : null),
        nutritionRisk: false,
        nextCheckupDue,
        referralStatus: 'NONE',
        lastWeightKg: birthWeight?.trim() || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: isChildTrack
        ? 'Newborn / child registered. SwasthSetu child health card issued.'
        : 'Family member added successfully.',
      member,
    });
  } catch (error: any) {
    console.error('Create family member error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to register family member.',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    let memberId = searchParams.get('id');
    let userId = searchParams.get('userId');

    if (!memberId || !userId) {
      try {
        const body = await request.clone().json();
        memberId = memberId || body.id || body.memberId;
        userId = userId || body.userId;
      } catch {
        // Body might not be provided
      }
    }

    if (!memberId || !userId) {
      return NextResponse.json(
        { success: false, error: 'Family member ID and User ID are required.' },
        { status: 400 }
      );
    }

    const member = await prisma.familyMember.findUnique({
      where: { id: memberId },
    });

    if (!member) {
      return NextResponse.json(
        { success: false, error: 'Family member record not found.' },
        { status: 404 }
      );
    }

    if (member.userId !== userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. This member does not belong to your household.' },
        { status: 403 }
      );
    }

    if (member.relationship.trim().toLowerCase() === 'self') {
      return NextResponse.json(
        {
          success: false,
          error: 'The primary household account holder (Self) cannot be deleted.',
        },
        { status: 400 }
      );
    }

    await prisma.familyMember.delete({
      where: { id: memberId },
    });

    return NextResponse.json({
      success: true,
      message: `${member.fullName} has been removed from your family records.`,
      deletedMemberId: memberId,
    });
  } catch (error: any) {
    console.error('Delete family member error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to delete family member.',
      },
      { status: 500 }
    );
  }
}
