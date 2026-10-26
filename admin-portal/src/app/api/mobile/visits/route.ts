import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { uploadBase64ImageToS3 } from '@/lib/s3';
import { getIncentiveRules, calculateVisitBreakdown } from '@/lib/incentive-rules';
import { sendAssignmentEmailsForAppointment } from '@/lib/data-service';
import {
  ageInMonthsFromDob,
  assessNutritionRisk,
  suggestNextCheckupDue,
} from '@/lib/child-nutrition';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function isIsoDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim());
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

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
      // Child nutrition capture
      lengthCm,
      muacCm,
      feedingHistory,
      nutritionNotes,
      referralNeeded,
      followUpDueDate,
      feedingType,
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

    // Resolve family member — appointment wins (correct child/baby), never random findFirst
    let familyMember = null;

    if (appointmentId) {
      const appt = await prisma.appointmentRequest.findUnique({
        where: { id: String(appointmentId) },
        include: { familyMember: { include: { user: true } } },
      });
      if (appt?.familyMember) {
        familyMember = appt.familyMember;
      }
    }

    if (!familyMember && patientId) {
      familyMember = await prisma.familyMember.findUnique({
        where: { id: String(patientId) },
        include: { user: true },
      });
    }

    // Soft match by name within worker's service area (cuid mismatch / stale local id)
    if (!familyMember && body.patientName) {
      const name = String(body.patientName).trim();
      if (name) {
        familyMember = await prisma.familyMember.findFirst({
          where: {
            fullName: { equals: name, mode: 'insensitive' },
            user: {
              OR: [
                { serviceArea: worker.serviceArea },
                { village: worker.serviceArea },
                { serviceArea: { contains: worker.serviceArea || '', mode: 'insensitive' } },
              ],
            },
          },
          include: { user: true },
          orderBy: { updatedAt: 'desc' },
        });
      }
    }

    if (!familyMember) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Could not match this visit to a family member. Open the case from Assigned Visits and save again.',
        },
        { status: 400 }
      );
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

    const weightNum = weight != null && weight !== '' ? Number(weight) : null;
    const muacNum = muacCm != null && muacCm !== '' ? Number(muacCm) : null;
    const ageMonths = ageInMonthsFromDob(familyMember.dateOfBirth);
    // Only true malnutrition toggle / CDSS — do NOT treat referral as malnutrition
    const nutritionAssess = assessNutritionRisk({
      ageMonths,
      weightKg: Number.isFinite(weightNum as number) ? (weightNum as number) : null,
      muacCm: Number.isFinite(muacNum as number) ? (muacNum as number) : null,
      feedingType: feedingType || feedingHistory || familyMember.feedingType,
      explicitFlag: Boolean(malnutritionRisk),
    });
    const resolvedMalnutrition = Boolean(malnutritionRisk) || nutritionAssess.nutritionRisk;
    const resolvedReferral = Boolean(referralNeeded);
    const explicitFollowUp = isIsoDate(followUpDueDate) ? followUpDueDate.trim() : null;
    const resolvedFollowUp =
      explicitFollowUp ||
      (resolvedMalnutrition
        ? suggestNextCheckupDue(familyMember.dateOfBirth)
        : null);

    if (nutritionAssess.reasons.length > 0) {
      const riskTag = `[Nutrition Risk: ${nutritionAssess.reasons.join('; ')}]`;
      auditNotes = auditNotes ? `${auditNotes}\n${riskTag}` : riskTag;
    }
    if (resolvedReferral && !resolvedMalnutrition) {
      const referralTag = '[Referral: PHC / Medical Officer follow-up — not a malnutrition flag]';
      auditNotes = auditNotes ? `${auditNotes}\n${referralTag}` : referralTag;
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
        malnutritionRisk: resolvedMalnutrition,
        highRisk: Boolean(highRisk) || resolvedMalnutrition,
        symptoms: symptoms || null,
        notes: auditNotes || null,
        lengthCm: lengthCm || null,
        muacCm: muacCm || null,
        feedingHistory: feedingHistory || feedingType || null,
        nutritionNotes: nutritionNotes || null,
        referralNeeded: resolvedReferral,
        followUpDueDate: resolvedFollowUp,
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

    // Sync growth / nutrition flags onto family member (same profile — no duplicate)
    if (familyMember?.id) {
      try {
        const workerLabel = `${worker.fullName || 'ASHA'} (${worker.workerId || worker.id})`;
        const wasAtRisk = familyMember.nutritionRisk;
        const memberUpdate: Record<string, unknown> = {
          ...(highRisk || resolvedMalnutrition ? { highRisk: true } : {}),
          nutritionRisk: resolvedMalnutrition,
          ...(weight ? { lastWeightKg: String(weight) } : {}),
          ...(lengthCm ? { lastLengthCm: String(lengthCm) } : {}),
          ...(feedingType ? { feedingType: String(feedingType) } : {}),
          nextCheckupDue: resolvedFollowUp || familyMember.nextCheckupDue,
          referralStatus: resolvedReferral
            ? familyMember.referralStatus === 'RESOLVED'
              ? 'PENDING'
              : familyMember.referralStatus === 'NONE'
                ? 'PENDING'
                : familyMember.referralStatus
            : familyMember.referralStatus,
        };

        if (resolvedMalnutrition) {
          memberUpdate.nutritionRiskReasons =
            nutritionAssess.reasons.join('; ') || 'Worker toggled Malnutrition / Growth Risk';
          if (!wasAtRisk) {
            memberUpdate.nutritionRiskFlaggedAt = new Date();
            memberUpdate.nutritionRiskFlaggedBy = workerLabel;
            memberUpdate.nutritionResolvedAt = null;
            memberUpdate.nutritionResolvedBy = null;
          } else if (!familyMember.nutritionRiskFlaggedBy) {
            memberUpdate.nutritionRiskFlaggedAt = new Date();
            memberUpdate.nutritionRiskFlaggedBy = workerLabel;
          }
        } else if (wasAtRisk && !resolvedMalnutrition) {
          // Clear false RISK if this visit has no malnutrition (e.g. referral-only re-visit)
          memberUpdate.nutritionRisk = false;
          memberUpdate.nutritionRiskReasons = null;
          memberUpdate.nutritionResolvedAt = new Date();
          memberUpdate.nutritionResolvedBy = workerLabel;
          if (!resolvedReferral) {
            memberUpdate.referralStatus =
              familyMember.referralStatus === 'PENDING' || familyMember.referralStatus === 'REFERRED'
                ? 'RESOLVED'
                : familyMember.referralStatus;
          }
        }

        await prisma.familyMember.update({
          where: { id: familyMember.id },
          data: memberUpdate as any,
        });
      } catch (err) {
        console.warn('Could not update familyMember nutrition fields:', err);
      }
    }

    // Close due/today appointments only — never wipe future scheduled follow-ups
    const today = todayIsoDate();
    const closeActiveDueAppointments = async (memberId: string, exceptId?: string) => {
      const open = await prisma.appointmentRequest.findMany({
        where: {
          familyMemberId: memberId,
          status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'] },
          ...(exceptId ? { id: { not: exceptId } } : {}),
        },
        select: { id: true, preferredDate: true },
      });
      const toClose = open
        .filter((a) => !a.preferredDate || a.preferredDate <= today)
        .map((a) => a.id);
      if (toClose.length === 0) return;
      await prisma.appointmentRequest.updateMany({
        where: { id: { in: toClose } },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
    };

    if (appointmentId) {
      try {
        await prisma.appointmentRequest.update({
          where: { id: appointmentId },
          data: {
            status: 'COMPLETED',
            completedAt: new Date(),
          },
        });
        if (familyMember?.id) {
          await closeActiveDueAppointments(familyMember.id, String(appointmentId));
        }
      } catch {
        // Safe ignore
      }
    } else if (familyMember?.id) {
      try {
        await closeActiveDueAppointments(familyMember.id);
      } catch {
        // Safe ignore
      }
    }

    // Auto-create follow-up case for the SAME worker when due date was set
    let followUpAppointmentId: string | null = null;
    const scheduleDate = explicitFollowUp || resolvedFollowUp;
    if (familyMember?.id && isIsoDate(scheduleDate) && scheduleDate >= today) {
      try {
        const services = ['Follow-up Visit'];
        if (resolvedMalnutrition) services.push('Nutrition / Growth Check');
        if (resolvedReferral) services.push('PHC Referral Follow-up');

        const existingFollowUp = await prisma.appointmentRequest.findFirst({
          where: {
            familyMemberId: familyMember.id,
            workerId: worker.id,
            preferredDate: scheduleDate,
            status: { in: ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'] },
          },
        });

        if (existingFollowUp) {
          followUpAppointmentId = existingFollowUp.id;
          await prisma.appointmentRequest.update({
            where: { id: existingFollowUp.id },
            data: {
              workerId: worker.id,
              status: 'ASSIGNED',
              requestedServices: services,
              priority:
                resolvedMalnutrition || Boolean(highRisk) || resolvedReferral ? 'HIGH' : 'NORMAL',
              preferredStartTime: existingFollowUp.preferredStartTime || '10:00',
              preferredEndTime: existingFollowUp.preferredEndTime || '13:00',
            },
          });
        } else {
          const serviceArea =
            familyMember.user?.serviceArea ||
            familyMember.user?.village ||
            worker.serviceArea ||
            'Field';

          const followUpAppt = await prisma.appointmentRequest.create({
            data: {
              userId: familyMember.userId,
              familyMemberId: familyMember.id,
              workerId: worker.id,
              serviceArea,
              requestedServices: services,
              preferredDate: scheduleDate,
              preferredStartTime: '10:00',
              preferredEndTime: '13:00',
              status: 'ASSIGNED',
              priority:
                resolvedMalnutrition || Boolean(highRisk) || resolvedReferral ? 'HIGH' : 'NORMAL',
            },
          });
          followUpAppointmentId = followUpAppt.id;
        }

        if (followUpAppointmentId) {
          await sendAssignmentEmailsForAppointment(followUpAppointmentId);
        }
      } catch (followUpErr) {
        console.warn('Could not auto-create follow-up appointment:', followUpErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: followUpAppointmentId
        ? 'Visit saved. Follow-up visit auto-assigned to the same worker.'
        : 'Field visit proof recorded and validated successfully.',
      visit: {
        id: visit.id,
        proofStatus: visit.proofStatus,
        distanceMeters: visit.distanceFromHousehold,
        incentiveAmount: visit.incentiveAmount,
        incentiveStatus: visit.incentiveStatus,
      },
      followUpAppointmentId,
      followUpDueDate: scheduleDate || null,
    });
  } catch (error: any) {
    console.error('Error recording mobile visit:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to record visit proof.' },
      { status: 500 }
    );
  }
}
