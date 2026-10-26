/**
 * Helpers for newborn / child nutrition monitoring.
 * Digital child health cards use SS-CH-* IDs — never invent official ABHA numbers.
 */

export type MemberCategory = 'GENERAL' | 'NEWBORN' | 'INFANT' | 'CHILD';

export function generateChildHealthCardId(): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  return `SS-CH-${n}`;
}

/** Age in completed months from YYYY-MM-DD DOB (best-effort). */
export function ageInMonthsFromDob(dateOfBirth?: string | null): number | null {
  if (!dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;
  const dob = new Date(dateOfBirth + 'T00:00:00');
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let months = (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());
  if (now.getDate() < dob.getDate()) months -= 1;
  return Math.max(0, months);
}

export function deriveMemberCategory(dateOfBirth?: string | null, ageYears?: string | number | null): MemberCategory {
  const months = ageInMonthsFromDob(dateOfBirth);
  if (months != null) {
    if (months < 1) return 'NEWBORN';
    if (months < 12) return 'INFANT';
    if (months < 60) return 'CHILD';
    return 'GENERAL';
  }
  const yrs = Number(ageYears);
  if (!Number.isFinite(yrs)) return 'GENERAL';
  if (yrs < 1) return 'NEWBORN';
  if (yrs < 2) return 'INFANT';
  if (yrs < 5) return 'CHILD';
  return 'GENERAL';
}

export function ageLabelFromDob(dateOfBirth?: string | null, fallbackAge?: string): string {
  const months = ageInMonthsFromDob(dateOfBirth);
  if (months == null) return fallbackAge || '';
  if (months < 1) return '0 mo (newborn)';
  if (months < 24) return `${months} mo`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem ? `${years}y ${rem}mo` : `${years}y`;
}

/** Simple MUAC / weight flags — CDSS-style nutrition risk (not a clinical diagnosis). */
export function assessNutritionRisk(input: {
  ageMonths?: number | null;
  weightKg?: number | null;
  muacCm?: number | null;
  feedingType?: string | null;
  explicitFlag?: boolean;
}): { nutritionRisk: boolean; reasons: string[] } {
  const reasons: string[] = [];
  // Only when worker toggled Malnutrition / Growth Risk — never from Referral alone
  if (input.explicitFlag) reasons.push('Worker toggled Malnutrition / Growth Risk');

  if (input.muacCm != null && Number.isFinite(input.muacCm)) {
    // WHO MUAC cut-offs roughly: <11.5 severe, <12.5 moderate for 6–59 months
    if (input.muacCm < 11.5) reasons.push('MUAC < 11.5 cm (severe wasting threshold)');
    else if (input.muacCm < 12.5) reasons.push('MUAC < 12.5 cm (moderate wasting threshold)');
  }

  if (
    input.ageMonths != null &&
    input.ageMonths < 6 &&
    input.feedingType &&
    !['exclusive_breastfeeding', 'EXCLUSIVE_BREASTFEEDING'].includes(input.feedingType)
  ) {
    reasons.push('Under 6 months without exclusive breastfeeding');
  }

  if (input.weightKg != null && input.ageMonths != null && input.ageMonths <= 1 && input.weightKg < 2.5) {
    reasons.push('Low birth / early weight (< 2.5 kg)');
  }

  return { nutritionRisk: reasons.length > 0, reasons };
}

/** First / next check-up suggestion: +14 days for newborn, else +30 days. */
export function suggestNextCheckupDue(dateOfBirth?: string | null, fromDate = new Date()): string {
  const months = ageInMonthsFromDob(dateOfBirth);
  const days = months != null && months < 2 ? 14 : 30;
  const d = new Date(fromDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isCheckupOverdue(nextCheckupDue?: string | null): boolean {
  if (!nextCheckupDue) return false;
  return nextCheckupDue < new Date().toISOString().slice(0, 10);
}

/** Rough month threshold from vaccine recommendedAge strings (UIP catalog). */
export function parseRecommendedAgeMonths(recommendedAge?: string | null): number | null {
  if (!recommendedAge) return null;
  const s = recommendedAge.toLowerCase();
  if (s.includes('birth') || s.includes('at birth') || s.includes('0 day')) return 0;
  const week = s.match(/(\d+)\s*week/);
  if (week) return Math.max(0, Math.floor(Number(week[1]) / 4));
  const month = s.match(/(\d+)\s*month/);
  if (month) return Number(month[1]);
  const year = s.match(/(\d+)\s*year/);
  if (year) return Number(year[1]) * 12;
  if (s.includes('6 week')) return 1;
  if (s.includes('10 week')) return 2;
  if (s.includes('14 week')) return 3;
  if (s.includes('9 month')) return 9;
  if (s.includes('16 month') || s.includes('18 month')) return 16;
  return null;
}

export type UipDueItem = {
  id: string;
  name: string;
  recommendedAge: string;
  targetDisease: string;
  status: 'DUE' | 'UPCOMING' | 'GIVEN' | 'OVERDUE';
  dueMonth: number | null;
};

/** Map government UIP catalog + given records to due status for a child DOB. */
export function buildUipSchedule(input: {
  dateOfBirth?: string | null;
  catalog: Array<{
    id: string;
    name: string;
    recommendedAge: string;
    targetDisease: string;
    isGovernment?: boolean;
  }>;
  givenVaccineIds?: string[];
}): UipDueItem[] {
  const ageMonths = ageInMonthsFromDob(input.dateOfBirth) ?? 0;
  const given = new Set((input.givenVaccineIds || []).map(String));

  return input.catalog
    .filter((v) => v.isGovernment !== false)
    .map((v) => {
      const dueMonth = parseRecommendedAgeMonths(v.recommendedAge);
      let status: UipDueItem['status'] = 'UPCOMING';
      if (given.has(v.id) || given.has(v.name.toLowerCase())) {
        status = 'GIVEN';
      } else if (dueMonth != null) {
        if (ageMonths >= dueMonth + 2) status = 'OVERDUE';
        else if (ageMonths >= dueMonth) status = 'DUE';
        else status = 'UPCOMING';
      }
      return {
        id: v.id,
        name: v.name,
        recommendedAge: v.recommendedAge,
        targetDisease: v.targetDisease,
        status,
        dueMonth,
      };
    })
    .sort((a, b) => (a.dueMonth ?? 999) - (b.dueMonth ?? 999));
}

export function buildReferralPacketText(input: {
  childName: string;
  childHealthCardId?: string | null;
  dateOfBirth?: string | null;
  age?: string;
  guardianName?: string | null;
  guardianPhone?: string | null;
  village?: string;
  lastWeightKg?: string | null;
  lastLengthCm?: string | null;
  feedingType?: string | null;
  nutritionRisk?: boolean;
  riskReasons?: string | null;
  referralStatus?: string;
  nextCheckupDue?: string | null;
  flaggedBy?: string | null;
  flaggedAt?: string | null;
  muacCm?: string | null;
}): string {
  const lines = [
    'SWASTHSETU — PHC REFERRAL SUMMARY',
    '(Not an official ABHA / ABDM document)',
    '',
    `Child: ${input.childName}`,
    `Card: ${input.childHealthCardId || '—'}`,
    `DOB / Age: ${input.dateOfBirth || '—'} / ${input.age || '—'}`,
    `Guardian: ${input.guardianName || '—'} · ${input.guardianPhone || '—'}`,
    `Village: ${input.village || '—'}`,
    '',
    'GROWTH / NUTRITION',
    `Weight: ${input.lastWeightKg ? `${input.lastWeightKg} kg` : '—'}`,
    `Length: ${input.lastLengthCm ? `${input.lastLengthCm} cm` : '—'}`,
    `MUAC: ${input.muacCm || '—'}`,
    `Feeding: ${input.feedingType?.replace(/_/g, ' ') || '—'}`,
    `Nutrition risk: ${input.nutritionRisk ? 'YES' : 'No'}`,
    input.riskReasons ? `Reasons: ${input.riskReasons}` : null,
    `Referral status: ${input.referralStatus || 'NONE'}`,
    `Next check-up: ${input.nextCheckupDue || '—'}`,
    input.flaggedBy
      ? `Flagged by: ${input.flaggedBy}${input.flaggedAt ? ` on ${input.flaggedAt}` : ''}`
      : null,
    '',
    'Please review at PHC / with Medical Officer.',
  ];
  return lines.filter((l) => l !== null).join('\n');
}
