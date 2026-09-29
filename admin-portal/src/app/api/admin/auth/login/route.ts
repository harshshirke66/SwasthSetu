import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { email, password, rememberMe } = body;

    const normalizedEmail = (email || '').trim().toLowerCase();
    const providedPassword = (password || '').trim();

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@swasthyasetu.gov.in').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    // Allow official email OR simple username 'admin'
    const isEmailMatch =
      normalizedEmail === adminEmail ||
      normalizedEmail === 'admin' ||
      normalizedEmail === 'admin@swasthyasetu.in' ||
      normalizedEmail === 'cmo@swasthyasetu.gov.in';

    const isPasswordMatch = providedPassword === adminPassword;

    if (!isEmailMatch || !isPasswordMatch) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid official credentials. Please check your Official ID and Security Password.',
        },
        { status: 401 }
      );
    }

    const sessionPayload = {
      id: 'adm_001',
      name: 'Administrator',
      role: 'System Admin',
      designation: 'Central Healthcare Administrator',
      email: normalizedEmail.includes('@') ? normalizedEmail : 'admin@swasthyasetu.gov.in',
      department: 'National Health Operations',
      clearanceLevel: 'LEVEL-4 SECURE',
      issuedAt: Date.now(),
    };

    const sessionToken = Buffer.from(JSON.stringify(sessionPayload)).toString('base64');
    const maxAge = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 24; // 7 days or 24 hours

    const response = NextResponse.json({
      success: true,
      message: 'Access granted to National Health Command Center',
      user: sessionPayload,
    });

    response.cookies.set({
      name: 'swasthya_admin_session',
      value: sessionToken,
      path: '/',
      httpOnly: false, // accessible to client and middleware
      sameSite: 'lax',
      maxAge,
    });

    return response;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Authentication processing failure' },
      { status: 500 }
    );
  }
}
