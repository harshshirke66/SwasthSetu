import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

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
  createdAt: string;
  visits?: any[];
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
    return data.success && Array.isArray(data.familyMembers) ? data.familyMembers : [];
  } catch (err) {
    console.warn('Error fetching family:', err);
    return [];
  }
}

export async function addFamilyMember(memberData: {
  userId: string;
  fullName: string;
  age: string;
  gender: string;
  relationship: string;
  bloodGroup?: string;
  phone?: string;
  pregnant?: boolean;
  highRisk?: boolean;
  healthId?: string;
  notes?: string;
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

export async function predictDiseaseFromMl(
  symptoms: string[],
  symptom_text?: string
): Promise<{
  success: boolean;
  predicted_disease?: string;
  confidence?: number;
  severity?: string;
  action_protocol?: string;
  emergency_108?: boolean;
} | null> {
  const mlUrl = getMlApiBaseUrl();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(`${mlUrl}/predict/disease`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms, symptom_text }),
      signal: controller.signal,
    });

    clearTimeout(timeout);
    if (!response.ok) return null;
    return await response.json();
  } catch (err: any) {
    console.warn('Disease ML API unreachable:', err.message);
    return null;
  }
}

