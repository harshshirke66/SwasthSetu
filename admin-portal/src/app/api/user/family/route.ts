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
