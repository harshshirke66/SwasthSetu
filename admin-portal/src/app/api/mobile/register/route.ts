import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, phone, email, serviceArea, password, experienceYears, profilePhoto } = body;

    if (!name || !phone || !email || !serviceArea) {
      return NextResponse.json(
        { success: false, error: 'Name, phone, email, and service area are required.' },
        { status: 400 }
      );
    }

    if (!profilePhoto) {
      return NextResponse.json(
        { success: false, error: 'Profile photo upload is mandatory for identity verification.' },
        { status: 400 }
      );
    }

    // Check if worker already exists with same phone or email
    const existing = await prisma.worker.findFirst({
      where: {
        OR: [{ email: email.trim().toLowerCase() }, { phone: phone.trim() }],
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: `An application with this email/phone already exists (Reference: ${existing.workerId}, Status: ${existing.status}).`,
        },
        { status: 409 }
      );
    }

    // Generate Application Reference (NOT official Worker ID yet)
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const applicationRef = `APP-${randomSuffix}`;

    const created = await prisma.worker.create({
      data: {
        workerId: applicationRef, // Stored as Application Ref until admin approves
        fullName: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        serviceArea: serviceArea.trim(),
        password: password || 'worker123',
        experienceYears: experienceYears ? Number(experienceYears) : 0, // No fake defaulting to 2!
        profilePhoto: profilePhoto || null,
        status: 'PENDING',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Application submitted successfully! Your application is pending Admin verification.',
      applicationRef: created.workerId,
    });
  } catch (error: any) {
    console.error('Registration API error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to process worker registration application.' },
      { status: 500 }
    );
  }
}
