import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST() {
  try {
    // Delete in reverse relational order
    await prisma.visit.deleteMany({});
    await prisma.appointmentRequest.deleteMany({});
    await prisma.familyMember.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.workerPayment.deleteMany({});
    await prisma.worker.deleteMany({});

    return NextResponse.json({
      success: true,
      message: 'All database records have been purged. Database is clean.',
    });
  } catch (error: any) {
    console.error('Purge error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to purge database.' },
      { status: 500 }
    );
  }
}
