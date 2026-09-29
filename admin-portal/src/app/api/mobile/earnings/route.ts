import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get('workerId');

    if (!workerId) {
      return NextResponse.json(
        { success: false, error: 'Worker ID is required.' },
        { status: 400 }
      );
    }

    const worker = await prisma.worker.findFirst({
      where: {
        OR: [{ id: workerId }, { workerId: workerId }],
      },
    });

    if (!worker) {
      return NextResponse.json({
        success: true,
        summary: { verified: 0, pending: 0, verifiedVisits: 0, pendingVisits: 0 },
        visits: [],
        payments: [],
      });
    }

    const visits = await prisma.visit.findMany({
      where: { workerId: worker.id },
      include: { familyMember: true },
      orderBy: { createdAt: 'desc' },
    });

    const payments = await prisma.workerPayment.findMany({
      where: { workerId: worker.id },
      orderBy: { createdAt: 'desc' },
    });

    const verifiedVisits = visits.filter((v) => v.proofStatus === 'verified');
    const pendingVisits = visits.filter((v) => v.proofStatus !== 'verified');

    const verifiedAmount = verifiedVisits.reduce((sum, v) => sum + v.incentiveAmount, 0);
    const pendingAmount = pendingVisits.reduce((sum, v) => sum + v.incentiveAmount, 0);

    return NextResponse.json({
      success: true,
      summary: {
        verified: verifiedAmount,
        pending: pendingAmount,
        verifiedVisits: verifiedVisits.length,
        pendingVisits: pendingVisits.length,
      },
      visits: visits.map((v) => ({
        id: v.id,
        patientName: v.familyMember.fullName,
        date: v.createdAt.toISOString().split('T')[0],
        proofStatus: v.proofStatus,
        distanceMeters: v.distanceFromHousehold,
        incentiveAmount: v.incentiveAmount,
        incentiveStatus: v.incentiveStatus,
      })),
      payments: payments.map((p) => ({
        id: p.id,
        amount: p.amount,
        period_start: p.periodStart.toISOString(),
        period_end: p.periodEnd.toISOString(),
        status: p.status,
        transaction_reference: p.transactionReference,
        approved_at: p.approvedAt?.toISOString() ?? null,
        paid_at: p.paidAt?.toISOString() ?? null,
        created_at: p.createdAt.toISOString(),
      })),
    });
  } catch (error: any) {
    console.error('Error fetching mobile earnings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch earnings.' },
      { status: 500 }
    );
  }
}
