import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';
import {
  bookAppointmentRequest,
  FamilyMember,
  fetchFamilyMembers,
  getStoredUser,
  isChildTrackMember,
  UserProfile,
} from '../lib/api';
import { useLanguage, translateLocation, translateService, translateRelationship } from '../lib/i18n';

/** Why the household is requesting this doorstep visit */
const VISIT_REASONS = [
  {
    id: 'newborn',
    label: 'Newborn / infant check-up',
    tip: 'ASHA will check weight, length, feeding and newborn wellness at home.',
    services: ['Newborn Check-up', 'Growth Monitoring', 'Nutrition Counselling'],
  },
  {
    id: 'vaccine',
    label: 'Child vaccination',
    tip: 'For UIP immunization doses only — choose this when vaccines are due.',
    services: ['Child Vaccination'],
  },
  {
    id: 'nutrition',
    label: 'Growth / nutrition concern',
    tip: 'For low weight, feeding issues or MUAC / malnutrition follow-up.',
    services: ['Growth Monitoring', 'Nutrition Counselling'],
  },
  {
    id: 'vitals',
    label: 'Fever / general illness',
    tip: 'BP, SpO₂, pulse and temperature screening for fever or general sickness.',
    services: ['General Vitals Screening'],
  },
  {
    id: 'anc',
    label: 'Pregnancy / ANC care',
    tip: 'Antenatal checkup, BP monitoring and maternal counselling.',
    services: ['Antenatal / Pregnancy Care'],
  },
  {
    id: 'followup',
    label: 'Follow-up after treatment',
    tip: 'Recovery check after previous treatment or medicine review.',
    services: ['Follow-up / Medication Review'],
  },
  {
    id: 'elderly',
    label: 'Elderly checkup',
    tip: 'Geriatric vitals, mobility and chronic care review.',
    services: ['Elderly Geriatric Checkup'],
  },
  {
    id: 'other',
    label: 'Other reason',
    tip: 'Write a short note so the ASHA worker knows why they are visiting.',
    services: [] as string[],
  },
];

/** Smart suggestions from the selected family member profile */
function getSuggestedReasonIds(member?: FamilyMember | null): string[] {
  if (!member) return ['vitals', 'followup'];
  const ids: string[] = [];
  if (isChildTrackMember(member) || member.nutritionRisk || member.childHealthCardId) {
    ids.push('newborn', 'nutrition', 'vaccine');
  }
  if (member.pregnant) ids.push('anc');
  const ageNum = parseFloat(String(member.age || ''));
  if (Number.isFinite(ageNum) && ageNum >= 60) ids.push('elderly');
  if (member.highRisk && !ids.includes('vitals')) ids.push('vitals');
  if (ids.length === 0) ids.push('vitals', 'followup');
  // Unique, max 3 suggestions
  return Array.from(new Set(ids)).slice(0, 3);
}

export const SERVICES_CATALOG = [
  { id: 'newborn', title: 'Newborn Check-up', icon: 'happy', desc: 'First doorstep newborn / infant wellness visit' },
  { id: 'growth', title: 'Growth Monitoring', icon: 'analytics', desc: 'Length/height, weight and MUAC growth tracking' },
  { id: 'nutrition-counselling', title: 'Nutrition Counselling', icon: 'leaf', desc: 'Feeding history, IYCF advice and risk flags' },
  { id: 'vaccination', title: 'Child Vaccination', icon: 'shield-checkmark', desc: 'Govt UIP immunization doses & growth check' },
  { id: 'antenatal', title: 'Antenatal / Pregnancy Care', icon: 'heart', desc: 'Maternal health, blood pressure, TT booster' },
  { id: 'vitals', title: 'General Vitals Screening', icon: 'pulse', desc: 'BP, SpO2, pulse, and temperature monitoring' },
  { id: 'nutrition', title: 'Nutrition & Diet Guidance', icon: 'nutrition', desc: 'Infant weaning advice, IFA supplements' },
  { id: 'followup', title: 'Follow-up / Medication Review', icon: 'repeat', desc: 'Routine recovery check after treatment' },
  { id: 'elderly', title: 'Elderly Geriatric Checkup', icon: 'person', desc: 'Chronic hypertension & mobility assessment' },
];

export const getLocalizedServices = (lang: string) => [
  {
    id: 'newborn',
    title: lang === 'mr' ? 'नवजात तपासणी' : lang === 'hi' ? 'नवजात जांच' : 'Newborn Check-up',
    canonical: 'Newborn Check-up',
    icon: 'happy',
    desc: 'First doorstep newborn / infant wellness visit',
  },
  {
    id: 'growth',
    title: lang === 'mr' ? 'वाढ निरीक्षण' : lang === 'hi' ? 'विकास निगरानी' : 'Growth Monitoring',
    canonical: 'Growth Monitoring',
    icon: 'analytics',
    desc: 'Length/height, weight and MUAC growth tracking',
  },
  {
    id: 'nutrition-counselling',
    title: lang === 'mr' ? 'पोषण सल्ला' : lang === 'hi' ? 'पोषण परामर्श' : 'Nutrition Counselling',
    canonical: 'Nutrition Counselling',
    icon: 'leaf',
    desc: 'Feeding history, IYCF advice and risk flags',
  },
  {
    id: 'vaccination',
    title: lang === 'mr' ? 'बाल लसीकरण' : lang === 'hi' ? 'बाल टीकाकरण' : 'Child Vaccination',
    canonical: 'Child Vaccination',
    icon: 'shield-checkmark',
    desc: lang === 'mr' ? 'शासकीय UIP लसीकरण व वाढीची तपासणी' : lang === 'hi' ? 'सरकारी UIP टीकाकरण व विकास निगरानी' : 'Govt UIP immunization doses & growth check',
  },
  {
    id: 'antenatal',
    title: lang === 'mr' ? 'प्रसूतीपूर्व / गरोदरपण काळजी' : lang === 'hi' ? 'प्रसवपूर्व / गर्भावस्था देखभाल' : 'Antenatal / Pregnancy Care',
    canonical: 'Antenatal / Pregnancy Care',
    icon: 'heart',
    desc: lang === 'mr' ? 'माता आरोग्य, रक्तदाब, टीटी बूस्टर' : lang === 'hi' ? 'मातृ स्वास्थ्य, रक्तचाप, टीटी बूस्टर' : 'Maternal health, blood pressure, TT booster',
  },
  {
    id: 'vitals',
    title: lang === 'mr' ? 'सामान्य शारीरिक तपासणी' : lang === 'hi' ? 'सामान्य स्वास्थ्य जांच' : 'General Vitals Screening',
    canonical: 'General Vitals Screening',
    icon: 'pulse',
    desc: lang === 'mr' ? 'बीपी, ऑक्सिजन, नाडी व तापमान तपासणी' : lang === 'hi' ? 'बीपी, एसपीओ2, पल्स व तापमान जांच' : 'BP, SpO2, pulse, and temperature monitoring',
  },
  {
    id: 'nutrition',
    title: lang === 'mr' ? 'पोषण व आहार मार्गदर्शन' : lang === 'hi' ? 'पोषण एवं आहार मार्गदर्शन' : 'Nutrition & Diet Guidance',
    canonical: 'Nutrition & Diet Guidance',
    icon: 'nutrition',
    desc: lang === 'mr' ? 'शिशु आहार सल्ला, आयर्न व फॉलिक सप्लिमेंट्स' : lang === 'hi' ? 'शिशु आहार सलाह, आईएफए सप्लीमेंट्स' : 'Infant weaning advice, IFA supplements',
  },
  {
    id: 'followup',
    title: lang === 'mr' ? 'पुढील तपासणी / औषध आढावा' : lang === 'hi' ? 'अनुवर्ती जांच / दवा समीक्षा' : 'Follow-up / Medication Review',
    canonical: 'Follow-up / Medication Review',
    icon: 'repeat',
    desc: lang === 'mr' ? 'उपचारानंतर नियमित आरोग्य तपासणी' : lang === 'hi' ? 'उपचार के बाद नियमित स्वास्थ्य जांच' : 'Routine recovery check after treatment',
  },
  {
    id: 'elderly',
    title: lang === 'mr' ? 'ज्येष्ठ नागरिक तपासणी' : lang === 'hi' ? 'बुजुर्गों की स्वास्थ्य जांच' : 'Elderly Geriatric Checkup',
    canonical: 'Elderly Geriatric Checkup',
    icon: 'person',
    desc: lang === 'mr' ? 'उच्च रक्तदाब व हालचालींचे मूल्यांकन' : lang === 'hi' ? 'क्रोनिक हाइपरटेंशन व गतिशीलता मूल्यांकन' : 'Chronic hypertension & mobility assessment',
  },
];

export interface TimeSlot {
  id: string;
  label: string;
  start: string;
  end: string;
  startHour: number;
  note: string;
}

const TIME_SLOTS: TimeSlot[] = [
  {
    id: 'slot-morning',
    label: '08:30 AM – 11:30 AM',
    start: '08:30',
    end: '11:30',
    startHour: 8.5,
    note: 'Early Morning Slot',
  },
  {
    id: 'slot-midday',
    label: '11:30 AM – 02:00 PM',
    start: '11:30',
    end: '14:00',
    startHour: 11.5,
    note: 'Midday Slot (Recommended)',
  },
  {
    id: 'slot-afternoon',
    label: '02:00 PM – 05:00 PM',
    start: '14:00',
    end: '17:00',
    startHour: 14.0,
    note: 'Afternoon Slot',
  },
];

function getSlotAvailability(slot: TimeSlot, dateKey: 'Today' | 'Tomorrow' | 'In 2 Days'): {
  available: boolean;
  reason?: string;
} {
  if (dateKey !== 'Today') {
    return { available: true };
  }
  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  if (currentHour >= slot.startHour - 0.5) {
    return { available: false, reason: 'Passed' };
  }
  return { available: true };
}

function getDatesConfig() {
  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const isTodayBookable = TIME_SLOTS.some((s) => currentHour < s.startHour - 0.5);

  const d0 = new Date();
  const d1 = new Date();
  d1.setDate(d1.getDate() + 1);
  const d2 = new Date();
  d2.setDate(d2.getDate() + 2);

  const fmt = (d: Date) => `${d.getDate()} ${d.toLocaleDateString('en-US', { month: 'short' })}`;

  return {
    isTodayBookable,
    options: [
      {
        key: 'Today' as const,
        label: 'Today',
        dateStr: fmt(d0),
        available: isTodayBookable,
      },
      {
        key: 'Tomorrow' as const,
        label: 'Tomorrow',
        dateStr: fmt(d1),
        available: true,
      },
      {
        key: 'In 2 Days' as const,
        label: 'In 2 Days',
        dateStr: fmt(d2),
        available: true,
      },
    ],
  };
}

import StatusModal from '../components/StatusModal';

export default function BookServiceScreen() {
  const {
    familyMemberId,
    memberId,
    service,
    prefillServices,
    priority: priorityParam,
  } = useLocalSearchParams<{
    familyMemberId?: string;
    memberId?: string;
    service?: string;
    prefillServices?: string;
    priority?: string;
  }>();
  const resolvedMemberId = familyMemberId || memberId || '';
  const { t, tName, language } = useLanguage();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(resolvedMemberId);

  const localizedServices = getLocalizedServices(language);

  const getMatchedServiceName = (svcParam?: string): string | null => {
    if (!svcParam?.trim()) return null;
    const found = SERVICES_CATALOG.find(
      (s) =>
        s.id.toLowerCase() === svcParam.toLowerCase() ||
        s.title.toLowerCase().includes(svcParam.toLowerCase()) ||
        svcParam.toLowerCase().includes(s.title.toLowerCase())
    );
    return found ? found.title : svcParam.trim();
  };

  const inferReasonFromServices = (services: string[]): string => {
    const joined = services.join(' ').toLowerCase();
    if (joined.includes('newborn') || joined.includes('growth') || joined.includes('nutrition counselling')) {
      return 'newborn';
    }
    if (joined.includes('vaccination')) return 'vaccine';
    if (joined.includes('antenatal') || joined.includes('pregnancy')) return 'anc';
    if (joined.includes('elderly')) return 'elderly';
    if (joined.includes('follow-up') || joined.includes('medication')) return 'followup';
    if (joined.includes('nutrition')) return 'nutrition';
    if (joined.includes('vitals')) return 'vitals';
    return '';
  };

  const getInitialServices = (): string[] => {
    if (prefillServices) {
      return String(prefillServices)
        .split(',')
        .map((s) => getMatchedServiceName(s.trim()))
        .filter(Boolean) as string[];
    }
    if (service) {
      const matched = getMatchedServiceName(service);
      return matched ? [matched] : [];
    }
    // No default — user must pick visit reason (was wrongly defaulting to Child Vaccination)
    return [];
  };

  const datesConfig = getDatesConfig();
  const defaultDateKey: 'Today' | 'Tomorrow' | 'In 2 Days' = datesConfig.isTodayBookable ? 'Today' : 'Tomorrow';
  const [selectedDate, setSelectedDate] = useState<'Today' | 'Tomorrow' | 'In 2 Days'>(defaultDateKey);

  const getInitialSlot = (): TimeSlot => {
    if (datesConfig.isTodayBookable) {
      const now = new Date();
      const cur = now.getHours() + now.getMinutes() / 60;
      const firstAvail = TIME_SLOTS.find((s) => cur < s.startHour - 0.5);
      if (firstAvail) return firstAvail;
    }
    return TIME_SLOTS[0];
  };

  const [selectedServices, setSelectedServices] = useState<string[]>(getInitialServices());
  const [visitReasonId, setVisitReasonId] = useState<string>(() =>
    inferReasonFromServices(getInitialServices())
  );
  const [otherReasonText, setOtherReasonText] = useState('');
  const bookingPriority =
    priorityParam === 'HIGH' || priorityParam === 'CRITICAL' ? priorityParam : 'NORMAL';
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot>(getInitialSlot());
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Doorstep Live GPS State
  const [doorstepGps, setDoorstepGps] = useState<{
    lat: number;
    lng: number;
    accuracy: number | null;
  } | null>(null);
  const [capturingGps, setCapturingGps] = useState(false);

  // Custom Guidance / Info Modal
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [infoModalConfig, setInfoModalConfig] = useState<{
    badgeTag?: string;
    title: string;
    message: string;
    primaryBtn?: string;
    onPrimary: () => void;
  }>({
    badgeTag: 'NOTICE',
    title: '',
    message: '',
    primaryBtn: 'OK',
    onPrimary: () => {},
  });

  const handleSelectDate = (dateKey: 'Today' | 'Tomorrow' | 'In 2 Days') => {
    if (dateKey === 'Today' && !datesConfig.isTodayBookable) {
      setInfoModalConfig({
        badgeTag: language === 'mr' ? 'भेट वेळेची सूचना' : language === 'hi' ? 'भेंट समय सूचना' : 'VISITING HOURS NOTICE',
        title: language === 'mr' ? 'आजच्या भेटीची वेळ संपली' : language === 'hi' ? 'आज का समय समाप्त' : "Today's Visits Concluded",
        message:
          language === 'mr'
            ? 'आजच्या घरपोच भेटीची वेळ समाप्त झाली आहे (सकाळी ८:३० ते ५:००). आपण उद्यासाठी नियोजित करू इच्छिता?'
            : language === 'hi'
            ? 'आज की गृह-भेंट का समय समाप्त हो गया है (8:30 AM – 5:00 PM)। क्या आप कल के लिए निर्धारित करना चाहते हैं?'
            : 'Doorstep visiting hours for today have concluded (8:30 AM – 5:00 PM). Would you like to schedule for Tomorrow?',
        primaryBtn: language === 'mr' ? 'उद्यासाठी बुक करा' : language === 'hi' ? 'कल के लिए बुक करें' : 'Book for Tomorrow',
        onPrimary: () => {
          setInfoModalVisible(false);
          setSelectedDate('Tomorrow');
        },
      });
      setInfoModalVisible(true);
      return;
    }

    setSelectedDate(dateKey);

    // If switching to Today, ensure slot is currently available
    if (dateKey === 'Today') {
      const slotStatus = getSlotAvailability(selectedSlot, 'Today');
      if (!slotStatus.available) {
        const firstAvail = TIME_SLOTS.find((s) => getSlotAvailability(s, 'Today').available);
        if (firstAvail) {
          setSelectedSlot(firstAvail);
        }
      }
    }
  };

  const handleSelectSlot = (slot: TimeSlot) => {
    const status = getSlotAvailability(slot, selectedDate);
    if (!status.available) {
      setInfoModalConfig({
        badgeTag: language === 'mr' ? 'वेळ उलटली' : language === 'hi' ? 'समय समाप्त' : 'WINDOW PASSED',
        title: language === 'mr' ? 'वेळेची मर्यादा संपली' : language === 'hi' ? 'समय सीमा समाप्त' : 'Time Window Passed',
        message:
          language === 'mr'
            ? `${slot.label} ही वेळ आजसाठी उलटून गेली आहे. आपण उद्यासाठी ही भेट नियोजित करू शकता.`
            : language === 'hi'
            ? `${slot.label} का समय आज समाप्त हो चुका है। हम इसे कल के लिए निर्धारित कर सकते हैं।`
            : `The ${slot.label} window has already passed for today. We can schedule this visit for Tomorrow.`,
        primaryBtn: language === 'mr' ? 'उद्यासाठी ठरवा' : language === 'hi' ? 'कल के लिए निर्धारित करें' : 'Schedule for Tomorrow',
        onPrimary: () => {
          setInfoModalVisible(false);
          setSelectedDate('Tomorrow');
        },
      });
      setInfoModalVisible(true);
      return;
    }
    setSelectedSlot(slot);
  };

  useEffect(() => {
    if (service) {
      const matched = getMatchedServiceName(service);
      if (matched) {
        setSelectedServices([matched]);
        setVisitReasonId(inferReasonFromServices([matched]));
      }
    }
  }, [service]);

  const applyVisitReason = (reasonId: string) => {
    setVisitReasonId(reasonId);
    const reason = VISIT_REASONS.find((r) => r.id === reasonId);
    if (!reason) return;
    if (reason.services.length > 0) {
      setSelectedServices(reason.services);
    } else {
      // Other — clear auto services; user can pick manually + write reason
      setSelectedServices([]);
    }
    if (reasonId !== 'other') setOtherReasonText('');
  };

  // Custom Success Modal
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const stored = await getStoredUser();
        if (!stored) {
          router.replace('/login');
          return;
        }
        setUser(stored);
        if (stored.latitude && stored.longitude) {
          setDoorstepGps({
            lat: Number(stored.latitude),
            lng: Number(stored.longitude),
            accuracy: stored.locationAccuracy ? Number(stored.locationAccuracy) : null,
          });
        }

        const members = await fetchFamilyMembers(stored.id);
        setFamilyMembers(members);
        if (!selectedMemberId && members.length > 0) {
          setSelectedMemberId(members[0].id);
        }
      } catch (err) {
        console.warn('Failed to load booking context:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedMemberId]);

  const toggleService = (title: string) => {
    if (selectedServices.includes(title)) {
      if (selectedServices.length > 1) {
        setSelectedServices(selectedServices.filter((s) => s !== title));
      }
    } else {
      setSelectedServices([...selectedServices, title]);
    }
  };

  const captureDoorstepGps = async () => {
    setCapturingGps(true);
    try {
      const isEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!isEnabled && Platform.OS === 'android') {
        await Location.enableNetworkProviderAsync().catch(() => null);
      }

      const { status } = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: 'denied' }));
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Doorstep GPS ensures the visiting ASHA worker can navigate directly to your house without calling for directions.'
        );
        setCapturingGps(false);
        return;
      }

      // Prioritize high precision GPS satellite fix
      let position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      }).catch(async () => {
        return await Location.getLastKnownPositionAsync();
      });

      if (position?.coords) {
        setDoorstepGps({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy ?? null,
        });
        Alert.alert(
          'Doorstep Location Pinned! 📍',
          `Exact GPS coordinates captured (${position.coords.latitude.toFixed(4)}°N, ${position.coords.longitude.toFixed(4)}°E ±${Math.round(
            position.coords.accuracy || 10
          )}m). Turn-by-turn navigation is ready for the health worker.`
        );
      }
    } catch (err: any) {
      console.warn('GPS capture error:', err);
      Alert.alert('GPS Notice', 'Could not get current location fix. Please make sure GPS is turned on.');
    } finally {
      setCapturingGps(false);
    }
  };

  const handleBook = async () => {
    if (!selectedMemberId) {
      setInfoModalConfig({
        badgeTag: 'SELECTION REQUIRED',
        title: 'Select Family Member',
        message: 'Please choose which registered family member this healthcare visit is for.',
        primaryBtn: 'Got It',
        onPrimary: () => setInfoModalVisible(false),
      });
      setInfoModalVisible(true);
      return;
    }

    if (!visitReasonId) {
      setInfoModalConfig({
        badgeTag: 'REASON REQUIRED',
        title: 'Why is this visit needed?',
        message:
          'Please select the reason for this doorstep visit (e.g. newborn check-up, vaccination, fever). Child Vaccination is not selected by default.',
        primaryBtn: 'Got It',
        onPrimary: () => setInfoModalVisible(false),
      });
      setInfoModalVisible(true);
      return;
    }

    if (visitReasonId === 'other' && !otherReasonText.trim()) {
      setInfoModalConfig({
        badgeTag: 'REASON REQUIRED',
        title: 'Describe the visit reason',
        message: 'Please write a short reason so the ASHA worker knows why they are visiting.',
        primaryBtn: 'Got It',
        onPrimary: () => setInfoModalVisible(false),
      });
      setInfoModalVisible(true);
      return;
    }

    if (selectedServices.length === 0) {
      setInfoModalConfig({
        badgeTag: 'SERVICE REQUIRED',
        title: 'Select Healthcare Service',
        message: 'Please choose at least one healthcare service that matches your visit reason.',
        primaryBtn: 'Got It',
        onPrimary: () => setInfoModalVisible(false),
      });
      setInfoModalVisible(true);
      return;
    }

    setSubmitting(true);
    try {
      if (!user) return;

      const dateObj = new Date();
      if (selectedDate === 'Tomorrow') {
        dateObj.setDate(dateObj.getDate() + 1);
      } else if (selectedDate === 'In 2 Days') {
        dateObj.setDate(dateObj.getDate() + 2);
      }
      const dateString = dateObj.toISOString().split('T')[0];

      const reasonLabel =
        visitReasonId === 'other'
          ? otherReasonText.trim()
          : VISIT_REASONS.find((r) => r.id === visitReasonId)?.label || visitReasonId;

      // Include reason so ASHA / admin see why the visit was requested (not just a default vaccine tag)
      const servicesWithReason = [
        ...selectedServices,
        `Visit reason: ${reasonLabel}`,
      ];

      const res = await bookAppointmentRequest({
        userId: user.id,
        familyMemberId: selectedMemberId,
        requestedServices: servicesWithReason,
        preferredDate: dateString,
        preferredStartTime: selectedSlot.start,
        preferredEndTime: selectedSlot.end,
        priority: bookingPriority,
        latitude: doorstepGps?.lat ?? (user.latitude ? Number(user.latitude) : null),
        longitude: doorstepGps?.lng ?? (user.longitude ? Number(user.longitude) : null),
        locationAccuracy: doorstepGps?.accuracy ?? (user.locationAccuracy ? Number(user.locationAccuracy) : null),
      });

      if (res.success) {
        setSuccessModalVisible(true);
      } else {
        setModalErrorMessage(res.error || 'Could not submit service request.');
        setErrorModalVisible(true);
      }
    } catch (err: any) {
      setModalErrorMessage('Unable to reach health platform server.');
      setErrorModalVisible(true);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedMember = familyMembers.find((m) => m.id === selectedMemberId);

  const suggestedReasonIds = useMemo(
    () => getSuggestedReasonIds(selectedMember),
    [selectedMember]
  );
  const suggestedReasons = useMemo(
    () => VISIT_REASONS.filter((r) => suggestedReasonIds.includes(r.id)),
    [suggestedReasonIds]
  );
  const selectedReasonMeta = VISIT_REASONS.find((r) => r.id === visitReasonId);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Top App Bar */}
        <View style={styles.topNav}>
          <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>
            {language === 'mr' ? 'घरपोच आरोग्य सेवा बुक करा' : language === 'hi' ? 'घर पर स्वास्थ्य सेवा बुक करें' : 'Book Doorstep Healthcare'}
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.headerSubtitle}>
          {language === 'mr'
            ? 'तुमच्या सोयीच्या वेळेत नोंदणीकृत पत्त्यावर अधिकृत आशा/एएनएम आरोग्य सेविकेची भेट निश्चित करा.'
            : language === 'hi'
            ? 'अपनी सुविधानुसार समय पर पंजीकृत पते पर अधिकृत आशा/एएनएम कार्यकर्ता की गृह-भेंट तय करें।'
            : 'Schedule an authorized ASHA/ANM health worker visit to your registered address at your preferred time window.'}
        </Text>

        {/* 1. Family Member Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'mr' ? '१. कुटुंब सदस्य निवडा' : language === 'hi' ? '1. परिवार के सदस्य का चयन करें' : '1. Select Family Member'}
          </Text>
          {familyMembers.length === 0 ? (
            <TouchableOpacity
              style={styles.addMemberPrompt}
              onPress={() => router.push('/add-family-member')}
            >
              <Text style={styles.addMemberPromptText}>
                {language === 'mr' ? '+ कृपया प्रथम कुटुंब सदस्य जोडा' : language === 'hi' ? '+ कृपया पहले परिवार के सदस्य को पंजीकृत करें' : '+ Please register a family member first'}
              </Text>
            </TouchableOpacity>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.memberChips}>
              {familyMembers.map((m) => {
                const isSelected = m.id === selectedMemberId;
                const memberDispName = tName(m.fullName);
                return (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => setSelectedMemberId(m.id)}
                    style={[styles.memberChip, isSelected && styles.memberChipActive]}
                  >
                    <View style={[styles.miniAvatar, isSelected && styles.miniAvatarActive]}>
                      <Text style={[styles.miniAvatarText, isSelected && { color: '#FFFFFF' }]}>
                        {memberDispName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <Text style={[styles.memberChipName, isSelected && styles.memberChipNameActive]}>
                        {memberDispName}
                      </Text>
                      <Text style={styles.memberChipRel}>
                        {translateRelationship(m.relationship, language)} {m.pregnant ? '(ANC)' : ''}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {selectedMember && (selectedMember.pregnant || selectedMember.highRisk) && (
            <View style={styles.priorityNotice}>
              <Ionicons name="alert-circle" size={16} color={colors.coral} />
              <Text style={styles.priorityNoticeText}>
                {selectedMember.pregnant
                  ? (language === 'mr' ? 'प्रसूतीपूर्व काळजी: स्मार्ट वाटपात उच्च प्राधान्य दिले.' : language === 'hi' ? 'प्रसवपूर्व देखभाल: स्मार्ट आवंटन में उच्च प्राथमिकता दी गई।' : 'Antenatal care detected: Assigned high priority in the allocation engine.')
                  : (language === 'mr' ? 'विशेष वैद्यकीय देखरेख: उच्च प्राधान्य दिले.' : language === 'hi' ? 'विशेष स्वास्थ्य निगरानी: उच्च प्राथमिकता दी गई।' : 'High clinical watch: Assigned high priority in the allocation engine.')}
              </Text>
            </View>
          )}
        </View>

        {/* 2. Visit reason — required so Child Vaccination is not assumed */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'mr'
              ? '२. भेटीचे कारण काय आहे?'
              : language === 'hi'
                ? '2. इस भेंट का कारण क्या है?'
                : '2. Why do you need this visit?'}
          </Text>
          <Text style={styles.subtext}>
            {language === 'mr'
              ? 'कृपया कारण निवडा — बाल लसीकरण डीफॉल्ट नाही. खाली सूचना दिल्या आहेत.'
              : language === 'hi'
                ? 'कृपया कारण चुनें — बाल टीकाकरण डिफ़ॉल्ट नहीं है। नीचे सुझाव दिए गए हैं।'
                : 'Pick a reason first — Child Vaccination is not assumed. Suggestions below are based on who you selected.'}
          </Text>

          {suggestedReasons.length > 0 ? (
            <View style={styles.suggestBox}>
              <View style={styles.suggestHeader}>
                <Ionicons name="bulb-outline" size={16} color={colors.primary} />
                <Text style={styles.suggestTitle}>
                  {selectedMember
                    ? `Suggested for ${tName(selectedMember.fullName)}`
                    : 'Suggested for you'}
                </Text>
              </View>
              {suggestedReasons.map((reason) => {
                const active = visitReasonId === reason.id;
                return (
                  <TouchableOpacity
                    key={`sug-${reason.id}`}
                    style={[styles.suggestCard, active && styles.suggestCardActive]}
                    onPress={() => applyVisitReason(reason.id)}
                    activeOpacity={0.88}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.suggestCardTitle, active && styles.suggestCardTitleActive]}>
                        {reason.label}
                      </Text>
                      <Text style={styles.suggestCardTip}>{reason.tip}</Text>
                    </View>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'arrow-forward-circle-outline'}
                      size={22}
                      color={active ? colors.primary : colors.inkFaint}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          <Text style={styles.allReasonsLabel}>
            {language === 'mr' ? 'इतर सर्व कारणे' : language === 'hi' ? 'अन्य सभी कारण' : 'All visit reasons'}
          </Text>
          <View style={styles.reasonGrid}>
            {VISIT_REASONS.map((reason) => {
              const active = visitReasonId === reason.id;
              const isSuggested = suggestedReasonIds.includes(reason.id);
              return (
                <TouchableOpacity
                  key={reason.id}
                  style={[
                    styles.reasonChip,
                    active && styles.reasonChipActive,
                    isSuggested && !active && styles.reasonChipSuggested,
                  ]}
                  onPress={() => applyVisitReason(reason.id)}
                  activeOpacity={0.85}
                >
                  {isSuggested ? (
                    <Text style={styles.reasonSuggestedTag}>SUGGESTED</Text>
                  ) : null}
                  <Text style={[styles.reasonChipText, active && styles.reasonChipTextActive]}>
                    {reason.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {selectedReasonMeta && visitReasonId !== 'other' ? (
            <View style={styles.reasonHint}>
              <Ionicons name="information-circle" size={16} color={colors.primary} />
              <Text style={styles.reasonHintText}>{selectedReasonMeta.tip}</Text>
            </View>
          ) : null}

          {visitReasonId === 'other' ? (
            <TextInput
              style={styles.reasonInput}
              placeholder="Briefly describe why you need the ASHA visit…"
              placeholderTextColor={colors.inkFaint}
              value={otherReasonText}
              onChangeText={setOtherReasonText}
              multiline
            />
          ) : null}
        </View>

        {/* 3. Healthcare Service Needed */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'mr' ? '३. आवश्यक आरोग्य सेवा' : language === 'hi' ? '3. आवश्यक स्वास्थ्य सेवाएं' : '3. Required Healthcare Services'}
          </Text>
          <Text style={styles.subtext}>
            {language === 'mr'
              ? 'कारणानुसार सेवा सुचवल्या आहेत — गरज असल्यास बदला:'
              : language === 'hi'
                ? 'कारण के अनुसार सेवाएं सुझाई गई हैं — ज़रूरत हो तो बदलें:'
                : 'Suggested from your reason — adjust if needed:'}
          </Text>

          <View style={styles.servicesGrid}>
            {localizedServices.map((svc) => {
              const isSelected = selectedServices.includes(svc.canonical);
              return (
                <TouchableOpacity
                  key={svc.id}
                  style={[styles.serviceOption, isSelected && styles.serviceOptionActive]}
                  onPress={() => toggleService(svc.canonical)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.serviceIconBox, isSelected && styles.serviceIconBoxActive]}>
                    <Ionicons
                      name={svc.icon as any}
                      size={20}
                      color={isSelected ? colors.primaryDark : colors.icon}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.serviceTitle, isSelected && styles.serviceTitleActive]}>
                      {svc.title}
                    </Text>
                    <Text style={styles.serviceDesc}>{svc.desc}</Text>
                  </View>
                  <Ionicons
                    name={isSelected ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={isSelected ? colors.primary : colors.inkFaint}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 4. Availability / Preferred Time Slot */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'mr' ? '४. उपलब्धतेची पसंतीची वेळ' : language === 'hi' ? '4. पसंदीदा समय उपलब्धता' : '4. Preferred Time Availability'}
          </Text>
          <Text style={styles.subtext}>
            {language === 'mr' ? 'आशा सेविका तुमच्या निवडलेल्या वेळेत घरी भेट देतील:' : language === 'hi' ? 'आशा कार्यकर्ता आपके चुने गए समय में घर आएंगी:' : 'ASHA workers visit households during your chosen availability window:'}
          </Text>

          {/* Date Selector with Real Dates & Availability Status */}
          <View style={styles.dateSelectorRow}>
            {datesConfig.options.map((d) => {
              const isSelected = selectedDate === d.key;
              const displayDateLabel =
                d.key === 'Today'
                  ? (language === 'mr' ? 'आज' : language === 'hi' ? 'आज' : 'Today')
                  : d.key === 'Tomorrow'
                  ? (language === 'mr' ? 'उद्या' : language === 'hi' ? 'कल' : 'Tomorrow')
                  : (language === 'mr' ? '२ दिवसांत' : language === 'hi' ? '2 दिनों में' : 'In 2 Days');

              return (
                <TouchableOpacity
                  key={d.key}
                  style={[
                    styles.dateChip,
                    isSelected && styles.dateChipActive,
                    !d.available && styles.dateChipDisabled,
                  ]}
                  onPress={() => handleSelectDate(d.key)}
                  activeOpacity={d.available ? 0.8 : 0.9}
                >
                  <Text
                    style={[
                      styles.dateChipText,
                      isSelected && styles.dateChipTextActive,
                      !d.available && styles.dateChipTextDisabled,
                    ]}
                  >
                    {displayDateLabel}
                  </Text>
                  <Text
                    style={[
                      styles.dateChipSub,
                      isSelected && styles.dateChipSubActive,
                      !d.available && styles.dateChipSubDisabled,
                    ]}
                  >
                    {d.available ? d.dateStr : (language === 'mr' ? 'बंद' : language === 'hi' ? 'समाप्त' : 'Closed')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Same-day Closed Notice Banner */}
          {!datesConfig.isTodayBookable && (
            <View style={styles.cutoffNoticeBanner}>
              <Ionicons name="time-outline" size={15} color="#0F766E" />
              <Text style={styles.cutoffNoticeText}>
                {language === 'mr'
                  ? 'आजच्या बुकिंगची वेळ संपली आहे (आशा सेविकेची वेळ सकाळी ८:३० ते संध्याकाळी ५:००). बुकिंग उद्यासाठी केले जात आहे.'
                  : language === 'hi'
                  ? 'आज की बुकिंग का समय समाप्त हो गया है (आशा समय 8:30 AM – 5:00 PM)। बुकिंग कल के लिए निर्धारित की जा रही है।'
                  : 'Same-day booking cutoff has passed (ASHA hours 8:30 AM – 5:00 PM). Booking is scheduled for Tomorrow.'}
              </Text>
            </View>
          )}

          {/* Time Slot Cards in Chronological Order with Real-Time Availability */}
          <View style={styles.timeSlotList}>
            {TIME_SLOTS.map((slot) => {
              const isSelected = selectedSlot.id === slot.id;
              const status = getSlotAvailability(slot, selectedDate);
              const isAvailable = status.available;

              const slotNoteText = !isAvailable
                ? (language === 'mr' ? 'आजची बुकिंग वेळ समाप्त' : language === 'hi' ? 'आज के लिए बुकिंग समाप्त' : 'Booking window closed for today')
                : slot.id === 'slot-morning'
                ? (language === 'mr' ? 'सकाळची वेळ' : language === 'hi' ? 'सुबह का समय' : 'Early Morning Slot')
                : slot.id === 'slot-midday'
                ? (language === 'mr' ? 'दुपारची वेळ (शिफारस)' : language === 'hi' ? 'दोपहर का समय (सुझावित)' : 'Midday Slot (Recommended)')
                : (language === 'mr' ? 'संध्याकाळची वेळ' : language === 'hi' ? 'अपराह्न का समय' : 'Afternoon Slot');

              return (
                <TouchableOpacity
                  key={slot.id}
                  style={[
                    styles.slotCard,
                    isSelected && isAvailable && styles.slotCardActive,
                    !isAvailable && styles.slotCardDisabled,
                  ]}
                  onPress={() => handleSelectSlot(slot)}
                  activeOpacity={isAvailable ? 0.85 : 1}
                >
                  <Ionicons
                    name={
                      !isAvailable
                        ? 'close-circle-outline'
                        : isSelected
                        ? 'radio-button-on'
                        : 'radio-button-off'
                    }
                    size={20}
                    color={
                      !isAvailable
                        ? '#94A3B8'
                        : isSelected
                        ? colors.primary
                        : colors.inkFaint
                    }
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text
                        style={[
                          styles.slotLabel,
                          isSelected && isAvailable && styles.slotLabelActive,
                          !isAvailable && styles.slotLabelDisabled,
                        ]}
                      >
                        {slot.label}
                      </Text>
                      {!isAvailable && (
                        <View style={styles.expiredBadge}>
                          <Text style={styles.expiredBadgeText}>
                            {language === 'mr' ? 'वेळ उलटली' : language === 'hi' ? 'समय समाप्त' : 'Passed'}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.slotNote,
                        !isAvailable && { color: '#94A3B8' },
                      ]}
                    >
                      {slotNoteText}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.slotBadge,
                      !isAvailable && { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.slotBadgeText,
                        !isAvailable && { color: '#94A3B8' },
                      ]}
                    >
                      {slot.start}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 4. Doorstep Address Confirmation */}
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>
              {language === 'mr' ? '५. भेट देण्याचा घरचा पत्ता' : language === 'hi' ? '5. स्वास्थ्य कार्यकर्ता के आने का पता' : '5. Doorstep Visit Address'}
            </Text>
            {doorstepGps ? (
              <View style={styles.gpsActiveBadge}>
                <Ionicons name="checkmark-circle" size={12} color="#059669" />
                <Text style={styles.gpsActiveBadgeText}>
                  {language === 'mr' ? 'GPS निश्चित' : language === 'hi' ? 'GPS पिन किया' : 'GPS Pinned'}
                </Text>
              </View>
            ) : null}
          </View>
          <View style={styles.addressBox}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.addressText}>{translateLocation(user?.address, language)}</Text>
              <Text style={styles.wardText}>
                {translateLocation(user?.village || user?.serviceArea, language)} {user?.pincode ? `· ${language === 'mr' ? 'पिनकोड' : language === 'hi' ? 'पिनकोड' : 'Pincode'} ${user?.pincode}` : ''}
              </Text>
            </View>
          </View>

          {/* Doorstep Live GPS Status & Action */}
          <View style={styles.gpsContainer}>
            {doorstepGps ? (
              <View style={styles.gpsInfoCard}>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Ionicons name="navigate" size={13} color="#0D9488" />
                    <Text style={styles.gpsCoordsLabel}>
                      {language === 'mr' ? 'थेट GPS नेव्हिगेशन सज्ज' : language === 'hi' ? 'टर्न-बाय-टर्न GPS तैयार' : 'Turn-by-Turn GPS Ready'}
                    </Text>
                  </View>
                  <Text style={styles.gpsCoordsText}>
                    {doorstepGps.lat.toFixed(4)}°N, {doorstepGps.lng.toFixed(4)}°E
                    {doorstepGps.accuracy ? ` (±${Math.round(doorstepGps.accuracy)}m)` : ''}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.btnRePinGps}
                  activeOpacity={0.8}
                  onPress={captureDoorstepGps}
                  disabled={capturingGps}
                >
                  {capturingGps ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <>
                      <Ionicons name="refresh" size={12} color={colors.primary} />
                      <Text style={styles.btnRePinGpsText}>
                        {language === 'mr' ? 'पुन्हा पिन करा' : language === 'hi' ? 'फिर से पिन करें' : 'Re-pin'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.btnCaptureGps}
                activeOpacity={0.85}
                onPress={captureDoorstepGps}
                disabled={capturingGps}
              >
                {capturingGps ? (
                  <ActivityIndicator size="small" color="#0F766E" />
                ) : (
                  <>
                    <Ionicons name="locate-outline" size={16} color="#0F766E" />
                    <Text style={styles.btnCaptureGpsText}>
                      {language === 'mr' ? 'थेट घराचे GPS पिन करा (शिफारस)' : language === 'hi' ? 'लाइव डोरस्टेप GPS पिन करें (सुझावित)' : 'Pin Live Doorstep GPS (Recommended)'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            <Text style={styles.gpsHelpText}>
              {language === 'mr'
                ? 'यामुळे आरोग्य सेविकेला कोणतीही दिशा न विचारता थेट तुमच्या दारापर्यंत पोहोचता येते.'
                : language === 'hi'
                ? 'इससे स्वास्थ्य कार्यकर्ता सीधे आपके घर के दरवाजे तक बिना रास्ता पूछे पहुंच सकती हैं।'
                : 'Allows the visiting health worker to navigate directly to your house doorstep via turn-by-turn routing.'}
            </Text>
          </View>
        </View>

        {/* Submit Booking */}
        <TouchableOpacity
          style={styles.bookBtn}
          activeOpacity={0.88}
          onPress={handleBook}
          disabled={submitting}
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bookGradient}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.bookBtnText}>
                  {language === 'mr' ? 'भेटीची विनंती निश्चित करा' : language === 'hi' ? 'भेंट का अनुरोध पक्का करें' : 'Confirm Visit Request'}
                </Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Success Modal */}
      <StatusModal
        visible={successModalVisible}
        type="success"
        badgeTag={language === 'mr' ? 'घरोघरी भेट निश्चित केली' : language === 'hi' ? 'डोरस्टेप भेंट निर्धारित' : 'DOORSTEP VISIT SCHEDULED'}
        title={language === 'mr' ? 'विनंती पाठवली! 🎉' : language === 'hi' ? 'अनुरोध दर्ज हुआ! 🎉' : 'Request Submitted! 🎉'}
        message={
          language === 'mr'
            ? 'तुमची भेट विनंती नोंदवली गेली आहे. स्मार्ट वाटप प्रणाली तुमच्या घरासाठी उपलब्ध आशा सेविकेला नियुक्त करत आहे.'
            : language === 'hi'
            ? 'आपका अनुरोध दर्ज कर लिया गया है। स्मार्ट आवंटन प्रणाली आपके घर के लिए उपलब्ध आशा कार्यकर्ता से मिलान कर रही है।'
            : 'Your visit request has been logged. The Smart Allocation Engine is matching an available ASHA worker for your doorstep.'
        }
        bulletPoints={[
          `${language === 'mr' ? 'वेळ:' : language === 'hi' ? 'समय:' : 'Time Window:'} ${selectedSlot.label}`,
          `${language === 'mr' ? 'कारण:' : language === 'hi' ? 'कारण:' : 'Reason:'} ${
            visitReasonId === 'other'
              ? otherReasonText.trim()
              : VISIT_REASONS.find((r) => r.id === visitReasonId)?.label || '—'
          }`,
          `${language === 'mr' ? 'सेवा:' : language === 'hi' ? 'सेवा:' : 'Service:'} ${selectedServices.map((s) => translateService(s, language)).join(', ')}`,
          `${language === 'mr' ? 'रुग्ण:' : language === 'hi' ? 'मरीज:' : 'Recipient:'} ${tName(selectedMember?.fullName) || (language === 'mr' ? 'कुटुंब सदस्य' : language === 'hi' ? 'परिवार सदस्य' : 'Family Member')}`,
        ]}
        primaryButtonText={language === 'mr' ? 'भेटीची स्थिती पहा' : language === 'hi' ? 'भेंट की स्थिति देखें' : 'View Visit Status'}
        onPrimaryPress={() => {
          setSuccessModalVisible(false);
          router.replace('/(tabs)/appointments');
        }}
      />

      {/* Error Modal */}
      <StatusModal
        visible={errorModalVisible}
        type="error"
        badgeTag="BOOKING NOTICE"
        title="Could Not Complete"
        message={modalErrorMessage || 'Failed to submit service request.'}
        primaryButtonText="Try Again"
        onPrimaryPress={() => setErrorModalVisible(false)}
      />

      {/* Guidance / Info Modal */}
      <StatusModal
        visible={infoModalVisible}
        type="info"
        badgeTag={infoModalConfig.badgeTag || 'NOTICE'}
        title={infoModalConfig.title}
        message={infoModalConfig.message}
        primaryButtonText={infoModalConfig.primaryBtn || 'OK'}
        onPrimaryPress={infoModalConfig.onPrimary}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
    paddingBottom: 50,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 4,
  },
  suggestBox: {
    marginTop: 10,
    marginBottom: 12,
    backgroundColor: '#F0FDFA',
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: '#99F6E4',
    gap: 8,
  },
  suggestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  suggestTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  suggestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  suggestCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  suggestCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  suggestCardTitleActive: {
    color: colors.primaryDark,
  },
  suggestCardTip: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 3,
    lineHeight: 16,
  },
  allReasonsLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkFaint,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  reasonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 0,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
  },
  reasonChipSuggested: {
    borderColor: '#5EEAD4',
    backgroundColor: '#F0FDFA',
  },
  reasonChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  reasonSuggestedTag: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  reasonChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  reasonChipTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  reasonHint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderRadius: radius.sm,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  reasonHintText: {
    flex: 1,
    fontSize: 12,
    color: colors.primaryDark,
    lineHeight: 16,
    fontWeight: '600',
  },
  reasonInput: {
    marginTop: 10,
    minHeight: 72,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 12,
    fontSize: 14,
    color: colors.ink,
    textAlignVertical: 'top',
    backgroundColor: colors.bg,
  },
  subtext: {
    fontSize: 12,
    color: colors.inkSoft,
    marginBottom: 10,
  },
  memberChips: {
    gap: 8,
    paddingVertical: 6,
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    gap: 8,
  },
  memberChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatarActive: {
    backgroundColor: colors.primary,
  },
  miniAvatarText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  memberChipName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  memberChipNameActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  memberChipRel: {
    fontSize: 10,
    color: colors.inkSoft,
  },
  addMemberPrompt: {
    padding: 12,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    alignItems: 'center',
  },
  addMemberPromptText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  priorityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.coralSoft,
    padding: 8,
    borderRadius: radius.sm,
    marginTop: 10,
  },
  priorityNoticeText: {
    fontSize: 11,
    color: colors.coral,
    fontWeight: '700',
  },
  servicesGrid: {
    gap: 8,
  },
  serviceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    padding: 12,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  serviceOptionActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  serviceIconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceIconBoxActive: {
    backgroundColor: colors.surfaceTint,
  },
  serviceTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  serviceTitleActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  serviceDesc: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
  },
  dateSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  dateChip: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  dateChipDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.7,
  },
  dateChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  dateChipTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  dateChipTextDisabled: {
    color: '#94A3B8',
  },
  dateChipSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  dateChipSubActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  dateChipSubDisabled: {
    color: '#DC2626',
    fontWeight: '700',
  },
  cutoffNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radius.sm,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  cutoffNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#0F766E',
    lineHeight: 15,
    fontWeight: '500',
  },
  timeSlotList: {
    gap: 8,
  },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotCardActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  slotCardDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    opacity: 0.65,
  },
  slotLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  slotLabelActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  slotLabelDisabled: {
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  slotNote: {
    fontSize: 10,
    color: colors.inkSoft,
    marginTop: 1,
  },
  expiredBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  expiredBadgeText: {
    fontSize: 9,
    color: '#DC2626',
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  slotBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  addressBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceTint,
    padding: 12,
    borderRadius: radius.md,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  addressText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  wardText: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  gpsActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  gpsActiveBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  gpsContainer: {
    marginTop: 10,
  },
  gpsInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: radius.md,
    padding: 10,
    gap: 8,
  },
  gpsCoordsLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  gpsCoordsText: {
    fontSize: 11,
    color: '#115E59',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  btnRePinGps: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
  },
  btnRePinGpsText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  btnCaptureGps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#5EEAD4',
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  btnCaptureGpsText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F766E',
  },
  gpsHelpText: {
    fontSize: 10,
    color: colors.inkFaint,
    marginTop: 6,
    lineHeight: 14,
  },
  bookBtn: {
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: spacing.sm,
    ...shadow.floating,
  },
  bookGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
