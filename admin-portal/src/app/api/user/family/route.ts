import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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
          take: 5,
        },
        appointments: {
          orderBy: { createdAt: 'desc' },
          take: 3,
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
    } = body;

    if (!userId || !fullName || !age || !gender || !relationship) {
      return NextResponse.json(
        {
          success: false,
          error: 'User ID, full name, age, gender, and relationship are required.',
        },
        { status: 400 }
      );
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Household user not found.' },
        { status: 404 }
      );
    }

    // Prevent duplicate: If relationship is "Self", verify only one Self exists
    if (relationship.trim().toLowerCase() === 'self') {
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

    // Prevent duplicate: Same name and relationship already in family
    const existingMember = await prisma.familyMember.findFirst({
      where: {
        userId,
        fullName: { equals: fullName.trim(), mode: 'insensitive' },
        relationship: { equals: relationship.trim(), mode: 'insensitive' },
      },
    });

    if (existingMember) {
      return NextResponse.json(
        {
          success: false,
          error: `A family member named "${fullName.trim()}" with relationship "${relationship.trim()}" is already registered.`,
          member: existingMember,
        },
        { status: 400 }
      );
    }

    const member = await prisma.familyMember.create({
      data: {
        userId,
        fullName: fullName.trim(),
        age: String(age).trim(),
        gender: gender.trim(),
        relationship: relationship.trim(),
        bloodGroup: bloodGroup?.trim() || null,
        phone: phone?.trim() || null,
        pregnant: Boolean(pregnant),
        highRisk: Boolean(highRisk),
        healthId:
          healthId?.trim() ||
          `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
        notes: notes?.trim() || null,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Family member added successfully.',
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

    // Also support JSON body if sent in payload
    if (!memberId || !userId) {
      try {
        const body = await request.clone().json();
        memberId = memberId || body.id || body.memberId;
        userId = userId || body.userId;
      } catch {
        // Body might not be provided or empty
      }
    }

    if (!memberId || !userId) {
      return NextResponse.json(
        { success: false, error: 'Family member ID and User ID are required.' },
        { status: 400 }
      );
    }

    // Verify member exists and belongs to the user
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

    // Protection: Primary account holder ('Self') cannot be deleted
    if (member.relationship.trim().toLowerCase() === 'self') {
      return NextResponse.json(
        {
          success: false,
          error: 'The primary household account holder (Self) cannot be deleted. You can edit their profile instead.',
        },
        { status: 400 }
      );
    }

    // Delete member (cascades to appointments, visits, vaccinations, prescriptions)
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

