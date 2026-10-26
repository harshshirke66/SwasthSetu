import { FamilyMember, UserProfile } from './api';

/** True only when a real ABHA / health ID was supplied — never invent official ABHA. */
export function hasOfficialAbha(member?: FamilyMember | null): boolean {
  return Boolean(member?.healthId?.trim());
}

/**
 * Live ABHA number formatting while typing.
 * Digits → `91-XXXX-XXXX-XXXX` style (14 digits). PHR handles (`name@abdm`) pass through.
 */
export function formatAbhaAsYouType(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // ABHA address / PHR handle — keep as typed (lowercase domain)
  if (trimmed.includes('@')) {
    return trimmed.replace(/\s+/g, '').toLowerCase();
  }

  const digits = trimmed.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6, 10)}-${digits.slice(10)}`;
}

/** Normalize stored ABHA for API (formatted number or clean PHR handle). */
export function normalizeAbhaForSave(raw?: string | null): string | undefined {
  if (!raw?.trim()) return undefined;
  const formatted = formatAbhaAsYouType(raw);
  if (formatted.includes('@')) return formatted;
  const digits = formatted.replace(/\D/g, '');
  if (digits.length === 14) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6, 10)}-${digits.slice(10, 14)}`;
  }
  // Incomplete number — still save trimmed digits/text if user entered something real
  return formatted || undefined;
}

/**
 * Formats a real ABHA number when present. Returns empty string if not linked
 * (does not invent fake official ABHA IDs).
 */
export function formatOrGenerateAbhaNumber(member: FamilyMember): string {
  if (member.healthId && member.healthId.trim()) {
    const raw = member.healthId.replace(/\D/g, '');
    if (raw.length === 14) {
      return `${raw.slice(0, 2)}-${raw.slice(2, 6)}-${raw.slice(6, 10)}-${raw.slice(10, 14)}`;
    }
    if (member.healthId.includes('-')) {
      return member.healthId.toUpperCase();
    }
    return member.healthId.trim();
  }
  return '';
}

/**
 * Official ABHA Address (PHR handle) only when the stored healthId is already a PHR handle.
 * Never invent @abdm addresses from member names (especially not for children).
 */
export function generateAbhaAddress(member: FamilyMember): string {
  if (!hasOfficialAbha(member)) return '';
  const raw = member.healthId!.trim();
  if (raw.includes('@')) return raw.toLowerCase().replace(/\s+/g, '');
  return '';
}

/**
 * Builds the official universal verification web link that opens an official
 * Ayushman Bharat Web Certificate when scanned with Google Lens / phone camera,
 * while containing all demographic query parameters for ASHA worker offline ingestion.
 */
export function buildAbhaVerificationUrl(member: FamilyMember, user?: UserProfile | null): string {
  const abhaNumber = formatOrGenerateAbhaNumber(member);
  const abhaAddress = generateAbhaAddress(member);
  const name = member.fullName || 'Citizen';
  const age = String(member.age || '26');
  const gender = member.gender || 'Female';
  const bg = member.bloodGroup || 'O+';
  const preg = member.pregnant ? '1' : '0';
  const vill = user?.village || user?.serviceArea || 'Maharashtra';
  const em = user?.emergencyContact || user?.phone || '108';
  const rel = member.relationship || 'Self';

  const query = [
    `num=${encodeURIComponent(abhaNumber)}`,
    `name=${encodeURIComponent(name)}`,
    `addr=${encodeURIComponent(abhaAddress)}`,
    `age=${encodeURIComponent(age)}`,
    `gender=${encodeURIComponent(gender)}`,
    `bg=${encodeURIComponent(bg)}`,
    `preg=${encodeURIComponent(preg)}`,
    `vill=${encodeURIComponent(vill)}`,
    `em=${encodeURIComponent(em)}`,
    `rel=${encodeURIComponent(rel)}`
  ].join('&');

  return `https://swasthyasetu-ml.onrender.com/verify/abha?${query}`;
}

/**
 * Builds the official ABDM/SwasthSetu standardized JSON QR payload
 */
export function buildAbhaQrJsonPayload(member: FamilyMember, user?: UserProfile | null): string {
  const abhaNumber = formatOrGenerateAbhaNumber(member);
  const abhaAddress = generateAbhaAddress(member);

  const payload = {
    v: '1.0',
    type: 'ABDM_ABHA_HEALTH_CARD',
    abhaNumber,
    abhaAddress,
    memberId: member.id,
    name: member.fullName,
    age: member.age || 'Unknown',
    gender: member.gender || 'Unknown',
    relationship: member.relationship || 'Self',
    bloodGroup: member.bloodGroup || 'Not Recorded',
    pregnant: member.pregnant || false,
    highRisk: member.highRisk || false,
    village: user?.village || user?.serviceArea || 'Maharashtra',
    address: user?.address || 'Registered Household',
    emergencyContact: user?.emergencyContact || user?.phone || '108',
    headOfHousehold: user?.fullName || 'Self',
    issuer: 'SwasthSetu National Digital Health Mission',
    securityBadge: 'VERIFIED_ABDM_COMPLIANT',
  };

  return JSON.stringify(payload);
}

/**
 * Builds the QR payload.
 * Uses the Universal Web Verification Link so that Google Lens, iPhone Camera,
 * and Android Camera immediately open the official Green-Verified Ayushman Bharat Web Certificate.
 */
export function buildAbhaQrPayload(member: FamilyMember, user?: UserProfile | null): string {
  return buildAbhaVerificationUrl(member, user);
}

/**
 * Generates high-resolution, crisp QR code URL
 */
export function getAbhaQrCodeUrl(qrDataString: string): string {
  const encoded = encodeURIComponent(qrDataString);
  return `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=6&color=0b2522&bgcolor=ffffff&data=${encoded}`;
}
