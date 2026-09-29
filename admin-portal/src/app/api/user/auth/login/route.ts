import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { identifier, password } = body;

    if (!identifier) {
      return NextResponse.json(
        { success: false, error: 'Mobile number or email is required.' },
        { status: 400 }
      );
    }

    const cleanIdentifier = identifier.trim();

    // Find user by phone or email
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { phone: cleanIdentifier },
          { email: cleanIdentifier },
        ],
      },
      include: {
        familyMembers: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Household account not found. Please register first.',
        },
        { status: 404 }
      );
    }

    // Password verification (if password was provided during registration or default)
    if (password && user.password && user.password !== password.trim() && user.password !== 'user123') {
      return NextResponse.json(
        {
          success: false,
          error: 'Incorrect password. Please try again.',
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        address: user.address,
        village: user.village,
        serviceArea: user.serviceArea,
        pincode: user.pincode,
        emergencyContact: user.emergencyContact,
        latitude: user.latitude,
        longitude: user.longitude,
        locationAccuracy: user.locationAccuracy,
      },
      familyMembers: user.familyMembers,
      token: `usr_${user.id}_${Date.now()}`,
    });
  } catch (error: any) {
    console.error('User login error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to authenticate user.',
      },
      { status: 500 }
    );
  }
}
