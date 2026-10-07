import { NextResponse } from 'next/server';
import {
  getIncentiveRules,
  updateIncentiveRule,
  resetIncentiveRulesToDefault,
} from '@/lib/incentive-rules';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const rules = await getIncentiveRules();
    return NextResponse.json({ success: true, rules });
  } catch (error: any) {
    console.error('Error in GET /api/admin/incentive-rules:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch incentive rules' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, code, amount, isActive, updatedBy } = body;

    if (action === 'RESET_DEFAULT') {
      await resetIncentiveRulesToDefault();
      const updatedRules = await getIncentiveRules();
      return NextResponse.json({
        success: true,
        message: 'Incentive rules reset to official government NHM standards.',
        rules: updatedRules,
      });
    }

    if (!code || typeof amount !== 'number') {
      return NextResponse.json(
        { success: false, error: 'Rule code and numeric amount are required.' },
        { status: 400 }
      );
    }

    const ok = await updateIncentiveRule(
      code,
      amount,
      isActive !== undefined ? isActive : true,
      updatedBy || 'Medical Officer Admin'
    );

    if (!ok) {
      return NextResponse.json(
        { success: false, error: 'Failed to update incentive rule in database.' },
        { status: 500 }
      );
    }

    // Optionally update pending visits to reflect newly adjusted rates
    try {
      const activeRules = await getIncentiveRules();
      const ruleMap = new Map(activeRules.map((r) => [r.code, r.amount]));

      const baseRate = ruleMap.get('BASE_ROUTINE_VISIT') ?? 50.0;
      const ancRate = ruleMap.get('MATERNAL_ANC_VISIT') ?? 35.0;
      const vaxRate = ruleMap.get('CHILD_IMMUNIZATION') ?? 25.0;
      const malRate = ruleMap.get('CHILD_MALNUTRITION') ?? 20.0;
      const riskRate = ruleMap.get('HIGH_RISK_CLINICAL') ?? 30.0;

      const pendingVisits = await prisma.visit.findMany({
        where: { incentiveStatus: { in: ['pending', 'eligible'] } },
      });

      for (const v of pendingVisits) {
        let newAmt = baseRate;
        if (v.pregnant) newAmt += ancRate;
        if (v.vaccinationDue) newAmt += vaxRate;
        if (v.malnutritionRisk) newAmt += malRate;
        if (v.highRisk) newAmt += riskRate;

        await prisma.visit.update({
          where: { id: v.id },
          data: { incentiveAmount: newAmt },
        });
      }
    } catch (recalcErr) {
      console.warn('Recalculation notice for pending visits:', recalcErr);
    }

    const updatedRules = await getIncentiveRules();
    return NextResponse.json({
      success: true,
      message: `Incentive rule ${code} updated to ₹${amount.toFixed(2)} successfully!`,
      rules: updatedRules,
    });
  } catch (error: any) {
    console.error('Error in POST /api/admin/incentive-rules:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update incentive rule' },
      { status: 500 }
    );
  }
}
