import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      phone,
      password,
      email,
      address,
      village,
      serviceArea,
      pincode,
      emergencyContact,
      latitude,
      longitude,
      locationAccuracy,
      gender,
      age,
      dob,
    } = body;

    if (!fullName || !phone || !village || !address) {
      return NextResponse.json(
        {
          success: false,
          error: 'Full name, mobile number, address, and locality/village are required.',
        },
        { status: 400 }
      );
    }

    const cleanPhone = phone.trim();

    // Check if phone already registered
    const existing = await prisma.user.findUnique({
      where: { phone: cleanPhone },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: 'An account with this mobile number already exists. Please log in.',
        },
        { status: 409 }
      );
    }

    const assignedArea = serviceArea?.trim() || village.trim();

    // Create user record
    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        phone: cleanPhone,
        password: password?.trim() || 'user123',
        email: email?.trim() || null,
        address: address.trim(),
        village: village.trim(),
        serviceArea: assignedArea,
        pincode: pincode?.trim() || null,
        emergencyContact: emergencyContact?.trim() || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        locationAccuracy: locationAccuracy ? Number(locationAccuracy) : null,
      },
    });

    // Automatically create primary family member ("Self") with standard 14-digit ABHA healthId
    const randPart1 = String(Math.floor(1000 + Math.random() * 9000));
    const randPart2 = String(Math.floor(1000 + Math.random() * 9000));
    const randPart3 = String(Math.floor(1000 + Math.random() * 9000));
    const autoAbha = `91-${randPart1}-${randPart2}-${randPart3}`;

    const primaryMember = await prisma.familyMember.create({
      data: {
        userId: user.id,
        fullName: user.fullName,
        relationship: 'Self',
        gender: gender || 'Not Specified',
        age: age ? String(age) : '30',
        dateOfBirth: dob ? String(dob).trim() : null,
        phone: user.phone,
        healthId: autoAbha,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Household account registered successfully.',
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
      },
      primaryMemberId: primaryMember.id,
      token: `usr_${user.id}_${Date.now()}`,
    });
  } catch (error: any) {
    console.error('User registration error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to register household account.',
      },
      { status: 500 }
    );
  }
}
