import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function isExpoPushToken(token: string): boolean {
  return (
    typeof token === 'string' &&
    (token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken['))
  );
}

/**
 * POST /api/mobile/push-token
 * Body: { workerId: string, token: string }
 * workerId may be DB cuid or official code (SS-W-xxxx)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const workerId = typeof body.workerId === 'string' ? body.workerId.trim() : '';
    const token = typeof body.token === 'string' ? body.token.trim() : '';

    if (!workerId || !token) {
      return NextResponse.json(
        { success: false, error: 'workerId and token are required.' },
        { status: 400 }
      );
    }

    if (!isExpoPushToken(token)) {
      return NextResponse.json(
        { success: false, error: 'Invalid Expo push token format.' },
        { status: 400 }
      );
    }

    const worker = await prisma.worker.findFirst({
      where: {
        OR: [{ id: workerId }, { workerId }],
      },
    });

    if (!worker) {
      return NextResponse.json({ success: false, error: 'Worker not found.' }, { status: 404 });
    }

    await prisma.worker.update({
      where: { id: worker.id },
      data: { expoPushToken: token },
    });

    console.log(`[Push] Registered worker token for ${worker.workerId}`);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Push] mobile push-token error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save push token.' },
      { status: 500 }
    );
  }
}
