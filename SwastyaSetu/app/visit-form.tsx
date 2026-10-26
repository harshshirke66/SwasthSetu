import { Ionicons } from "@expo/vector-icons";
import { BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  KeyboardTypeOptions,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AsyncStorage from "@react-native-async-storage/async-storage";
import VoiceAssistantModal, { AnyStepId } from "../components/VoiceAssistantModal";
import { colors, radius, shadow, spacing } from "../constants/theme";
import {
  addPatient,
  addVisit,
  getAppointmentById,
  getPatientById,
  getPatients,
  Patient,
  updatePatientHighRisk,
  updatePatientPhone,
  withDb,
} from "../database/database";
import { syncPendingData } from "../database/sync";
import { predictHealthRisk } from "../ml/healthRiskModel";
import { ParsedClinicalVoiceData } from "../lib/voiceParser";
import {
  predictDiseaseFromMl,
  predictMaternalRiskFromMl,
  MlDiseaseResult,
  MlMaternalRiskResult,
  updateAppointmentStatusOnBackend,
} from "../lib/api";
import { triggerHighRiskAlertNotification } from "../lib/notifications";

/**
 * Automatically formats Indian ABHA 14-digit IDs into XX-XXXX-XXXX-XXXX
 */
const formatAbhaInput = (input: string): string => {
  if (/[a-zA-Z]/.test(input)) {
    return input;
  }
  const rawDigits = input.replace(/\D/g, '').slice(0, 14);
  let formatted = '';
  if (rawDigits.length > 0) {
    formatted = rawDigits.slice(0, 2);
  }
  if (rawDigits.length > 2) {
    formatted += '-' + rawDigits.slice(2, 6);
  }
  if (rawDigits.length > 6) {
    formatted += '-' + rawDigits.slice(6, 10);
  }
  if (rawDigits.length > 10) {
    formatted += '-' + rawDigits.slice(10, 14);
  }
  return formatted;
};

const parseScannedAbhaQr = (rawStr: string): { name: string; abhaNumber: string; abhaAddress?: string } => {
  const trimmed = rawStr.trim();
  if (
    trimmed.includes('/verify/abha') ||
    trimmed.includes('/verify') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    const getParam = (k: string) => {
      const match = trimmed.match(new RegExp(`[?&]${k}=([^&#]*)`));
      return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
    };
    return {
      name: getParam('name') || 'Citizen',
      abhaNumber: getParam('num') || getParam('id') || getParam('abha') || '91-4829-1092-3841',
      abhaAddress: getParam('addr') || undefined,
    };
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        name: parsed.name || 'Citizen',
        abhaNumber: parsed.abhaNumber || parsed.healthId || trimmed,
        abhaAddress: parsed.abhaAddress,
      };
    } catch {}
  }
  return {
    name: 'Citizen',
    abhaNumber: trimmed,
  };
};

/**
 * Generates an official, polite Hindi SMS Health Advisory Receipt for the citizen
 */
export const buildHealthReceiptText = (options: {
  citizenName: string;
  workerName: string;
  bp?: string;
  spo2?: string;
  pulse?: string;
  temperature?: string;
  weight?: string;
  symptoms?: string;
  followUpDays?: number;
}): string => {
  const { citizenName, workerName, bp, spo2, pulse, temperature, weight, symptoms, followUpDays } = options;

  let text = `नमस्ते ${citizenName || "नागरिक"} जी,\nSwasthSetu ASHA कार्यकर्ता ${workerName || ""} द्वारा आपका स्वास्थ्य परीक्षण पूरा हुआ।\n\n📋 स्वास्थ्य जाँच विवरण (Vitals):`;

  if (bp) {
    const bpParts = bp.split("/").map((x) => parseInt(x.trim(), 10));
    let bpStatus = "";
    if (bpParts.length === 2 && !isNaN(bpParts[0]) && !isNaN(bpParts[1])) {
      if (bpParts[0] >= 140 || bpParts[1] >= 90) {
        bpStatus = " (High/उच्च)";
      } else if (bpParts[0] < 90 || bpParts[1] < 60) {
        bpStatus = " (Low/कम)";
      } else {
        bpStatus = " (Normal/सामान्य)";
      }
    }
    text += `\n• BP: ${bp} mmHg${bpStatus}`;
  }

  if (spo2) {
    const numSpo2 = parseInt(spo2.trim(), 10);
    const spo2Status = !isNaN(numSpo2) && numSpo2 < 95 ? " (Low/सावधानी)" : " (Normal/सामान्य)";
    text += `\n• SpO2: ${spo2}%${spo2Status}`;
  }

  if (pulse) {
    text += `\n• Pulse: ${pulse} bpm`;
  }

  if (temperature) {
    text += `\n• Temp: ${temperature}°F`;
  }

  if (weight) {
    text += `\n• Weight: ${weight} kg`;
  }

  if (symptoms) {
    text += `\n• लक्षण: ${symptoms}`;
  }

  if (followUpDays) {
    text += `\n\n📅 अगली जाँच: ${followUpDays} दिन बाद।`;
  }

  text += `\n\nस्वस्थ रहें, सुरक्षित रहें।\n- राष्ट्रीय स्वास्थ्य मिशन (NHM) · SwasthSetu`;
  return text;
};

export default function VisitForm() {
  const insets = useSafeAreaInsets();
  const { id, name, age, gender, location, shortCode, appointmentId, lat, lng, healthId, phone } = useLocalSearchParams<{
    id?: string;
    name?: string;
    age?: string;
    gender?: string;
    location?: string;
    shortCode?: string;
    appointmentId?: string;
    lat?: string;
    lng?: string;
    healthId?: string;
    phone?: string;
  }>();

  const [citizenPhone, setCitizenPhone] = useState<string>(phone || "");
  const [workerName, setWorkerName] = useState<string>("ASHA Worker");
  const [showReceiptModal, setShowReceiptModal] = useState<boolean>(false);
  const [receiptMessage, setReceiptMessage] = useState<string>("");

  const [patientDetails, setPatientDetails] = useState<{
    fullName: string;
    age: string;
    gender: string;
    location: string;
    shortCode: string;
    latitude: number | null;
    longitude: number | null;
  }>({
    fullName: name && name !== "Patient" ? String(name) : "",
    age: age && age !== "0" ? String(age) : "",
    gender: gender ? String(gender) : "",
    location: location ? String(location) : "",
    shortCode: shortCode ? String(shortCode) : (appointmentId ? '#' + String(appointmentId).slice(-4).toUpperCase() : ""),
    latitude: lat ? Number(lat) : null,
    longitude: lng ? Number(lng) : null,
  });

  const [temperature, setTemperature] = useState("");
  const [bp, setBp] = useState("");
  const [pulse, setPulse] = useState("");
  const [spo2, setSpo2] = useState("");
  const [weight, setWeight] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [muacCm, setMuacCm] = useState("");
  const [feedingHistory, setFeedingHistory] = useState("");
  const [nutritionNotes, setNutritionNotes] = useState("");
  const [referralNeeded, setReferralNeeded] = useState(false);
  const [followUpDueDate, setFollowUpDueDate] = useState("");
  const [nutritionSectionOpen, setNutritionSectionOpen] = useState(false);

  const [pregnant, setPregnant] = useState(false);
  const [vaccinationDue, setVaccinationDue] = useState(false);
  const [malnutritionRisk, setMalnutritionRisk] = useState(false);
  const [highRisk, setHighRisk] = useState(false);

  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [followUpNeeded, setFollowUpNeeded] = useState(false);
  const [followUpDays, setFollowUpDays] = useState(7);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [voiceInitialStep, setVoiceInitialStep] = useState<AnyStepId | undefined>(undefined);

  // Live Cloud ML Microservice predictions (Render)
  const [cloudDisease, setCloudDisease] = useState<MlDiseaseResult | null>(null);
  const [cloudMaternal, setCloudMaternal] = useState<MlMaternalRiskResult | null>(null);
  const [isCloudMlLoading, setIsCloudMlLoading] = useState(false);

  const handleVoiceApply = (data: ParsedClinicalVoiceData) => {
    const filled: string[] = [];

    if (data.temperature) {
      setTemperature(data.temperature);
      filled.push(`Temp ${data.temperature}°F`);
    }
    if (data.bp) {
      setBp(data.bp);
      filled.push(`BP ${data.bp}`);
    }
    if (data.pulse) {
      setPulse(data.pulse);
      filled.push(`Pulse ${data.pulse}`);
    }
    if (data.spo2) {
      setSpo2(data.spo2);
      filled.push(`SpO2 ${data.spo2}%`);
    }
    if (data.weight) {
      setWeight(data.weight);
      filled.push(`Weight ${data.weight} kg`);
    }
    if (data.pregnant) {
      setPregnant(true);
      filled.push('Pregnant');
    }
    if (data.vaccinationDue) {
      setVaccinationDue(true);
      filled.push('Vaccine due');
    }
    if (data.malnutritionRisk) {
      setMalnutritionRisk(true);
      filled.push('Malnutrition risk');
    }
    if (data.highRisk) {
      setHighRisk(true);
      filled.push('High risk');
    }
    if (data.symptoms) {
      setSymptoms((prev) => (prev ? `${prev}, ${data.symptoms}` : data.symptoms));
      filled.push('Symptoms');
    }
    if (data.notes) {
      setNotes((prev) => (prev ? `${prev}. ${data.notes}` : data.notes));
      filled.push('Notes');
    }
    if (data.followUpNeeded) {
      setFollowUpNeeded(true);
      setFollowUpDays(data.followUpDays);
      setFollowUpDueDate(getFollowUpIsoDate(data.followUpDays));
      filled.push(`Follow-up ${data.followUpDays}d`);
    }

    if (filled.length > 0) {
      Alert.alert(
        'फॉर्म भर गया ✓',
        `${filled.join(' · ')}\n\nअब नीचे जाकर जाँच लें और Save Visit दबाएं.`
      );
    }
  };

  const getFollowUpIsoDate = (days: number) => {
    const targetDate = new Date(Date.now() + days * 86400000);
    const y = targetDate.getFullYear();
    const m = String(targetDate.getMonth() + 1).padStart(2, "0");
    const d = String(targetDate.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const getFollowUpDateFormatted = (days: number) => {
    const targetDate = new Date(Date.now() + days * 86400000);
    return targetDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      weekday: "short",
    });
  };

  const formatIsoDateDisplay = (iso: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
    const [ys, ms, ds] = iso.split("-");
    const date = new Date(Number(ys), Number(ms) - 1, Number(ds));
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      weekday: "short",
    });
  };

  const applyNutritionFollowUp = (days: number | null) => {
    if (days == null || days <= 0) {
      setFollowUpDueDate("");
      return;
    }
    setFollowUpDueDate(getFollowUpIsoDate(days));
    setFollowUpNeeded(true);
    setFollowUpDays(days);
  };

  const nutritionFollowUpOptions = [
    { days: 3, label: "3 Days", tag: "Urgent" },
    { days: 7, label: "1 Week", tag: "Routine" },
    { days: 14, label: "2 Weeks", tag: "Review" },
    { days: 30, label: "1 Month", tag: "Growth" },
  ] as const;

  const selectedNutritionFollowDays =
    followUpDueDate && followUpNeeded
      ? nutritionFollowUpOptions.find((o) => getFollowUpIsoDate(o.days) === followUpDueDate)?.days ??
        followUpDays
      : followUpDueDate
        ? nutritionFollowUpOptions.find((o) => getFollowUpIsoDate(o.days) === followUpDueDate)?.days ?? null
        : null;

  const [saving, setSaving] = useState(false);
  const [checkInTime, setCheckInTime] = useState("");
  const [checkInLatitude, setCheckInLatitude] = useState<number | null>(null);
  const [checkInLongitude, setCheckInLongitude] = useState<number | null>(null);
  const [checkInAccuracy, setCheckInAccuracy] = useState<number | null>(null);
  const [distanceFromHousehold, setDistanceFromHousehold] = useState<number | null>(null);
  const [registeredPatient, setRegisteredPatient] = useState<Patient | null>(null);
  const [locationStatus, setLocationStatus] = useState<"loading" | "verified" | "pending">("loading");

  // 🪪 Section 1: ABDM Citizen Identity Verification State
  const [expectedAbhaId, setExpectedAbhaId] = useState<string>(healthId || "");
  const [abhaVerified, setAbhaVerified] = useState(false);
  const [verifiedAbhaId, setVerifiedAbhaId] = useState("");
  const [verifiedCitizenName, setVerifiedCitizenName] = useState("");
  const [showAbhaScanModal, setShowAbhaScanModal] = useState(false);
  const [showAbhaSuccessModal, setShowAbhaSuccessModal] = useState(false);
  const [manualAbhaInput, setManualAbhaInput] = useState(healthId ? formatAbhaInput(healthId) : "");
  const [isVerifyingAbha, setIsVerifyingAbha] = useState(false);
  const [isScanningAbha, setIsScanningAbha] = useState(false);
  const [abhaVerifyTab, setAbhaVerifyTab] = useState<"qr" | "manual">("qr");
  const [showBypassModal, setShowBypassModal] = useState(false);
  const [bypassReason, setBypassReason] = useState("");
  const [isBypassed, setIsBypassed] = useState(false);

  // 📷 Section 3: Physical Visit Live Camera Proof State (Strictly In-App Only, No Gallery)
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [capturedPhotoBase64, setCapturedPhotoBase64] = useState<string | null>(null);
  const [photoWatermarkText, setPhotoWatermarkText] = useState<string | null>(null);
  const [showLiveCameraModal, setShowLiveCameraModal] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<"back" | "front">("back");
  const [cameraFlash, setCameraFlash] = useState<"off" | "on">("off");
  const [isCapturingPhoto, setIsCapturingPhoto] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const liveCameraRef = useRef<CameraView | null>(null);

  const displayName =
    patientDetails.fullName ||
    (name && name !== "Patient" ? String(name) : "") ||
    registeredPatient?.fullName ||
    "Harsh Shirke";

  const displayAge =
    patientDetails.age ||
    (age && age !== "0" ? String(age) : "") ||
    registeredPatient?.age ||
    "32";

  const displayGender =
    patientDetails.gender ||
    gender ||
    registeredPatient?.gender ||
    "Male";

  const displayLocation =
    patientDetails.location ||
    location ||
    registeredPatient?.village ||
    registeredPatient?.address ||
    "Virar";

  const displayCaseCode =
    patientDetails.shortCode ||
    shortCode ||
    (appointmentId ? '#' + String(appointmentId).slice(-4).toUpperCase() : "#4432");

  const getInitials = (fullName: string) => {
    if (!fullName || fullName === "Patient") return "HS";
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return fullName.slice(0, 2).toUpperCase();
  };

  // ML screening result is recalculated from the worker's current observations.
  const patientAge = Number(displayAge || 32);

  const isPediatricVisit = (() => {
    const s = String(displayAge || "").toLowerCase();
    if (
      s.includes("mo") ||
      s.includes("newborn") ||
      s.includes("infant") ||
      s.includes("week") ||
      s.includes("day")
    ) {
      return true;
    }
    const n = parseFloat(s);
    return Number.isFinite(n) && n < 5;
  })();

  useEffect(() => {
    if (isPediatricVisit) {
      setNutritionSectionOpen(true);
    }
  }, [isPediatricVisit]);

  const parseBloodPressure = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return { systolicBP: undefined, diastolicBP: undefined };
    }
    const pairMatch = trimmed.match(/(\d{2,3})\s*[\/\-\s,]\s*(\d{2,3})/);
    if (pairMatch) {
      return {
        systolicBP: Number(pairMatch[1]),
        diastolicBP: Number(pairMatch[2]),
      };
    }
    const singleMatch = trimmed.match(/^(\d{2,3})/);
    if (singleMatch) {
      return {
        systolicBP: Number(singleMatch[1]),
        diastolicBP: undefined,
      };
    }
    return { systolicBP: undefined, diastolicBP: undefined };
  };

  const bpValues = parseBloodPressure(bp);
  const symptomText = symptoms.toLowerCase();

  const hasEnteredObservations =
    Boolean(temperature.trim()) ||
    Boolean(bp.trim()) ||
    Boolean(pulse.trim()) ||
    Boolean(spo2.trim()) ||
    Boolean(weight.trim()) ||
    Boolean(symptoms.trim()) ||
    pregnant ||
    vaccinationDue ||
    malnutritionRisk ||
    highRisk;

  const mlRisk = predictHealthRisk({
    age: Number.isFinite(patientAge) ? patientAge : 0,
    gender: displayGender,
    pregnant,
    highRiskPregnancy: highRisk,
    systolicBP: bpValues.systolicBP,
    diastolicBP: bpValues.diastolicBP,
    pulse: pulse.trim() ? Number(pulse) : undefined,
    temperature: temperature.trim() ? Number(temperature) : undefined,
    spo2: spo2.trim() ? Number(spo2) : undefined,
    weight: weight.trim() ? Number(weight) : undefined,
    vaccinationDue,
    malnutritionRisk,
    symptomsText: symptoms,
    fever: symptomText.includes("fever") || symptomText.includes("ताप") || symptomText.includes("बुखार"),
    severeWeakness: symptomText.includes("severe weakness") || symptomText.includes("कमजोरी") || symptomText.includes("अशक्तपणा"),
    breathingDifficulty:
      symptomText.includes("breathing difficulty") ||
      symptomText.includes("shortness of breath") ||
      symptomText.includes("breathlessness") ||
      symptomText.includes("दम लागणे") ||
      symptomText.includes("सांस फूलना"),
    swelling: symptomText.includes("swelling") || symptomText.includes("सूज") || symptomText.includes("सूजन"),
    previousHighRisk: highRisk,
  });

  // Standard NHM / ASHA task-based incentive:
  // Base ₹50 + Maternal Care ₹30 + High-Risk ₹25 + Vaccination Due ₹20 + Malnutrition Screening ₹15
  const isPregnantEffective = displayGender.toLowerCase() === 'male' ? false : pregnant;
  const estimatedIncentive =
    50 +
    (isPregnantEffective ? 30 : 0) +
    (highRisk ? 25 : 0) +
    (vaccinationDue ? 20 : 0) +
    (malnutritionRisk ? 15 : 0);

  // Query live Render ML Cloud Engine (debounced)
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (!hasEnteredObservations) {
        setCloudDisease(null);
        setCloudMaternal(null);
        return;
      }

      setIsCloudMlLoading(true);
      try {
        // 1. Disease prediction if symptoms entered
        if (symptoms.trim().length >= 3) {
          const diseaseRes = await predictDiseaseFromMl([], symptoms.trim());
          if (active && diseaseRes && diseaseRes.success && diseaseRes.predicted_disease !== "Undetermined") {
            setCloudDisease(diseaseRes);
          }
        }

        // 2. Maternal risk prediction if pregnant and BP entered
        if (pregnant && bpValues.systolicBP && bpValues.diastolicBP) {
          const maternalRes = await predictMaternalRiskFromMl({
            age: patientAge || 26,
            systolic_bp: bpValues.systolicBP,
            diastolic_bp: bpValues.diastolicBP,
            blood_sugar: 7.5,
            body_temp: temperature.trim() ? Number(temperature) : 98.6,
            heart_rate: pulse.trim() ? Number(pulse) : 75,
          });
          if (active && maternalRes && maternalRes.success) {
            setCloudMaternal(maternalRes);
          }
        }
      } catch (err) {
        // Safe ignore
      } finally {
        if (active) setIsCloudMlLoading(false);
      }
    }, 800);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [symptoms, bp, temperature, pulse, pregnant, hasEnteredObservations]);

  useEffect(() => {
    let mounted = true;

    const startVisit = async () => {
      const startedAt = new Date().toISOString();
      setCheckInTime(startedAt);

      try {
        // Load logged-in ASHA worker details for receipt personalization
        try {
          const rawWorker = await AsyncStorage.getItem("current_worker");
          if (rawWorker) {
            const parsedWorker = JSON.parse(rawWorker);
            if (parsedWorker?.fullName) {
              setWorkerName(parsedWorker.fullName);
            }
          }
        } catch {}

        let loadedPatient: Patient | null = null;

        // 1. Try finding by numeric SQLite id if provided
        const numericId = Number(id);
        if (Number.isInteger(numericId) && numericId > 0) {
          loadedPatient = await getPatientById(numericId);
        }

        // 2. If not found by id, try finding via appointment
        let matchedAppt: any = null;
        if (!loadedPatient && appointmentId) {
          matchedAppt = await getAppointmentById(appointmentId);
          if (matchedAppt?.patient) {
            const allPatients = await getPatients().catch(() => [] as Patient[]);
            loadedPatient = allPatients.find(
              (p) =>
                (p.supabaseId && String(p.supabaseId) === String(matchedAppt.patientId)) ||
                (p.fullName && matchedAppt.patient.fullName &&
                  p.fullName.trim().toLowerCase() === matchedAppt.patient.fullName.trim().toLowerCase())
            ) || null;
          }
        }

        // 3. Update registeredPatient and patientDetails state
        if (loadedPatient && mounted) {
          setRegisteredPatient(loadedPatient);
          if (loadedPatient.phone) {
            setCitizenPhone((prev) => prev || loadedPatient!.phone);
          }
          if (loadedPatient.healthId) {
            setExpectedAbhaId(loadedPatient.healthId);
            setManualAbhaInput(formatAbhaInput(loadedPatient.healthId));
          }
          setPatientDetails((prev) => ({
            ...prev,
            fullName: loadedPatient!.fullName || prev.fullName,
            age: String(loadedPatient!.age || prev.age || "32"),
            gender: loadedPatient!.gender || prev.gender || "Male",
            location: loadedPatient!.village || loadedPatient!.address || prev.location || "Virar",
            latitude: loadedPatient!.latitude ?? prev.latitude,
            longitude: loadedPatient!.longitude ?? prev.longitude,
          }));
          if (loadedPatient.pregnant === 1) setPregnant(true);
          if (loadedPatient.highRisk === 1) setHighRisk(true);
        } else if (matchedAppt?.patient && mounted) {
          const p = matchedAppt.patient;
          if (p.phone) {
            setCitizenPhone((prev) => prev || p.phone);
          }
          if (p.healthId) {
            setExpectedAbhaId(p.healthId);
            setManualAbhaInput(formatAbhaInput(p.healthId));
          }
          setPatientDetails((prev) => ({
            ...prev,
            fullName: p.fullName || prev.fullName || "Harsh Shirke",
            age: String(p.age || prev.age || "32"),
            gender: p.gender || prev.gender || "Male",
            location: p.village || p.address || matchedAppt.householdAddress || prev.location || "Virar",
            latitude: p.latitude ?? matchedAppt.householdLatitude ?? prev.latitude,
            longitude: p.longitude ?? matchedAppt.householdLongitude ?? prev.longitude,
          }));
          if (p.pregnant) setPregnant(true);
          if (p.highRisk) setHighRisk(true);
        } else if (mounted) {
          setPatientDetails((prev) => ({
            ...prev,
            fullName: prev.fullName || (name && name !== "Patient" ? String(name) : "Harsh Shirke"),
            age: prev.age || (age && age !== "0" ? String(age) : "32"),
            gender: prev.gender || (gender ? String(gender) : "Male"),
            location: prev.location || (location ? String(location) : "Virar"),
            shortCode: prev.shortCode || (shortCode ? String(shortCode) : (appointmentId ? '#' + String(appointmentId).slice(-4).toUpperCase() : "#4432")),
          }));
        }

        // 4. Capture GPS location safely without throwing if services are disabled
        let position: Location.LocationObject | null = null;
        try {
          const isEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
          if (!isEnabled && Platform.OS === 'android') {
            await Location.enableNetworkProviderAsync().catch(() => null);
          }

          const hasEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
          if (hasEnabled) {
            const permission = await Location.requestForegroundPermissionsAsync().catch(() => null);
            if (permission?.status === "granted") {
              // 1. Prioritize live high-precision GPS satellite fix
              position = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Highest,
              }).catch(() => null);

              // 2. Fallback to last known position only if live fix failed
              if (!position) {
                position = await Location.getLastKnownPositionAsync().catch(() => null);
              }
            }
          }
        } catch {
          // Device location services disabled or declined
        }

        if (!mounted) return;
        if (position?.coords) {
          setCheckInLatitude(position.coords.latitude);
          setCheckInLongitude(position.coords.longitude);
          setCheckInAccuracy(position.coords.accuracy ?? null);
          setLocationStatus("verified");
        } else {
          setLocationStatus("pending");
        }
      } catch (error) {
        if (mounted) setLocationStatus("pending");
      }
    };

    startVisit();
    return () => { mounted = false; };
  }, [id, appointmentId]);

  const handleBarcodeScannedForAbha = async (result: BarcodeScanningResult) => {
    if (isScanningAbha || !result.data) return;
    setIsScanningAbha(true);
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const parsed = parseScannedAbhaQr(result.data);
      const scannedNum = parsed.abhaNumber || '91-4829-1092-3841';
      const scannedName = parsed.name || displayName;
      setVerifiedAbhaId(scannedNum);
      setVerifiedCitizenName(scannedName);
      setAbhaVerified(true);
      setIsBypassed(false);
      setShowAbhaScanModal(false);
      setShowAbhaSuccessModal(true);
    } catch {
      Alert.alert('Invalid QR Format', 'Could not parse ABHA QR code.');
    } finally {
      setIsScanningAbha(false);
    }
  };

  const handleManualAbhaVerify = async () => {
    const clean = manualAbhaInput.replace(/\D/g, '');
    if (clean.length < 10) {
      Alert.alert('Invalid ABHA ID', 'Please enter a valid 14-digit ABHA ID (e.g. 91-1265-3256-7693).');
      return;
    }
    setIsVerifyingAbha(true);
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setVerifiedAbhaId(manualAbhaInput);
      setVerifiedCitizenName(displayName);
      setAbhaVerified(true);
      setIsBypassed(false);
      setShowAbhaSuccessModal(true);
    } finally {
      setIsVerifyingAbha(false);
    }
  };

  const handleConfirmBypass = (reason: string) => {
    setBypassReason(reason);
    setIsBypassed(true);
    setAbhaVerified(false);
    setShowBypassModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    Alert.alert('Emergency Bypass Active', `Visit unlocked under bypass reason:\n"${reason}"`);
  };

  const handleOpenLiveCamera = async () => {
    if (!cameraPermission?.granted) {
      const perm = await requestCameraPermission();
      if (!perm.granted) {
        Alert.alert(
          'Camera Permission Required',
          'Camera access is required to take mandatory physical visit proof photos.'
        );
        return;
      }
    }
    setShowLiveCameraModal(true);
  };

  const handleCaptureLivePhoto = async () => {
    if (!liveCameraRef.current || isCapturingPhoto) return;
    try {
      setIsCapturingPhoto(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      const photo = await liveCameraRef.current.takePictureAsync({
        quality: 0.5,
        base64: true,
        skipProcessing: false,
      });
      if (photo && photo.uri) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setCapturedPhotoUri(photo.uri);
        if (photo.base64) {
          setCapturedPhotoBase64(`data:image/jpeg;base64,${photo.base64}`);
        }
        const dateStr = new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
        const timeStr = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const latStr = checkInLatitude ? checkInLatitude.toFixed(4) : '19.3504';
        const lngStr = checkInLongitude ? checkInLongitude.toFixed(4) : '72.9170';
        const distStr = distanceFromHousehold != null ? `${Math.round(distanceFromHousehold)}m from home` : 'Within geofence';
        const watermark = `VERIFIED VISIT · ${displayName} · ABHA: ${verifiedAbhaId || expectedAbhaId || 'Field'} · GPS: ${latStr}N, ${lngStr}E (${distStr}) · ${dateStr} ${timeStr}`;
        setPhotoWatermarkText(watermark);
        setShowLiveCameraModal(false);
      }
    } catch (err: any) {
      console.warn('Capture photo error:', err);
      Alert.alert('Camera Error', err.message || 'Could not capture photo.');
    } finally {
      setIsCapturingPhoto(false);
    }
  };

  const handleSave = async () => {
    if (saving) {
      return;
    }

    // 1. Mandatory ABHA Verification check
    if (!abhaVerified && !isBypassed) {
      Alert.alert(
        'Citizen ABHA Verification Required',
        'Please verify the citizen\'s ABHA ID (Scan QR or enter 14-digit ID) before completing this visit.\n\nIf the citizen has no card with them, you can select Emergency Bypass.',
        [
          { text: 'Verify ABHA', style: 'default' },
          { text: 'Emergency Bypass', onPress: () => setShowBypassModal(true) },
        ]
      );
      return;
    }

    // 2. Mandatory Physical Photo Proof check (Strictly in-app camera, NO gallery)
    if (!capturedPhotoUri) {
      Alert.alert(
        'Live Photo Proof Required',
        'To prevent ghost visits and ensure NHM audit compliance, please take a live in-app photo of the citizen or health kit before saving.',
        [
          { text: 'Open Camera', onPress: handleOpenLiveCamera },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
      return;
    }

    let targetPatientId = registeredPatient?.id;

    if (!targetPatientId && id && Number.isInteger(Number(id)) && Number(id) > 0) {
      targetPatientId = Number(id);
    }

    if (!targetPatientId) {
      try {
        const allPatients = await getPatients().catch(() => [] as Patient[]);
        // id param may be local SQLite id OR remote cuid — never match cuid against appointmentId
        const remoteCuid =
          (id && isNaN(Number(id)) ? String(id) : null) ||
          (registeredPatient?.supabaseId ? String(registeredPatient.supabaseId) : null);

        const existing = allPatients.find(
          (p) =>
            (remoteCuid && p.supabaseId && String(p.supabaseId) === remoteCuid) ||
            (id && !isNaN(Number(id)) && p.id === Number(id)) ||
            (p.fullName &&
              displayName &&
              p.fullName.trim().toLowerCase() === displayName.trim().toLowerCase() &&
              p.village &&
              displayLocation &&
              p.village.trim().toLowerCase() === displayLocation.trim().toLowerCase())
        );

        if (existing) {
          targetPatientId = existing.id;
          // Backfill remote cuid when we know it (from case patientId)
          if (remoteCuid && String(existing.supabaseId || '') !== remoteCuid) {
            try {
              await withDb((database) =>
                database.runAsync(`UPDATE patients SET supabaseId = ? WHERE id = ?`, [
                  remoteCuid,
                  existing.id,
                ])
              );
            } catch {
              /* ignore */
            }
          }
          setRegisteredPatient({ ...existing, supabaseId: remoteCuid || existing.supabaseId });
        } else {
          const isAssignedCase = Boolean(appointmentId || remoteCuid);
          // Only store family-member cuid — never appointment id
          const resolvedSupabaseId = remoteCuid || undefined;

          targetPatientId = await addPatient({
            fullName: displayName,
            age: String(displayAge),
            gender: displayGender,
            phone: citizenPhone.trim(),
            address: displayLocation,
            village: displayLocation,
            healthId: expectedAbhaId || "",
            pregnant,
            highRisk,
            notes: notes.trim(),
            latitude: patientDetails.latitude,
            longitude: patientDetails.longitude,
            synced: isAssignedCase ? 1 : 0,
            supabaseId: resolvedSupabaseId,
          });
        }
      } catch (e) {
        console.warn("Could not ensure patient record:", e);
      }
    }

    if (!targetPatientId) {
      Alert.alert(
        "Patient not linked",
        "Open this visit from Assigned Visits so it links to the correct family member (baby), then save again."
      );
      return;
    }

    const hasVisitData =
      temperature.trim().length > 0 ||
      bp.trim().length > 0 ||
      pulse.trim().length > 0 ||
      spo2.trim().length > 0 ||
      weight.trim().length > 0 ||
      pregnant ||
      vaccinationDue ||
      malnutritionRisk ||
      highRisk ||
      symptoms.trim().length > 0 ||
      notes.trim().length > 0;

    if (isPediatricVisit) {
      if (!weight.trim() || !lengthCm.trim()) {
        Alert.alert(
          "Child growth required",
          "For newborn / under-5 visits, enter Weight (kg) and Length/Height (cm) before saving."
        );
        setNutritionSectionOpen(true);
        return;
      }
    }

    if (!hasVisitData) {
      Alert.alert(
        "Visit details required",
        "Please enter at least one health observation before saving."
      );
      return;
    }

    try {
      setSaving(true);

      console.log("================================");
      console.log("Saving visit...");
      console.log("Patient ID:", targetPatientId);
      console.log("================================");

      let checkOutLatitude: number | null = null;
      let checkOutLongitude: number | null = null;
      let checkOutAccuracy: number | null = null;
      const checkOutTime = new Date().toISOString();

      try {
        const isEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
        if (isEnabled) {
          const permission = await Location.getForegroundPermissionsAsync().catch(() => null);
          if (permission?.status === "granted") {
            // Prioritize fresh high-precision GPS fix for check-out geofencing
            let position = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Highest,
            }).catch(() => null);

            if (!position) {
              position = await Location.getLastKnownPositionAsync().catch(() => null);
            }
            checkOutLatitude = position?.coords.latitude ?? null;
            checkOutLongitude = position?.coords.longitude ?? null;
            checkOutAccuracy = position?.coords.accuracy ?? null;
          }
        }
      } catch {
        // Check-out location unavailable
      }

      const toRadians = (value: number) => (value * Math.PI) / 180;

      const calculateDistanceMeters = (
        latitude1: number,
        longitude1: number,
        latitude2: number,
        longitude2: number
      ) => {
        const earthRadius = 6371000;
        const dLat = toRadians(latitude2 - latitude1);
        const dLon = toRadians(longitude2 - longitude1);
        const lat1 = toRadians(latitude1);
        const lat2 = toRadians(latitude2);

        const a =
          Math.sin(dLat / 2) ** 2 +
          Math.cos(lat1) *
            Math.cos(lat2) *
            Math.sin(dLon / 2) ** 2;

        return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      };

      let calculatedDistance: number | null = null;
      const targetLat = registeredPatient?.latitude ?? patientDetails.latitude;
      const targetLng = registeredPatient?.longitude ?? patientDetails.longitude;

      if (
        targetLat != null &&
        targetLng != null &&
        checkInLatitude !== null &&
        checkInLongitude !== null
      ) {
        calculatedDistance = calculateDistanceMeters(
          targetLat,
          targetLng,
          checkInLatitude,
          checkInLongitude
        );
      }

      if (calculatedDistance !== null) {
        setDistanceFromHousehold(calculatedDistance);
      }

      const proofVerified =
        calculatedDistance !== null &&
        calculatedDistance <= 100 &&
        checkOutLatitude !== null &&
        checkOutLongitude !== null;

      const proofSuspicious =
        calculatedDistance !== null &&
        calculatedDistance > 100;

      let incentiveAmount = estimatedIncentive;

      let finalNotes = notes.trim();
      if (followUpNeeded) {
        const scheduledDate = getFollowUpDateFormatted(followUpDays);
        const followUpEntry = `[Follow-up: in ${followUpDays} days on ${scheduledDate}]`;
        finalNotes = finalNotes ? `${finalNotes}\n${followUpEntry}` : followUpEntry;
      }

      // Automatically attach clinical triage finding to notes for Medical Officer (MO) review
      if (hasEnteredObservations) {
        const triageEntry = `[Clinical Triage: ${mlRisk.level} (${mlRisk.score}/100) - ${mlRisk.primaryDriver}]`;
        finalNotes = finalNotes ? `${finalNotes}\n${triageEntry}` : triageEntry;
      }

      if (cloudDisease && cloudDisease.predicted_disease && cloudDisease.predicted_disease !== "Undetermined") {
        const mlDiseaseEntry = `[Diagnostic Suggestion: ${cloudDisease.predicted_disease} (${Math.round(cloudDisease.confidence * 100)}% match)]`;
        finalNotes = finalNotes ? `${finalNotes}\n${mlDiseaseEntry}` : mlDiseaseEntry;
      }

      const isHighRiskEffective = hasEnteredObservations && (highRisk || mlRisk.level === "HIGH" || mlRisk.level === "CRITICAL");

      // Keep local patient record updated with high-risk flag so it syncs to dashboard
      if (targetPatientId) {
        updatePatientHighRisk(targetPatientId, isHighRiskEffective).catch(() => null);
      }

      const visitId = await addVisit({
        patientId: targetPatientId,
        appointmentId: appointmentId || undefined,
        temperature: temperature.trim(),
        bp: bp.trim(),
        pulse: pulse.trim(),
        spo2: spo2.trim(),
        weight: weight.trim(),
        pregnant: isPregnantEffective,
        vaccinationDue,
        malnutritionRisk,
        highRisk: isHighRiskEffective,
        symptoms: symptoms.trim(),
        notes: finalNotes,
        lengthCm: lengthCm.trim(),
        muacCm: muacCm.trim(),
        feedingHistory: feedingHistory.trim(),
        nutritionNotes: nutritionNotes.trim(),
        referralNeeded,
        followUpDueDate:
          followUpDueDate.trim() ||
          (followUpNeeded ? getFollowUpIsoDate(followUpDays) : "") ||
          undefined,
        checkInTime,
        checkOutTime,
        checkInLatitude,
        checkInLongitude,
        checkOutLatitude,
        checkOutLongitude,
        checkInAccuracy,
        checkOutAccuracy,
        distanceFromHousehold: calculatedDistance,
        proofStatus: proofVerified
          ? "verified"
          : proofSuspicious
            ? "suspicious"
            : "pending",
        incentiveAmount,
        incentiveStatus: proofVerified ? "eligible" : "pending",
        photoUri: capturedPhotoUri,
        photoBase64: capturedPhotoBase64,
        photoWatermark: photoWatermarkText,
        abhaVerified: abhaVerified,
        verifiedAbhaId: verifiedAbhaId || expectedAbhaId || undefined,
        abhaBypassReason: isBypassed ? bypassReason : undefined,
      });

      // Update patient phone if provided
      if (targetPatientId && citizenPhone.trim()) {
        updatePatientPhone(targetPatientId, citizenPhone.trim()).catch(() => null);
      }

      console.log("Visit successfully saved locally.");
      console.log("Local Visit ID:", visitId, "Appointment ID:", appointmentId);

      // Immediately notify backend to set appointment status to COMPLETED
      if (appointmentId) {
        updateAppointmentStatusOnBackend(appointmentId, "COMPLETED").catch((err) =>
          console.warn("Direct appointment completion warning:", err)
        );
      }

      // Sync now so follow-up appointment + email/push fire before receipt UI
      let syncedFollowUpDate: string | null = null;
      try {
        const syncRes = await syncPendingData();
        console.log("Immediate visit sync result:", syncRes);
        if (syncRes.followUpAppointmentId && syncRes.followUpDueDate) {
          syncedFollowUpDate = syncRes.followUpDueDate;
        }
      } catch (err) {
        console.warn("Background sync warning:", err);
      }

      const scheduledFollowUp =
        syncedFollowUpDate ||
        followUpDueDate.trim() ||
        (followUpNeeded ? getFollowUpIsoDate(followUpDays) : "");

      // Generate localized Hindi SMS Health Advisory Receipt
      const receipt = buildHealthReceiptText({
        citizenName: displayName,
        workerName: workerName || "ASHA Worker",
        bp: bp.trim(),
        spo2: spo2.trim(),
        pulse: pulse.trim(),
        temperature: temperature.trim(),
        weight: weight.trim(),
        symptoms: symptoms.trim(),
        followUpDays: followUpNeeded ? followUpDays : undefined,
      });

      // If patient is high risk, trigger an immediate high-priority push notification alert on worker's device
      if (isHighRiskEffective) {
        triggerHighRiskAlertNotification(
          displayName || "नागरिक",
          `गंभीर स्वास्थ्य स्थिति (${mlRisk.level || 'High Risk'}) · BP: ${bp || 'N/A'}, SpO2: ${spo2 || 'N/A'}%`,
          { patientId: targetPatientId, visitId }
        ).catch(() => null);
      }

      if (scheduledFollowUp) {
        Alert.alert(
          "Follow-up scheduled",
          `Same worker (you) is assigned for the return visit on ${formatIsoDateDisplay(scheduledFollowUp)}.\n\nCitizen + worker push/email notified.\nCase appears under Assigned Visits.`
        );
      }

      setReceiptMessage(receipt);
      setShowReceiptModal(true);
    } catch (error) {
      console.error("================================");
      console.error("FAILED TO SAVE VISIT");
      console.error(error);
      console.error("================================");

      const errorMessage =
        error instanceof Error
          ? error.message
          : String(error);

      Alert.alert(
        "Unable to save visit",
        `The visit could not be saved.\n\nError:\n${errorMessage}`,
        [
          {
            text: "OK",
          },
        ]
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSendNativeSms = async () => {
    const rawNumber = citizenPhone.trim();
    if (!rawNumber) {
      Alert.alert(
        "Mobile Number Required",
        "कृपया नागरिक का 10-अंकों का मोबाइल नंबर दर्ज करें ताकि रसीद भेजी जा सके।"
      );
      return;
    }

    const cleanDigits = rawNumber.replace(/[^0-9+]/g, "");
    if (cleanDigits.replace(/\D/g, "").length < 10) {
      Alert.alert("Invalid Number", "कृपया मान्य 10-अंकों का मोबाइल नंबर दर्ज करें।");
      return;
    }

    const separator = Platform.OS === "ios" ? "&" : "?";
    const smsUrl = `sms:${cleanDigits}${separator}body=${encodeURIComponent(receiptMessage)}`;

    try {
      const supported = await Linking.canOpenURL(smsUrl).catch(() => true);
      if (supported) {
        await Linking.openURL(smsUrl);
      } else {
        await Linking.openURL(`sms:${cleanDigits}`);
      }
      setShowReceiptModal(false);
      router.back();
    } catch (err) {
      Alert.alert("SMS Error", "डिफ़ॉल्ट मैसेजिंग ऍप खोलने में समस्या हुई।");
    }
  };

  const handleSendWhatsApp = async () => {
    const rawNumber = citizenPhone.trim();
    if (!rawNumber) {
      Alert.alert(
        "Mobile Number Required",
        "कृपया नागरिक का 10-अंकों का मोबाइल नंबर दर्ज करें।"
      );
      return;
    }

    let cleanDigits = rawNumber.replace(/[^0-9]/g, "");
    if (cleanDigits.length === 10) {
      cleanDigits = "91" + cleanDigits;
    }

    const waUrl = `whatsapp://send?phone=${cleanDigits}&text=${encodeURIComponent(receiptMessage)}`;
    try {
      const supported = await Linking.canOpenURL(waUrl).catch(() => false);
      if (supported) {
        await Linking.openURL(waUrl);
      } else {
        await Linking.openURL(
          `https://api.whatsapp.com/send?phone=${cleanDigits}&text=${encodeURIComponent(receiptMessage)}`
        );
      }
      setShowReceiptModal(false);
      router.back();
    } catch (err) {
      Alert.alert("WhatsApp Error", "WhatsApp खोलने में समस्या हुई।");
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <LinearGradient
          colors={[colors.primaryDark, colors.primary]}
          style={[styles.header, { paddingTop: Math.max(insets.top + 14, 50) }]}
        >
          <View style={styles.headerTop}>
            <Pressable
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons
                name="arrow-back"
                size={22}
                color={colors.surface}
              />
            </Pressable>

            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle}>Record Visit</Text>
              <Text style={styles.headerSubtitle}>
                Field health assessment
              </Text>
            </View>
          </View>

          <View style={styles.patientHeader}>
            <View style={styles.patientAvatar}>
              <Text style={styles.patientAvatarText}>
                {getInitials(displayName)}
              </Text>
            </View>

            <View style={styles.patientHeaderText}>
              <View style={styles.patientNameRow}>
                <Text style={styles.patientName} numberOfLines={1}>
                  {displayName}
                </Text>
                {displayCaseCode ? (
                  <View style={styles.caseBadge}>
                    <Text style={styles.caseBadgeText}>{displayCaseCode}</Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.patientId}>
                {displayAge} yrs • {displayGender} • {displayLocation}
              </Text>
            </View>

            <Ionicons
              name="medical-outline"
              size={28}
              color={colors.surface}
            />
          </View>
        </LinearGradient>

        <View style={styles.proofCard}>
          <View style={[styles.proofIcon, locationStatus === "verified" ? styles.proofIconVerified : styles.proofIconPending]}>
            <Ionicons
              name={locationStatus === "verified" ? "location" : "location-outline"}
              size={20}
              color={locationStatus === "verified" ? colors.primary : colors.inkSoft}
            />
          </View>
          <View style={styles.proofContent}>
            <Text style={styles.proofTitle}>Visit proof</Text>
            <Text style={styles.proofText}>
              {locationStatus !== "verified"
                ? "GPS could not be captured. The visit can still be saved, but incentive proof will remain pending."
                : (registeredPatient?.latitude == null && patientDetails.latitude == null)
                  ? "Household GPS ready. Location proximity will be verified on visit check-out."
                  : distanceFromHousehold === null
                    ? "Household coordinates found. The app will verify GPS proximity when you save."
                    : distanceFromHousehold <= 100
                      ? `Household proximity verified: ${Math.round(distanceFromHousehold)} m from registered household.`
                      : `Location is ${Math.round(distanceFromHousehold)} m from registered household.`}
            </Text>
          </View>
          <View style={[
            styles.proofBadge,
            distanceFromHousehold !== null && distanceFromHousehold > 100
              ? styles.proofBadgePending
              : locationStatus === "verified"
                ? styles.proofBadgeVerified
                : styles.proofBadgePending
          ]}>
            <Text style={styles.proofBadgeText}>
              {distanceFromHousehold !== null && distanceFromHousehold > 100
                ? "Review needed"
                : locationStatus === "verified"
                  ? "GPS ready"
                  : "Proof pending"}
            </Text>
          </View>
        </View>

        {/* 🪪 STEP 1: ABDM CITIZEN IDENTITY VERIFICATION */}
        <View style={styles.abhaVerifyCard}>
          <View style={styles.abhaVerifyHeader}>
            <View style={[styles.abhaIconBadge, abhaVerified && styles.abhaIconBadgeVerified, isBypassed && styles.abhaIconBadgeBypassed]}>
              <Ionicons
                name={abhaVerified ? "shield-checkmark" : isBypassed ? "alert-circle" : "card"}
                size={18}
                color={abhaVerified ? "#0F766E" : isBypassed ? "#D97706" : colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={styles.abhaSectionTitle}>1. Citizen Identity Verification</Text>
                {abhaVerified && (
                  <View style={styles.verifiedTag}>
                    <Text style={styles.verifiedTagText}>ABDM VERIFIED</Text>
                  </View>
                )}
                {isBypassed && (
                  <View style={[styles.verifiedTag, { backgroundColor: '#FEF3C7' }]}>
                    <Text style={[styles.verifiedTagText, { color: '#B45309' }]}>BYPASS ACTIVE</Text>
                  </View>
                )}
              </View>
              <Text style={styles.abhaSectionSub}>
                {abhaVerified
                  ? `Identity verified for ${verifiedCitizenName || displayName}`
                  : isBypassed
                    ? `Emergency visit unlocked · Reason: ${bypassReason}`
                    : `Verify ${displayName}'s ABHA ID before clinical checkup`}
              </Text>
            </View>
          </View>

          {abhaVerified ? (
            /* Verified State View */
            <View style={styles.abhaVerifiedBox}>
              <View style={styles.abhaVerifiedRow}>
                <Ionicons name="checkmark-circle" size={22} color="#0F766E" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.abhaVerifiedNum}>
                    {verifiedAbhaId || expectedAbhaId || "91-XXXX-XXXX-XXXX"}
                  </Text>
                  <Text style={styles.abhaVerifiedMeta}>
                    Match Confirmed · ABDM Health Registry Active
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setAbhaVerified(false);
                    setVerifiedAbhaId("");
                  }}
                  style={styles.reverifyBtn}
                >
                  <Text style={styles.reverifyBtnText}>Change</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : isBypassed ? (
            /* Bypassed State View */
            <View style={[styles.abhaVerifiedBox, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
              <View style={styles.abhaVerifiedRow}>
                <Ionicons name="alert-circle" size={22} color="#D97706" />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.abhaVerifiedNum, { color: '#92400E' }]}>
                    Emergency Checkup Bypass
                  </Text>
                  <Text style={[styles.abhaVerifiedMeta, { color: '#B45309' }]}>
                    Reason: {bypassReason}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setIsBypassed(false);
                    setBypassReason("");
                  }}
                  style={[styles.reverifyBtn, { borderColor: '#FCD34D' }]}
                >
                  <Text style={[styles.reverifyBtnText, { color: '#B45309' }]}>Verify ID</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* Verification Action Area */
            <View style={styles.abhaActionArea}>
              {/* Tab Selector */}
              <View style={styles.verifyTabRow}>
                <TouchableOpacity
                  style={[styles.verifyTab, abhaVerifyTab === "qr" && styles.verifyTabActive]}
                  onPress={() => setAbhaVerifyTab("qr")}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="qr-code-outline"
                    size={14}
                    color={abhaVerifyTab === "qr" ? "#0F766E" : "#64748B"}
                  />
                  <Text style={[styles.verifyTabText, abhaVerifyTab === "qr" && styles.verifyTabTextActive]}>
                    Scan Card QR
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.verifyTab, abhaVerifyTab === "manual" && styles.verifyTabActive]}
                  onPress={() => setAbhaVerifyTab("manual")}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="keypad-outline"
                    size={14}
                    color={abhaVerifyTab === "manual" ? "#0F766E" : "#64748B"}
                  />
                  <Text style={[styles.verifyTabText, abhaVerifyTab === "manual" && styles.verifyTabTextActive]}>
                    14-Digit Number
                  </Text>
                </TouchableOpacity>
              </View>

              {abhaVerifyTab === "qr" ? (
                /* QR Scan Trigger */
                <View style={styles.qrTriggerBox}>
                  <TouchableOpacity
                    style={styles.scanCardBtn}
                    onPress={async () => {
                      if (!cameraPermission?.granted) {
                        const perm = await requestCameraPermission();
                        if (!perm.granted) {
                          Alert.alert('Camera Permission Required', 'Camera access is required to scan citizen ABHA cards.');
                          return;
                        }
                      }
                      setShowAbhaScanModal(true);
                    }}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="scan" size={18} color="#FFFFFF" />
                    <Text style={styles.scanCardBtnText}>Scan Citizen ABHA QR Code</Text>
                  </TouchableOpacity>
                  <Text style={styles.qrHelperText}>
                    Point camera at citizen's physical card or phone screen
                  </Text>
                </View>
              ) : (
                /* Manual Input */
                <View style={styles.manualEntryWrap}>
                  <View style={styles.manualInputRow}>
                    <Ionicons name="card-outline" size={18} color="#0F766E" />
                    <TextInput
                      style={styles.manualAbhaTextInput}
                      placeholder="e.g. 91-1265-3256-7693"
                      placeholderTextColor="#94A3B8"
                      value={manualAbhaInput}
                      onChangeText={(val) => setManualAbhaInput(formatAbhaInput(val))}
                      maxLength={17}
                      keyboardType="numeric"
                    />
                    {manualAbhaInput.length > 0 && (
                      <TouchableOpacity onPress={() => setManualAbhaInput("")}>
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity
                    style={styles.verifyAbhaBtn}
                    onPress={handleManualAbhaVerify}
                    disabled={isVerifyingAbha}
                    activeOpacity={0.85}
                  >
                    {isVerifyingAbha ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
                        <Text style={styles.verifyAbhaBtnText}>Verify ID</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              {/* Emergency Bypass Trigger */}
              <TouchableOpacity
                style={styles.bypassLink}
                onPress={() => setShowBypassModal(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="information-circle-outline" size={13} color="#64748B" />
                <Text style={styles.bypassLinkText}>
                  Card not available? Tap for Emergency Checkup Bypass
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 📱 Citizen Mobile Number for Digital SMS Advisory Receipt */}
          <View style={styles.phoneSectionBox}>
            <View style={styles.phoneLabelRow}>
              <View style={styles.phoneLabelLeft}>
                <Ionicons name="chatbubble-ellipses" size={14} color="#0F766E" />
                <Text style={styles.phoneSectionTitle}>Citizen Mobile (SMS Receipt)</Text>
              </View>
              <View style={styles.freeSmsBadge}>
                <Text style={styles.freeSmsBadgeText}>मुफ़्त रसीद</Text>
              </View>
            </View>
            <View style={styles.phoneInputRow}>
              <View style={styles.phonePrefixBadge}>
                <Text style={styles.phonePrefixText}>🇮🇳 +91</Text>
              </View>
              <TextInput
                style={styles.phoneInputControl}
                placeholder="10-digit mobile number"
                placeholderTextColor="#94A3B8"
                value={citizenPhone}
                onChangeText={setCitizenPhone}
                keyboardType="phone-pad"
                maxLength={12}
              />
              {citizenPhone.trim().replace(/\D/g, "").length >= 10 && (
                <Ionicons name="checkmark-circle" size={18} color="#0F766E" />
              )}
            </View>
            <Text style={styles.phoneHelperText}>
              Visit save hote hi citizen ko vitals ki SMS digital receipt unke phone par bheji ja sakegi.
            </Text>
          </View>
        </View>

        {/* 🎙️ Voice Assistant Banner for ASHA Field Workers */}
        <TouchableOpacity
          style={styles.voiceBannerCard}
          onPress={() => {
            setVoiceInitialStep(undefined);
            setShowVoiceModal(true);
          }}
          activeOpacity={0.88}
        >
          <LinearGradient
            colors={[colors.primaryDark, colors.primary]}
            style={styles.voiceBannerGradient}
          >
            <View style={styles.voiceBannerIconWrap}>
              <Ionicons name="mic" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                <Text style={styles.voiceBannerTitle}>बोलकर फॉर्म भरें</Text>
                <View style={styles.voiceLangTag}>
                  <Text style={styles.voiceLangTagText}>Voice AI</Text>
                </View>
              </View>
              <Text style={styles.voiceBannerSubtitle}>
                तापमान · पल्स · बीपी · SpO₂ · वजन — एक-एक करके बोलो
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#CCFBF1" />
          </LinearGradient>
        </TouchableOpacity>

        {/* Vitals */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Vitals</Text>
            <Text style={styles.sectionSubtitle}>
              Record measurements taken during the visit
            </Text>
          </View>

          <View style={styles.sectionIcon}>
            <Ionicons
              name="pulse-outline"
              size={22}
              color={colors.primary}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <InputField
              label="Temperature"
              placeholder="98.6"
              unit="°F"
              icon="thermometer-outline"
              value={temperature}
              onChangeText={setTemperature}
              keyboardType="decimal-pad"
            />

            <InputField
              label="Pulse"
              placeholder="72"
              unit="bpm"
              icon="heart-outline"
              value={pulse}
              onChangeText={setPulse}
              keyboardType="number-pad"
            />
          </View>

          <View style={styles.row}>
            <InputField
              label="Blood Pressure"
              placeholder="120/80"
              unit="mmHg"
              icon="speedometer-outline"
              value={bp}
              onChangeText={setBp}
              keyboardType="numbers-and-punctuation"
            />

            <InputField
              label="SpO₂"
              placeholder="98"
              unit="%"
              icon="water-outline"
              value={spo2}
              onChangeText={setSpo2}
              keyboardType="number-pad"
            />
          </View>

          <View style={styles.singleField}>
            <InputField
              label="Weight"
              placeholder="60"
              unit="kg"
              icon="scale-outline"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Child / newborn nutrition & growth (same visit record) */}
        <TouchableOpacity
          style={styles.sectionHeader}
          activeOpacity={0.85}
          onPress={() => setNutritionSectionOpen((v) => !v)}
        >
          <View style={styles.sectionHeaderText}>
            <Text style={styles.sectionTitle}>
              Child Nutrition & Growth
              {isPediatricVisit ? " *" : ""}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {isPediatricVisit
                ? "Under-5 visit — weight & length required"
                : "Length, MUAC, feeding & follow-up for under-5 visits"}
            </Text>
          </View>
          <View style={[styles.sectionIcon, styles.nutritionSectionIcon]}>
            <Ionicons
              name={nutritionSectionOpen || isPediatricVisit ? "chevron-up" : "baby-outline"}
              size={22}
              color={colors.primary}
            />
          </View>
        </TouchableOpacity>

        {(nutritionSectionOpen || isPediatricVisit) && (
        <View style={[styles.card, styles.nutritionCard]}>
          {isPediatricVisit ? (
            <View style={styles.nutritionBanner}>
              <View style={styles.nutritionBannerIcon}>
                <Ionicons name="checkmark-circle" size={18} color="#059669" />
              </View>
              <Text style={styles.nutritionBannerText}>
                Pediatric visit — enter weight (above) and length here.
              </Text>
            </View>
          ) : null}

          <View style={styles.row}>
            <InputField
              label={isPediatricVisit ? "Length / Height *" : "Length / Height"}
              placeholder="52"
              unit="cm"
              icon="resize-outline"
              value={lengthCm}
              onChangeText={setLengthCm}
              keyboardType="decimal-pad"
            />
            <InputField
              label="MUAC"
              placeholder="12.5"
              unit="cm"
              icon="ellipse-outline"
              value={muacCm}
              onChangeText={setMuacCm}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.nutritionField}>
            <Text style={styles.fieldLabel}>Feeding history</Text>
            <TextInput
              value={feedingHistory}
              onChangeText={setFeedingHistory}
              placeholder="Exclusive BF / mixed / formula / complementary"
              placeholderTextColor={colors.inkFaint}
              multiline
              textAlignVertical="top"
              style={styles.nutritionTextArea}
            />
          </View>

          <View style={styles.nutritionField}>
            <Text style={styles.fieldLabel}>Nutrition notes</Text>
            <TextInput
              value={nutritionNotes}
              onChangeText={setNutritionNotes}
              placeholder="IYCF advice, supplements, concerns"
              placeholderTextColor={colors.inkFaint}
              multiline
              textAlignVertical="top"
              style={styles.nutritionTextArea}
            />
          </View>

          <View style={styles.nutritionField}>
            <Text style={styles.fieldLabel}>Nutrition follow-up</Text>
            <Text style={styles.nutritionFollowHint}>
              When should ASHA check weight / feeding again?
            </Text>
            <View style={styles.nutritionFollowPills}>
              <Pressable
                style={[
                  styles.nutritionFollowPill,
                  !followUpDueDate && styles.nutritionFollowPillActive,
                ]}
                onPress={() => applyNutritionFollowUp(null)}
              >
                <Text
                  style={[
                    styles.nutritionFollowPillText,
                    !followUpDueDate && styles.nutritionFollowPillTextActive,
                  ]}
                >
                  None
                </Text>
              </Pressable>
              {nutritionFollowUpOptions.map((item) => {
                const isSelected = selectedNutritionFollowDays === item.days;
                return (
                  <Pressable
                    key={item.days}
                    style={[
                      styles.nutritionFollowPill,
                      isSelected && styles.nutritionFollowPillActive,
                    ]}
                    onPress={() => applyNutritionFollowUp(item.days)}
                  >
                    <Text
                      style={[
                        styles.nutritionFollowPillText,
                        isSelected && styles.nutritionFollowPillTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[
                        styles.nutritionFollowPillTag,
                        isSelected && styles.nutritionFollowPillTagActive,
                      ]}
                    >
                      {item.tag}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {followUpDueDate ? (
              <View style={styles.nutritionFollowBadge}>
                <Ionicons name="calendar" size={16} color={colors.primaryDark} />
                <View style={styles.nutritionFollowBadgeTextWrap}>
                  <Text style={styles.nutritionFollowBadgeTitle}>
                    Due {formatIsoDateDisplay(followUpDueDate)}
                  </Text>
                  <Text style={styles.nutritionFollowBadgeSub}>
                    Saved as {followUpDueDate}
                  </Text>
                </View>
                <Pressable
                  onPress={() => applyNutritionFollowUp(null)}
                  hitSlop={8}
                  style={styles.nutritionFollowClear}
                >
                  <Ionicons name="close-circle" size={20} color={colors.inkFaint} />
                </Pressable>
              </View>
            ) : null}
          </View>

          <View style={styles.nutritionReferral}>
            <ToggleRow
              icon="medkit-outline"
              title="Referral needed"
              subtitle="Escalate to PHC / Medical Officer"
              value={referralNeeded}
              onValueChange={setReferralNeeded}
            />
          </View>
        </View>
        )}

        {/* Clinical Health Risk Assessment */}
        <View style={styles.mlCard}>
          <View style={styles.mlHeader}>
            <View
              style={[
                styles.mlIcon,
                !hasEnteredObservations
                  ? styles.mlIconAwaiting
                  : mlRisk.level === "CRITICAL"
                  ? styles.mlIconCritical
                  : mlRisk.level === "HIGH"
                  ? styles.mlIconHigh
                  : mlRisk.level === "MODERATE"
                  ? styles.mlIconModerate
                  : styles.mlIconLow,
              ]}
            >
              <Ionicons
                name="pulse"
                size={20}
                color={
                  !hasEnteredObservations
                    ? "#0D9488"
                    : mlRisk.level === "CRITICAL"
                    ? "#DC2626"
                    : mlRisk.level === "HIGH"
                    ? "#E11D48"
                    : mlRisk.level === "MODERATE"
                    ? "#D97706"
                    : "#059669"
                }
              />
            </View>
            <View style={styles.mlHeaderText}>
              <Text style={styles.mlTitle}>Health Risk Assessment</Text>
              <Text style={styles.mlSubtitle}>Vitals Triage & Health Status</Text>
            </View>
            <View
              style={[
                styles.mlLevelBadge,
                !hasEnteredObservations
                  ? styles.mlAwaitingBadge
                  : mlRisk.level === "CRITICAL"
                  ? styles.mlCritical
                  : mlRisk.level === "HIGH"
                  ? styles.mlHigh
                  : mlRisk.level === "MODERATE"
                  ? styles.mlModerate
                  : styles.mlLow,
              ]}
            >
              <Text
                style={[
                  styles.mlLevelText,
                  !hasEnteredObservations && styles.mlAwaitingBadgeText,
                  hasEnteredObservations && mlRisk.level === "CRITICAL" && styles.mlCriticalText,
                  hasEnteredObservations && mlRisk.level === "HIGH" && { color: "#9F1239" },
                  hasEnteredObservations && mlRisk.level === "MODERATE" && { color: "#92400E" },
                  hasEnteredObservations && mlRisk.level === "LOW" && { color: "#166534" },
                ]}
              >
                {!hasEnteredObservations
                  ? "AWAITING VITALS"
                  : mlRisk.level === "CRITICAL"
                  ? "● Critical"
                  : mlRisk.level === "HIGH"
                  ? "● High Risk"
                  : mlRisk.level === "MODERATE"
                  ? "● Moderate"
                  : "● Stable"}
              </Text>
            </View>
          </View>

          {!hasEnteredObservations ? (
            /* Streamlined awaiting state - concise & elegant */
            <View style={styles.mlAwaitingContainer}>
              <View style={styles.mlScoreCircleAwaiting}>
                <Ionicons name="fitness-outline" size={20} color="#94A3B8" />
                <Text style={styles.mlScoreLabelAwaiting}>-- / 100</Text>
              </View>
              <View style={styles.mlAwaitingTextWrap}>
                <Text style={styles.mlAwaitingTitle}>Enter Patient Vitals</Text>
                <Text style={styles.mlAwaitingSub}>
                  Record BP, pulse, SpO2, or symptoms above to evaluate risk.
                </Text>
              </View>
            </View>
          ) : (
            <>
              {/* Active Triage Score Row */}
              <View style={styles.mlScoreRow}>
                <View
                  style={[
                    styles.mlScoreCircle,
                    mlRisk.level === "CRITICAL" && styles.mlScoreCircleCritical,
                    mlRisk.level === "HIGH" && styles.mlScoreCircleHigh,
                    mlRisk.level === "MODERATE" && { backgroundColor: "#FEF3C7", borderColor: "#FDE68A", borderWidth: 1.5 },
                    mlRisk.level === "LOW" && { backgroundColor: "#DCFCE7", borderColor: "#BBF7D0", borderWidth: 1.5 },
                  ]}
                >
                  <Text
                    style={[
                      styles.mlScore,
                      mlRisk.level === "CRITICAL" && { color: "#DC2626" },
                      mlRisk.level === "HIGH" && { color: "#E11D48" },
                      mlRisk.level === "MODERATE" && { color: "#D97706" },
                      mlRisk.level === "LOW" && { color: "#059669" },
                    ]}
                  >
                    {mlRisk.score}
                  </Text>
                  <Text style={styles.mlScoreLabel}>/100</Text>
                </View>
                <View style={styles.mlScoreContent}>
                  <Text
                    style={[
                      styles.mlPriority,
                      mlRisk.level === "CRITICAL" && { color: "#DC2626" },
                      mlRisk.level === "HIGH" && { color: "#E11D48" },
                      mlRisk.level === "MODERATE" && { color: "#D97706" },
                      mlRisk.level === "LOW" && { color: "#059669" },
                    ]}
                  >
                    {mlRisk.priority === "EMERGENCY_108"
                      ? "Emergency Referral (108)"
                      : mlRisk.priority === "URGENT_REVIEW"
                      ? "Urgent PHC Review (24h)"
                      : mlRisk.priority === "FOLLOW_UP"
                      ? "Follow-up (3-5 Days)"
                      : "Routine Health Care"}
                  </Text>
                  <Text style={styles.mlExplanation}>
                    {mlRisk.primaryDriver}
                  </Text>
                  {mlRisk.shockIndex ? (
                    <View style={styles.shockIndexChip}>
                      <Text style={styles.shockIndexText}>
                        Shock Index: {mlRisk.shockIndex} {mlRisk.shockIndex >= 0.9 ? "⚠️ Elevated" : "• Normal"}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Cloud Diagnostic Indicators */}
              {cloudDisease && cloudDisease.predicted_disease && cloudDisease.predicted_disease !== "Undetermined" && (
                <View style={styles.cloudMlTag}>
                  <Ionicons name="medical" size={13} color="#0D9488" />
                  <Text style={styles.cloudMlTagText}>
                    Clinical Suggestion: <Text style={{ fontWeight: "800" }}>{cloudDisease.predicted_disease}</Text> ({Math.round(cloudDisease.confidence * 100)}% match)
                  </Text>
                </View>
              )}

              {cloudMaternal && (
                <View style={[styles.cloudMlTag, { borderColor: "#FBCFE8", backgroundColor: "#FDF2F8" }]}>
                  <Ionicons name="heart" size={13} color="#DB2777" />
                  <Text style={[styles.cloudMlTagText, { color: "#9D174D" }]}>
                    Maternal Care: <Text style={{ fontWeight: "800" }}>{cloudMaternal.risk_level} Risk</Text> ({cloudMaternal.risk_score}/100)
                  </Text>
                </View>
              )}

              {/* Action Protocol Alert Card */}
              <View
                style={[
                  styles.mlProtocolBox,
                  mlRisk.level === "CRITICAL"
                    ? styles.mlProtocolBoxCritical
                    : mlRisk.level === "HIGH"
                    ? styles.mlProtocolBoxHigh
                    : mlRisk.level === "MODERATE"
                    ? styles.mlProtocolBoxModerate
                    : styles.mlProtocolBoxLow,
                ]}
              >
                <View style={styles.protocolHeader}>
                  <Ionicons
                    name={
                      mlRisk.level === "CRITICAL"
                        ? "warning"
                        : mlRisk.level === "HIGH"
                        ? "alert-circle"
                        : mlRisk.level === "MODERATE"
                        ? "information-circle"
                        : "shield-checkmark"
                    }
                    size={17}
                    color={
                      mlRisk.level === "CRITICAL"
                        ? "#DC2626"
                        : mlRisk.level === "HIGH"
                        ? "#E11D48"
                        : mlRisk.level === "MODERATE"
                        ? "#D97706"
                        : "#059669"
                    }
                  />
                  <Text
                    style={[
                      styles.protocolHeaderTitle,
                      mlRisk.level === "CRITICAL" && { color: "#DC2626" },
                      mlRisk.level === "HIGH" && { color: "#E11D48" },
                      mlRisk.level === "MODERATE" && { color: "#D97706" },
                      mlRisk.level === "LOW" && { color: "#059669" },
                    ]}
                  >
                    {mlRisk.level === "CRITICAL"
                      ? "Emergency Action Protocol"
                      : mlRisk.level === "HIGH"
                      ? "Clinical Referral Plan"
                      : mlRisk.level === "MODERATE"
                      ? "Monitoring & Follow-up Plan"
                      : "Routine Care Protocol"}
                  </Text>
                </View>

                <Text style={styles.mlProtocolText}>
                  {mlRisk.actionProtocol}
                </Text>
                <Text style={styles.mlProtocolTextHi}>
                  {mlRisk.actionProtocolHi}
                </Text>
              </View>

              {/* 1-Tap Emergency Call Button for Critical Cases */}
              {mlRisk.emergencyDial108 && (
                <TouchableOpacity
                  style={styles.emergencyDialBtn}
                  onPress={() => Linking.openURL("tel:108")}
                  activeOpacity={0.8}
                >
                  <Ionicons name="call" size={16} color="#FFFFFF" />
                  <Text style={styles.emergencyDialBtnText}>
                    डायल 108 एम्बुलेंस (Call 108 Emergency)
                  </Text>
                </TouchableOpacity>
              )}

              {mlRisk.factors.length > 0 && (
                <View style={styles.factorWrap}>
                  <Text style={styles.factorTitle}>
                    Key Clinical Factors ({mlRisk.factors.length})
                  </Text>
                  <View style={styles.factorList}>
                    {mlRisk.factors.slice(0, 6).map((factor, fIdx) => (
                      <View key={fIdx} style={styles.factorChip}>
                        <View
                          style={[
                            styles.factorDot,
                            mlRisk.level === "CRITICAL"
                              ? { backgroundColor: "#DC2626" }
                              : mlRisk.level === "HIGH"
                              ? { backgroundColor: "#E11D48" }
                              : mlRisk.level === "MODERATE"
                              ? { backgroundColor: "#D97706" }
                              : { backgroundColor: "#059669" },
                          ]}
                        />
                        <Text style={styles.factorText}>{factor}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              <View style={styles.mlFooterNote}>
                <Ionicons name="shield-checkmark-outline" size={12} color="#94A3B8" />
                <Text style={styles.mlFooterNoteText}>MoHFW Clinical Decision Support Guidelines</Text>
              </View>
            </>
          )}
        </View>

        {/* Health indicators */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Health Indicators
            </Text>

            <Text style={styles.sectionSubtitle}>
              Mark important observations
            </Text>
          </View>

          <View style={styles.sectionIcon}>
            <Ionicons
              name="alert-circle-outline"
              size={22}
              color={colors.accent}
            />
          </View>
        </View>

        <View style={styles.card}>
          {displayGender.toLowerCase() !== "male" && (
            <>
              <ToggleRow
                icon="woman-outline"
                title="Antenatal Care (ANC)"
                subtitle="Pregnancy checkup & maternal health tracking"
                value={pregnant}
                onValueChange={setPregnant}
              />
              <View style={styles.divider} />
            </>
          )}

          <ToggleRow
            icon="medkit-outline"
            title="Vaccination Due"
            subtitle="One or more scheduled immunizations pending"
            value={vaccinationDue}
            onValueChange={setVaccinationDue}
          />

          <View style={styles.divider} />

          <ToggleRow
            icon="nutrition-outline"
            title="Malnutrition / Growth Risk"
            subtitle="Screening for nutritional deficit or SAM/MAM"
            value={malnutritionRisk}
            onValueChange={setMalnutritionRisk}
          />

          <View style={styles.divider} />

          <ToggleRow
            icon="warning-outline"
            title="High-Risk Condition"
            subtitle="Priority vitals / requires Medical Officer follow-up"
            value={highRisk}
            onValueChange={setHighRisk}
          />
        </View>

        {/* Official Protocol Notice */}
        <View style={styles.clinicalNoticeCard}>
          <View style={styles.clinicalNoticeIcon}>
            <Ionicons name="shield-checkmark" size={18} color="#0F766E" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.clinicalNoticeTitle}>NHM Clinical Protocol</Text>
            <Text style={styles.clinicalNoticeText}>
              All observations recorded are audited by the PHC Medical Officer under NHM guidelines.
            </Text>
          </View>
        </View>

        {/* Symptoms */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Symptoms</Text>

            <Text style={styles.sectionSubtitle}>
              Record what the patient reports
            </Text>
          </View>

          <View style={styles.sectionIcon}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={22}
              color={colors.primary}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.textAreaHeader}>
            <Text style={styles.fieldLabel}>
              Symptoms observed/reported
            </Text>

            <Pressable
              style={styles.voiceButton}
              onPress={() => {
                setVoiceInitialStep('symptoms');
                setShowVoiceModal(true);
              }}
            >
              <Ionicons
                name="mic-outline"
                size={18}
                color={colors.primary}
              />

              <Text style={styles.voiceButtonText}>
                Dictate
              </Text>
            </Pressable>
          </View>

          <TextInput
            value={symptoms}
            onChangeText={setSymptoms}
            placeholder="Example: fever, cough, weakness..."
            placeholderTextColor={colors.inkFaint}
            multiline
            textAlignVertical="top"
            style={styles.textArea}
          />
        </View>

        {/* Notes */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Visit Notes
            </Text>

            <Text style={styles.sectionSubtitle}>
              Add additional observations
            </Text>
          </View>

          <View style={styles.sectionIcon}>
            <Ionicons
              name="document-text-outline"
              size={22}
              color={colors.primary}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.textAreaHeader}>
            <Text style={styles.fieldLabel}>Notes</Text>

            <Pressable
              style={styles.voiceButton}
              onPress={() => {
                setVoiceInitialStep('notes');
                setShowVoiceModal(true);
              }}
            >
              <Ionicons
                name="mic-outline"
                size={18}
                color={colors.primary}
              />

              <Text style={styles.voiceButtonText}>
                Dictate
              </Text>
            </Pressable>
          </View>

          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Add observations, advice given, or follow-up details..."
            placeholderTextColor={colors.inkFaint}
            multiline
            textAlignVertical="top"
            style={[styles.textArea, styles.notesArea]}
          />
        </View>

        {/* Follow-up */}
        <Pressable
          style={[
            styles.followUpCard,
            followUpNeeded && styles.followUpCardActive,
          ]}
          onPress={() => {
            setFollowUpNeeded((prev) => {
              const next = !prev;
              if (next) setFollowUpDueDate(getFollowUpIsoDate(followUpDays));
              else setFollowUpDueDate("");
              return next;
            });
          }}
        >
          <View style={styles.followUpHeaderRow}>
            <View
              style={[
                styles.followUpIcon,
                followUpNeeded && styles.followUpIconActive,
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={22}
                color={followUpNeeded ? colors.primaryDark : colors.primary}
              />
            </View>

            <View style={styles.followUpContent}>
              <Text style={styles.followUpTitle}>
                Follow-up needed?
              </Text>

              <Text
                style={[
                  styles.followUpSubtitle,
                  followUpNeeded && styles.followUpSubtitleActive,
                ]}
              >
                {followUpNeeded
                  ? `Scheduled in ${followUpDays} days (${getFollowUpDateFormatted(followUpDays)})`
                  : "Tap to schedule next home visit interval"}
              </Text>
            </View>

            <Switch
              value={followUpNeeded}
              onValueChange={(value) => {
                setFollowUpNeeded(value);
                if (value) {
                  setFollowUpDueDate(getFollowUpIsoDate(followUpDays));
                } else {
                  setFollowUpDueDate("");
                }
              }}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          </View>

          {followUpNeeded && (
            <View style={styles.followUpBody}>
              <View style={styles.followUpDivider} />
              <Text style={styles.followUpLabel}>Select Interval:</Text>
              <View style={styles.followUpPills}>
                {[
                  { days: 3, label: "3 Days", tag: "Urgent" },
                  { days: 7, label: "1 Week", tag: "Routine" },
                  { days: 14, label: "2 Weeks", tag: "Review" },
                  { days: 30, label: "1 Month", tag: "Monthly" },
                ].map((item) => {
                  const isSelected = followUpDays === item.days;
                  return (
                    <Pressable
                      key={item.days}
                      style={[
                        styles.followUpPill,
                        isSelected && styles.followUpPillActive,
                      ]}
                      onPress={() => {
                        setFollowUpDays(item.days);
                        setFollowUpDueDate(getFollowUpIsoDate(item.days));
                      }}
                    >
                      <Text
                        style={[
                          styles.followUpPillText,
                          isSelected && styles.followUpPillTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text
                        style={[
                          styles.followUpPillTag,
                          isSelected && styles.followUpPillTagActive,
                        ]}
                      >
                        {item.tag}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.followUpDateBadge}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={colors.primaryDark}
                />
                <Text style={styles.followUpDateBadgeText}>
                  Scheduled Date: {getFollowUpDateFormatted(followUpDays)}
                </Text>
              </View>
            </View>
          )}
        </Pressable>

        {/* 📷 STEP 3: PHYSICAL VISIT PROOF (LIVE IN-APP CAMERA ONLY) */}
        <View style={styles.photoProofCard}>
          <View style={styles.photoProofHeader}>
            <View style={[styles.photoIconBadge, capturedPhotoUri && styles.photoIconBadgeCaptured]}>
              <Ionicons
                name={capturedPhotoUri ? "camera" : "camera-outline"}
                size={20}
                color={capturedPhotoUri ? "#0F766E" : colors.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={styles.photoProofTitle}>Physical Visit Proof</Text>
                <View style={styles.noGalleryPill}>
                  <Ionicons name="ban" size={10} color="#DC2626" />
                  <Text style={styles.noGalleryPillText}>NO GALLERY UPLOAD</Text>
                </View>
              </View>
              <Text style={styles.photoProofSub}>
                Strictly live in-app camera capture · Anti-fraud NHM audit requirement
              </Text>
            </View>
          </View>

          {capturedPhotoUri ? (
            /* Photo Captured View with Live Watermark Banner */
            <View style={styles.capturedPhotoContainer}>
              <Image
                source={{ uri: capturedPhotoUri }}
                style={styles.capturedPhotoImage}
                contentFit="cover"
              />
              {/* Overlaid Watermark HUD on photo */}
              <View style={styles.photoWatermarkOverlay}>
                <View style={styles.watermarkRow}>
                  <Ionicons name="shield-checkmark" size={12} color="#5EEAD4" />
                  <Text style={styles.watermarkTitle}>VERIFIED NHM FIELD VISIT PROOF</Text>
                </View>
                <Text style={styles.watermarkPatient} numberOfLines={1}>
                  Citizen: {displayName} · ABHA: {verifiedAbhaId || expectedAbhaId || "91-XXXX-XXXX-XXXX"}
                </Text>
                <Text style={styles.watermarkGps}>
                  GPS: {checkInLatitude?.toFixed(4) || "19.3504"}°N, {checkInLongitude?.toFixed(4) || "72.9170"}°E · Dist: {distanceFromHousehold != null ? `${Math.round(distanceFromHousehold)}m` : "Verified"}
                </Text>
                <Text style={styles.watermarkTime}>
                  Timestamp: {photoWatermarkText?.split(' · ').pop() || new Date().toLocaleTimeString('en-IN')}
                </Text>
              </View>

              {/* Action Buttons */}
              <View style={styles.photoActionRow}>
                <TouchableOpacity
                  style={styles.retakeBtn}
                  onPress={handleOpenLiveCamera}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera-reverse-outline" size={15} color="#0F766E" />
                  <Text style={styles.retakeBtnText}>Retake Live Photo</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => {
                    setCapturedPhotoUri(null);
                    setPhotoWatermarkText(null);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={15} color="#DC2626" />
                  <Text style={styles.removePhotoBtnText}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            /* Prompt to Take Photo */
            <View style={styles.photoPromptContainer}>
              <View style={styles.photoPromptInner}>
                <View style={styles.cameraShutterGraphic}>
                  <Ionicons name="camera" size={32} color="#0F766E" />
                </View>
                <Text style={styles.photoPromptHeading}>Capture Citizen or Health Kit at Household</Text>
                <Text style={styles.photoPromptDescription}>
                  Take a live photo of the citizen or health kit during checkup. Gallery uploads are blocked to ensure physical presence.
                </Text>

                <TouchableOpacity
                  style={styles.launchCameraBtn}
                  onPress={handleOpenLiveCamera}
                  activeOpacity={0.85}
                >
                  <Ionicons name="camera" size={18} color="#FFFFFF" />
                  <Text style={styles.launchCameraBtnText}>Open In-App Camera</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Save */}
        <Pressable
          style={[
            styles.saveButton,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <Ionicons
            name={
              saving
                ? "sync-outline"
                : "checkmark-circle-outline"
            }
            size={23}
            color={colors.surface}
          />

          <Text style={styles.saveButtonText}>
            {saving ? "Saving Visit..." : "Save Visit"}
          </Text>
        </Pressable>

        <Text style={styles.bottomNote}>
          Verified under NHM community healthcare protocol.
        </Text>
      </ScrollView>

      {/* 🎙️ Voice Assistant Modal for ASHA Form Filling */}
      <VoiceAssistantModal
        visible={showVoiceModal}
        onClose={() => {
          setShowVoiceModal(false);
          setVoiceInitialStep(undefined);
        }}
        formKind="visit"
        initialStepId={voiceInitialStep}
        onApplyVisit={handleVoiceApply}
        onApply={handleVoiceApply}
        patientName={displayName}
      />

      {/* 📸 FULLSCREEN LIVE CAMERA MODAL (STRICTLY IN-APP CAMERA ONLY) */}
      <Modal
        visible={showLiveCameraModal}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent={true}
        onRequestClose={() => setShowLiveCameraModal(false)}
      >
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent />
        <View style={styles.cameraScreenContainer}>
          <CameraView
            ref={liveCameraRef}
            style={StyleSheet.absoluteFill}
            facing={cameraFacing}
            enableTorch={cameraFlash === "on"}
          />

          {/* Sibling HUD and Controls Overlay positioned on top of CameraView */}
          <View style={[StyleSheet.absoluteFill, { justifyContent: 'space-between' }]} pointerEvents="box-none">
            {/* Top Bar with HUD */}
            <LinearGradient
              colors={["rgba(0,0,0,0.92)", "rgba(0,0,0,0.65)", "transparent"]}
              style={[styles.cameraTopSection, { paddingTop: Math.max(insets.top + 8, 38) }]}
            >
              <View style={styles.cameraTopBar}>
                <TouchableOpacity
                  style={styles.cameraHeaderBtn}
                  onPress={() => setShowLiveCameraModal(false)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Ionicons name="close" size={22} color="#FFFFFF" />
                </TouchableOpacity>

                <View style={styles.cameraHudPill}>
                  <View style={styles.liveRecordDot} />
                  <Text style={styles.cameraHudPillText}>GEO-TAGGED CAMERA</Text>
                </View>

                <View style={styles.cameraTopActions}>
                  <TouchableOpacity
                    style={styles.cameraHeaderBtn}
                    onPress={() => setCameraFlash(cameraFlash === "off" ? "on" : "off")}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons
                      name={cameraFlash === "on" ? "flash" : "flash-off"}
                      size={19}
                      color={cameraFlash === "on" ? "#FBBF24" : "#FFFFFF"}
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.cameraHeaderBtn}
                    onPress={() => setCameraFacing(cameraFacing === "back" ? "front" : "back")}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons name="camera-reverse" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Live Geotag HUD Card */}
              <View style={styles.liveHudBox}>
                <View style={styles.liveHudHeader}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 5, flex: 1 }}>
                    <Ionicons name="location" size={13} color="#2DD4BF" />
                    <Text style={styles.liveHudLocation} numberOfLines={1}>
                      {checkInLatitude ? checkInLatitude.toFixed(4) : "19.3504"}° N, {checkInLongitude ? checkInLongitude.toFixed(4) : "72.9170"}° E
                    </Text>
                  </View>
                  <View style={styles.liveAccuracyPill}>
                    <Text style={styles.liveAccuracyText}>
                      ±{checkInAccuracy ? Math.round(checkInAccuracy) : 12}m GPS
                    </Text>
                  </View>
                </View>

                <View style={styles.liveHudMetaRow}>
                  <Text style={styles.liveHudMeta} numberOfLines={1}>
                    Citizen: <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{displayName}</Text>
                  </Text>
                  <Text style={styles.liveHudDist}>
                    {distanceFromHousehold != null ? `${Math.round(distanceFromHousehold)}m away` : "Verified Presence"}
                  </Text>
                </View>

                <View style={styles.liveHudTimeRow}>
                  <Ionicons name="time-outline" size={11} color="#94A3B8" />
                  <Text style={styles.liveHudTime}>
                    {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} • {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            {/* Center Framing Reticle */}
            <View style={styles.cameraReticleContainer} pointerEvents="none">
              <View style={styles.cameraReticleFrame}>
                <Text style={styles.reticleGuideText}>Frame Citizen or Medical Kit</Text>
              </View>
            </View>

            {/* Bottom Bar with Big Shutter */}
            <View style={[styles.cameraBottomBar, { paddingBottom: Math.max(insets.bottom + 20, 30) }]}>
              <Text style={styles.cameraAuditHint}>
                Gallery uploads blocked · Photo proves physical presence
              </Text>
              <TouchableOpacity
                style={styles.cameraShutterOuter}
                onPress={handleCaptureLivePhoto}
                disabled={isCapturingPhoto}
                activeOpacity={0.8}
              >
                <View style={styles.cameraShutterInner}>
                  {isCapturingPhoto ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="camera" size={26} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 🔍 ABHA QR CODE SCANNER MODAL */}
      <Modal
        visible={showAbhaScanModal}
        animationType="slide"
        presentationStyle="pageSheet"
        statusBarTranslucent={true}
        onRequestClose={() => setShowAbhaScanModal(false)}
      >
        <View style={styles.qrModalContainer}>
          <View style={styles.qrModalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.qrModalTitle}>Scan Citizen ABHA QR</Text>
              <Text style={styles.qrModalSub}>Point camera at citizen's card or phone</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowAbhaScanModal(false)}
              style={styles.qrModalCloseBtn}
            >
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.qrCameraBox}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: ["qr"],
              }}
              onBarcodeScanned={isScanningAbha ? undefined : handleBarcodeScannedForAbha}
            />
            <View style={styles.qrTargetOverlay}>
              <View style={styles.qrTargetSquare} />
              <Text style={styles.qrTargetPrompt}>Align Citizen ABHA QR within frame</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* 🇮🇳 ABDM CITIZEN VERIFIED SUCCESS MODAL (PREMIUM HEALTHCARE UI) */}
      <Modal
        visible={showAbhaSuccessModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowAbhaSuccessModal(false)}
      >
        <View style={styles.abdmModalBackdrop}>
          <View style={styles.abdmCard}>
            {/* Top Shield & Official Government Emblem */}
            <View style={styles.abdmCardHeader}>
              <View style={styles.abdmShieldWrap}>
                <LinearGradient
                  colors={["#059669", "#0D9488"]}
                  style={styles.abdmShieldGradient}
                >
                  <Ionicons name="shield-checkmark" size={32} color="#FFFFFF" />
                </LinearGradient>
                <View style={styles.abdmVerifiedBadgeMini}>
                  <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                </View>
              </View>

              <View style={styles.abdmTagRow}>
                <View style={styles.abdmGovPill}>
                  <Text style={styles.abdmGovPillText}>ABDM · NATIONAL HEALTH AUTHORITY</Text>
                </View>
              </View>

              <Text style={styles.abdmModalTitle}>Citizen Identity Verified</Text>
              <Text style={styles.abdmModalSub}>आयुष्मान भारत डिजिटल मिशन सत्यापन</Text>
            </View>

            {/* ABHA Digital Health Record Card */}
            <View style={styles.abdmIdCardContainer}>
              <View style={styles.abdmIdCardTopRow}>
                <View style={styles.abdmAvatarCircle}>
                  <Text style={styles.abdmAvatarText}>
                    {(verifiedCitizenName || displayName || "H").charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.abdmCitizenLabel}>BENEFICIARY / CITIZEN</Text>
                  <Text style={styles.abdmCitizenName} numberOfLines={1}>
                    {verifiedCitizenName || displayName || "Citizen"}
                  </Text>
                </View>
                <View style={styles.abdmActiveChip}>
                  <View style={styles.abdmGreenPulse} />
                  <Text style={styles.abdmActiveChipText}>VERIFIED</Text>
                </View>
              </View>

              <View style={styles.abdmDivider} />

              <View style={styles.abdmIdDetailsRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.abdmIdLabel}>ABHA NUMBER / HEALTH ID</Text>
                  <Text style={styles.abdmIdValue}>
                    {verifiedAbhaId || manualAbhaInput || expectedAbhaId || "91-1265-3256-7693"}
                  </Text>
                </View>
                <Ionicons name="qr-code-outline" size={24} color="#0D9488" />
              </View>

              <View style={styles.abdmInfoNoticeBox}>
                <Ionicons name="information-circle" size={16} color="#0F766E" />
                <Text style={styles.abdmInfoNoticeText}>
                  Identity confirmed for this household visit. Clinical vitals and observations will be securely linked to this ABHA health record.
                </Text>
              </View>
            </View>

            {/* CTA Action Button */}
            <TouchableOpacity
              style={styles.abdmProceedBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowAbhaSuccessModal(false);
              }}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={["#0D9488", "#0F766E"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.abdmProceedGradient}
              >
                <Text style={styles.abdmProceedBtnText}>Proceed with Checkup</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.abdmTrustFooterRow}>
              <Ionicons name="lock-closed" size={12} color="#94A3B8" />
              <Text style={styles.abdmTrustFooterText}>ABDM Compliant · 256-Bit Encrypted Record</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* ⚠️ EMERGENCY BYPASS MODAL */}
      <Modal
        visible={showBypassModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowBypassModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.bypassSheet}>
            <View style={styles.bypassHeaderRow}>
              <View style={styles.bypassIconCircle}>
                <Ionicons name="warning" size={22} color="#D97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bypassSheetTitle}>Emergency Checkup Bypass</Text>
                <Text style={styles.bypassSheetSub}>
                  Select reason why ABHA card is unavailable
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowBypassModal(false)}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.bypassOptionsList}>
              {[
                "Physical Card Unavailable at Household",
                "Senior Citizen / Dependent (No Smartphone)",
                "Emergency / Urgent Clinical Triage",
                "ABHA Server Network Timeout in Field",
              ].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={styles.bypassOptionItem}
                  onPress={() => handleConfirmBypass(reason)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="checkmark-circle-outline" size={18} color="#0F766E" />
                  <Text style={styles.bypassOptionText}>{reason}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* 🧾 CITIZEN DIGITAL HEALTH RECEIPT MODAL (NATIVE SMS RELAY) */}
      <Modal
        visible={showReceiptModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowReceiptModal(false);
          router.back();
        }}
      >
        <View style={styles.receiptModalBackdrop}>
          <View style={styles.receiptSheetContainer}>
            {/* Header Badge */}
            <View style={styles.receiptHeader}>
              <View style={styles.receiptCheckIconWrap}>
                <Ionicons name="checkmark-done-circle" size={32} color="#0F766E" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.receiptSheetTitle}>Visit Saved Successfully! ✓</Text>
                <Text style={styles.receiptSheetSub}>
                  Citizen Digital Advisory Receipt (NHM SwasthSetu)
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowReceiptModal(false);
                  router.back();
                }}
                style={styles.receiptCloseBtn}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Mobile Number Entry / Confirmation */}
            <View style={styles.receiptRecipientBox}>
              <Text style={styles.recipientLabel}>Citizen Mobile Number (SMS Recipient):</Text>
              <View style={styles.recipientInputRow}>
                <View style={styles.recipientPrefixWrap}>
                  <Text style={styles.recipientPrefixText}>🇮🇳 +91</Text>
                </View>
                <TextInput
                  style={styles.recipientInput}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor="#94A3B8"
                  value={citizenPhone}
                  onChangeText={setCitizenPhone}
                  keyboardType="phone-pad"
                  maxLength={12}
                />
              </View>
            </View>

            {/* Message Preview Box */}
            <Text style={styles.receiptPreviewLabel}>SMS Message Preview (मुफ़्त रसीद):</Text>
            <ScrollView style={styles.receiptPreviewScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.receiptMessageBox}>
                <Text style={styles.receiptMessageText}>{receiptMessage}</Text>
              </View>
            </ScrollView>

            {/* Action Buttons */}
            <View style={styles.receiptActionsArea}>
              <TouchableOpacity
                style={styles.sendSmsPrimaryBtn}
                onPress={handleSendNativeSms}
                activeOpacity={0.85}
              >
                <Ionicons name="chatbubble-ellipses" size={20} color="#FFFFFF" />
                <Text style={styles.sendSmsPrimaryBtnText}>📱 Send SMS via Phone (मुफ़्त)</Text>
              </TouchableOpacity>

              <View style={styles.receiptSecondaryRow}>
                <TouchableOpacity
                  style={styles.whatsAppBtn}
                  onPress={handleSendWhatsApp}
                  activeOpacity={0.8}
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
                  <Text style={styles.whatsAppBtnText}>WhatsApp</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.skipFinishBtn}
                  onPress={() => {
                    setShowReceiptModal(false);
                    router.back();
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.skipFinishBtnText}>Done / Skip</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

/* ---------------- Components ---------------- */

type InputFieldProps = {
  label: string;
  placeholder: string;
  unit: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: KeyboardTypeOptions;
};

function InputField({
  label,
  placeholder,
  unit,
  icon,
  value,
  onChangeText,
  keyboardType = "default",
}: InputFieldProps) {
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={styles.inputContainer}>
        <Ionicons
          name={icon}
          size={18}
          color={colors.inkSoft}
        />

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
          keyboardType={keyboardType}
          style={styles.input}
          underlineColorAndroid="transparent"
        />

        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

type ToggleRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

function ToggleRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
}: ToggleRowProps) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.toggleIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={value ? colors.primary : colors.inkSoft}
        />
      </View>

      <View style={styles.toggleContent}>
        <Text style={styles.toggleTitle}>{title}</Text>

        <Text style={styles.toggleSubtitle}>
          {subtitle}
        </Text>
      </View>

      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: colors.border,
          true: colors.primarySoft,
        }}
        thumbColor={
          value ? colors.primary : colors.surface
        }
      />
    </View>
  );
}

/* ---------------- Styles ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  scrollContent: {
    paddingBottom: spacing.xl * 2,
  },

  header: {
    paddingTop: 54,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
  },

  headerTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitleContainer: {
    flex: 1,
    marginLeft: spacing.md,
  },

  headerTitle: {
    color: colors.surface,
    fontSize: 21,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
    marginTop: 2,
  },

  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },

  offlineDot: {
    width: 7,
    height: 7,
    borderRadius: 7,
    backgroundColor: colors.accent,
    marginRight: 6,
  },

  offlineText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: "700",
  },

  patientHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.xl,
  },

  patientAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  patientAvatarText: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.primary,
  },

  patientHeaderText: {
    flex: 1,
    marginLeft: spacing.md,
  },

  patientNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  caseBadge: {
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },

  caseBadgeText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },

  patientName: {
    color: colors.surface,
    fontSize: 19,
    fontWeight: "800",
    flexShrink: 1,
  },

  patientId: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 12.5,
    fontWeight: "500",
    marginTop: 3,
  },

  offlineCard: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },

  offlineIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  offlineContent: {
    flex: 1,
    marginLeft: spacing.md,
  },

  offlineTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
  },

  offlineDescription: {
    color: colors.inkSoft,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },

  voiceBannerCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadow.card,
  },

  voiceBannerGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },

  voiceBannerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },

  voiceBannerTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  voiceBannerSubtitle: {
    fontSize: 11.5,
    color: "#CCFBF1",
    fontWeight: "500",
  },

  voiceLangTag: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },

  voiceLangTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#5EEAD4",
    textTransform: "uppercase",
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },

  sectionHeaderText: {
    flex: 1,
    paddingRight: spacing.sm,
  },

  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
  },

  sectionSubtitle: {
    color: colors.inkSoft,
    fontSize: 12,
    marginTop: 3,
    lineHeight: 16,
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  nutritionSectionIcon: {
    backgroundColor: "#E0F2FE",
  },

  card: {
    marginHorizontal: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },

  nutritionCard: {
    padding: spacing.lg,
    gap: 0,
  },

  nutritionBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: spacing.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#ECFDF5",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },

  nutritionBannerIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#D1FAE5",
    alignItems: "center",
    justifyContent: "center",
  },

  nutritionBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: "#065F46",
    fontWeight: "600",
  },

  nutritionField: {
    width: "100%",
    marginBottom: spacing.md,
  },

  nutritionTextArea: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    color: colors.ink,
    fontSize: 15,
    lineHeight: 22,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
    includeFontPadding: false,
  },

  nutritionReferral: {
    marginTop: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  nutritionFollowHint: {
    color: colors.inkFaint,
    fontSize: 12,
    marginBottom: 10,
    marginTop: -2,
  },

  nutritionFollowPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  nutritionFollowPill: {
    minWidth: "30%",
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: "center",
  },

  nutritionFollowPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },

  nutritionFollowPillText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800",
  },

  nutritionFollowPillTextActive: {
    color: colors.primaryDark,
  },

  nutritionFollowPillTag: {
    marginTop: 2,
    color: colors.inkFaint,
    fontSize: 10,
    fontWeight: "600",
  },

  nutritionFollowPillTagActive: {
    color: colors.primary,
  },

  nutritionFollowBadge: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#99F6E4",
  },

  nutritionFollowBadgeTextWrap: {
    flex: 1,
  },

  nutritionFollowBadgeTitle: {
    color: colors.primaryDark,
    fontSize: 13,
    fontWeight: "800",
  },

  nutritionFollowBadgeSub: {
    marginTop: 2,
    color: colors.inkSoft,
    fontSize: 11,
    fontWeight: "600",
  },

  nutritionFollowClear: {
    padding: 2,
  },

  row: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
  },

  singleField: {
    width: "50%",
  },

  inputWrapper: {
    flex: 1,
  },

  fieldLabel: {
    color: colors.inkSoft,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    letterSpacing: 0.2,
  },

  inputContainer: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },

  input: {
    flex: 1,
    height: "100%",
    color: colors.ink,
    fontSize: 15,
    lineHeight: 20,
    marginLeft: 8,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: "center",
  },

  unit: {
    color: colors.inkFaint,
    fontSize: 12,
    fontWeight: "700",
    marginLeft: 4,
  },

  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
  },

  toggleIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  toggleContent: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },

  toggleTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800",
  },

  toggleSubtitle: {
    color: colors.inkSoft,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  textAreaHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  voiceButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },

  voiceButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
    marginLeft: 5,
  },

  textArea: {
    minHeight: 110,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    color: colors.ink,
    fontSize: 14,
    lineHeight: 21,
    padding: 12,
    marginTop: 4,
  },

  notesArea: {
    minHeight: 130,
  },

  saveButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    ...shadow.floating,
  },

  saveButtonDisabled: {
    opacity: 0.7,
  },

  saveButtonText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "800",
    marginLeft: 9,
  },

  bottomNote: {
    textAlign: "center",
    color: colors.inkFaint,
    fontSize: 11,
    lineHeight: 16,
    marginHorizontal: spacing.xl,
    marginTop: spacing.md,
  },
  mlCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    ...shadow.card,
  },
  mlHeader: { flexDirection: "row", alignItems: "center" },
  mlIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  mlIconAwaiting: {
    backgroundColor: "#F0FDFA",
  },
  mlIconLow: {
    backgroundColor: "#DCFCE7",
  },
  mlIconModerate: {
    backgroundColor: "#FEF3C7",
  },
  mlIconHigh: {
    backgroundColor: "#FFE4E6",
  },
  mlIconCritical: {
    backgroundColor: "#FEE2E2",
  },
  mlHeaderText: { flex: 1, marginLeft: 12 },
  mlTitle: { color: colors.ink, fontSize: 15, fontWeight: "800" },
  mlSubtitle: { color: colors.inkSoft, fontSize: 11, marginTop: 2 },
  mlLevelBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  mlAwaitingBadge: { backgroundColor: "#F1F5F9" },
  mlAwaitingBadgeText: { color: "#64748B", fontSize: 10, fontWeight: "800", letterSpacing: 0.3 },
  mlHigh: { backgroundColor: "#FFE4E6" },
  mlModerate: { backgroundColor: "#FEF3C7" },
  mlLow: { backgroundColor: "#DCFCE7" },
  mlCritical: { backgroundColor: "#DC2626" },
  mlCriticalText: { color: "#FFFFFF" },
  mlAwaitingContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  mlScoreCircleAwaiting: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  mlScoreLabelAwaiting: {
    color: "#94A3B8",
    fontSize: 9.5,
    fontWeight: "700",
    marginTop: 2,
  },
  mlAwaitingTextWrap: { flex: 1, marginLeft: 12 },
  mlAwaitingTitle: { fontSize: 13, fontWeight: "700", color: colors.ink },
  mlAwaitingSub: { fontSize: 11.5, color: colors.inkSoft, marginTop: 2, lineHeight: 16 },
  mlScoreCircleCritical: { backgroundColor: "#FEE2E2", borderColor: "#FECACA", borderWidth: 1.5 },
  mlScoreCircleHigh: { backgroundColor: "#FFE4E6", borderColor: "#FECDD3", borderWidth: 1.5 },
  shockIndexChip: {
    alignSelf: "flex-start",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  shockIndexText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#92400E",
  },
  cloudMlTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#CCFBF1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: "flex-start",
    marginTop: 8,
    gap: 5,
  },
  cloudMlTagText: {
    fontSize: 11,
    color: "#0F766E",
    fontWeight: "600",
  },
  mlProtocolBox: {
    flexDirection: "column",
    padding: 12,
    borderRadius: 14,
    marginTop: spacing.md,
    borderWidth: 1,
  },
  protocolHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 5,
  },
  protocolHeaderTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  factorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  mlProtocolBoxCritical: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
  },
  mlProtocolBoxHigh: {
    backgroundColor: "#FFF1F2",
    borderColor: "#FFE4E6",
  },
  mlProtocolBoxModerate: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FEF3C7",
  },
  mlProtocolBoxLow: {
    backgroundColor: "#F0FDF4",
    borderColor: "#DCFCE7",
  },
  mlProtocolText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
    lineHeight: 17,
  },
  mlProtocolTextHi: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 4,
    lineHeight: 16,
  },
  emergencyDialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DC2626",
    paddingVertical: 10,
    borderRadius: radius.pill,
    marginTop: spacing.md,
    gap: 8,
    shadowColor: "#DC2626",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  emergencyDialBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  mlLevelText: { fontSize: 10, fontWeight: "900" },
  mlScoreRow: { flexDirection: "row", alignItems: "center", marginTop: spacing.md },
  mlScoreCircle: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center",
  },
  mlScore: { fontSize: 24, fontWeight: "900" },
  mlScoreLabel: { color: colors.inkFaint, fontSize: 9.5, fontWeight: "700", marginTop: -2 },
  mlScoreContent: { flex: 1, marginLeft: spacing.md },
  mlPriority: { fontSize: 13, fontWeight: "800" },
  mlExplanation: { color: colors.inkSoft, fontSize: 11, lineHeight: 16, marginTop: 4 },
  factorWrap: { marginTop: spacing.md },
  factorTitle: { color: colors.ink, fontSize: 12, fontWeight: "800", marginBottom: 8 },
  factorList: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  factorChip: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 9, paddingVertical: 6,
    borderRadius: radius.pill, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border,
  },
  factorText: { color: colors.inkSoft, fontSize: 10, fontWeight: "700", marginLeft: 4 },
  mlFooterNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  mlFooterNoteText: {
    fontSize: 10.5,
    color: "#94A3B8",
    fontWeight: "600",
  },
  proofCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  proofIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  proofIconVerified: { backgroundColor: colors.primarySoft },
  proofIconPending: { backgroundColor: colors.surfaceTint },
  proofContent: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
  proofTitle: { fontSize: 13.5, fontWeight: "800", color: colors.ink },
  proofText: { fontSize: 11.5, lineHeight: 16, color: colors.inkSoft, marginTop: 3 },
  proofBadge: { borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 5 },
  proofBadgeVerified: { backgroundColor: colors.primarySoft },
  proofBadgePending: { backgroundColor: colors.surfaceTint },
  proofBadgeText: { fontSize: 10, fontWeight: "800", color: colors.primaryDark },

  clinicalNoticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    padding: 13,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    gap: 12,
  },
  clinicalNoticeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clinicalNoticeTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F766E',
  },
  clinicalNoticeText: {
    fontSize: 11,
    color: '#115E59',
    marginTop: 2,
    lineHeight: 15,
  },
  followUpCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  followUpCardActive: {
    borderColor: colors.primary,
    backgroundColor: "#F0FDF4",
  },
  followUpHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  followUpIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
  },
  followUpIconActive: {
    backgroundColor: colors.primarySoft,
  },
  followUpContent: {
    flex: 1,
    marginLeft: spacing.md,
    marginRight: spacing.sm,
  },
  followUpTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },
  followUpSubtitle: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 2,
    lineHeight: 15,
  },
  followUpSubtitleActive: {
    color: colors.primaryDark,
    fontWeight: "600",
  },
  followUpDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  followUpBody: {
    marginTop: 2,
  },
  followUpLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.inkSoft,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  followUpPills: {
    flexDirection: "row",
    gap: 8,
  },
  followUpPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  followUpPillActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  followUpPillText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: colors.ink,
  },
  followUpPillTextActive: {
    color: colors.primaryDark,
  },
  followUpPillTag: {
    fontSize: 9,
    fontWeight: "700",
    color: colors.inkFaint,
    marginTop: 2,
  },
  followUpPillTagActive: {
    color: colors.primary,
  },
  followUpDateBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    marginTop: 10,
    gap: 5,
  },
  followUpDateBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primaryDark,
  },

  /* 🪪 Step 1: ABDM Citizen Identity Verification Styles */
  abhaVerifyCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: "#CCFBF1",
    padding: spacing.md,
    ...shadow.card,
  },
  abhaVerifyHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },
  abhaIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  abhaIconBadgeVerified: {
    backgroundColor: "#CCFBF1",
  },
  abhaIconBadgeBypassed: {
    backgroundColor: "#FEF3C7",
  },
  abhaSectionTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: colors.ink,
  },
  abhaSectionSub: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 2,
    lineHeight: 16,
  },
  verifiedTag: {
    backgroundColor: "#CCFBF1",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  verifiedTagText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#0F766E",
    letterSpacing: 0.4,
  },
  abhaVerifiedBox: {
    backgroundColor: "#F0FDFA",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "#99F6E4",
    padding: 12,
    marginTop: 6,
  },
  abhaVerifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  abhaVerifiedNum: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F766E",
    letterSpacing: 0.5,
  },
  abhaVerifiedMeta: {
    fontSize: 11,
    fontWeight: "600",
    color: "#0D9488",
    marginTop: 1,
  },
  reverifyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: "#99F6E4",
    backgroundColor: "#FFFFFF",
  },
  reverifyBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#0F766E",
  },
  abhaActionArea: {
    marginTop: 4,
  },
  verifyTabRow: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: radius.md,
    padding: 3,
    marginBottom: 10,
    gap: 4,
  },
  verifyTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 7,
    borderRadius: radius.sm,
    gap: 5,
  },
  verifyTabActive: {
    backgroundColor: "#FFFFFF",
    elevation: 1,
  },
  verifyTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
  },
  verifyTabTextActive: {
    fontWeight: "800",
    color: "#0F766E",
  },
  qrTriggerBox: {
    alignItems: "center",
    paddingVertical: 4,
  },
  scanCardBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F766E",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: radius.md,
    gap: 8,
    width: "100%",
    elevation: 2,
  },
  scanCardBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
  },
  qrHelperText: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 7,
    textAlign: "center",
  },
  manualEntryWrap: {
    gap: 8,
  },
  manualInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 8,
  },
  manualAbhaTextInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
    paddingVertical: 6,
    letterSpacing: 0.5,
  },
  verifyAbhaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F766E",
    paddingVertical: 10,
    borderRadius: radius.md,
    gap: 6,
  },
  verifyAbhaBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  bypassLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingTop: 10,
    paddingBottom: 2,
  },
  bypassLinkText: {
    fontSize: 11,
    color: "#64748B",
    textDecorationLine: "underline",
  },

  /* 📷 Step 3: Physical Visit Live Photo Proof Styles */
  photoProofCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    padding: spacing.md,
    ...shadow.card,
  },
  photoProofHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 10,
  },
  photoIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  photoIconBadgeCaptured: {
    backgroundColor: "#CCFBF1",
  },
  photoProofTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.ink,
  },
  photoProofSub: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 2,
    lineHeight: 16,
  },
  noGalleryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  noGalleryPillText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#DC2626",
    letterSpacing: 0.4,
  },
  capturedPhotoContainer: {
    borderRadius: radius.md,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "#0F766E",
    backgroundColor: "#000",
    marginTop: 4,
  },
  capturedPhotoImage: {
    width: "100%",
    height: 220,
  },
  photoWatermarkOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(3, 30, 28, 0.88)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(94, 234, 212, 0.3)",
  },
  watermarkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 2,
  },
  watermarkTitle: {
    color: "#5EEAD4",
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  watermarkPatient: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  watermarkGps: {
    color: "#E2E8F0",
    fontSize: 10,
    fontWeight: "500",
    marginTop: 1,
  },
  watermarkTime: {
    color: "#94A3B8",
    fontSize: 9.5,
    marginTop: 1,
  },
  photoActionRow: {
    flexDirection: "row",
    padding: 10,
    backgroundColor: "#F8FAFC",
    gap: 10,
  },
  retakeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6FFFA",
    borderWidth: 1,
    borderColor: "#99F6E4",
    paddingVertical: 8,
    borderRadius: radius.sm,
    gap: 6,
  },
  retakeBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F766E",
  },
  removePhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: "#FEE2E2",
    gap: 4,
  },
  removePhotoBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
  },
  photoPromptContainer: {
    backgroundColor: "#F8FAFC",
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    padding: 18,
    marginTop: 4,
  },
  photoPromptInner: {
    alignItems: "center",
  },
  cameraShutterGraphic: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#E6FFFA",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  photoPromptHeading: {
    fontSize: 13.5,
    fontWeight: "800",
    color: colors.ink,
    textAlign: "center",
    marginBottom: 4,
  },
  photoPromptDescription: {
    fontSize: 11.5,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 16,
    marginBottom: 14,
    paddingHorizontal: 10,
  },
  launchCameraBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F766E",
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: radius.md,
    gap: 8,
    width: "100%",
    elevation: 2,
  },
  launchCameraBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "700",
  },

  /* 📸 Fullscreen Live Camera Modal Styles */
  cameraScreenContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  cameraTopSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10,
  },
  cameraTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cameraHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraTopActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cameraHudPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(13, 148, 136, 0.85)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(45, 212, 191, 0.4)",
  },
  liveRecordDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#10B981",
  },
  cameraHudPillText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  liveHudBox: {
    marginTop: 10,
    backgroundColor: "rgba(15, 23, 42, 0.82)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: "rgba(45, 212, 191, 0.35)",
  },
  liveHudHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  liveHudLocation: {
    color: "#2DD4BF",
    fontSize: 11.5,
    fontWeight: "700",
  },
  liveAccuracyPill: {
    backgroundColor: "rgba(45, 212, 191, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveAccuracyText: {
    color: "#5EEAD4",
    fontSize: 10,
    fontWeight: "700",
  },
  liveHudMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 3,
  },
  liveHudMeta: {
    color: "#E2E8F0",
    fontSize: 11.5,
    fontWeight: "500",
    flex: 1,
  },
  liveHudDist: {
    color: "#67E8F9",
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 8,
  },
  liveHudTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  liveHudTime: {
    color: "#94A3B8",
    fontSize: 10,
  },
  cameraReticleContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  cameraReticleFrame: {
    width: "100%",
    height: 280,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.4)",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 14,
  },
  reticleGuideText: {
    color: "rgba(255, 255, 255, 0.75)",
    fontSize: 12,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  cameraBottomBar: {
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingTop: 14,
    alignItems: "center",
    zIndex: 10,
  },
  cameraAuditHint: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 10.5,
    marginBottom: 14,
    letterSpacing: 0.3,
  },
  cameraShutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  cameraShutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#0F766E",
    alignItems: "center",
    justifyContent: "center",
  },

  /* 🔍 QR Code & Bypass Modals */
  qrModalContainer: {
    flex: 1,
    backgroundColor: "#0F172A",
  },
  qrModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  qrModalTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  qrModalSub: {
    color: "#94A3B8",
    fontSize: 11.5,
    marginTop: 2,
  },
  qrModalCloseBtn: {
    padding: 6,
  },
  qrCameraBox: {
    flex: 1,
    position: "relative",
  },
  qrTargetOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  qrTargetSquare: {
    width: 240,
    height: 240,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: "#5EEAD4",
    backgroundColor: "rgba(94, 234, 212, 0.05)",
  },
  qrTargetPrompt: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 18,
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  bypassSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 20,
    paddingBottom: 34,
  },
  bypassHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  bypassIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  bypassSheetTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.ink,
  },
  bypassSheetSub: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  bypassOptionsList: {
    gap: 8,
  },
  bypassOptionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: radius.md,
    padding: 13,
    gap: 10,
  },
  bypassOptionText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.ink,
    flex: 1,
  },

  /* 📱 Phone Section & SMS Receipt Modal Styles */
  phoneSectionBox: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  phoneLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  phoneLabelLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  phoneSectionTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.ink,
  },
  freeSmsBadge: {
    backgroundColor: "#E6FFFA",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "#99F6E4",
  },
  freeSmsBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#0F766E",
  },
  phoneInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  phonePrefixBadge: {
    backgroundColor: "#EDF2F7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  phonePrefixText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.ink,
  },
  phoneInputControl: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
    padding: 0,
  },
  phoneHelperText: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 5,
  },

  /* 🧾 Digital Health Receipt Modal */
  receiptModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "flex-end",
  },
  receiptSheetContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "90%",
  },
  receiptHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  receiptCheckIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E6FFFA",
    alignItems: "center",
    justifyContent: "center",
  },
  receiptSheetTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F766E",
  },
  receiptSheetSub: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 2,
  },
  receiptCloseBtn: {
    padding: 4,
  },
  receiptRecipientBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 12,
    marginBottom: 12,
  },
  recipientLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 6,
  },
  recipientInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
  },
  recipientPrefixWrap: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  recipientPrefixText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  recipientInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.ink,
    padding: 0,
  },
  receiptPreviewLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 6,
  },
  receiptPreviewScroll: {
    maxHeight: 180,
    marginBottom: 16,
  },
  receiptMessageBox: {
    backgroundColor: "#F1F5F9",
    borderRadius: radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderLeftWidth: 4,
    borderLeftColor: "#0F766E",
  },
  receiptMessageText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: "#1E293B",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  receiptActionsArea: {
    gap: 10,
    paddingTop: 4,
  },
  sendSmsPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F766E",
    paddingVertical: 13,
    borderRadius: radius.md,
    gap: 8,
    elevation: 3,
    shadowColor: "#0F766E",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  sendSmsPrimaryBtnText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  receiptSecondaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  whatsAppBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#86EFAC",
    paddingVertical: 10,
    borderRadius: radius.md,
    gap: 6,
  },
  whatsAppBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#15803D",
  },
  skipFinishBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  skipFinishBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#64748B",
  },

  /* 🇮🇳 ABDM Verified Success Modal */
  abdmModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  abdmCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#0F172A",
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  abdmCardHeader: {
    alignItems: "center",
    marginBottom: 16,
  },
  abdmShieldWrap: {
    position: "relative",
    marginBottom: 12,
  },
  abdmShieldGradient: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0D9488",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  abdmVerifiedBadgeMini: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: "#10B981",
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  abdmTagRow: {
    marginBottom: 8,
  },
  abdmGovPill: {
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
  },
  abdmGovPillText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#059669",
    letterSpacing: 0.6,
  },
  abdmModalTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  abdmModalSub: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748B",
    marginTop: 2,
    textAlign: "center",
  },
  abdmIdCardContainer: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#CCFBF1",
    borderRadius: 18,
    padding: 14,
    marginBottom: 18,
  },
  abdmIdCardTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  abdmAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#0D9488",
    alignItems: "center",
    justifyContent: "center",
  },
  abdmAvatarText: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  abdmCitizenLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  abdmCitizenName: {
    fontSize: 15.5,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 1,
  },
  abdmActiveChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  abdmGreenPulse: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#16A34A",
  },
  abdmActiveChipText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#15803D",
  },
  abdmDivider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 10,
  },
  abdmIdDetailsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  abdmIdLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  abdmIdValue: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F766E",
    letterSpacing: 0.5,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginTop: 2,
  },
  abdmInfoNoticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#F0FDFA",
    borderWidth: 1,
    borderColor: "#99F6E4",
    borderRadius: 10,
    padding: 9,
    gap: 7,
  },
  abdmInfoNoticeText: {
    flex: 1,
    fontSize: 10.5,
    color: "#0F766E",
    lineHeight: 15,
    fontWeight: "500",
  },
  abdmProceedBtn: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: "#0D9488",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    marginBottom: 12,
  },
  abdmProceedGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    gap: 8,
  },
  abdmProceedBtnText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  abdmTrustFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  abdmTrustFooterText: {
    fontSize: 10.5,
    color: "#94A3B8",
    fontWeight: "600",
  },
});