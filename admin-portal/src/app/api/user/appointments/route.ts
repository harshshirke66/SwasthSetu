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

    const appointments = await prisma.appointmentRequest.findMany({
      where: { userId },
      include: {
        familyMember: true,
        worker: {
          select: {
            id: true,
            workerId: true,
            fullName: true,
            designation: true,
            serviceArea: true,
            experienceYears: true,
            profilePhoto: true,
            phone: true,
            status: true,
            availability: true,
          },
        },
        visits: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      appointments: appointments.map((appt) => ({
        id: appt.id,
        familyMemberId: appt.familyMemberId,
        familyMemberName: appt.familyMember.fullName,
        familyMemberAge: appt.familyMember.age,
        relationship: appt.familyMember.relationship,
        requestedServices: appt.requestedServices,
        preferredDate: appt.preferredDate,
        preferredStartTime: appt.preferredStartTime,
        preferredEndTime: appt.preferredEndTime,
        preferredTimeSlot: appt.preferredStartTime && appt.preferredEndTime
          ? `${appt.preferredStartTime} – ${appt.preferredEndTime}`
          : 'Flexible',
        status: appt.status,
        priority: appt.priority,
        serviceArea: appt.serviceArea,
        workerConfirmedAt: appt.workerConfirmedAt,
        completedAt: appt.completedAt,
        createdAt: appt.createdAt,
        // Assigned Worker Security Details (for citizen safety verification)
        assignedWorker: appt.worker
          ? {
              id: appt.worker.id,
              workerId: appt.worker.workerId, // e.g. SS-W-1024
              fullName: appt.worker.fullName,
              designation: appt.worker.designation || 'ASHA Health Worker',
              serviceArea: appt.worker.serviceArea,
              experienceYears: appt.worker.experienceYears,
              profilePhoto: appt.worker.profilePhoto,
              phone: appt.worker.phone,
              isVerified: appt.worker.status === 'APPROVED' || appt.worker.status === 'ACTIVE',
            }
          : null,
        lastVisit: appt.visits[0] || null,
      })),
    });
  } catch (error: any) {
    console.error('Fetch appointments error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch appointment requests.',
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
      familyMemberId,
      requestedServices,
      preferredDate,
      preferredStartTime,
      preferredEndTime,
      priority,
      latitude,
      longitude,
      locationAccuracy,
    } = body;

    if (!userId || !familyMemberId || !requestedServices || !Array.isArray(requestedServices) || requestedServices.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'User ID, family member, and at least one requested healthcare service are required.',
        },
        { status: 400 }
      );
    }

    // Verify user & family member
    const [user, familyMember] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.familyMember.findUnique({ where: { id: familyMemberId } }),
    ]);

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User account not found.' },
        { status: 404 }
      );
    }

    if (!familyMember || familyMember.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Family member not found in this household.' },
        { status: 404 }
      );
    }

    // Update household doorstep GPS if provided in this booking
    if (
      latitude != null &&
      longitude != null &&
      !isNaN(Number(latitude)) &&
      !isNaN(Number(longitude))
    ) {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            latitude: Number(latitude),
            longitude: Number(longitude),
            locationAccuracy:
              locationAccuracy && !isNaN(Number(locationAccuracy))
                ? Number(locationAccuracy)
                : undefined,
          },
        });
      } catch (gpsUpdateErr) {
        console.warn('Could not update user doorstep GPS on booking:', gpsUpdateErr);
      }
    }

    // Calculate priority if pregnant or highRisk
    let calculatedPriority = priority || 'NORMAL';
    if (familyMember.highRisk || familyMember.pregnant) {
      if (calculatedPriority === 'NORMAL') {
        calculatedPriority = 'HIGH';
      }
    }

    const appointment = await prisma.appointmentRequest.create({
      data: {
        userId: user.id,
        familyMemberId: familyMember.id,
        serviceArea: user.serviceArea || user.village,
        requestedServices,
        preferredDate: preferredDate || new Date().toISOString().split('T')[0],
        preferredStartTime: preferredStartTime || '10:00',
        preferredEndTime: preferredEndTime || '13:00',
        priority: calculatedPriority,
        status: 'REQUESTED',
      },
      include: {
        familyMember: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Healthcare service request submitted successfully. It is now awaiting health worker allocation.',
      appointment: {
        id: appointment.id,
        familyMemberId: appointment.familyMemberId,
        familyMemberName: appointment.familyMember.fullName,
        requestedServices: appointment.requestedServices,
        preferredDate: appointment.preferredDate,
        preferredStartTime: appointment.preferredStartTime,
        preferredEndTime: appointment.preferredEndTime,
        status: appointment.status,
        priority: appointment.priority,
        createdAt: appointment.createdAt,
      },
    });
  } catch (error: any) {
    console.error('Create appointment error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to submit service request.',
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { appointmentId, userId } = body;

    if (!appointmentId || !userId) {
      return NextResponse.json(
        { success: false, error: 'Appointment ID and User ID are required to cancel a request.' },
        { status: 400 }
      );
    }

    const appointment = await prisma.appointmentRequest.findUnique({
      where: { id: appointmentId },
    });

    if (!appointment) {
      return NextResponse.json(
        { success: false, error: 'Appointment request not found.' },
        { status: 404 }
      );
    }

    if (appointment.userId !== userId) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized to cancel this appointment.' },
        { status: 403 }
      );
    }

    if (appointment.status === 'COMPLETED') {
      return NextResponse.json(
        { success: false, error: 'Completed health visits cannot be cancelled.' },
        { status: 400 }
      );
    }

    if (appointment.status === 'CANCELLED') {
      return NextResponse.json(
        { success: true, message: 'Appointment is already cancelled.' },
        { status: 200 }
      );
    }

    const updated = await prisma.appointmentRequest.update({
      where: { id: appointmentId },
      data: { status: 'CANCELLED' },
    });

    return NextResponse.json({
      success: true,
      message: 'Healthcare visit request has been cancelled successfully.',
      appointment: updated,
    });
  } catch (error: any) {
    console.error('Cancel appointment error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to cancel appointment request.',
      },
      { status: 500 }
    );
  }
}

