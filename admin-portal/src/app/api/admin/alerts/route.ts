import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Fetch real pending/requested appointments from Neon DB
    const appointments = await prisma.appointmentRequest.findMany({
      where: {
        status: { in: ['REQUESTED', 'ASSIGNED'] },
      },
      include: {
        user: { select: { fullName: true, phone: true, village: true } },
        familyMember: { select: { fullName: true, relationship: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    // 2. Fetch real unapproved workers from Neon DB
    const pendingWorkers = await prisma.worker.findMany({
      where: {
        status: 'PENDING',
      },
      select: {
        id: true,
        workerId: true,
        fullName: true,
        serviceArea: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    });

    const alerts = [
      ...appointments.map((a) => ({
        id: `appt-${a.id}`,
        type: a.status === 'REQUESTED' ? 'urgent' : 'info',
        title: a.status === 'REQUESTED' ? 'Doorstep Visit Requested' : 'Doorstep Visit Assigned',
        time: formatRelativeTime(a.createdAt),
        desc: `${a.user.fullName} (${a.familyMember.fullName}) • ${a.requestedServices.join(', ') || 'Healthcare Checkup'} • ${a.user.village || 'Registered Area'}`,
      })),
      ...pendingWorkers.map((w) => ({
        id: `worker-${w.id}`,
        type: 'warning',
        title: 'New Worker Registration',
        time: formatRelativeTime(w.createdAt),
        desc: `${w.fullName} (${w.workerId}) applied for ${w.serviceArea} • Awaiting Admin Approval`,
      })),
    ];

    return NextResponse.json({
      success: true,
      count: alerts.length,
      alerts,
    });
  } catch (error: any) {
    console.error('Failed to fetch real alerts:', error);
    return NextResponse.json(
      { success: true, count: 0, alerts: [] },
      { status: 200 }
    );
  }
}

function formatRelativeTime(date: Date): string {
  const diffMs = Date.now() - new Date(date).getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
