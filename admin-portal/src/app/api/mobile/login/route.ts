import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { identifier, password } = body;

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: 'Worker ID/Email and password are required.' },
        { status: 400 }
      );
    }

    const cleanId = String(identifier).trim();
    const cleanPassword = String(password).trim();

    const dbWorker = await prisma.worker.findFirst({
      where: {
        OR: [
          { workerId: cleanId },
          { email: cleanId.toLowerCase() },
          { email: `${cleanId.toLowerCase()}@swasthyasetu.com` },
        ],
      },
    });

    if (!dbWorker) {
      return NextResponse.json(
        { success: false, error: 'Invalid Worker ID or password. No account found.' },
        { status: 401 }
      );
    }

    if (dbWorker.status !== 'APPROVED' && dbWorker.status !== 'ACTIVE') {
      return NextResponse.json(
        {
          success: false,
          error: `Your worker account status is ${dbWorker.status}. Please wait for district admin approval on the Admin Portal.`,
          workerStatus: dbWorker.status,
          workerId: dbWorker.workerId,
          fullName: dbWorker.fullName,
          serviceArea: dbWorker.serviceArea,
        },
        { status: 403 }
      );
    }

    // Verify password
    if (dbWorker.password && dbWorker.password !== cleanPassword) {
      return NextResponse.json(
        { success: false, error: 'Invalid password. Please check your credentials.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      worker: {
        id: dbWorker.id,
        workerId: dbWorker.workerId,
        fullName: dbWorker.fullName,
        email: dbWorker.email,
        phone: dbWorker.phone,
        serviceArea: dbWorker.serviceArea,
        status: dbWorker.status,
      },
      token: `swasthya-token-${dbWorker.id}-${Date.now()}`,
    });
  } catch (error: any) {
    console.error('Login API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error during login.' },
      { status: 500 }
    );
  }
}
