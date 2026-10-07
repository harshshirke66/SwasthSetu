import { prisma } from './prisma';

export type IncentiveRuleItem = {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  amount: number;
  unit: string;
  isActive: boolean;
  updatedBy: string;
  updatedAt: string;
};

export const DEFAULT_INCENTIVE_RULES: Omit<IncentiveRuleItem, 'id' | 'updatedAt' | 'updatedBy'>[] = [
  {
    code: 'BASE_ROUTINE_VISIT',
    name: 'Routine Household Survey Visit',
    category: 'Core Community Care',
    description: 'Standard door-to-door physical household survey, health awareness & basic vitals check.',
    amount: 50.0,
    unit: 'per verified visit',
    isActive: true,
  },
  {
    code: 'MATERNAL_ANC_VISIT',
    name: 'Maternal ANC / Pregnant Mother Tracking',
    category: 'Maternal & Child Health',
    description: 'High-risk pregnancy screening, IFA/Calcium distribution & institutional delivery counseling.',
    amount: 35.0,
    unit: 'per eligible visit',
    isActive: true,
  },
  {
    code: 'CHILD_IMMUNIZATION',
    name: 'Child Immunization Tracking & UIP',
    category: 'Maternal & Child Health',
    description: 'Identifying overdue infant vaccines and mobilizing for Universal Immunization Programme.',
    amount: 25.0,
    unit: 'per vaccine follow-up',
    isActive: true,
  },
  {
    code: 'CHILD_MALNUTRITION',
    name: 'Child Malnutrition Screening (SAM/MAM)',
    category: 'Child Nutrition',
    description: 'MUAC measurement, severe acute malnutrition triage & Anganwadi referral.',
    amount: 20.0,
    unit: 'per screened child',
    isActive: true,
  },
  {
    code: 'HIGH_RISK_CLINICAL',
    name: 'High-Risk Clinical / Fever Triage',
    category: 'Clinical Triage',
    description: 'Low SpO2 (<92%), high fever (>101°F), or critical vital anomalies needing MO tele-triage.',
    amount: 30.0,
    unit: 'per flagged case',
    isActive: true,
  },
  {
    code: 'OUTBREAK_SURVEILLANCE',
    name: 'Outbreak Vector Surveillance (Dengue/Malaria)',
    category: 'Epidemic Surveillance',
    description: 'Reporting dengue, malaria, or infectious clusters to District Epidemiologist.',
    amount: 40.0,
    unit: 'per disease report',
    isActive: true,
  },
  {
    code: 'ELDERLY_NCD_CARE',
    name: 'Elderly / NCD Screening (BP & Sugar)',
    category: 'Chronic Care',
    description: 'Hypertension, diabetes tracking & medication adherence for senior citizens (60+).',
    amount: 25.0,
    unit: 'per screened citizen',
    isActive: true,
  },
  {
    code: 'ABHA_VERIFICATION_BONUS',
    name: 'ABDM ABHA Digital Verification Bonus',
    category: 'Digital Health',
    description: 'Instant ABHA identity verification with zero manual bypass.',
    amount: 15.0,
    unit: 'per linked ABHA',
    isActive: true,
  },
];

/**
 * Fetch all incentive rules dynamically from Neon DB
 */
export async function getIncentiveRules(): Promise<IncentiveRuleItem[]> {
  try {
    const rows = await prisma.$queryRawUnsafe<any[]>(
      'SELECT id, code, name, category, description, amount, unit, "isActive", "updatedBy", "updatedAt"::text as "updatedAt" FROM incentive_rules ORDER BY amount DESC'
    );

    if (rows && rows.length > 0) {
      return rows.map((r) => ({
        id: String(r.id),
        code: String(r.code),
        name: String(r.name),
        category: String(r.category),
        description: String(r.description),
        amount: Number(r.amount),
        unit: String(r.unit || 'per visit'),
        isActive: Boolean(r.isActive),
        updatedBy: String(r.updatedBy || 'Medical Officer Admin'),
        updatedAt: String(r.updatedAt),
      }));
    }
  } catch (error) {
    console.warn('Error fetching incentive_rules from DB, using defaults:', error);
  }

  // Fallback if table not populated
  return DEFAULT_INCENTIVE_RULES.map((r, idx) => ({
    ...r,
    id: `rule-${idx}`,
    updatedBy: 'National Health Mission Standard',
    updatedAt: new Date().toISOString(),
  }));
}

/**
 * Update pricing and active status for a specific incentive rule
 */
export async function updateIncentiveRule(
  code: string,
  amount: number,
  isActive = true,
  updatedBy = 'Medical Officer Admin'
): Promise<boolean> {
  try {
    await prisma.$executeRawUnsafe(
      `UPDATE incentive_rules
       SET amount = ${Number(amount)},
           "isActive" = ${Boolean(isActive)},
           "updatedBy" = '${updatedBy.replace(/'/g, "''")}',
           "updatedAt" = NOW()
       WHERE code = '${code.replace(/'/g, "''")}'`
    );
    return true;
  } catch (error) {
    console.error(`Failed to update incentive rule ${code}:`, error);
    return false;
  }
}

/**
 * Reset all rules to official government defaults
 */
export async function resetIncentiveRulesToDefault(): Promise<boolean> {
  try {
    for (const rule of DEFAULT_INCENTIVE_RULES) {
      await prisma.$executeRawUnsafe(
        `UPDATE incentive_rules
         SET amount = ${rule.amount},
             "isActive" = true,
             "updatedBy" = 'Government NHM Reset',
             "updatedAt" = NOW()
         WHERE code = '${rule.code}'`
      );
    }
    return true;
  } catch (error) {
    console.error('Failed to reset incentive rules:', error);
    return false;
  }
}

/**
 * Calculate dynamic visit incentive breakdown based on real-time rules
 */
export function calculateVisitBreakdown(
  rules: IncentiveRuleItem[],
  conditions: {
    pregnant?: boolean;
    highRisk?: boolean;
    vaccinationDue?: boolean;
    malnutritionRisk?: boolean;
    verifiedAbha?: boolean;
  }
): { totalAmount: number; breakdown: { code: string; label: string; amount: number }[] } {
  const breakdown: { code: string; label: string; amount: number }[] = [];
  const ruleMap = new Map(rules.filter((r) => r.isActive).map((r) => [r.code, r]));

  // 1. Base Routine Visit
  const baseRule = ruleMap.get('BASE_ROUTINE_VISIT');
  if (baseRule) {
    breakdown.push({
      code: 'BASE_ROUTINE_VISIT',
      label: 'Base Household Visit',
      amount: baseRule.amount,
    });
  } else {
    breakdown.push({
      code: 'BASE_ROUTINE_VISIT',
      label: 'Base Household Visit',
      amount: 50.0,
    });
  }

  // 2. Maternal ANC
  if (conditions.pregnant) {
    const ancRule = ruleMap.get('MATERNAL_ANC_VISIT');
    if (ancRule) {
      breakdown.push({
        code: 'MATERNAL_ANC_VISIT',
        label: 'Maternal ANC Care',
        amount: ancRule.amount,
      });
    }
  }

  // 3. Child Immunization
  if (conditions.vaccinationDue) {
    const vaxRule = ruleMap.get('CHILD_IMMUNIZATION');
    if (vaxRule) {
      breakdown.push({
        code: 'CHILD_IMMUNIZATION',
        label: 'Vaccine Follow-Up',
        amount: vaxRule.amount,
      });
    }
  }

  // 4. Child Malnutrition
  if (conditions.malnutritionRisk) {
    const malRule = ruleMap.get('CHILD_MALNUTRITION');
    if (malRule) {
      breakdown.push({
        code: 'CHILD_MALNUTRITION',
        label: 'Child SAM/MAM Triage',
        amount: malRule.amount,
      });
    }
  }

  // 5. High-Risk Clinical Case
  if (conditions.highRisk) {
    const riskRule = ruleMap.get('HIGH_RISK_CLINICAL');
    if (riskRule) {
      breakdown.push({
        code: 'HIGH_RISK_CLINICAL',
        label: 'High-Risk Tele-Triage',
        amount: riskRule.amount,
      });
    }
  }

  // 6. ABHA Verification Bonus
  if (conditions.verifiedAbha) {
    const abhaRule = ruleMap.get('ABHA_VERIFICATION_BONUS');
    if (abhaRule) {
      breakdown.push({
        code: 'ABHA_VERIFICATION_BONUS',
        label: 'ABDM ABHA Verification',
        amount: abhaRule.amount,
      });
    }
  }

  const totalAmount = breakdown.reduce((sum, item) => sum + item.amount, 0);
  return { totalAmount, breakdown };
}
