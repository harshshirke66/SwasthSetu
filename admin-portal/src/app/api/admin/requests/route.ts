import { NextResponse } from 'next/server';
import { getCitizenRequests, getWorkers } from '@/lib/data-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const [requests, workers] = await Promise.all([
      getCitizenRequests(),
      getWorkers(),
    ]);

    return NextResponse.json({
      success: true,
      requests,
      workers,
      count: requests.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('API /api/admin/requests error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch requests' },
      { status: 500 }
    );
  }
}
