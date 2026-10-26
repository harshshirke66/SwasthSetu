import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  buildReferralPacketText,
  buildUipSchedule,
  isCheckupOverdue,
} from '@/lib/child-nutrition';

export const dynamic = 'force-dynamic';

/**
 * GET /api/user/child-health-card?memberId=&userId=
 * Growth / nutrition records for a family member (uses universal ABHA separately).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const memberId = searchParams.get('memberId');
    const userId = searchParams.get('userId');

    if (!memberId || !userId) {
      return NextResponse.json(
        { success: false, error: 'memberId and userId are required.' },
        { status: 400 }
      );
    }

    // Keep include minimal so older DBs / missing relations don't 500 the whole page
    const member = await prisma.familyMember.findFirst({
      where: { id: memberId, userId },
      include: {
        user: true,
        visits: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            worker: {
              select: { fullName: true, workerId: true },
            },
          },
        },
        appointments: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    });

    if (!member) {
      return NextResponse.json(
        { success: false, error: 'Family member not found.' },
        { status: 404 }
      );
    }

    let vaccinations: any[] = [];
    try {
      vaccinations = await prisma.vaccinationRecord.findMany({
        where: { familyMemberId: memberId },
        include: { vaccine: true },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
    } catch {
      vaccinations = [];
    }

    const growthHistory = (member.visits || [])
      .filter((v) => v.weight || (v as any).lengthCm)
      .map((v) => ({
        id: v.id,
        date: v.createdAt.toISOString(),
        weightKg: v.weight,
        lengthCm: (v as any).lengthCm || null,
        muacCm: (v as any).muacCm || null,
        feedingHistory: (v as any).feedingHistory || null,
        malnutritionRisk: v.malnutritionRisk,
        workerName: v.worker?.fullName || null,
        workerId: v.worker?.workerId || null,
      }));

    const latestMuac =
      (member.visits || []).find((v) => (v as any).muacCm)?.muacCm || null;

    let uipSchedule: ReturnType<typeof buildUipSchedule> = [];
    try {
      const vaccines = await prisma.vaccine.findMany({
        where: { category: 'GOVERNMENT' },
        orderBy: { createdAt: 'asc' },
      });
      const givenIds = vaccinations.map((r) => r.vaccineId);
      const givenNames = vaccinations
        .map((r) => r.vaccine?.name?.toLowerCase())
        .filter(Boolean) as string[];
      uipSchedule = buildUipSchedule({
        dateOfBirth: (member as any).dateOfBirth,
        catalog: vaccines.map((v) => ({
          id: v.id,
          name: v.name,
          recommendedAge: v.recommendedAge,
          targetDisease: v.targetDisease,
          isGovernment: true,
        })),
        givenVaccineIds: [...givenIds, ...givenNames],
      });
    } catch (err) {
      console.warn('UIP schedule load notice:', err);
    }

    const mAny = member as any;
    const upcomingCheckups = (member.appointments || [])
      .filter((a) => ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'].includes(a.status))
      .sort((a, b) => String(a.preferredDate || '').localeCompare(String(b.preferredDate || '')))
      .map((a) => ({
        id: a.id,
        status: a.status,
        preferredDate: a.preferredDate,
        preferredStartTime: a.preferredStartTime,
        preferredEndTime: a.preferredEndTime,
        requestedServices: a.requestedServices,
        priority: a.priority,
      }));

    // Surface nextCheckupDue even when appointment row is missing (older visits)
    if (upcomingCheckups.length === 0 && mAny.nextCheckupDue) {
      upcomingCheckups.push({
        id: `due-${member.id}`,
        status: 'ASSIGNED',
        preferredDate: mAny.nextCheckupDue,
        preferredStartTime: '10:00',
        preferredEndTime: '13:00',
        requestedServices: ['Follow-up Visit'],
        priority: mAny.nutritionRisk ? 'HIGH' : 'NORMAL',
      });
    }

    const audit = {
      nutritionRiskFlaggedAt: mAny.nutritionRiskFlaggedAt?.toISOString?.() || null,
      nutritionRiskFlaggedBy: mAny.nutritionRiskFlaggedBy || null,
      nutritionResolvedAt: mAny.nutritionResolvedAt?.toISOString?.() || null,
      nutritionResolvedBy: mAny.nutritionResolvedBy || null,
      nutritionRiskReasons: mAny.nutritionRiskReasons || null,
    };

    const referralPacket = buildReferralPacketText({
      childName: member.fullName,
      childHealthCardId: mAny.childHealthCardId,
      dateOfBirth: mAny.dateOfBirth,
      age: member.age,
      guardianName: mAny.guardianName,
      guardianPhone: mAny.guardianPhone,
      village: member.user.village,
      lastWeightKg: mAny.lastWeightKg,
      lastLengthCm: mAny.lastLengthCm,
      feedingType: mAny.feedingType,
      nutritionRisk: Boolean(mAny.nutritionRisk),
      riskReasons: audit.nutritionRiskReasons,
      referralStatus: mAny.referralStatus || 'NONE',
      nextCheckupDue: mAny.nextCheckupDue,
      flaggedBy: audit.nutritionRiskFlaggedBy,
      flaggedAt: audit.nutritionRiskFlaggedAt
        ? new Date(audit.nutritionRiskFlaggedAt).toLocaleDateString('en-IN')
        : null,
      muacCm: latestMuac as string | null,
    });

    return NextResponse.json({
      success: true,
      card: {
        type: 'GROWTH_NUTRITION_RECORDS',
        disclaimer:
          'Growth and nutrition records for this family member. Health ID uses the universal ABHA card when a real ABHA is linked.',
        childHealthCardId: mAny.childHealthCardId || null,
        officialAbhaId: member.healthId || null,
        hasOfficialAbha: Boolean(member.healthId?.trim()),
        member: {
          id: member.id,
          fullName: member.fullName,
          age: member.age,
          gender: member.gender,
          relationship: member.relationship,
          dateOfBirth: mAny.dateOfBirth || null,
          memberCategory: mAny.memberCategory || 'GENERAL',
          birthWeight: mAny.birthWeight || null,
          feedingType: mAny.feedingType || null,
          nutritionRisk: Boolean(mAny.nutritionRisk),
          nextCheckupDue: mAny.nextCheckupDue || null,
          checkupOverdue: isCheckupOverdue(mAny.nextCheckupDue),
          referralStatus: mAny.referralStatus || 'NONE',
          lastLengthCm: mAny.lastLengthCm || null,
          lastWeightKg: mAny.lastWeightKg || null,
          guardianName: mAny.guardianName || null,
          guardianPhone: mAny.guardianPhone || null,
        },
        household: {
          id: member.user.id,
          fullName: member.user.fullName,
          phone: member.user.phone,
          address: member.user.address,
          village: member.user.village,
          serviceArea: member.user.serviceArea,
        },
        audit,
        uipSchedule,
        referralPacket,
        growthHistory,
        visitHistory: (member.visits || []).map((v) => ({
          id: v.id,
          date: v.createdAt.toISOString(),
          weight: v.weight,
          lengthCm: (v as any).lengthCm || null,
          muacCm: (v as any).muacCm || null,
          malnutritionRisk: v.malnutritionRisk,
          referralNeeded: Boolean((v as any).referralNeeded),
          followUpDueDate: (v as any).followUpDueDate || null,
          notes: (v as any).nutritionNotes || v.notes,
          workerName: v.worker?.fullName,
        })),
        upcomingCheckups,
        vaccinations,
      },
    });
  } catch (error: any) {
    console.error('Child health card error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to load growth records.' },
      { status: 500 }
    );
  }
}

/**
 * PATCH — mark referral resolved / referred (audit trail).
 */
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { memberId, userId, action, actorName } = body;

    if (!memberId || !userId || !action) {
      return NextResponse.json(
        { success: false, error: 'memberId, userId and action are required.' },
        { status: 400 }
      );
    }

    const member = await prisma.familyMember.findFirst({
      where: { id: memberId, userId },
    });
    if (!member) {
      return NextResponse.json({ success: false, error: 'Member not found.' }, { status: 404 });
    }

    const actor = String(actorName || 'Parent / Admin').slice(0, 120);

    if (action === 'mark_referred') {
      const updated = await prisma.familyMember.update({
        where: { id: memberId },
        data: {
          referralStatus: 'REFERRED',
          nutritionRisk: true,
          nutritionRiskFlaggedAt: (member as any).nutritionRiskFlaggedAt || new Date(),
          nutritionRiskFlaggedBy: (member as any).nutritionRiskFlaggedBy || actor,
        } as any,
      });
      return NextResponse.json({ success: true, member: updated });
    }

    if (action === 'resolve') {
      const updated = await prisma.familyMember.update({
        where: { id: memberId },
        data: {
          referralStatus: 'RESOLVED',
          nutritionRisk: false,
          nutritionResolvedAt: new Date(),
          nutritionResolvedBy: actor,
        } as any,
      });
      return NextResponse.json({ success: true, member: updated });
    }

    return NextResponse.json({ success: false, error: 'Unknown action.' }, { status: 400 });
  } catch (error: any) {
    console.error('Child health card PATCH error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Update failed.' },
      { status: 500 }
    );
  }
}
