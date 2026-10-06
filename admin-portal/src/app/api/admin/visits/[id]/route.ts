import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { incentiveStatus, proofStatus } = body;

    const data: any = {};
    if (incentiveStatus) data.incentiveStatus = incentiveStatus;
    if (proofStatus) data.proofStatus = proofStatus;

    const updated = await prisma.visit.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      success: true,
      message: 'Visit audit status updated successfully.',
      visit: updated,
    });
  } catch (error: any) {
    console.error('Error updating visit audit status:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update visit.' },
      { status: 500 }
    );
  }
}
