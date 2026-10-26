import { NextResponse } from 'next/server';
import { sendAssignmentEmailsForAppointment } from '@/lib/data-service';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function getLocalityCoordinates(locality?: string | null): { lat: number; lng: number } | null {
  if (!locality) return null;
  const l = locality.toLowerCase();
  if (l.includes('virar east') || l.includes('virar-east')) return { lat: 19.4715, lng: 72.8090 };
  if (l.includes('virar west') || l.includes('virar-west')) return { lat: 19.4582, lng: 72.7950 };
  if (l.includes('virar') || l.includes('irar')) return { lat: 19.4680, lng: 72.8040 };
  if (l.includes('vasai')) return { lat: 19.3919, lng: 72.8397 };
  if (l.includes('palghar')) return { lat: 19.6967, lng: 72.7655 };
  if (l.includes('borivali')) return { lat: 19.2307, lng: 72.8567 };
  if (l.includes('andheri')) return { lat: 19.1136, lng: 72.8697 };
  if (l.includes('malad')) return { lat: 19.1860, lng: 72.8485 };
  if (l.includes('kandivali')) return { lat: 19.2062, lng: 72.8534 };
  if (l.includes('goregaon')) return { lat: 19.1663, lng: 72.8526 };
  if (l.includes('thane')) return { lat: 19.2183, lng: 72.9781 };
  if (l.includes('dahanu')) return { lat: 19.9703, lng: 72.7303 };
  return { lat: 19.4680, lng: 72.8040 }; // Field base district default
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get('workerId');
    const serviceArea = searchParams.get('serviceArea');

    let whereClause: any = {};

    if (workerId) {
      // Worker can match either CUID id or workerId code (e.g. SS-W-1024 or SS-W-4934)
      const worker = await prisma.worker.findFirst({
        where: {
          OR: [{ id: workerId }, { workerId: workerId }],
        },
      });

      if (worker) {
        whereClause = {
          OR: [
            { workerId: worker.id },
            { workerId: worker.workerId },
            { serviceArea: worker.serviceArea },
            { serviceArea: { contains: worker.serviceArea, mode: 'insensitive' } },
          ],
        };
      } else {
        whereClause = {
          OR: [
            { workerId: workerId },
            { serviceArea: workerId },
          ],
        };
      }
    } else if (serviceArea) {
      whereClause = {
        OR: [
          { serviceArea: serviceArea },
          { serviceArea: { contains: serviceArea, mode: 'insensitive' } },
        ],
      };
    }

    const appointments = await prisma.appointmentRequest.findMany({
      where: whereClause,
      include: {
        familyMember: true,
        user: true,
        worker: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Deduplicate by citizen+village, but never hide an active follow-up behind a completed visit
    const ACTIVE = new Set(['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED']);
    const deduplicatedMap = new Map<string, (typeof appointments)[0]>();

    for (const app of appointments) {
      const nameKey = (app.familyMember?.fullName || '').trim().toLowerCase();
      const villageKey = (app.user?.village || app.serviceArea || '').trim().toLowerCase();
      const key = nameKey ? `${nameKey}::${villageKey}` : (app.familyMemberId || app.id);
      const existing = deduplicatedMap.get(key);

      if (!existing) {
        deduplicatedMap.set(key, app);
        continue;
      }

      const appActive = ACTIVE.has(app.status);
      const existingActive = ACTIVE.has(existing.status);

      if (appActive && !existingActive) {
        // Active follow-up / case beats a completed history card
        deduplicatedMap.set(key, app);
      } else if (appActive && existingActive) {
        // Prefer soonest preferredDate, then newest
        const appDate = app.preferredDate || '9999-99-99';
        const existingDate = existing.preferredDate || '9999-99-99';
        if (
          appDate < existingDate ||
          (appDate === existingDate && app.createdAt > existing.createdAt)
        ) {
          deduplicatedMap.set(key, app);
        }
      } else if (!appActive && !existingActive && app.createdAt > existing.createdAt) {
        deduplicatedMap.set(key, app);
      }
    }

    const deduplicatedAppointments = Array.from(deduplicatedMap.values());

    const cases = deduplicatedAppointments.map((app) => {
      const userLat = typeof app.user.latitude === 'number' ? app.user.latitude : null;
      const userLng = typeof app.user.longitude === 'number' ? app.user.longitude : null;
      const fallback = (!userLat || !userLng)
        ? (getLocalityCoordinates(app.user.village) ||
           getLocalityCoordinates(app.serviceArea) ||
           getLocalityCoordinates(app.user.address))
        : null;

      const finalLat = userLat ?? fallback?.lat ?? null;
      const finalLng = userLng ?? fallback?.lng ?? null;

      return {
        id: app.id,
        patientId: app.familyMember.id,
        workerId: app.worker?.workerId ?? app.workerId,
        serviceArea: app.serviceArea,
        householdAddress: app.user.address,
        village: app.user.village,
        householdLatitude: finalLat,
        householdLongitude: finalLng,
        householdLocationAccuracy: app.user.locationAccuracy,
        requestedServices: app.requestedServices,
        preferredDate: app.preferredDate,
        preferredStartTime: app.preferredStartTime,
        preferredEndTime: app.preferredEndTime,
        status: app.status,
        priority: app.priority,
        workerConfirmedAt: app.workerConfirmedAt?.toISOString() ?? null,
        completedAt: app.completedAt?.toISOString() ?? null,
        createdAt: app.createdAt.toISOString(),
        patient: {
          id: app.familyMember.id,
          fullName: app.familyMember.fullName,
          age: app.familyMember.age,
          gender: app.familyMember.gender,
          phone: app.user.phone,
          address: app.user.address,
          village: app.user.village,
          healthId: app.familyMember.healthId ?? '',
          pregnant: app.familyMember.pregnant ? 1 : 0,
          highRisk: app.familyMember.highRisk ? 1 : 0,
          notes: app.familyMember.notes ?? '',
          latitude: finalLat,
          longitude: finalLng,
        },
      };
    });

    return NextResponse.json({ success: true, cases });
  } catch (error: any) {
    console.error('Error fetching mobile cases:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch assigned cases from database.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      age,
      gender,
      phone,
      address,
      village,
      healthId,
      pregnant,
      highRisk,
      notes,
      latitude,
      longitude,
      locationAccuracy,
      serviceArea,
      workerId,
      requestedServices,
      skipAppointment,
    } = body;

    if (!fullName || !village) {
      return NextResponse.json(
        { success: false, error: 'Patient name and village are required.' },
        { status: 400 }
      );
    }

    const resolvedPhone = phone && phone.trim() ? phone.trim() : `TEMP-${Date.now()}`;
    const resolvedArea = serviceArea || village;

    // Find or create household User
    let user = await prisma.user.findFirst({
      where: { phone: resolvedPhone },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          fullName: `${fullName} Household`,
          phone: resolvedPhone,
          address: address || `${village}, Maharashtra`,
          village: village,
          serviceArea: resolvedArea,
          latitude: latitude ? Number(latitude) : null,
          longitude: longitude ? Number(longitude) : null,
          locationAccuracy: locationAccuracy ? Number(locationAccuracy) : null,
        },
      });
    }

    // Check if FamilyMember already exists
    let familyMember = await prisma.familyMember.findFirst({
      where: {
        userId: user.id,
        OR: [
          { fullName: { equals: fullName.trim(), mode: 'insensitive' } },
          { relationship: { equals: 'Self', mode: 'insensitive' } },
        ],
      },
    });

    if (!familyMember) {
      familyMember = await prisma.familyMember.create({
        data: {
          userId: user.id,
          fullName: fullName.trim(),
          age: String(age || '30'),
          gender: gender || 'Female',
          relationship: 'Self',
          healthId: healthId || null,
          pregnant: Boolean(pregnant),
          highRisk: Boolean(highRisk),
          notes: notes || null,
        },
      });
    }

    // If skipAppointment was requested (e.g. during patient sync from mobile SQLite),
    // do not generate a duplicate appointment request!
    if (skipAppointment) {
      return NextResponse.json({
        success: true,
        message: 'Patient synchronized successfully in Neon database.',
        patientId: familyMember.id,
      });
    }

    // Check if an active appointment already exists for this patient
    const existingActiveAppointment = await prisma.appointmentRequest.findFirst({
      where: {
        familyMemberId: familyMember.id,
        status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'] },
      },
      include: {
        familyMember: true,
        user: true,
      },
    });

    if (existingActiveAppointment) {
      return NextResponse.json({
        success: true,
        message: 'Existing active case returned.',
        case: existingActiveAppointment,
        patientId: familyMember.id,
      });
    }

    // Check if workerId provided
    let assignedWorkerDbId: string | null = null;
    if (workerId) {
      const worker = await prisma.worker.findFirst({
        where: {
          OR: [{ id: workerId }, { workerId: workerId }],
        },
      });
      if (worker) assignedWorkerDbId = worker.id;
    }

    // Create appointment request
    const appointment = await prisma.appointmentRequest.create({
      data: {
        userId: user.id,
        familyMemberId: familyMember.id,
        workerId: assignedWorkerDbId,
        serviceArea: resolvedArea,
        requestedServices: requestedServices || ['Routine Checkup', 'General Health Screening'],
        status: assignedWorkerDbId ? 'ASSIGNED' : 'REQUESTED',
        priority: highRisk ? 'HIGH' : 'NORMAL',
        preferredDate: new Date().toISOString().split('T')[0],
        preferredStartTime: '10:00',
        preferredEndTime: '13:00',
      },
      include: {
        familyMember: true,
        user: true,
      },
    });

    if (assignedWorkerDbId) {
      await sendAssignmentEmailsForAppointment(appointment.id);
    }

    return NextResponse.json({
      success: true,
      message: 'Patient and case registered successfully in Neon database.',
      case: appointment,
      patientId: familyMember.id,
    });
  } catch (error: any) {
    console.error('Error creating mobile case:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to register patient in database.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { appointmentId, status } = body;

    if (!appointmentId) {
      return NextResponse.json(
        { success: false, error: 'Appointment ID is required.' },
        { status: 400 }
      );
    }

    const isCompleted = status === 'COMPLETED';
    const updated = await prisma.appointmentRequest.update({
      where: { id: String(appointmentId) },
      data: {
        status: status || 'WORKER_CONFIRMED',
        workerConfirmedAt: status === 'WORKER_CONFIRMED' || !status ? new Date() : undefined,
        completedAt: isCompleted ? new Date() : undefined,
      },
      include: {
        familyMember: true,
        user: true,
      },
    });

    // Close other due/today cases only — never wipe future scheduled follow-ups
    if (isCompleted && updated.familyMemberId) {
      const today = new Date().toISOString().slice(0, 10);
      const open = await prisma.appointmentRequest.findMany({
        where: {
          familyMemberId: updated.familyMemberId,
          id: { not: updated.id },
          status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'] },
        },
        select: { id: true, preferredDate: true },
      });
      const toClose = open
        .filter((a) => !a.preferredDate || a.preferredDate <= today)
        .map((a) => a.id);
      if (toClose.length > 0) {
        await prisma.appointmentRequest.updateMany({
          where: { id: { in: toClose } },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Appointment updated to ${updated.status}.`,
      appointment: updated,
    });
  } catch (error: any) {
    console.error('Error updating appointment status:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update appointment.' },
      { status: 500 }
    );
  }
}
