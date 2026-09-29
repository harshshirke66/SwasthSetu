import { NextResponse } from 'next/server';
import { verifySmtpConnection, sendWorkerApprovalEmail } from '@/lib/email-service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const result = await verifySmtpConnection();
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const targetEmail = body.to || process.env.SMTP_USER;

    if (!targetEmail) {
      return NextResponse.json(
        { success: false, error: 'Recipient email address is required.' },
        { status: 400 }
      );
    }

    const result = await sendWorkerApprovalEmail({
      to: targetEmail,
      workerName: body.workerName || 'SwasthyaSetu Test Health Worker',
      workerId: body.workerId || 'SS-W-TEST',
      password: 'worker123_test',
      serviceArea: 'Test Health Ward / Andheri',
      designation: 'Field Testing Unit',
    });

    return NextResponse.json({
      success: result.success,
      targetEmail,
      error: result.error,
      message: result.success
        ? `Test credentials email successfully delivered to ${targetEmail}!`
        : `Email delivery failed: ${result.error}`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
