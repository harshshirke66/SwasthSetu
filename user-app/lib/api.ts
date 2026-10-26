import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import {
  scheduleMedicineReminders,
  cancelMedicineReminders,
  triggerInstantNotification,
} from './notifications';

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim()) {
    // Android cannot reach host via 'localhost' or '127.0.0.1'
    if (Platform.OS === 'android' && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
      const hostUri =
        Constants.expoConfig?.hostUri ||
        (Constants as any).manifest?.debuggerHost ||
        (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
      const ip = hostUri ? hostUri.split(':')[0] : null;
      return ip ? `http://${ip}:3000` : 'http://10.0.2.2:3000';
    }
    return envUrl.trim().replace(/\/+$/, '');
  }

  return 'https://swasthsetuportal.vercel.app';
}

export const API_BASE_URL = getApiBaseUrl();

export type UserProfile = {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  address: string;
  village: string;
  serviceArea: string;
  pincode?: string | null;
  emergencyContact?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
};

export type FamilyMember = {
  id: string;
  userId: string;
  fullName: string;
  age: string;
  gender: string;
  relationship: string;
  bloodGroup?: string | null;
  phone?: string | null;
  pregnant: boolean;
  highRisk: boolean;
  healthId?: string | null;
  notes?: string | null;
  dateOfBirth?: string | null;
  memberCategory?: string;
  guardianName?: string | null;
  guardianPhone?: string | null;
  birthWeight?: string | null;
  childHealthCardId?: string | null;
  feedingType?: string | null;
  nutritionRisk?: boolean;
  nextCheckupDue?: string | null;
  referralStatus?: string;
  lastLengthCm?: string | null;
  lastWeightKg?: string | null;
  createdAt: string;
  visits?: any[];
  appointments?: any[];
};

export type AssignedWorkerInfo = {
  id: string;
  workerId: string; // e.g. SS-W-1024
  fullName: string;
  designation: string;
  serviceArea: string;
  experienceYears: number;
  profilePhoto?: string | null;
  phone?: string | null;
  isVerified: boolean;
};

export type AppointmentItem = {
  id: string;
  familyMemberId: string;
  familyMemberName: string;
  familyMemberAge: string;
  relationship: string;
  requestedServices: string[];
  preferredDate?: string | null;
  preferredStartTime?: string | null;
  preferredEndTime?: string | null;
  preferredTimeSlot?: string;
  status: 'REQUESTED' | 'ASSIGNED' | 'WORKER_CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  priority: 'NORMAL' | 'HIGH' | 'CRITICAL';
  serviceArea: string;
  createdAt: string;
  assignedWorker?: AssignedWorkerInfo | null;
  lastVisit?: any | null;
};

export type VaccineItem = {
  id: string;
  name: string;
  targetDisease: string;
  recommendedAge: string;
  doses: string;
  isGovernment: boolean;
  cost: string;
  status: string;
  importance: string;
  providerInfo?: string;
};

// Storage Helpers
export async function getStoredUser(): Promise<UserProfile | null> {
  try {
    const raw = await AsyncStorage.getItem('current_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function storeUserSession(user: UserProfile, token?: string): Promise<void> {
  await AsyncStorage.setItem('current_user', JSON.stringify(user));
  if (token) {
    await AsyncStorage.setItem('user_token', token);
  }
}

export async function clearUserSession(): Promise<void> {
  await AsyncStorage.multiRemove(['current_user', 'user_token']);
}

// API Calls
export async function loginCitizen(
  identifier: string,
  password?: string
): Promise<{ success: boolean; user?: UserProfile; familyMembers?: FamilyMember[]; error?: string }> {
  const baseUrl = getApiBaseUrl();
  console.log('[API] Citizen login to:', `${baseUrl}/api/user/auth/login`);
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(`${baseUrl}/api/user/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();

    if (data.success && data.user) {
      await storeUserSession(data.user, data.token);
    }
    return data;
  } catch (error: any) {
    console.warn('Citizen login error:', error);
    return {
      success: false,
      error: `Unable to reach health platform server (${baseUrl}). Check connection.`,
    };
  }
}

export async function registerCitizen(formData: {
  fullName: string;
  phone: string;
  password?: string;
  email?: string;
  address: string;
  village: string;
  serviceArea?: string;
  pincode?: string;
  emergencyContact?: string;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
  gender?: string;
  age?: string;
  dob?: string;
}): Promise<{ success: boolean; user?: UserProfile; primaryMemberId?: string; error?: string }> {
  const baseUrl = getApiBaseUrl();
  console.log('[API] Citizen registration to:', `${baseUrl}/api/user/auth/register`);
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(`${baseUrl}/api/user/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();

    if (data.success && data.user) {
      await storeUserSession(data.user, data.token);
    }
    return data;
  } catch (error: any) {
    console.error('Citizen registration error:', error);
    return {
      success: false,
      error: `Failed to connect to registration server (${baseUrl}). Please check network connection.`,
    };
  }
}

export async function fetchFamilyMembers(userId: string): Promise<FamilyMember[]> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/family?userId=${encodeURIComponent(userId)}`);
    const data = await response.json();
    if (!data.success || !Array.isArray(data.familyMembers)) return [];

    const members: FamilyMember[] = data.familyMembers;
    return members.filter(
      (m, idx, arr) =>
        arr.findIndex(
          (x) =>
            x.id === m.id ||
            (x.fullName.trim().toLowerCase() === m.fullName.trim().toLowerCase() &&
              x.relationship.trim().toLowerCase() === m.relationship.trim().toLowerCase())
        ) === idx
    );
  } catch (err) {
    console.warn('Error fetching family:', err);
    return [];
  }
}

export async function addFamilyMember(memberData: {
  userId: string;
  fullName: string;
  age?: string;
  gender: string;
  relationship: string;
  bloodGroup?: string;
  phone?: string;
  pregnant?: boolean;
  highRisk?: boolean;
  healthId?: string;
  notes?: string;
  isNewborn?: boolean;
  dateOfBirth?: string;
  guardianName?: string;
  guardianPhone?: string;
  birthWeight?: string;
  feedingType?: string;
  memberCategory?: string;
}): Promise<{ success: boolean; member?: FamilyMember; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/family`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(memberData),
    });
    return await response.json();
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function fetchChildHealthCard(
  memberId: string,
  userId: string
): Promise<{ success: boolean; card?: any; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(
      `${baseUrl}/api/user/child-health-card?memberId=${encodeURIComponent(memberId)}&userId=${encodeURIComponent(userId)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      return {
        success: false,
        error: response.ok
          ? 'Invalid server response.'
          : `Growth records API unavailable (${response.status}).`,
      };
    }
  } catch (err: any) {
    return { success: false, error: err.message || 'Network error loading growth records.' };
  }
}

/** Build growth/nutrition view from already-fetched family member (offline / API fallback). */
export function buildLocalGrowthCard(
  member: FamilyMember,
  user: UserProfile
): any {
  const visits = Array.isArray(member.visits) ? member.visits : [];
  const appointments = Array.isArray(member.appointments) ? member.appointments : [];
  const growthHistory = visits
    .filter((v: any) => v.weight || v.lengthCm)
    .map((v: any) => ({
      id: v.id,
      date: v.createdAt,
      weightKg: v.weight,
      lengthCm: v.lengthCm || null,
      muacCm: v.muacCm || null,
      feedingHistory: v.feedingHistory || null,
      malnutritionRisk: Boolean(v.malnutritionRisk),
      workerName: v.worker?.fullName || null,
    }));

  return {
    type: 'GROWTH_NUTRITION_RECORDS',
    disclaimer:
      'Showing family roster records. Full UIP schedule loads when the server is reachable.',
    childHealthCardId: member.childHealthCardId || null,
    officialAbhaId: member.healthId || null,
    hasOfficialAbha: Boolean(member.healthId?.trim()),
    member: {
      id: member.id,
      fullName: member.fullName,
      age: member.age,
      gender: member.gender,
      relationship: member.relationship,
      dateOfBirth: member.dateOfBirth || null,
      memberCategory: member.memberCategory || 'GENERAL',
      birthWeight: member.birthWeight || null,
      feedingType: member.feedingType || null,
      nutritionRisk: Boolean(member.nutritionRisk),
      nextCheckupDue: member.nextCheckupDue || null,
      checkupOverdue: Boolean(
        member.nextCheckupDue &&
          member.nextCheckupDue < new Date().toISOString().slice(0, 10)
      ),
      referralStatus: member.referralStatus || 'NONE',
      lastLengthCm: member.lastLengthCm || null,
      lastWeightKg: member.lastWeightKg || null,
      guardianName: member.guardianName || null,
      guardianPhone: member.guardianPhone || null,
    },
    household: {
      fullName: user.fullName,
      phone: user.phone,
      village: user.village,
      serviceArea: user.serviceArea,
    },
    audit: {},
    uipSchedule: [],
    referralPacket: [
      'SWASTHSETU — GROWTH / NUTRITION SUMMARY',
      `Child: ${member.fullName}`,
      `Age: ${member.age}`,
      `Guardian: ${member.guardianName || user.fullName}`,
      `Weight: ${member.lastWeightKg || '—'} kg`,
      `Length: ${member.lastLengthCm || '—'} cm`,
      `Feeding: ${member.feedingType || '—'}`,
      `Nutrition risk: ${member.nutritionRisk ? 'YES' : 'No'}`,
    ].join('\n'),
    growthHistory,
    visitHistory: visits.map((v: any) => ({
      id: v.id,
      date: v.createdAt,
      weight: v.weight,
      lengthCm: v.lengthCm,
      malnutritionRisk: Boolean(v.malnutritionRisk),
      referralNeeded: Boolean(v.referralNeeded),
      followUpDueDate: v.followUpDueDate,
      notes: v.nutritionNotes || v.notes,
      workerName: v.worker?.fullName,
    })),
    upcomingCheckups: appointments.filter((a: any) =>
      ['REQUESTED', 'ASSIGNED', 'WORKER_CONFIRMED'].includes(a.status)
    ),
    vaccinations: [],
  };
}

export function isChildTrackMember(m?: FamilyMember | null): boolean {
  if (!m) return false;
  const cat = (m.memberCategory || '').toUpperCase();
  if (['NEWBORN', 'INFANT', 'CHILD'].includes(cat)) return true;
  const rel = (m.relationship || '').toLowerCase();
  return ['newborn', 'infant', 'child', 'son', 'daughter'].includes(rel) || Boolean(m.childHealthCardId);
}

export async function deleteFamilyMember(
  memberId: string,
  userId: string
): Promise<{ success: boolean; error?: string; message?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(
      `${baseUrl}/api/user/family?id=${encodeURIComponent(memberId)}&userId=${encodeURIComponent(userId)}`,
      {
        method: 'DELETE',
      }
    );
    return await response.json();
  } catch (err: any) {
    return { success: false, error: err.message || 'Network error occurred while deleting family member.' };
  }
}

export async function fetchUserAppointments(userId: string): Promise<AppointmentItem[]> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/appointments?userId=${encodeURIComponent(userId)}`);
    const data = await response.json();
    return data.success && Array.isArray(data.appointments) ? data.appointments : [];
  } catch (err) {
    console.warn('Error fetching appointments:', err);
    return [];
  }
}

export async function bookAppointmentRequest(booking: {
  userId: string;
  familyMemberId: string;
  requestedServices: string[];
  preferredDate?: string;
  preferredStartTime?: string;
  preferredEndTime?: string;
  priority?: string;
  latitude?: number | null;
  longitude?: number | null;
  locationAccuracy?: number | null;
}): Promise<{ success: boolean; appointment?: any; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(booking),
    });
    return await response.json();
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function fetchVaccinesCatalog(): Promise<{
  governmentVaccines: VaccineItem[];
  privateVaccines: VaccineItem[];
}> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/vaccines`);
    const data = await response.json();
    return {
      governmentVaccines: data.governmentVaccines || [],
      privateVaccines: data.privateVaccines || [],
    };
  } catch (err) {
    console.warn('Error fetching vaccines:', err);
    return { governmentVaccines: [], privateVaccines: [] };
  }
}

export async function cancelAppointmentRequest(
  appointmentId: string,
  userId: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/appointments`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentId, userId }),
    });
    return await response.json();
  } catch (err: any) {
    console.error('Cancel appointment error:', err);
    return { success: false, error: err.message || 'Failed to cancel appointment.' };
  }
}

export async function sendChatMessage(
  message: string,
  history: { role: 'user' | 'model'; content: string }[] = [],
  language: string = 'en'
): Promise<{ reply: string; isRealAi: boolean; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const response = await fetch(`${baseUrl}/api/user/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history, language }),
    });
    const data = await response.json();
    return {
      reply: data.reply || 'I could not process your request right now. In case of emergency, please dial 108.',
      isRealAi: data.isRealAi ?? false,
    };
  } catch (err: any) {
    console.warn('AI Chat API error:', err);
    return {
      reply: 'Network error connecting to health assistant. In case of urgent symptoms, call 108.',
      isRealAi: false,
      error: err.message,
    };
  }
}

/**
 * ML Microservice on Render (https://swasthyasetu-ml.onrender.com)
 */
export function getMlApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_ML_API_URL;
  if (envUrl && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return 'https://swasthyasetu-ml.onrender.com';
}

export type MlMaternalRiskResult = {
  success: boolean;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  risk_score: number;
  primary_drivers: string[];
  action_protocol: string;
  action_protocol_hi: string;
  action_protocol_mr: string;
  emergency_108: boolean;
  vitals_summary?: any;
};

export async function predictMaternalRiskFromMl(params: {
  age: number;
  systolic_bp: number;
  diastolic_bp: number;
  blood_sugar?: number;
  body_temp?: number;
  heart_rate?: number;
}): Promise<MlMaternalRiskResult | null> {
  const mlUrl = getMlApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(`${mlUrl}/predict/maternal-risk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    if (!response.ok) return null;
    return await response.json();
  } catch (err: any) {
    console.log('Render ML Maternal API notice:', err.message);
    return null;
  }
}

export type DifferentialDiagnosis = {
  disease: string;
  probability: number;
  severity: string;
};

export type MlDiseaseResult = {
  success: boolean;
  predicted_disease: string;
  confidence: number;
  severity: string;
  action_protocol: string;
  emergency_108: boolean;
  differential_diagnoses: DifferentialDiagnosis[];
  matched_symptoms: string[];
};

import { runClinicalDiagnosis, calibrateDiseaseResult } from './clinical-triage';

export async function predictDiseaseFromMl(
  symptoms: string[],
  symptom_text?: string
): Promise<MlDiseaseResult | null> {
  const backendUrl = getApiBaseUrl();
  const mlUrl = getMlApiBaseUrl();

  // 1. Try Next.js portal route (instant response, zero cold start delay)
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const response = await fetch(`${backendUrl}/api/user/predict-disease`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms, symptom_text }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (response.ok) {
      const data = await response.json();
      if (data && data.success) {
        return calibrateDiseaseResult(data, symptoms, symptom_text);
      }
    }
  } catch {
    // Proceed to ML microservice
  }

  // 2. Try ML microservice on Render
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(`${mlUrl}/predict/disease`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms, symptom_text }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    if (response.ok) {
      const data = await response.json();
      if (data && data.success) {
        // Automatically calibrate if Render still has raw 6% uncalibrated confidence
        return calibrateDiseaseResult(data, symptoms, symptom_text);
      }
    }
  } catch (err: any) {
    console.log('Disease ML API notice:', err.message);
  }

  // 3. Resilient local clinical triage engine (100% offline & zero delay guarantee)
  return runClinicalDiagnosis(symptoms, symptom_text);
}

export type SymptomItem = {
  id: string;
  label: string;
  category: string;
};

// In-memory symptoms cache to prevent redundant network fetches
let cachedSymptomsCatalog: SymptomItem[] | null = null;

export async function fetchSymptomsCatalogFromMl(): Promise<SymptomItem[]> {
  if (cachedSymptomsCatalog && cachedSymptomsCatalog.length > 0) {
    return cachedSymptomsCatalog;
  }

  const mlUrl = getMlApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout for cold start / initial handshake

    const response = await fetch(`${mlUrl}/symptoms?format=json`, {
      headers: { 'Accept': 'application/json' },
      signal: controller.signal,
    });

    clearTimeout(timeout);
    if (!response.ok) throw new Error('Status ' + response.status);
    const data = await response.json();
    if (Array.isArray(data.symptoms) && data.symptoms.length > 0) {
      cachedSymptomsCatalog = data.symptoms;
      return data.symptoms;
    }
  } catch (err: any) {
    // Graceful offline fallback without displaying intrusive LogBox yellow warning
    console.log('Symptoms catalog using local clinical list:', err.message);
  }

  return [
    { id: 'high_fever', label: 'High Fever', category: 'systemic' },
    { id: 'mild_fever', label: 'Mild Fever', category: 'systemic' },
    { id: 'chills', label: 'Chills', category: 'systemic' },
    { id: 'shivering', label: 'Shivering', category: 'systemic' },
    { id: 'cough', label: 'Cough', category: 'localized' },
    { id: 'headache', label: 'Headache', category: 'localized' },
    { id: 'vomiting', label: 'Vomiting', category: 'localized' },
    { id: 'nausea', label: 'Nausea', category: 'localized' },
    { id: 'skin_rash', label: 'Skin Rash', category: 'localized' },
    { id: 'joint_pain', label: 'Joint Pain', category: 'localized' },
    { id: 'muscle_pain', label: 'Muscle Pain', category: 'localized' },
    { id: 'fatigue', label: 'Fatigue', category: 'systemic' },
    { id: 'breathlessness', label: 'Breathlessness', category: 'localized' },
    { id: 'chest_pain', label: 'Chest Pain', category: 'localized' },
    { id: 'diarrhoea', label: 'Diarrhoea', category: 'localized' },
    { id: 'abdominal_pain', label: 'Abdominal Pain', category: 'localized' },
    { id: 'yellowish_skin', label: 'Yellowish Skin (Jaundice)', category: 'localized' },
    { id: 'loss_of_appetite', label: 'Loss Of Appetite', category: 'localized' },
  ];
}

/* ---------------- Prescription OCR & Medicine Alarms ---------------- */

export interface ExtractedMedicine {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  timingText: string;
  foodRelation: 'After Food' | 'Before Food' | 'With Food' | 'Anytime';
  durationDays: number;
  scheduledTimes: string[];
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  notes?: string;
  isActive?: boolean;
}

export interface PrescriptionScanResponse {
  success: boolean;
  s3Url: string;
  doctorName?: string;
  clinicOrHospital?: string;
  prescriptionDate?: string;
  diagnosis?: string;
  medicines: ExtractedMedicine[];
  generalAdvice?: string;
  requiresHumanVerification: boolean;
  modelUsed?: string;
}

export async function scanPrescriptionApi(
  base64Image: string,
  patientName?: string
): Promise<PrescriptionScanResponse> {
  const url = `${API_BASE_URL}/api/prescription/scan`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      base64: base64Image,
      patientName: patientName || 'Citizen',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Server returned ${response.status}: ${errorText}`);
  }

  return response.json();
}

const REMINDERS_KEY = '@swasthyasetu_medicine_reminders';

export async function getSavedMedicineReminders(): Promise<ExtractedMedicine[]> {
  try {
    const raw = await AsyncStorage.getItem(REMINDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveMedicineReminders(
  newReminders: ExtractedMedicine[]
): Promise<boolean> {
  try {
    const existing = await getSavedMedicineReminders();
    const updated = [...newReminders.map(m => ({ ...m, isActive: true })), ...existing];
    const seen = new Set();
    const unique = updated.filter(item => {
      const k = item.name.toLowerCase().trim();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(unique));

    // Schedule exact daily repeating push alarms for each active medicine
    for (const med of newReminders) {
      await scheduleMedicineReminders(med);
    }

    if (newReminders.length > 0) {
      const names = newReminders.slice(0, 2).map(m => m.name).join(', ');
      await triggerInstantNotification(
        'दवाई अलार्म सक्रिय',
        `${names}${newReminders.length > 2 ? ` +${newReminders.length - 2} अन्य` : ''} के लिए दैनिक रिमाइंडर सेट कर दिए गए हैं।`,
        { type: 'medicines_scheduled', count: newReminders.length }
      );
    }

    return true;
  } catch (err) {
    console.warn('Error saving reminders with notifications:', err);
    return false;
  }
}

export async function deleteMedicineReminder(id: string): Promise<boolean> {
  try {
    const existing = await getSavedMedicineReminders();
    const updated = existing.filter(item => item.id !== id);
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(updated));

    // Cancel all scheduled alarms for this medicine
    await cancelMedicineReminders(id);

    return true;
  } catch (err) {
    console.warn('Error deleting reminder:', err);
    return false;
  }
}

export async function toggleMedicineReminder(id: string): Promise<boolean> {
  try {
    const existing = await getSavedMedicineReminders();
    let targetMed: ExtractedMedicine | undefined;
    const updated = existing.map(item => {
      if (item.id === id) {
        const nextState = !item.isActive;
        targetMed = { ...item, isActive: nextState };
        return targetMed;
      }
      return item;
    });
    await AsyncStorage.setItem(REMINDERS_KEY, JSON.stringify(updated));

    if (targetMed) {
      if (targetMed.isActive) {
        await scheduleMedicineReminders(targetMed);
        await triggerInstantNotification(
          'दवाई अलार्म चालू किया गया',
          `${targetMed.name} के लिए दैनिक दवाई अलर्ट सक्रिय हैं।`,
          { type: 'medicine_enabled', medicineId: targetMed.id }
        );
      } else {
        await cancelMedicineReminders(targetMed.id);
        await triggerInstantNotification(
          'दवाई अलार्म बंद किया गया',
          `${targetMed.name} के रिमाइंडर को बंद कर दिया गया है।`,
          { type: 'medicine_disabled', medicineId: targetMed.id }
        );
      }
    }

    return true;
  } catch (err) {
    console.warn('Error toggling reminder:', err);
    return false;
  }
}

