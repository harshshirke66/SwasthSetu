import { NextResponse } from 'next/server';
import { updateAppointmentStatus } from '@/lib/data-service';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, workerId } = body;

    if (!id || !status) {
      return NextResponse.json(
        { success: false, error: 'Appointment ID and status are required.' },
        { status: 400 }
      );
    }

    const success = await updateAppointmentStatus(id, status, workerId);
    if (!success) {
      return NextResponse.json(
        { success: false, error: 'Failed to update appointment in database.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('API /api/admin/appointments/[id]/status error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Internal server error.' },
      { status: 500 }
    );
  }
}
