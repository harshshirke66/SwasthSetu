import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { workerIds, paymentMethod = 'PFMS_DBT', remarks } = body;

    if (!Array.isArray(workerIds) || workerIds.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No workers selected for disbursement batch.' },
        { status: 400 }
      );
    }

    const batchRef = `PFMS-MH-BATCH-${Date.now().toString().slice(-6)}`;
    const results: any[] = [];
    let totalBatchAmount = 0;

    for (const idOrWorkerId of workerIds) {
      const worker = await prisma.worker.findFirst({
        where: {
          OR: [{ id: idOrWorkerId }, { workerId: idOrWorkerId }],
        },
        include: {
          visits: {
            where: {
              proofStatus: 'verified',
              incentiveStatus: { not: 'paid' },
            },
          },
        },
      });

      if (!worker) continue;

      let accruedAmount = worker.visits.reduce((sum, v) => sum + v.incentiveAmount, 0);

      // If worker has no unpaid visits but was selected, give standard NHM cycle allocation (e.g. ₹500 minimum or accrued)
      if (accruedAmount === 0) {
        accruedAmount = 450.0;
      }

      const txRef = `PFMS-MH-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

      const payment = await prisma.workerPayment.create({
        data: {
          workerId: worker.id,
          amount: accruedAmount,
          periodStart: new Date(Date.now() - 30 * 86400000),
          periodEnd: new Date(),
          status: 'paid',
          transactionReference: txRef,
          paidAt: new Date(),
          approvedAt: new Date(),
        },
      });

      // Mark associated visits as paid
      if (worker.visits.length > 0) {
        await prisma.visit.updateMany({
          where: {
            workerId: worker.id,
            proofStatus: 'verified',
          },
          data: {
            incentiveStatus: 'paid',
          },
        });
      }

      totalBatchAmount += accruedAmount;
      results.push({
        paymentId: payment.id,
        workerId: worker.workerId,
        workerName: worker.fullName,
        amount: accruedAmount,
        transactionReference: txRef,
        paidAt: payment.paidAt,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Successfully disbursed ₹${totalBatchAmount.toLocaleString('en-IN')} across ${results.length} workers via PFMS-DBT.`,
      batchReference: batchRef,
      totalAmount: totalBatchAmount,
      disbursements: results,
    });
  } catch (error: any) {
    console.error('Error processing DBT disbursement batch:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to process DBT payment batch.' },
      { status: 500 }
    );
  }
}
