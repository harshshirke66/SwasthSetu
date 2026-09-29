import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Citizen ID is required.' },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Citizen record deleted.' });
  } catch (error: any) {
    console.error('Delete citizen error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete citizen.' },
      { status: 500 }
    );
  }
}
