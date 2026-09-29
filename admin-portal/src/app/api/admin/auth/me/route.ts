import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('swasthya_admin_session');

    if (!sessionCookie || !sessionCookie.value) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    try {
      const decoded = JSON.parse(Buffer.from(sessionCookie.value, 'base64').toString('utf-8'));
      return NextResponse.json({
        authenticated: true,
        user: decoded,
      });
    } catch {
      return NextResponse.json({
        authenticated: true,
        user: {
          name: 'Administrator',
          role: 'System Admin',
          email: 'admin@swasthyasetu.gov.in',
        },
      });
    }
  } catch (error: any) {
    return NextResponse.json(
      { authenticated: false, error: error.message },
      { status: 500 }
    );
  }
}
