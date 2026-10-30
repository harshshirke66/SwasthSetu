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

function getClientHealthcareResponse(query: string, lang: string = 'en'): string {
  const q = query.toLowerCase().trim();

  // MARATHI
  if (lang === 'mr') {
    if (q.includes('ताप') || q.includes('fever') || q.includes('गरम') || q.includes('अंग')) {
      return 'तापावरील प्राथमिक काळजी व मार्गदर्शन:\n1. भरपूर द्रवपदार्थ: डिहायड्रेशन टाळण्यासाठी ओआरएस, स्वच्छ पाणी किंवा ताजी पेज प्यावी.\n2. साध्या पाण्याच्या घड्या: अंगावर हलके कपडे ठेवा आणि कपाळावर साध्या पाण्याच्या घड्या ठेवा (बर्फ वापरू नका).\n3. धोक्याची लक्षणे: ताप 102°F पेक्षा जास्त असल्यास, 48 तासांपेक्षा अधिक राहिल्यास किंवा दम लागत असल्यास ताबडतोब आशा सेविकेशी किंवा प्राथमिक आरोग्य केंद्राशी (PHC) संपर्क साधा.\nआपत्कालीन स्थितीत 108 वर कॉल करा.';
    }
    if (q.includes('खोकला') || q.includes('सर्दी') || q.includes('cough') || q.includes('cold')) {
      return 'सर्दी व खोकल्यावरील घरगुती काळजी:\n1. कोमट पाणी प्यावे आणि वाफ घ्यावी.\n2. तुळशी-आल्याचा काढा किंवा हळदीचे कोमट दूध प्यावे.\n3. लहान बाळाला सतत खोकला किंवा छाती भरल्यासारखे वाटल्यास लगेच डॉक्टरांना दाखवा.';
    }
    if (q.includes('उलटी') || q.includes('जुलाब') || q.includes('dast') || q.includes('diarrhea')) {
      return 'जुलाब व उलट्यांवरील तातडीचे उपाय:\n1. प्रत्येक जुलाबानंतर 1 ग्लास ओआरएस (ORS) किंवा डाळीचे पाणी द्यावे.\n2. बाळाला स्तनपान सुरूच ठेवावे.\n3. बाळ सुस्त पडल्यास किंवा लघवी कमी झाल्यास लगेच उपकेंद्रात घेऊन जावे.';
    }
    if (q.includes('लस') || q.includes('vaccin') || q.includes('पोलिओ') || q.includes('bcg') || q.includes('tika')) {
      return 'शासकीय राष्ट्रीय लसीकरण वेळापत्रक:\n1. जन्माच्या वेळी: बीसीजी (BCG), ओपीव्ही-0, हिपॅटायटीस बी\n2. 6, 10, 14 आठवडे: पेंटाव्हॅलेंट, रोटाव्हायरस, ओपीव्ही\n3. 9 महिने: गोवर-रुबेला (MR)\n4. 16-24 महिने: डीपीटी बूस्टर\nया सर्व लसी आपल्या आशा सेविकेकडून मोफत मिळतात.';
    }
    if (q.includes('गरोदर') || q.includes('माता') || q.includes('रक्त') || q.includes('आहार') || q.includes('pregnant')) {
      return 'गर्भावस्थेतील महत्त्वाचा आहार व काळजी:\n1. लोहयुक्त आहार: हिरव्या पालेभाज्या, गूळ, डाळी आणि ताजी फळे खावीत.\n2. पाणी: रोज 2.5 ते 3 लिटर स्वच्छ पाणी प्यावे.\n3. तपासण्या: किमान 4 प्रसवपूर्व तपासण्या (ANC) आणि टिटॅनस (TT) चे 2 डोस पूर्ण करावेत.';
    }
    if (q.includes('बाळ') || q.includes('पोषण') || q.includes('वजन') || q.includes('child') || q.includes('baby')) {
      return 'शिशु पोषण व वाढीचे नियम:\n1. पहिल्या 6 महिन्यांपर्यंत फक्त आणि फक्त आईचे दूध द्यावे.\n2. 6 महिन्यांनंतर मऊ भात, नाचणीची पेज आणि डाळ असा पूरक आहार सुरू करावा.\n3. दरमहा अंगणवाडीत बाळाचे वजन व दंडाचा घेर (MUAC) तपासून घ्यावा.';
    }
    if (q.includes('मदत') || q.includes('काय करू') || q.includes('help') || q.includes('who are you') || q.includes('नमस्कार') || q.includes('hello')) {
      return 'नमस्कार! मी आपला स्वास्थ्यसेतू आरोग्य सहाय्यक आहे. मी पुढील विषयांवर मदत करू शकतो:\n1. बाल पोषण, वजन आणि आहार सल्ला.\n2. राष्ट्रीय सार्वत्रिक लसीकरण वेळापत्रक.\n3. गरोदरपणातील काळजी आणि प्रसवपूर्व मार्गदर्शन.\n4. ताप, सर्दी, खोकला यावरील प्राथमिक उपाय.\n5. आशा सेविकेची दारात भेट (Doorstep Visit) कशी मिळवावी.\nआपत्कालीन स्थितीत 108 डायल करा.';
    }
    return 'नमस्कार! मी स्वास्थ्यसेतू आरोग्य सहाय्यक आहे. बाल संगोपन, लसीकरण, गरोदरपणातील काळजी किंवा ताप याविषयी प्रश्न विचारू शकता. आपत्कालीन स्थितीत 108 डायल करा.';
  }

  // HINDI
  if (lang === 'hi') {
    if (q.includes('बुखार') || q.includes('ताप') || q.includes('fever') || q.includes('गर्म')) {
      return 'बुखार के लिए प्राथमिक देखभाल सलाह:\n1. पर्याप्त तरल पदार्थ: डिहाइड्रेशन से बचने के लिए ओआरएस (ORS), स्वच्छ पानी और सूप पिएं।\n2. आराम व सामान्य तापमान: हल्के सूती कपड़े पहनें और सिर पर सादे पानी की पट्टी रखें (बर्फ का प्रयोग न करें)।\n3. खतरे के लक्षण: यदि बुखार 102°F से अधिक हो, 48 घंटे से ज्यादा रहे या कंपकंपी/सांस फूलना हो, तो तुरंत अपनी आशा कार्यकर्ता या नजदीकी प्राथमिक स्वास्थ्य केंद्र (PHC) से संपर्क करें।\nआपातकाल में तुरंत 108 डायल करें।';
    }
    if (q.includes('खांसी') || q.includes('सर्दी') || q.includes('जुकाम') || q.includes('cough') || q.includes('cold')) {
      return 'सर्दी-खांसी में प्राथमिक राहत:\n1. गुनगुना पानी पिएं और गर्म पानी की भाप लें।\n2. तुलसी, अदरक व शहद का काढ़ा या हल्दी वाला दूध लें।\n3. यदि शिशु को सांस लेने में घरघराहट या पसली चलने की समस्या दिखे, तो तुरंत डॉक्टर को दिखाएं।';
    }
    if (q.includes('दस्त') || q.includes('उल्टी') || q.includes('पेट') || q.includes('diarrhea') || q.includes('vomit')) {
      return 'दस्त व उल्टी में तुरंत ये कदम उठाएं:\n1. हर बार दस्त के बाद एक गिलास ओआरएस (ORS) का घोल धीरे-धीरे पिलाएं।\n2. शिशु को स्तनपान बिल्कुल बंद न करें।\n3. यदि आंखें धंसने लगें या पेशाब कम आए, तो तुरंत अस्पताल जाएं।';
    }
    if (q.includes('टीका') || q.includes('vaccin') || q.includes('पोलियो') || q.includes('bcg') || q.includes('tika')) {
      return 'राष्ट्रीय सार्वभौमिक टीकाकरण कार्यक्रम:\n1. जन्म पर: बीसीजी (BCG), ओपीवी-0, हेपेटाइटिस बी\n2. 6, 10, 14 सप्ताह: पेंटावेलेंट, रोटावायरस, ओपीवी\n3. 9 माह: खसरा-रूबेला (MR)\n4. 16-24 माह: डीपीटी बूस्टर\nयह सभी टीके आपकी आशा कार्यकर्ता द्वारा निःशुल्क लगाए जाते हैं।';
    }
    if (q.includes('गर्भावस्था') || q.includes('गर्भवती') || q.includes('खून') || q.includes('आहार') || q.includes('pregnant')) {
      return 'गर्भावस्था में पोषण व देखभाल:\n1. पोषण: हरी पत्तेदार सब्जियां, गुड़, चना, दालें और मौसमी फल खाएं।\n2. पानी व आराम: प्रतिदिन 2.5-3 लीटर स्वच्छ पानी पिएं और पर्याप्त आराम करें।\n3. जांच: कम से कम 4 प्रसव पूर्व जांच (ANC) और टिटनेस के 2 टीके अवश्य लगवाएं।';
    }
    if (q.includes('बच्चा') || q.includes('शिशु') || q.includes('पोषण') || q.includes('वजन') || q.includes('baby') || q.includes('child')) {
      return 'शिशु पोषण व विकास के जरूरी नियम:\n1. जन्म से 6 महीने तक सिर्फ और सिर्फ मां का दूध पिलाएं।\n2. 6 महीने पूरे होने पर मसला हुआ केला, दाल का पानी और दलिया जैसे पूरक आहार शुरू करें।\n3. हर महीने आंगनवाड़ी या आशा कार्यकर्ता से बच्चे का वजन और बांह का घेरा (MUAC) नपवाएं।';
    }
    if (q.includes('मदद') || q.includes('क्या कर सकते') || q.includes('help') || q.includes('who are you') || q.includes('नमस्ते') || q.includes('hello') || q.includes('hey')) {
      return 'नमस्ते! मैं आपका स्वास्थ्यसेतु स्वास्थ्य सहायक हूँ। मैं निम्न विषयों में आपकी मदद कर सकता हूँ:\n1. शिशु व बाल पोषण: वजन, पूरक आहार और विकास की निगरानी।\n2. राष्ट्रीय टीकाकरण सारणी: बीसीजी, पोलियो, पेंटावेलेंट की जानकारी।\n3. मातृ स्वास्थ्य: गर्भावस्था में खान-पान और प्रसव पूर्व जांच (ANC)।\n4. सामान्य लक्षण मार्गदर्शन: बुखार, खांसी, दस्त में प्राथमिक घरेलू देखभाल।\n5. आशा कार्यकर्ता की घर पर भेंट (Doorstep Visit) की तैयारी।\nआपातकालीन स्थिति में 108 डायल करें।';
    }
    return 'नमस्ते! मैं स्वास्थ्यसेतु स्वास्थ्य सहायक हूँ। आप मुझसे टीकाकरण, मातृ पोषण या बुखार-खांसी जैसे लक्षणों के बारे में पूछ सकते हैं। आपातकालीन स्थिति में तुरंत 108 डायल करें।';
  }

  // ENGLISH
  if (q.includes('fever') || q.includes('temperature') || q.includes('chills') || q.includes('warm') || q.includes('facing with fever')) {
    return 'Guidance for fever management:\n1. Hydration: Drink plenty of clean fluids (water, ORS, soups) to prevent dehydration.\n2. Comfort Care: Wear light cotton clothing and apply a room-temperature damp cloth to the forehead (never use ice).\n3. Red Flags: If temperature exceeds 102°F (38.9°C), persists beyond 48 hours, or is accompanied by breathlessness or extreme drowsiness, consult your PHC doctor or ASHA worker immediately.\nFor medical emergencies, please call 108.';
  }
  if (q.includes('cough') || q.includes('cold') || q.includes('congestion') || q.includes('throat')) {
    return 'Cough and cold supportive care:\n1. Stay Hydrated: Drink warm water, herbal teas, or warm turmeric milk.\n2. Steam Inhalation: Gently inhale warm steam to relieve nasal congestion.\n3. Consult Doctor: If rapid breathing, chest pain, or wheezing occurs—especially in children under 5—seek medical evaluation at your nearest health center.';
  }
  if (q.includes('diarrhea') || q.includes('vomit') || q.includes('loose') || q.includes('stomach') || q.includes('dehydrat')) {
    return 'Diarrhea & vomiting first-aid care:\n1. Oral Rehydration Salts (ORS): Administer ORS solution after every loose stool.\n2. Continued Feeding: Continue regular breastfeeding for infants and light, easily digestible food for adults.\n3. Watch for Dehydration: Dry mouth, sunken eyes, or lack of urination are warning signs requiring urgent medical attention.';
  }
  if (q.includes('vaccine') || q.includes('immuniz') || q.includes('bcg') || q.includes('polio') || q.includes('shot')) {
    return 'National Universal Immunization Programme Schedule:\n1. At Birth: BCG, OPV-0, Hepatitis B\n2. 6, 10, 14 Weeks: Pentavalent, Rotavirus, OPV\n3. 9 Months: Measles-Rubella (MR) Dose 1\n4. 16-24 Months: DPT Booster, MR Dose 2\nAll vaccines are provided completely free of charge by your assigned ASHA worker.';
  }
  if (q.includes('pregnancy') || q.includes('pregnant') || q.includes('diet') || q.includes('iron') || q.includes('maternal')) {
    return 'Maternal wellness guidance:\n1. Balanced Nutrition: Consume iron-rich foods (spinach, jaggery, lentils, pulses) and take daily IFA tablets.\n2. Hydration: Drink 2.5 to 3 liters of clean water daily.\n3. Antenatal Checkups: Complete at least 4 ANC visits and 2 Tetanus (TT) injections at your local Anganwadi/PHC.';
  }
  if (q.includes('baby') || q.includes('child') || q.includes('nutrition') || q.includes('weight') || q.includes('stunt') || q.includes('muac') || q.includes('eating')) {
    return 'Child nutrition & growth monitoring:\n1. Exclusive Breastfeeding: Only mother’s milk for the first 6 months (no honey, water, or animal milk).\n2. Complementary Feeding: Introduce mashed vegetables, khichdi, and pulses from 6 months onwards.\n3. Monthly Growth Checks: Monitor weight gain and Mid-Upper Arm Circumference (MUAC) with your ASHA worker.';
  }
  if (q.includes('what can you do') || q.includes('who are you') || q.includes('help') || q.includes('features') || q.includes('hello') || q.includes('hey') || q.includes('hi')) {
    return 'Namaste! I am your SwasthSetu Health Assistant. Here is what I can assist you with:\n1. Infant & Child Nutrition: Growth tracking, complementary feeding, and preventing malnutrition.\n2. Immunization Schedules: Checking due vaccines under the Universal Immunization Programme.\n3. Maternal Care: Pregnancy nutrition, IFA supplementation, and ANC appointments.\n4. Symptom Guidance: First-aid advice for fever, cough, cold, and dehydration.\n5. Frontline Support: Preparing for doorstep visits from your assigned ASHA worker.\nFor acute medical emergencies, please dial 108.';
  }

  return 'Namaste! I am your SwasthSetu Health Assistant. You can ask me questions about infant immunization, maternal nutrition, fever care, or preparing for your ASHA home visit. For emergency medical care, please dial 108.';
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

    // If backend returns a real AI response from Groq/Gemini, return it
    if (data.isRealAi && data.reply) {
      return {
        reply: data.reply,
        isRealAi: true,
      };
    }

    // If backend returned a repetitive default welcome message or blank, provide intelligent clinical guidance
    const isRepetitiveGreeting =
      typeof data.reply === 'string' &&
      data.reply.includes('I am your SwasthSetu Health Assistant. You can ask me questions about infant immunization');

    if (!data.reply || isRepetitiveGreeting) {
      return {
        reply: getClientHealthcareResponse(message, language),
        isRealAi: false,
      };
    }

    return {
      reply: data.reply,
      isRealAi: data.isRealAi ?? false,
    };
  } catch (err: any) {
    console.warn('AI Chat API error, using client-side clinical fallback:', err);
    return {
      reply: getClientHealthcareResponse(message, language),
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

