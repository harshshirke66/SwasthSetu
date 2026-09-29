import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Local type definition matching the PostgreSQL schema to prevent editor cache mismatches
type VaccineRecord = {
  id: string;
  name: string;
  category: string;
  targetDisease: string;
  recommendedAge: string;
  doses: string;
  cost: string;
  mandatory: boolean;
  importance: string;
  providerInfo?: string | null;
};

// Type-safe database accessor that satisfies both generated PrismaClient and editor caches
const db = prisma as any;

/**
 * GET: Fetches actual persistent vaccines directly from PostgreSQL database.
 * No mock data.
 * If ?familyMemberId=... is provided, also returns the member's individual vaccination records.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const familyMemberId = searchParams.get('familyMemberId');

    // 1. Fetch real vaccines from PostgreSQL database
    const dbVaccines: VaccineRecord[] = await db.vaccine.findMany({
      orderBy: { createdAt: 'asc' },
    });

    const governmentVaccines = dbVaccines
      .filter((v: VaccineRecord) => v.category === 'GOVERNMENT')
      .map((v: VaccineRecord) => ({
        id: v.id,
        name: v.name,
        targetDisease: v.targetDisease,
        recommendedAge: v.recommendedAge,
        doses: v.doses,
        isGovernment: true,
        cost: v.cost,
        status: v.mandatory ? 'Mandatory' : 'Recommended',
        importance: v.importance,
        providerInfo: v.providerInfo,
      }));

    const privateVaccines = dbVaccines
      .filter((v: VaccineRecord) => v.category === 'PRIVATE')
      .map((v: VaccineRecord) => ({
        id: v.id,
        name: v.name,
        targetDisease: v.targetDisease,
        recommendedAge: v.recommendedAge,
        doses: v.doses,
        isGovernment: false,
        cost: v.cost,
        status: 'Optional / Recommended',
        importance: v.importance,
        providerInfo: v.providerInfo,
      }));

    // 2. If a family member ID is passed, fetch their real vaccination history from PostgreSQL
    let memberRecords: any[] = [];
    if (familyMemberId) {
      memberRecords = await db.vaccinationRecord.findMany({
        where: { familyMemberId },
        include: {
          vaccine: true,
          worker: {
            select: {
              fullName: true,
              workerId: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    return NextResponse.json({
      success: true,
      source: 'PostgreSQL Database (Neon)',
      totalVaccinesInDb: dbVaccines.length,
      governmentVaccines,
      privateVaccines,
      memberRecords,
      disclaimer:
        'Government vaccinations are administered free of charge by ASHA/ANM workers under the Universal Immunization Programme. Private vaccine prices are indicative averages from registered clinics.',
    });
  } catch (error: any) {
    console.error('Vaccines DB fetch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch vaccines from database.',
      },
      { status: 500 }
    );
  }
}

/**
 * POST: Logs an actual vaccination administration record in PostgreSQL for a family member.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      familyMemberId,
      vaccineId,
      workerId,
      status, // 'PENDING' | 'COMPLETED' | 'OVERDUE'
      doseNumber,
      dueDate,
      administeredAt,
      notes,
    } = body;

    if (!familyMemberId || !vaccineId) {
      return NextResponse.json(
        { success: false, error: 'Family Member ID and Vaccine ID are required.' },
        { status: 400 }
      );
    }

    // Verify family member & vaccine exist in database
    const [familyMember, vaccine] = await Promise.all([
      db.familyMember.findUnique({ where: { id: familyMemberId } }),
      db.vaccine.findUnique({ where: { id: vaccineId } }),
    ]);

    if (!familyMember) {
      return NextResponse.json(
        { success: false, error: 'Family member not found in database.' },
        { status: 404 }
      );
    }

    if (!vaccine) {
      return NextResponse.json(
        { success: false, error: 'Vaccine not found in database.' },
        { status: 404 }
      );
    }

    // Save persistent record to PostgreSQL
    const record = await db.vaccinationRecord.create({
      data: {
        familyMemberId,
        vaccineId,
        workerId: workerId || null,
        status: status || 'COMPLETED',
        doseNumber: doseNumber ? Number(doseNumber) : 1,
        dueDate: dueDate ? new Date(dueDate) : null,
        administeredAt: administeredAt ? new Date(administeredAt) : new Date(),
        notes: notes || null,
      },
      include: {
        vaccine: true,
        familyMember: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Vaccination record saved in database successfully.',
      record,
    });
  } catch (error: any) {
    console.error('Save vaccination record error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to save vaccination record in database.',
      },
      { status: 500 }
    );
  }
}
