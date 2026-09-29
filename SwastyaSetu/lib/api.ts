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

  return 'https://swastyasetuportal.vercel.app';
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
    const timeout = setTimeout(() => controller.abort(), 7000);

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
      error: 'Unable to reach Admin Portal server. Please ensure the Admin server is running.',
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
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(`${baseUrl}/api/mobile/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    return await response.json();
  } catch (error: any) {
    console.error('Registration API error:', error);
    return {
      success: false,
      error: 'Unable to connect to Admin Portal. Please check your network connection.',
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

export async function submitVisitProofToBackend(visitData: any): Promise<{ success: boolean; visit?: any; error?: string }> {
  const baseUrl = getApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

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
