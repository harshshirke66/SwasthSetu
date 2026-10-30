import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Dynamically resolves the Admin Portal backend API URL.
 * Checks:
 * 1. Environment variable EXPO_PUBLIC_API_URL
 * 2. Expo debuggerHost / hostUri (automatically resolves dev machine IP on LAN/device)
 * 3. Android emulator loopback 10.0.2.2:3000
 * 4. Fallback localhost:3000
 */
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

export type WorkerAuthResponse = {
  success: boolean;
  worker?: {
    id: string;
    workerId: string;
    fullName: string;
    email: string;
    phone: string;
    serviceArea: string;
    status: string;
  };
  workerStatus?: string;
  workerId?: string;
  fullName?: string;
  serviceArea?: string;
  token?: string;
  error?: string;
};

export async function loginWithBackend(
  identifier: string,
  password: string
): Promise<WorkerAuthResponse> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    const response = await fetch(`${baseUrl}/api/mobile/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ identifier, password }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();

    if (data.success && data.worker) {
      await AsyncStorage.setItem('current_worker', JSON.stringify(data.worker));
      if (data.token) {
        await AsyncStorage.setItem('worker_token', data.token);
      }
      // Register Expo push token so admin can send remote assignment alerts
      try {
        const { registerWorkerPushToken } = await import('./notifications');
        const id = data.worker.id || data.worker.workerId;
        if (id) void registerWorkerPushToken(id);
      } catch {
        // non-fatal
      }
    }

    return data;
  } catch (error: any) {
    console.warn('Backend API login unreachable, checking offline session:', error.message);
    // Offline fallback check for cached worker:
    const cachedWorkerStr = await AsyncStorage.getItem('current_worker');
    if (cachedWorkerStr) {
      const cachedWorker = JSON.parse(cachedWorkerStr);
      if (
        cachedWorker.workerId.toLowerCase() === identifier.trim().toLowerCase() ||
        cachedWorker.email.toLowerCase() === identifier.trim().toLowerCase()
      ) {
        return {
          success: true,
          worker: cachedWorker,
          token: 'offline-cached-token',
        };
      }
    }

    return {
      success: false,
      error: 'Unable to reach Central Health Network. Please check your network connection.',
    };
  }
}

export async function submitWorkerApplication(formData: {
  name: string;
  phone: string;
  email: string;
  serviceArea: string;
  password?: string;
  experienceYears?: number;
  profilePhoto?: string | null;
}): Promise<{ success: boolean; message?: string; applicationRef?: string; workerId?: string; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    // Profile photo is base64 — needs a longer window than plain JSON calls
    const timeout = setTimeout(() => controller.abort(), 60000);

    const response = await fetch(`${baseUrl}/api/mobile/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const data = await response.json().catch(() => ({}));
    if (!response.ok && !data?.error) {
      return {
        success: false,
        error: `Server error (${response.status}). Please try again in a moment.`,
      };
    }
    return data;
  } catch (error: any) {
    console.error('Registration API error:', error);
    const isAbort = error?.name === 'AbortError' || /aborted/i.test(String(error?.message || ''));
    return {
      success: false,
      error: isAbort
        ? 'Upload timed out while sending your photo. Use a clearer/smaller selfie and try again on a stronger network.'
        : `Unable to reach Central Health Network (${baseUrl}). Check internet and try again.`,
    };
  }
}

export async function fetchAssignedCasesFromBackend(workerId?: string): Promise<any[]> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const url = workerId
      ? `${baseUrl}/api/mobile/cases?workerId=${encodeURIComponent(workerId)}`
      : `${baseUrl}/api/mobile/cases`;

    const response = await fetch(url, {
      signal: controller.signal,
    });

    clearTimeout(timeout);
    const data = await response.json();
    return data.success && Array.isArray(data.cases) ? data.cases : [];
  } catch (error: any) {
    console.warn('Unable to fetch cases from backend:', error.message);
    return [];
  }
}

export async function createPatientOnBackend(patientData: any): Promise<{ success: boolean; patientId?: string; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(`${baseUrl}/api/mobile/cases`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(patientData),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return await response.json();
  } catch (error: any) {
    console.error('Create patient backend error:', error);
    return { success: false, error: error.message };
  }
}

export async function submitVisitProofToBackend(visitData: any): Promise<{
  success: boolean;
  visit?: any;
  followUpAppointmentId?: string | null;
  followUpDueDate?: string | null;
  message?: string;
  error?: string;
}> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    // Longer timeout — visit save may also create follow-up + send email/push
    const timeout = setTimeout(() => controller.abort(), 25000);

    const response = await fetch(`${baseUrl}/api/mobile/visits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(visitData),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return await response.json();
  } catch (error: any) {
    console.error('Submit visit backend error:', error);
    return { success: false, error: error.message };
  }
}

export async function fetchEarningsFromBackend(workerId: string): Promise<any> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(
      `${baseUrl}/api/mobile/earnings?workerId=${encodeURIComponent(workerId)}`,
      { signal: controller.signal }
    );

    clearTimeout(timeout);
    return await response.json();
  } catch (error: any) {
    console.warn('Fetch earnings backend error:', error.message);
    return { success: false, error: error.message };
  }
}

export async function updateAppointmentStatusOnBackend(
  appointmentId: string | number,
  status: string = 'WORKER_CONFIRMED'
): Promise<{ success: boolean; message?: string; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(`${baseUrl}/api/mobile/cases`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        appointmentId: String(appointmentId),
        status,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return await response.json();
  } catch (error: any) {
    console.warn('Update appointment status backend error:', error.message);
    return { success: false, error: error.message };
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
    const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout for cold start / initial handshake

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
    console.log('Render ML Maternal API notice, using local offline model:', err.message);
    return null;
  }
}

export type MlDiseaseResult = {
  success: boolean;
  predicted_disease: string;
  confidence: number;
  severity: string;
  action_protocol: string;
  emergency_108: boolean;
  differential_diagnoses: { disease: string; probability: number; severity: string }[];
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
    console.log('Render ML Disease API notice:', err.message);
  }

  // 3. Resilient local clinical triage engine (100% offline & zero delay guarantee)
  return runClinicalDiagnosis(symptoms, symptom_text);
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
  prescriptionId?: string;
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
      patientName: patientName || 'Field Patient',
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Server returned ${response.status}: ${errorText}`);
  }

  return response.json();
}

