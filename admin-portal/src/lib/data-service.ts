import { prisma } from './prisma';
import { notifyAssignmentParties, sendWorkerApprovalEmail } from './email-service';
import { sendPushToUserToken, sendPushToWorkerToken } from './push-service';
import { resolveMediaUrl } from './s3';

export type WorkerData = {
  id: string;
  workerId: string;
  fullName: string;
  email: string;
  phone: string;
  serviceArea: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ACTIVE';
  designation: string;
  experienceYears: number;
  profilePhoto?: string | null;
  availability: boolean;
  activeCasesCount?: number;
  completedVisitsCount?: number;
  createdAt: string;
  emailSent?: boolean;
  emailError?: string;
};

export type CaseData = {
  id: string;
  patientName: string;
  age: string;
  gender: string;
  village: string;
  serviceArea: string;
  requestedServices: string[];
  preferredDate: string;
  preferredTime: string;
  priority: 'NORMAL' | 'HIGH' | 'CRITICAL';
  status: 'REQUESTED' | 'ASSIGNED' | 'WORKER_CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  assignedWorkerId?: string | null;
  assignedWorkerName?: string | null;
  highRisk: boolean;
  pregnant: boolean;
};

export type VisitProofData = {
  id: string;
  patientName: string;
  workerName: string;
  workerId: string;
  serviceArea: string;
  serviceType: string;
  date: string;
  time: string;
  distanceMeters: number;
  proofStatus: 'verified' | 'pending' | 'suspicious';
  incentiveAmount: number;
  incentiveStatus: 'eligible' | 'pending' | 'approved' | 'paid';
  vitals: {
    bp?: string;
    pulse?: string;
    spo2?: string;
    temperature?: string;
    weight?: string;
  };
  verifiedAbhaId?: string;
  abhaBypassReason?: string;
  photoUrl?: string;
  photoWatermark?: string;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
  diagnosticSuggestion?: string;
  clinicalTriage?: string;
  symptoms?: string;
  highRisk?: boolean;
  pregnant?: boolean;
  vaccinationDue?: boolean;
  malnutritionRisk?: boolean;
  incentiveBreakdown?: { label: string; amount: number }[];
};

export type SurveillancePoint = {
  id: string;
  patientName: string;
  patientPhone?: string;
  age: string;
  gender: string;
  locality: string;
  workerName: string;
  workerId: string;
  workerPhone?: string;
  latitude: number;
  longitude: number;
  riskLevel: 'CRITICAL' | 'MODERATE' | 'NORMAL';
  diseaseLabel: string;
  vitals: {
    bp?: string;
    spo2?: string;
    temperature?: string;
    weight?: string;
    pulse?: string;
  };
  pregnant: boolean;
  highRisk: boolean;
  symptoms: string;
  date: string;
  time: string;
  photoUrl?: string;
  photoWatermark?: string;
  verifiedAbhaId?: string;
  distanceMeters?: number;
  diagnosticSuggestion?: string;
  clinicalTriage?: string;
};

export type WorkerPaymentData = {
  id: string;
  workerId: string;
  workerName: string;
  amount: number;
  status: string;
  transactionReference: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type FamilyMemberItem = {
  id: string;
  fullName: string;
  age: string;
  gender: string;
  relationship: string;
  bloodGroup?: string | null;
  phone?: string | null;
  pregnant: boolean;
  highRisk: boolean;
  healthId?: string | null;
  notes?: string | null;
  createdAt: string;
};

export type CitizenData = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  address: string;
  village: string;
  serviceArea: string;
  pincode?: string | null;
  emergencyContact?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt: string;
  familyMembers: FamilyMemberItem[];
  totalFamilyCount: number;
  pregnantCount: number;
  highRiskCount: number;
  totalBookingsCount: number;
};

export type CitizenRequestData = {
  id: string;
  userId: string;
  citizenName: string;
  citizenPhone: string;
  householdAddress: string;
  village: string;
  serviceArea: string;
  patientName: string;
  patientAge: string;
  patientGender: string;
  patientRelationship: string;
  patientPregnant: boolean;
  patientHighRisk: boolean;
  requestedServices: string[];
  preferredDate: string;
  preferredTime: string;
  status: 'REQUESTED' | 'ASSIGNED' | 'WORKER_CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  priority: 'NORMAL' | 'HIGH' | 'CRITICAL';
  workerId?: string | null;
  workerName?: string | null;
  workerOfficialId?: string | null;
  workerPhone?: string | null;
  createdAt: string;
};

export type VaccineItem = {
  id: string;
  name: string;
  targetDisease: string;
  recommendedAge: string;
  doses: string;
  isGovernment: boolean;
  cost: string;
  status: string;
  importance: string;
  providerInfo?: string | null;
};

export async function getWorkers(): Promise<WorkerData[]> {
  try {
    const dbWorkers = await prisma.worker.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        appointments: { select: { id: true, status: true } },
        visits: { select: { id: true } },
      },
    });

    return dbWorkers.map((w) => ({
      id: w.id,
      workerId: w.workerId,
      fullName: w.fullName,
      email: w.email,
      phone: w.phone,
      serviceArea: w.serviceArea,
      status: w.status as WorkerData['status'],
      designation: w.designation,
      experienceYears: w.experienceYears,
      profilePhoto: w.profilePhoto,
      availability: w.availability,
      activeCasesCount: w.appointments.filter((a) => a.status !== 'COMPLETED').length,
      completedVisitsCount: w.visits.length,
      createdAt: w.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('getWorkers DB error:', error);
    return [];
  }
}

export async function approveWorker(id: string): Promise<WorkerData | null> {
  try {
    const existing = await prisma.worker.findUnique({ where: { id } });
    if (!existing) return null;

    let officialWorkerId = existing.workerId;
    // If workerId is an application reference (APP-) or not yet assigned official SS-W- prefix
    if (!officialWorkerId || officialWorkerId.startsWith('APP-')) {
      officialWorkerId = `SS-W-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const updated = await prisma.worker.update({
      where: { id },
      data: {
        status: 'APPROVED',
        workerId: officialWorkerId,
      },
    });

    // Reliably await approval notification email with credentials
    let emailResult: { success: boolean; error?: string } = { success: false };
    try {
      emailResult = await sendWorkerApprovalEmail({
        to: updated.email,
        workerName: updated.fullName,
        workerId: updated.workerId,
        password: existing.password || 'worker123',
        serviceArea: updated.serviceArea,
        designation: updated.designation,
      });
    } catch (err: any) {
      console.error('Failed to dispatch worker approval email:', err);
      emailResult = { success: false, error: err.message };
    }

    return {
      id: updated.id,
      workerId: updated.workerId,
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      serviceArea: updated.serviceArea,
      status: 'APPROVED',
      designation: updated.designation,
      experienceYears: updated.experienceYears,
      profilePhoto: updated.profilePhoto,
      availability: updated.availability,
      createdAt: updated.createdAt.toISOString(),
      emailSent: emailResult.success,
      emailError: emailResult.error,
    };
  } catch (error) {
    console.error('approveWorker DB error:', error);
    return null;
  }
}

export async function resendWorkerCredentials(id: string): Promise<{ success: boolean; error?: string; message?: string }> {
  try {
    const worker = await prisma.worker.findUnique({ where: { id } });
    if (!worker) {
      return { success: false, error: 'Worker not found in database.' };
    }

    if (!worker.email) {
      return { success: false, error: 'Worker does not have a registered email address.' };
    }

    const emailResult = await sendWorkerApprovalEmail({
      to: worker.email,
      workerName: worker.fullName,
      workerId: worker.workerId,
      password: worker.password || 'worker123',
      serviceArea: worker.serviceArea,
      designation: worker.designation,
    });

    if (emailResult.success) {
      return { success: true, message: `Credentials successfully dispatched to ${worker.email}` };
    } else {
      return { success: false, error: emailResult.error || 'Failed to dispatch email.' };
    }
  } catch (error: any) {
    console.error('resendWorkerCredentials DB error:', error);
    return { success: false, error: error.message };
  }
}

export async function rejectWorker(id: string): Promise<WorkerData | null> {
  try {
    const updated = await prisma.worker.update({
      where: { id },
      data: { status: 'REJECTED' },
    });
    return {
      id: updated.id,
      workerId: updated.workerId,
      fullName: updated.fullName,
      email: updated.email,
      phone: updated.phone,
      serviceArea: updated.serviceArea,
      status: 'REJECTED',
      designation: updated.designation,
      experienceYears: updated.experienceYears,
      profilePhoto: updated.profilePhoto,
      availability: updated.availability,
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error) {
    console.error('rejectWorker DB error:', error);
    return null;
  }
}

export async function deleteWorker(id: string): Promise<boolean> {
  try {
    await prisma.worker.delete({
      where: { id },
    });
    return true;
  } catch (error) {
    console.error('deleteWorker DB error:', error);
    return false;
  }
}

export async function getCases(): Promise<CaseData[]> {
  try {
    const dbCases = await prisma.appointmentRequest.findMany({
      include: {
        familyMember: true,
        user: true,
        worker: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return dbCases.map((c) => ({
      id: c.id,
      patientName: c.familyMember.fullName,
      age: c.familyMember.age,
      gender: c.familyMember.gender,
      village: c.user.village,
      serviceArea: c.serviceArea,
      requestedServices: c.requestedServices,
      preferredDate: c.preferredDate ?? 'Flexible',
      preferredTime: `${c.preferredStartTime ?? '10:00'} – ${c.preferredEndTime ?? '13:00'}`,
      priority: c.priority as CaseData['priority'],
      status: c.status as CaseData['status'],
      assignedWorkerId: c.workerId,
      assignedWorkerName: c.worker?.fullName ?? null,
      highRisk: c.familyMember.highRisk,
      pregnant: c.familyMember.pregnant,
    }));
  } catch (error) {
    console.error('getCases DB error:', error);
    return [];
  }
}

export async function sendAssignmentEmailsForAppointment(appointmentId: string): Promise<void> {
  try {
    const appointment = await prisma.appointmentRequest.findUnique({
      where: { id: appointmentId },
      include: {
        user: true,
        familyMember: true,
        worker: true,
      },
    });

    if (!appointment?.worker) {
      console.warn(`[Assignment Email] Skipped — appointment ${appointmentId} has no worker`);
      return;
    }

    const preferredTime =
      appointment.preferredStartTime && appointment.preferredEndTime
        ? `${appointment.preferredStartTime} – ${appointment.preferredEndTime}`
        : appointment.preferredStartTime || appointment.preferredEndTime || null;

    const details = {
      patientName: appointment.familyMember?.fullName || 'Patient',
      householdName: appointment.user?.fullName || 'Household',
      householdPhone: appointment.user?.phone || 'N/A',
      address: appointment.user?.address || 'N/A',
      village: appointment.user?.village || appointment.serviceArea || 'N/A',
      serviceArea: appointment.serviceArea,
      services: appointment.requestedServices || [],
      preferredDate: appointment.preferredDate,
      preferredTime,
      priority: appointment.priority,
      workerName: appointment.worker.fullName,
      workerOfficialId: appointment.worker.workerId,
      workerPhone: appointment.worker.phone,
      workerEmail: appointment.worker.email,
      workerDesignation: appointment.worker.designation,
      userEmail: appointment.user?.email,
    };

    const result = await notifyAssignmentParties(details);

    const servicesLabel =
      details.services.length > 0 ? details.services.join(', ') : 'General health visit';
    const slot = preferredTime
      ? `${details.preferredDate || 'TBD'} · ${preferredTime}`
      : details.preferredDate || 'To be confirmed';

    const isFollowUp = details.services.some((s) =>
      /follow-?up/i.test(String(s))
    );

    const [workerPush, userPush] = await Promise.all([
      sendPushToWorkerToken(appointment.worker.expoPushToken, {
        title: isFollowUp ? 'Follow-up visit scheduled' : 'New household visit assigned',
        body: isFollowUp
          ? `${details.patientName} · due ${details.preferredDate || 'TBD'} · ${details.village}`
          : `${details.patientName} · ${details.village} · ${servicesLabel}`,
        channelId: 'worker-sync-reminders',
        data: {
          type: isFollowUp ? 'follow_up_assigned' : 'visit_assigned',
          appointmentId,
          patientName: details.patientName,
          preferredDate: details.preferredDate,
        },
      }),
      sendPushToUserToken(appointment.user?.expoPushToken, {
        title: isFollowUp ? 'Follow-up visit booked' : 'Health worker assigned',
        body: isFollowUp
          ? `${details.workerName} will return for follow-up on ${details.preferredDate || 'scheduled date'}.`
          : `${details.workerName} will visit ${details.patientName}. Slot: ${slot}`,
        channelId: 'health-alerts',
        data: {
          type: isFollowUp ? 'follow_up_assigned' : 'worker_assigned',
          appointmentId,
          workerName: details.workerName,
          workerId: details.workerOfficialId,
          preferredDate: details.preferredDate,
        },
      }),
    ]);

    console.log(
      `[Assignment Notify] appointment=${appointmentId} followUp=${isFollowUp} email(worker=${result.worker.success}${result.worker.skipped ? ', no-email' : ''}, user=${result.user.success}${result.user.skipped ? ', no-email' : ''}) push(worker=${workerPush.success}${workerPush.error ? `:${workerPush.error}` : ''}, user=${userPush.success}${userPush.error ? `:${userPush.error}` : ''})`
    );
  } catch (error) {
    console.error('[Assignment Notify] Failed to notify parties:', error);
  }
}

export async function allocateWorkerToCase(caseId: string, workerId: string): Promise<boolean> {
  try {
    await prisma.appointmentRequest.update({
      where: { id: caseId },
      data: {
        workerId,
        status: 'ASSIGNED',
      },
    });
    await sendAssignmentEmailsForAppointment(caseId);
    return true;
  } catch (error) {
    console.error('allocateWorkerToCase DB error:', error);
    return false;
  }
}

export async function getVisitProofs(): Promise<VisitProofData[]> {
  try {
    const dbVisits = await prisma.visit.findMany({
      include: {
        familyMember: true,
        worker: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return dbVisits.map((v) => {
      const notes = v.notes || '';
      const abhaMatch = notes.match(/\[ABDM Verified ID:\s*([^\]]+)\]/);
      const bypassMatch = notes.match(/\[ABHA Bypass Reason:\s*([^\]]+)\]/);
      const s3Match = notes.match(/\[Neon S3 Photo:\s*([^\]]+)\]/);
      const watermarkMatch = notes.match(/\[Live Photo Proof:\s*([^\]]+)\]/);
      const diagMatch = notes.match(/\[Diagnostic Suggestion:\s*([^\]]+)\]/);
      const triageMatch = notes.match(/\[Clinical Triage:\s*([^\]]+)\]/);

      // Itemized incentive breakdown for audit transparency
      const breakdown: { label: string; amount: number }[] = [
        { label: 'Base Survey', amount: 50.0 },
      ];
      if (v.pregnant) breakdown.push({ label: 'Maternal ANC Care', amount: 35.0 });
      if (v.highRisk) breakdown.push({ label: 'High-Risk Triage', amount: 30.0 });
      if (v.vaccinationDue) breakdown.push({ label: 'Vaccine Follow-Up', amount: 25.0 });
      if (v.malnutritionRisk) breakdown.push({ label: 'Child Malnutrition', amount: 20.0 });
      if (triageMatch && !v.highRisk) breakdown.push({ label: 'Clinical Triage Evaluation', amount: 20.0 });

      const rawSum = breakdown.reduce((sum, item) => sum + item.amount, 0);
      const finalAmount = v.incentiveAmount > 0 ? v.incentiveAmount : rawSum;

      if (Math.abs(rawSum - finalAmount) > 0.01) {
        const diff = finalAmount - rawSum;
        if (breakdown.length === 1) {
          breakdown[0].amount = finalAmount;
        } else {
          breakdown.push({ label: diff > 0 ? 'Field Health Bonus' : 'Rate Adjustment', amount: diff });
        }
      }

      return {
        id: v.id,
        patientName: v.familyMember.fullName,
        workerName: v.worker.fullName,
        workerId: v.worker.workerId,
        serviceArea: v.worker.serviceArea,
        serviceType: 'Field Household Visit',
        date: v.createdAt.toISOString().split('T')[0],
        time: v.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        distanceMeters: Math.round(v.distanceFromHousehold ?? 0),
        proofStatus: v.proofStatus as VisitProofData['proofStatus'],
        incentiveAmount: finalAmount,
        incentiveStatus: v.incentiveStatus as VisitProofData['incentiveStatus'],
          incentiveBreakdown: breakdown,
          vitals: {
            bp: v.bp ?? undefined,
            pulse: v.pulse ?? undefined,
            spo2: v.spo2 ?? undefined,
            temperature: v.temperature ?? undefined,
            weight: v.weight ?? undefined,
          },
          verifiedAbhaId: abhaMatch ? abhaMatch[1] : (v.familyMember.healthId || undefined),
          abhaBypassReason: bypassMatch ? bypassMatch[1] : undefined,
          photoUrl: resolveMediaUrl(s3Match ? s3Match[1] : undefined),
          photoWatermark: watermarkMatch ? watermarkMatch[1] : undefined,
          latitude: v.checkInLatitude,
          longitude: v.checkInLongitude,
          notes: v.notes,
          diagnosticSuggestion: diagMatch ? diagMatch[1] : undefined,
          clinicalTriage: triageMatch ? triageMatch[1] : undefined,
          symptoms: v.symptoms || undefined,
          highRisk: v.highRisk,
          pregnant: v.pregnant,
          vaccinationDue: v.vaccinationDue,
          malnutritionRisk: v.malnutritionRisk,
        };
    });
  } catch (error) {
    console.error('getVisitProofs DB error:', error);
    return [];
  }
}

export async function getCitizens(): Promise<CitizenData[]> {
  try {
    const dbUsers = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        familyMembers: { orderBy: { createdAt: 'asc' } },
        appointments: { select: { id: true, status: true } },
      },
    });

    return dbUsers.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      phone: u.phone,
      email: u.email,
      address: u.address,
      village: u.village,
      serviceArea: u.serviceArea,
      pincode: u.pincode,
      emergencyContact: u.emergencyContact,
      latitude: u.latitude,
      longitude: u.longitude,
      createdAt: u.createdAt.toISOString(),
      familyMembers: u.familyMembers.map((f) => ({
        id: f.id,
        fullName: f.fullName,
        age: f.age,
        gender: f.gender,
        relationship: f.relationship,
        bloodGroup: f.bloodGroup,
        phone: f.phone,
        pregnant: f.pregnant,
        highRisk: f.highRisk,
        healthId: f.healthId,
        notes: f.notes,
        createdAt: f.createdAt.toISOString(),
      })),
      totalFamilyCount: u.familyMembers.length,
      pregnantCount: u.familyMembers.filter((f) => f.pregnant).length,
      highRiskCount: u.familyMembers.filter((f) => f.highRisk).length,
      totalBookingsCount: u.appointments.length,
    }));
  } catch (error) {
    console.error('getCitizens DB error:', error);
    return [];
  }
}

export async function getCitizenRequests(): Promise<CitizenRequestData[]> {
  try {
    const dbRequests = await prisma.appointmentRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: true,
        familyMember: true,
        worker: true,
      },
    });

    return dbRequests.map((r) => ({
      id: r.id,
      userId: r.userId,
      citizenName: r.user.fullName,
      citizenPhone: r.user.phone,
      householdAddress: r.user.address,
      village: r.user.village,
      serviceArea: r.serviceArea,
      patientName: r.familyMember.fullName,
      patientAge: r.familyMember.age,
      patientGender: r.familyMember.gender,
      patientRelationship: r.familyMember.relationship,
      patientPregnant: r.familyMember.pregnant,
      patientHighRisk: r.familyMember.highRisk,
      requestedServices: r.requestedServices,
      preferredDate: r.preferredDate || 'Flexible',
      preferredTime: `${r.preferredStartTime || '10:00'} – ${r.preferredEndTime || '13:00'}`,
      status: r.status as CitizenRequestData['status'],
      priority: r.priority as CitizenRequestData['priority'],
      workerId: r.workerId,
      workerName: r.worker?.fullName || null,
      workerOfficialId: r.worker?.workerId || null,
      workerPhone: r.worker?.phone || null,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('getCitizenRequests DB error:', error);
    return [];
  }
}

export async function updateAppointmentStatus(
  id: string,
  status: string,
  workerId?: string | null
): Promise<boolean> {
  try {
    const data: any = { status };
    if (workerId !== undefined) {
      data.workerId = workerId;
    }
    if (status === 'COMPLETED') {
      data.completedAt = new Date();
    }
    await prisma.appointmentRequest.update({
      where: { id },
      data,
    });

    // When admin assigns (or reassigns) a worker, email both parties
    const assignedWorkerId = workerId ?? undefined;
    if (status === 'ASSIGNED' && assignedWorkerId) {
      await sendAssignmentEmailsForAppointment(id);
    }

    return true;
  } catch (error) {
    console.error('updateAppointmentStatus DB error:', error);
    return false;
  }
}

export async function getVaccinesCatalog(): Promise<VaccineItem[]> {
  try {
    const db = prisma as any;
    const dbVaccines = await db.vaccine.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return dbVaccines.map((v: any) => ({
      id: v.id,
      name: v.name,
      targetDisease: v.targetDisease,
      recommendedAge: v.recommendedAge,
      doses: v.doses,
      isGovernment: v.category === 'GOVERNMENT',
      cost: v.cost,
      status: v.mandatory ? 'Mandatory' : 'Recommended',
      importance: v.importance,
      providerInfo: v.providerInfo,
    }));
  } catch (error) {
    console.error('getVaccinesCatalog DB error:', error);
    return [];
  }
}

export type NutritionCaseRow = {
  id: string;
  childName: string;
  childHealthCardId: string | null;
  memberCategory: string;
  age: string;
  dateOfBirth: string | null;
  householdName: string;
  householdPhone: string;
  village: string;
  serviceArea: string;
  nutritionRisk: boolean;
  nextCheckupDue: string | null;
  checkupOverdue: boolean;
  referralStatus: string;
  lastWeightKg: string | null;
  lastLengthCm: string | null;
  guardianName: string | null;
  nutritionRiskFlaggedBy?: string | null;
  nutritionRiskFlaggedAt?: string | null;
  nutritionResolvedBy?: string | null;
  nutritionResolvedAt?: string | null;
  nutritionRiskReasons?: string | null;
};

export async function getNutritionCases(): Promise<NutritionCaseRow[]> {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const members = await prisma.familyMember.findMany({
      where: {
        OR: [
          { nutritionRisk: true },
          { referralStatus: { in: ['PENDING', 'REFERRED'] } },
          {
            AND: [
              { nextCheckupDue: { not: null } },
              { nextCheckupDue: { lt: today } },
              { memberCategory: { in: ['NEWBORN', 'INFANT', 'CHILD'] } },
            ],
          },
          {
            AND: [
              { memberCategory: { in: ['NEWBORN', 'INFANT', 'CHILD'] } },
              { highRisk: true },
            ],
          },
        ],
      },
      include: { user: true },
      orderBy: [{ nutritionRisk: 'desc' }, { nextCheckupDue: 'asc' }],
      take: 50,
    });

    return members.map((m) => ({
      id: m.id,
      childName: m.fullName,
      childHealthCardId: m.childHealthCardId,
      memberCategory: m.memberCategory,
      age: m.age,
      dateOfBirth: m.dateOfBirth,
      householdName: m.user.fullName,
      householdPhone: m.user.phone,
      village: m.user.village,
      serviceArea: m.user.serviceArea,
      nutritionRisk: m.nutritionRisk,
      nextCheckupDue: m.nextCheckupDue,
      checkupOverdue: Boolean(m.nextCheckupDue && m.nextCheckupDue < today),
      referralStatus: m.referralStatus,
      lastWeightKg: m.lastWeightKg,
      lastLengthCm: m.lastLengthCm,
      guardianName: m.guardianName,
      nutritionRiskFlaggedBy: (m as any).nutritionRiskFlaggedBy || null,
      nutritionRiskFlaggedAt: (m as any).nutritionRiskFlaggedAt
        ? new Date((m as any).nutritionRiskFlaggedAt).toISOString()
        : null,
      nutritionResolvedBy: (m as any).nutritionResolvedBy || null,
      nutritionResolvedAt: (m as any).nutritionResolvedAt
        ? new Date((m as any).nutritionResolvedAt).toISOString()
        : null,
      nutritionRiskReasons: (m as any).nutritionRiskReasons || null,
    }));
  } catch (error) {
    console.error('getNutritionCases error:', error);
    return [];
  }
}

export async function getPlatformStats() {
  try {
    const [workers, cases, visits, citizens, requests, nutritionCases] = await Promise.all([
      getWorkers(),
      getCases(),
      getVisitProofs(),
      getCitizens(),
      getCitizenRequests(),
      getNutritionCases(),
    ]);

    const activeWorkers = workers.filter((w) => w.status === 'APPROVED' || w.status === 'ACTIVE').length;
    const pendingApprovals = workers.filter((w) => w.status === 'PENDING').length;
    const activeCases = cases.filter((c) => c.status !== 'COMPLETED').length;
    const highRiskCases = cases.filter((c) => c.highRisk || c.priority === 'HIGH' || c.priority === 'CRITICAL').length;
    const verifiedVisits = visits.filter((v) => v.proofStatus === 'verified').length;
    const suspiciousVisits = visits.filter((v) => v.proofStatus === 'suspicious').length;
    const totalIncentives = visits.reduce((sum, v) => sum + v.incentiveAmount, 0);

    const totalCitizens = citizens.length;
    const totalFamilyMembers = citizens.reduce((sum, c) => sum + c.totalFamilyCount, 0);
    const totalPregnant = citizens.reduce((sum, c) => sum + c.pregnantCount, 0);
    const totalHighRiskMembers = citizens.reduce((sum, c) => sum + c.highRiskCount, 0);
    const totalRequests = requests.length;
    const pendingRequests = requests.filter((r) => r.status === 'REQUESTED').length;
    const assignedRequests = requests.filter((r) => r.status === 'ASSIGNED' || r.status === 'WORKER_CONFIRMED').length;
    const completedRequests = requests.filter((r) => r.status === 'COMPLETED').length;

    const nutritionRiskOpen = nutritionCases.filter((c) => c.nutritionRisk).length;
    const nutritionOverdue = nutritionCases.filter((c) => c.checkupOverdue).length;
    const nutritionReferralsPending = nutritionCases.filter((c) =>
      ['PENDING', 'REFERRED'].includes(c.referralStatus)
    ).length;

    return {
      totalWorkers: activeWorkers,
      activeWorkers,
      pendingApprovals,
      activeCases,
      highRiskCases,
      totalVisitsRecorded: visits.length,
      verifiedVisits,
      suspiciousVisits,
      totalIncentives,
      gpsVerificationRate: visits.length > 0 ? Math.round((verifiedVisits / visits.length) * 100) : 100,
      // Citizen Platform Metrics
      totalCitizens,
      totalFamilyMembers,
      totalPregnant,
      totalHighRiskMembers,
      totalRequests,
      pendingRequests,
      assignedRequests,
      completedRequests,
      // Newborn / nutrition monitoring
      nutritionRiskOpen,
      nutritionOverdue,
      nutritionReferralsPending,
      nutritionCasesTotal: nutritionCases.length,
    };
  } catch {
    return {
      totalWorkers: 0,
      activeWorkers: 0,
      pendingApprovals: 0,
      activeCases: 0,
      highRiskCases: 0,
      totalVisitsRecorded: 0,
      verifiedVisits: 0,
      suspiciousVisits: 0,
      totalIncentives: 0,
      gpsVerificationRate: 100,
      totalCitizens: 0,
      totalFamilyMembers: 0,
      totalPregnant: 0,
      totalHighRiskMembers: 0,
      totalRequests: 0,
      pendingRequests: 0,
      assignedRequests: 0,
      completedRequests: 0,
      nutritionRiskOpen: 0,
      nutritionOverdue: 0,
      nutritionReferralsPending: 0,
      nutritionCasesTotal: 0,
    };
  }
}

export async function getSurveillanceCases(): Promise<SurveillancePoint[]> {
  try {
    const visits = await prisma.visit.findMany({
      include: {
        familyMember: {
          include: { user: true },
        },
        worker: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const points: SurveillancePoint[] = [];

    visits.forEach((v) => {
      // Prioritize real GPS check-in coordinates, or user profile coordinates
      const lat = v.checkInLatitude ?? v.familyMember?.user?.latitude ?? null;
      const lng = v.checkInLongitude ?? v.familyMember?.user?.longitude ?? null;

      // Only plot points that have real GPS coordinates
      if (lat === null || lng === null) {
        return;
      }

      const notes = v.notes || '';
      const s3Match = notes.match(/\[Neon S3 Photo:\s*([^\]]+)\]/);
      const watermarkMatch = notes.match(/\[Live Photo Proof:\s*([^\]]+)\]/);
      const abhaMatch = notes.match(/\[ABDM Verified ID:\s*([^\]]+)\]/);

      // Determine Risk Level & Disease Label from real vitals & symptoms
      let riskLevel: 'CRITICAL' | 'MODERATE' | 'NORMAL' = 'NORMAL';
      let diseaseLabel = 'Routine Household Health Surveillance (Stable)';

      const tempVal = parseFloat(v.temperature || '0');
      const isHighTemp = tempVal >= 100.4;
      const symptomsLower = (v.symptoms || '').toLowerCase();
      const spo2Val = parseFloat(v.spo2 || '100');
      const isLowSpo2 = spo2Val > 0 && spo2Val < 92;
      const bpVal = parseInt(v.bp || '0', 10);
      const isHighBp = bpVal >= 140;

      if (
        v.highRisk ||
        isHighTemp ||
        isLowSpo2 ||
        isHighBp ||
        symptomsLower.includes('dengue') ||
        symptomsLower.includes('malaria') ||
        symptomsLower.includes('severe') ||
        symptomsLower.includes('chest')
      ) {
        riskLevel = 'CRITICAL';
        if (symptomsLower.includes('dengue')) {
          diseaseLabel = 'Suspected Vector-Borne Dengue Infection';
        } else if (symptomsLower.includes('malaria')) {
          diseaseLabel = 'Suspected Malaria / High Febrile Alert';
        } else if (isLowSpo2) {
          diseaseLabel = `Severe Hypoxemia (SpO2 ${v.spo2}%) - Respiratory Alert`;
        } else if (isHighBp) {
          diseaseLabel = `Stage 2 Hypertension Alert (BP ${v.bp} mmHg)`;
        } else if (isHighTemp) {
          diseaseLabel = `Acute Febrile High Fever (${v.temperature}°F)`;
        } else if (v.pregnant) {
          diseaseLabel = 'High-Risk Maternal Pregnancy Case';
        } else {
          diseaseLabel = 'High-Risk Clinical Anomaly';
        }
      } else if (
        v.pregnant ||
        v.vaccinationDue ||
        v.malnutritionRisk ||
        symptomsLower.includes('fever') ||
        symptomsLower.includes('cough') ||
        symptomsLower.includes('cold') ||
        (bpVal >= 130 && bpVal < 140)
      ) {
        riskLevel = 'MODERATE';
        if (v.pregnant) {
          diseaseLabel = 'ANC Maternal Monitoring & Nutrition Due';
        } else if (v.vaccinationDue) {
          diseaseLabel = 'Pediatric Immunization Missed / Due';
        } else if (v.malnutritionRisk) {
          diseaseLabel = 'Moderate Child Malnutrition Screening';
        } else if (symptomsLower.includes('fever') || symptomsLower.includes('cough')) {
          diseaseLabel = `Symptomatic Febrile / Viral (${v.symptoms})`;
        } else if (bpVal >= 130) {
          diseaseLabel = `Pre-Hypertension Monitoring (BP ${v.bp} mmHg)`;
        } else {
          diseaseLabel = 'Targeted Follow-up Due';
        }
      }

      const locality =
        v.familyMember?.user?.village ||
        v.familyMember?.user?.serviceArea ||
        v.familyMember?.user?.address ||
        'Community Ward';

      points.push({
        id: v.id,
        patientName: v.familyMember?.fullName || 'Citizen Patient',
        patientPhone: v.familyMember?.phone || v.familyMember?.user?.phone || undefined,
        age: v.familyMember?.age || 'N/A',
        gender: v.familyMember?.gender || 'N/A',
        locality,
        workerName: v.worker?.fullName || 'ASHA Worker',
        workerId: v.worker?.workerId || 'N/A',
        workerPhone: v.worker?.phone || undefined,
        latitude: lat,
        longitude: lng,
        riskLevel,
        diseaseLabel,
        vitals: {
          bp: v.bp ?? undefined,
          spo2: v.spo2 ?? undefined,
          temperature: v.temperature ?? undefined,
          weight: v.weight ?? undefined,
          pulse: v.pulse ?? undefined,
        },
        pregnant: v.pregnant,
        highRisk: v.highRisk,
        symptoms: v.symptoms || 'None reported',
        date: v.createdAt.toISOString().split('T')[0],
        time: v.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        photoUrl: resolveMediaUrl(s3Match ? s3Match[1] : undefined),
        photoWatermark: watermarkMatch ? watermarkMatch[1] : undefined,
        verifiedAbhaId: abhaMatch ? abhaMatch[1] : (v.familyMember?.healthId || undefined),
        distanceMeters: v.distanceFromHousehold ? Math.round(v.distanceFromHousehold) : undefined,
        diagnosticSuggestion: notes.match(/\[Diagnostic Suggestion:\s*([^\]]+)\]/)?.[1] || undefined,
        clinicalTriage: notes.match(/\[Clinical Triage:\s*([^\]]+)\]/)?.[1] || undefined,
      });
    });

    return points;
  } catch (error) {
    console.error('getSurveillanceCases DB error:', error);
    return [];
  }
}

export async function getWorkerPayments(): Promise<WorkerPaymentData[]> {
  try {
    const payments = await prisma.workerPayment.findMany({
      include: { worker: true },
      orderBy: { createdAt: 'desc' },
    });

    return payments.map((p) => ({
      id: p.id,
      workerId: p.worker.workerId,
      workerName: p.worker.fullName,
      amount: p.amount,
      status: p.status,
      transactionReference: p.transactionReference,
      paidAt: p.paidAt ? p.paidAt.toISOString() : null,
      createdAt: p.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('getWorkerPayments DB error:', error);
    return [];
  }
}
