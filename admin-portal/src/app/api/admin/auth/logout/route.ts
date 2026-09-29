import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: 'Session terminated. Logged out successfully.',
  });

  response.cookies.set({
    name: 'swasthya_admin_session',
    value: '',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
