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
 * POST /api/user/push-token
 * Body: { userId: string, token: string }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
    const token = typeof body.token === 'string' ? body.token.trim() : '';

    if (!userId || !token) {
      return NextResponse.json(
        { success: false, error: 'userId and token are required.' },
        { status: 400 }
      );
    }

    if (!isExpoPushToken(token)) {
      return NextResponse.json(
        { success: false, error: 'Invalid Expo push token format.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: userId },
      data: { expoPushToken: token },
    });

    console.log(`[Push] Registered user token for ${userId}`);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Push] user push-token error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save push token.' },
      { status: 500 }
    );
  }
}
