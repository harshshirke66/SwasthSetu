import { NextResponse } from 'next/server';
import { approveWorker, rejectWorker, deleteWorker, resendWorkerCredentials } from '@/lib/data-service';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action } = body; // 'APPROVE', 'REJECT', 'DELETE', or 'RESEND_EMAIL'

    if (action === 'APPROVE') {
      const worker = await approveWorker(id);
      if (!worker) {
        return NextResponse.json({ success: false, error: 'Worker not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        worker,
        emailSent: worker.emailSent,
        emailError: worker.emailError,
        message: worker.emailSent
          ? `Worker approved! Credentials email successfully dispatched to ${worker.email}.`
          : `Worker approved with ID ${worker.workerId}. Email notice: ${worker.emailError || 'Failed to dispatch email.'}`,
      });
    } else if (action === 'RESEND_EMAIL') {
      const result = await resendWorkerCredentials(id);
      return NextResponse.json(result);
    } else if (action === 'REJECT') {
      const worker = await rejectWorker(id);
      return NextResponse.json({ success: true, worker });
    } else if (action === 'DELETE') {
      const success = await deleteWorker(id);
      return NextResponse.json({ success });
    } else {
      return NextResponse.json(
        { success: false, error: 'Invalid action. Must be APPROVE, REJECT, DELETE, or RESEND_EMAIL.' },
        { status: 400 }
      );
    }
  } catch (error: any) {
    console.error('Status update error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update worker status.' },
      { status: 500 }
    );
  }
}
