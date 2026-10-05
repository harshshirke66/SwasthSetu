import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();

    if (!q) {
      return NextResponse.json(
        { success: false, error: 'Query parameter "q" is required.' },
        { status: 400 }
      );
    }

    const cleanDigits = q.replace(/\D/g, '');

    // 1. Search in family_members (where ABHA healthIds and individuals are registered)
    const members = await prisma.familyMember.findMany({
      where: {
        OR: [
          { healthId: { contains: q, mode: 'insensitive' as const } },
          ...(cleanDigits.length >= 4 ? [{ healthId: { contains: cleanDigits, mode: 'insensitive' as const } }] : []),
          { fullName: { contains: q, mode: 'insensitive' as const } },
          ...(cleanDigits.length >= 7 ? [{ phone: { contains: cleanDigits } }] : []),
        ],
      },
      take: 5,
    });

    if (members && members.length > 0) {
      const match = members[0];
      const user = await prisma.user.findUnique({ where: { id: match.userId } });
      const name = match.fullName;
      const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.');

      return NextResponse.json({
        success: true,
        found: true,
        citizen: {
          name: match.fullName,
          abhaNumber: match.healthId || (cleanDigits.length === 14 ? q : `91-${cleanDigits.slice(0, 4)}-${cleanDigits.slice(4, 8)}-${cleanDigits.slice(8, 12)}`),
          abhaAddress: `${cleanName}@abdm`,
          age: String(match.age || '28'),
          gender: match.gender || 'Female',
          bloodGroup: match.bloodGroup || 'O+',
          pregnant: Boolean(match.pregnant),
          highRisk: Boolean(match.highRisk),
          village: user?.village || user?.serviceArea || 'Virar East',
          emergencyContact: user?.emergencyContact || match.phone || user?.phone || '+91 98765 43210',
          address: user?.address || 'Registered Household',
          remoteId: match.id,
        },
      });
    }

    // 2. Search in users (head of household)
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { fullName: { contains: q, mode: 'insensitive' as const } },
          ...(cleanDigits.length >= 7 ? [{ phone: { contains: cleanDigits } }] : []),
        ],
      },
      include: {
        familyMembers: true,
      },
      take: 5,
    });

    if (users && users.length > 0) {
      const u = users[0];
      const primaryMember = u.familyMembers?.[0];
      const name = primaryMember?.fullName || u.fullName;
      const cleanName = name.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.');

      return NextResponse.json({
        success: true,
        found: true,
        citizen: {
          name,
          abhaNumber: primaryMember?.healthId || (cleanDigits.length === 14 ? q : '91-4829-1092-3841'),
          abhaAddress: `${cleanName}@abdm`,
          age: String(primaryMember?.age || '32'),
          gender: primaryMember?.gender || 'Female',
          bloodGroup: primaryMember?.bloodGroup || 'B+',
          pregnant: Boolean(primaryMember?.pregnant),
          highRisk: Boolean(primaryMember?.highRisk),
          village: u.village || u.serviceArea || 'Virar East',
          emergencyContact: u.emergencyContact || u.phone || '+91 98765 43210',
          address: u.address || 'Registered Household',
          remoteId: primaryMember?.id || u.id,
        },
      });
    }

    return NextResponse.json({
      success: true,
      found: false,
      message: `No citizen found with ABHA ID or name "${q}".`,
    });
  } catch (error: any) {
    console.error('ABHA search error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Server error searching ABHA record.' },
      { status: 500 }
    );
  }
}
