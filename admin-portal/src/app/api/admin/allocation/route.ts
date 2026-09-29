import { NextResponse } from 'next/server';
import { allocateWorkerToCase } from '@/lib/data-service';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { caseId, workerId } = body;

    if (!caseId || !workerId) {
      return NextResponse.json(
        { success: false, error: 'Case ID and Worker ID are required.' },
        { status: 400 }
      );
    }

    const success = await allocateWorkerToCase(caseId, workerId);
    if (success) {
      return NextResponse.json({ success: true, message: 'Worker allocated successfully.' });
    } else {
      return NextResponse.json(
        { success: false, error: 'Case or worker not found.' },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error('Allocation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to allocate worker.' },
      { status: 500 }
    );
  }
}
