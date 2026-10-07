import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { uploadBase64ImageToS3 } from '@/lib/s3';
import { getIncentiveRules, calculateVisitBreakdown } from '@/lib/incentive-rules';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      patientId,
      workerId,
      appointmentId,
      temperature,
      bp,
      pulse,
      spo2,
      weight,
      pregnant,
      vaccinationDue,
      malnutritionRisk,
      highRisk,
      symptoms,
      notes,
      checkInTime,
      checkOutTime,
      checkInLatitude,
      checkInLongitude,
      checkOutLatitude,
      checkOutLongitude,
      distanceFromHousehold,
      proofStatus,
    } = body;

    if (!workerId) {
      return NextResponse.json(
        { success: false, error: 'Worker ID is required.' },
        { status: 400 }
      );
    }

    // Resolve worker
    const worker = await prisma.worker.findFirst({
      where: {
        OR: [{ id: workerId }, { workerId: workerId }],
      },
    });

    if (!worker) {
      return NextResponse.json(
        { success: false, error: 'Worker not found in database.' },
        { status: 404 }
      );
    }

    // Resolve family member / patient
    let familyMember = null;
    if (patientId) {
      familyMember = await prisma.familyMember.findUnique({
        where: { id: String(patientId) },
        include: { user: true },
      });
    }

    if (!familyMember) {
      // Fallback find first or create temporary
      const firstMember = await prisma.familyMember.findFirst({
        include: { user: true },
      });
      if (firstMember) {
        familyMember = firstMember;
      } else {
        // Create user & member
        const defaultUser = await prisma.user.create({
          data: {
            fullName: 'Registered Patient Household',
            phone: `TEMP-${Date.now()}`,
            address: `${worker.serviceArea}, Maharashtra`,
            village: worker.serviceArea,
            serviceArea: worker.serviceArea,
          },
        });
        familyMember = await prisma.familyMember.create({
          data: {
            userId: defaultUser.id,
            fullName: 'Registered Patient',
            age: '35',
            gender: 'Female',
            relationship: 'Self',
          },
          include: { user: true },
        });
      }
    }

    // Determine geofence distance
    let computedDistance = distanceFromHousehold ? Number(distanceFromHousehold) : 45.0;
    const isVerified = computedDistance <= 100;
    const verifiedStatus = proofStatus || (isVerified ? 'verified' : 'suspicious');

    // Standard NHM / ASHA task-based dynamic incentive from admin configuration:
    let calculatedIncentive = 50.0;
    try {
      const rules = await getIncentiveRules();
      const calc = calculateVisitBreakdown(rules, {
        pregnant: Boolean(pregnant),
        highRisk: Boolean(highRisk),
        vaccinationDue: Boolean(vaccinationDue),
        malnutritionRisk: Boolean(malnutritionRisk),
        verifiedAbha: Boolean(body.verifiedAbhaId || body.abhaVerified),
      });
      calculatedIncentive = calc.totalAmount;
    } catch {
      calculatedIncentive = 50.0;
      if (pregnant) calculatedIncentive += 35.0;
      if (highRisk) calculatedIncentive += 30.0;
      if (vaccinationDue) calculatedIncentive += 25.0;
      if (malnutritionRisk) calculatedIncentive += 20.0;
    }

    const incentiveAmt = calculatedIncentive;
    const initialIncentiveStatus = isVerified ? 'eligible' : 'pending';

    let auditNotes = notes || '';
    if (body.verifiedAbhaId || body.abhaVerified) {
      const abhaTag = `[ABDM Verified ID: ${body.verifiedAbhaId || 'Confirmed'}]`;
      auditNotes = auditNotes ? `${auditNotes}\n${abhaTag}` : abhaTag;
    }
    if (body.abhaBypassReason) {
      const bypassTag = `[ABHA Bypass Reason: ${body.abhaBypassReason}]`;
      auditNotes = auditNotes ? `${auditNotes}\n${bypassTag}` : bypassTag;
    }
    if (body.photoWatermark) {
      const photoTag = `[Live Photo Proof: ${body.photoWatermark}]`;
      auditNotes = auditNotes ? `${auditNotes}\n${photoTag}` : photoTag;
    }

    // Upload live visit proof photo to Neon S3 if base64/data URI is sent
    let s3PhotoUrl = '';
    if (body.photoBase64 || (body.photoUri && body.photoUri.startsWith('data:image'))) {
      try {
        const rawPhoto = body.photoBase64 || body.photoUri;
        const uploadRes = await uploadBase64ImageToS3(rawPhoto, 'visits');
        if (uploadRes.success && uploadRes.url) {
          s3PhotoUrl = uploadRes.url;
          auditNotes = auditNotes ? `${auditNotes}\n[Neon S3 Photo: ${s3PhotoUrl}]` : `[Neon S3 Photo: ${s3PhotoUrl}]`;
        }
      } catch (uploadErr) {
        console.warn('S3 visit photo upload notice:', uploadErr);
      }
    }

    const visit = await prisma.visit.create({
      data: {
        familyMemberId: familyMember.id,
        workerId: worker.id,
        appointmentId: appointmentId || null,
        temperature: temperature || null,
        bp: bp || null,
        pulse: pulse || null,
        spo2: spo2 || null,
        weight: weight || null,
        pregnant: Boolean(pregnant),
        vaccinationDue: Boolean(vaccinationDue),
        malnutritionRisk: Boolean(malnutritionRisk),
        highRisk: Boolean(highRisk),
        symptoms: symptoms || null,
        notes: auditNotes || null,
        checkInTime: checkInTime ? new Date(checkInTime) : new Date(),
        checkOutTime: checkOutTime ? new Date(checkOutTime) : new Date(),
        checkInLatitude: checkInLatitude ? Number(checkInLatitude) : null,
        checkInLongitude: checkInLongitude ? Number(checkInLongitude) : null,
        checkOutLatitude: checkOutLatitude ? Number(checkOutLatitude) : null,
        checkOutLongitude: checkOutLongitude ? Number(checkOutLongitude) : null,
        distanceFromHousehold: computedDistance,
        proofStatus: verifiedStatus,
        incentiveAmount: incentiveAmt,
        incentiveStatus: isVerified ? 'eligible' : 'pending',
      },
    });

    // If patient is flagged as high-risk, update familyMember record in database
    if (highRisk && familyMember?.id) {
      try {
        await prisma.familyMember.update({
          where: { id: familyMember.id },
          data: { highRisk: true },
        });
      } catch (err) {
        console.warn('Could not update familyMember highRisk:', err);
      }
    }

    // If appointment ID was associated, mark appointment as COMPLETED
    if (appointmentId) {
      try {
        const updatedAppt = await prisma.appointmentRequest.update({
          where: { id: appointmentId },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });

        // Close any lingering active duplicate appointments for this patient
        if (updatedAppt.familyMemberId) {
          await prisma.appointmentRequest.updateMany({
            where: {
              familyMemberId: updatedAppt.familyMemberId,
              id: { not: updatedAppt.id },
              status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'] },
            },
            data: {
              status: 'COMPLETED',
              completedAt: new Date(),
            },
          });
        }
      } catch {
        // Safe ignore
      }
    } else if (familyMember?.id) {
      // If no appointmentId was explicitly sent, mark any active requests for this family member completed
      try {
        await prisma.appointmentRequest.updateMany({
          where: {
            familyMemberId: familyMember.id,
            status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'] },
          },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });
      } catch {
        // Safe ignore
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Field visit proof recorded and validated successfully.',
      visit: {
        id: visit.id,
        proofStatus: visit.proofStatus,
        distanceMeters: visit.distanceFromHousehold,
        incentiveAmount: visit.incentiveAmount,
        incentiveStatus: visit.incentiveStatus,
      },
    });
  } catch (error: any) {
    console.error('Error recording mobile visit:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to record visit proof.' },
      { status: 500 }
    );
  }
}
