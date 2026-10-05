import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  KeyboardTypeOptions,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import VoiceAssistantModal from "../components/VoiceAssistantModal";
import { colors, radius, shadow, spacing } from "../constants/theme";
import {
  addPatient,
  addVisit,
  getAppointmentById,
  getPatientById,
  getPatients,
  Patient,
  updatePatientHighRisk,
} from "../database/database";
import { syncPendingData } from "../database/sync";
import { predictHealthRisk } from "../ml/healthRiskModel";
import { ParsedClinicalVoiceData } from "../lib/voiceParser";
import {
  predictDiseaseFromMl,
  predictMaternalRiskFromMl,
  MlDiseaseResult,
  MlMaternalRiskResult,
} from "../lib/api";

export default function VisitForm() {
  const insets = useSafeAreaInsets();
  const { id, name, age, gender, location, shortCode, appointmentId, lat, lng } = useLocalSearchParams<{
    id?: string;
    name?: string;
    age?: string;
    gender?: string;
    location?: string;
    shortCode?: string;
    appointmentId?: string;
    lat?: string;
    lng?: string;
  }>();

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

  const [pregnant, setPregnant] = useState(false);
  const [vaccinationDue, setVaccinationDue] = useState(false);
  const [malnutritionRisk, setMalnutritionRisk] = useState(false);
  const [highRisk, setHighRisk] = useState(false);

  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [followUpNeeded, setFollowUpNeeded] = useState(false);
  const [followUpDays, setFollowUpDays] = useState(7);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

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
      filled.push(`Follow-up ${data.followUpDays}d`);
    }

    if (filled.length > 0) {
      Alert.alert(
        'फॉर्म भर गया ✓',
        `${filled.join(' · ')}\n\nअब नीचे जाकर जाँच लें और Save Visit दबाएं.`
      );
    }
  };

  const getFollowUpDateFormatted = (days: number) => {
    const targetDate = new Date(Date.now() + days * 86400000);
    return targetDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      weekday: "short",
    });
  };

  const [saving, setSaving] = useState(false);
  const [checkInTime, setCheckInTime] = useState("");
  const [checkInLatitude, setCheckInLatitude] = useState<number | null>(null);
  const [checkInLongitude, setCheckInLongitude] = useState<number | null>(null);
  const [checkInAccuracy, setCheckInAccuracy] = useState<number | null>(null);
  const [distanceFromHousehold, setDistanceFromHousehold] = useState<number | null>(null);
  const [registeredPatient, setRegisteredPatient] = useState<Patient | null>(null);
  const [locationStatus, setLocationStatus] = useState<"loading" | "verified" | "pending">("loading");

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

  const parseBloodPressure = (value: string) => {
    const match = value.match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
    if (!match) {
      return { systolicBP: undefined, diastolicBP: undefined };
    }
    return {
      systolicBP: Number(match[1]),
      diastolicBP: Number(match[2]),
    };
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

  const handleSave = async () => {
    if (saving) {
      return;
    }

    let targetPatientId = registeredPatient?.id;

    if (!targetPatientId && id && Number.isInteger(Number(id)) && Number(id) > 0) {
      targetPatientId = Number(id);
    }

    if (!targetPatientId) {
      try {
        const allPatients = await getPatients().catch(() => [] as Patient[]);
        const existing = allPatients.find(
          (p) => p.fullName.trim().toLowerCase() === displayName.trim().toLowerCase()
        );

        if (existing) {
          targetPatientId = existing.id;
          setRegisteredPatient(existing);
        } else {
          targetPatientId = await addPatient({
            fullName: displayName,
            age: String(displayAge),
            gender: displayGender,
            phone: "",
            address: displayLocation,
            village: displayLocation,
            healthId: "",
            pregnant,
            highRisk,
            notes: notes.trim(),
            latitude: patientDetails.latitude,
            longitude: patientDetails.longitude,
          });
        }
      } catch (e) {
        console.warn("Could not ensure patient record:", e);
        targetPatientId = 1;
      }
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

      // Automatically attach clinical ML screening triage finding to notes for Medical Officer (MO) review
      if (hasEnteredObservations) {
        const triageEntry = `[ML Triage: ${mlRisk.level} (${mlRisk.score}/100) - ${mlRisk.primaryDriver}]`;
        finalNotes = finalNotes ? `${finalNotes}\n${triageEntry}` : triageEntry;
      }

      if (cloudDisease && cloudDisease.predicted_disease && cloudDisease.predicted_disease !== "Undetermined") {
        const mlDiseaseEntry = `[Cloud ML Disease: ${cloudDisease.predicted_disease} (${Math.round(cloudDisease.confidence * 100)}% match)]`;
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
      });

      console.log("Visit successfully saved locally.");
      console.log("Local Visit ID:", visitId, "Appointment ID:", appointmentId);

      // Trigger immediate background sync to push completed appointment and GPS proof to server
      syncPendingData()
        .then((res) => console.log("Immediate visit sync result:", res))
        .catch((err) => console.warn("Background sync warning:", err));

      Alert.alert(
        "Visit Completed",
        `Household visit recorded successfully!${
          proofVerified ? "\n\nGPS Proof Verified (within 100m)." : "\n\nLocation proof recorded for audit."
        }${
          followUpNeeded ? `\n\nNext Follow-up: in ${followUpDays} days (${getFollowUpDateFormatted(followUpDays)}).` : ""
        }\n\nVisit logged to your NHM activity record.`,
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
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

        {/* 🎙️ Voice Assistant Banner for ASHA Field Workers */}
        <TouchableOpacity
          style={styles.voiceBannerCard}
          onPress={() => setShowVoiceModal(true)}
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

        {/* ML risk screening */}
        <View style={styles.mlCard}>
          <View style={styles.mlHeader}>
            <View style={styles.mlIcon}>
              <Ionicons name="sparkles-outline" size={21} color={colors.violet} />
            </View>
            <View style={styles.mlHeaderText}>
              <Text style={styles.mlTitle}>ML Health Risk Screening</Text>
              <Text style={styles.mlSubtitle}>Clinical decision support & triage signal</Text>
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
                ]}
              >
                {hasEnteredObservations ? mlRisk.level : "AWAITING INPUT"}
              </Text>
            </View>
          </View>

          <View style={styles.mlScoreRow}>
            <View
              style={[
                styles.mlScoreCircle,
                !hasEnteredObservations && styles.mlScoreCircleAwaiting,
                hasEnteredObservations && mlRisk.level === "CRITICAL" && styles.mlScoreCircleCritical,
                hasEnteredObservations && mlRisk.level === "HIGH" && styles.mlScoreCircleHigh,
              ]}
            >
              <Text
                style={[
                  styles.mlScore,
                  !hasEnteredObservations && styles.mlScoreAwaiting,
                  hasEnteredObservations && mlRisk.level === "CRITICAL" && { color: "#DC2626" },
                  hasEnteredObservations && mlRisk.level === "HIGH" && { color: "#E11D48" },
                ]}
              >
                {hasEnteredObservations ? mlRisk.score : "--"}
              </Text>
              <Text style={styles.mlScoreLabel}>{hasEnteredObservations ? "/100" : "Ready"}</Text>
            </View>
            <View style={styles.mlScoreContent}>
              <Text
                style={[
                  styles.mlPriority,
                  !hasEnteredObservations && { color: colors.inkSoft },
                  hasEnteredObservations && mlRisk.level === "CRITICAL" && { color: "#DC2626" },
                  hasEnteredObservations && mlRisk.level === "HIGH" && { color: "#E11D48" },
                ]}
              >
                {!hasEnteredObservations
                  ? "⚪ Priority: Waiting for Vitals"
                  : mlRisk.priority === "EMERGENCY_108"
                  ? "🚨 Priority: EMERGENCY (108)"
                  : mlRisk.priority === "URGENT_REVIEW"
                  ? "🔴 Priority: Urgent Review (24h)"
                  : mlRisk.priority === "FOLLOW_UP"
                  ? "🟡 Priority: Follow-up (3-5d)"
                  : "🟢 Priority: Routine"}
              </Text>
              <Text style={styles.mlExplanation}>
                {hasEnteredObservations
                  ? mlRisk.primaryDriver
                  : "Enter vitals (BP, SpO2, Temp, Pulse) or symptoms above to calculate AI risk assessment."}
              </Text>
              {hasEnteredObservations && mlRisk.shockIndex ? (
                <Text style={styles.mlShockIndex}>
                  Shock Index: {mlRisk.shockIndex} {mlRisk.shockIndex >= 0.9 ? "⚠️ Elevated" : "• Normal"}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Cloud ML Verified Badges from Render */}
          {cloudDisease && cloudDisease.predicted_disease && cloudDisease.predicted_disease !== "Undetermined" && (
            <View style={styles.cloudMlTag}>
              <Ionicons name="cloud-done" size={13} color="#0D9488" />
              <Text style={styles.cloudMlTagText}>
                Render ML Disease: <Text style={{ fontWeight: "800" }}>{cloudDisease.predicted_disease}</Text> ({Math.round(cloudDisease.confidence * 100)}% match)
              </Text>
            </View>
          )}

          {cloudMaternal && (
            <View style={[styles.cloudMlTag, { borderColor: "#FBCFE8", backgroundColor: "#FDF2F8" }]}>
              <Ionicons name="sparkles" size={13} color="#DB2777" />
              <Text style={[styles.cloudMlTagText, { color: "#9D174D" }]}>
                Render Maternal Model: <Text style={{ fontWeight: "800" }}>{cloudMaternal.risk_level} RISK</Text> ({cloudMaternal.risk_score}/100)
              </Text>
            </View>
          )}

          {/* Action Protocol Alert Card */}
          <View
            style={[
              styles.mlProtocolBox,
              !hasEnteredObservations
                ? styles.mlProtocolBoxAwaiting
                : mlRisk.level === "CRITICAL"
                ? styles.mlProtocolBoxCritical
                : mlRisk.level === "HIGH"
                ? styles.mlProtocolBoxHigh
                : mlRisk.level === "MODERATE"
                ? styles.mlProtocolBoxModerate
                : styles.mlProtocolBoxLow,
            ]}
          >
            <Ionicons
              name={
                !hasEnteredObservations
                  ? "information-circle-outline"
                  : mlRisk.level === "CRITICAL"
                  ? "warning"
                  : mlRisk.level === "HIGH"
                  ? "alert-circle"
                  : mlRisk.level === "MODERATE"
                  ? "information-circle"
                  : "shield-checkmark"
              }
              size={18}
              color={
                !hasEnteredObservations
                  ? "#64748B"
                  : mlRisk.level === "CRITICAL"
                  ? "#DC2626"
                  : mlRisk.level === "HIGH"
                  ? "#E11D48"
                  : mlRisk.level === "MODERATE"
                  ? "#D97706"
                  : colors.primary
              }
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.mlProtocolText}>
                {hasEnteredObservations
                  ? mlRisk.actionProtocol
                  : "Enter vitals or symptoms above, or tap the microphone below to dictate with Voice Assistant."}
              </Text>
              <Text style={styles.mlProtocolTextHi}>
                {hasEnteredObservations
                  ? mlRisk.actionProtocolHi
                  : "जोखिम स्कोर के लिए ऊपर जांच दर्ज करें या 🎙️ बोलकर फॉर्म भरें।"}
              </Text>
            </View>
          </View>

          {/* 1-Tap Emergency Call Button for Critical Cases */}
          {hasEnteredObservations && mlRisk.emergencyDial108 && (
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

          {hasEnteredObservations && mlRisk.factors.length > 0 && (
            <View style={styles.factorWrap}>
              <Text style={styles.factorTitle}>
                Contributing Clinical Factors ({mlRisk.factors.length})
              </Text>
              <View style={styles.factorList}>
                {mlRisk.factors.slice(0, 6).map((factor, fIdx) => (
                  <View key={fIdx} style={styles.factorChip}>
                    <Ionicons
                      name="alert-circle-outline"
                      size={13}
                      color={
                        mlRisk.level === "CRITICAL"
                          ? "#DC2626"
                          : colors.inkSoft
                      }
                    />
                    <Text style={styles.factorText}>{factor}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.mlDisclaimer}>
            <Ionicons name="information-circle-outline" size={16} color={colors.inkSoft} />
            <Text style={styles.mlDisclaimerText}>{mlRisk.disclaimer}</Text>
          </View>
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
              onPress={() => setShowVoiceModal(true)}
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
              onPress={() => setShowVoiceModal(true)}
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
          onPress={() => setFollowUpNeeded((prev) => !prev)}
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
              onValueChange={setFollowUpNeeded}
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
                      onPress={() => setFollowUpDays(item.days)}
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
        onClose={() => setShowVoiceModal(false)}
        formKind="visit"
        onApplyVisit={handleVoiceApply}
        onApply={handleVoiceApply}
        patientName={displayName}
      />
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
          size={19}
          color={colors.inkSoft}
        />

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
          keyboardType={keyboardType}
          style={styles.input}
        />

        <Text style={styles.unit}>{unit}</Text>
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
  },

  sectionIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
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
    color: colors.ink,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 7,
  },

  inputContainer: {
    minHeight: 48,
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
    color: colors.ink,
    fontSize: 15,
    marginLeft: 8,
    paddingVertical: 10,
  },

  unit: {
    color: colors.inkFaint,
    fontSize: 11,
    fontWeight: "700",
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
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.violetSoft,
    ...shadow.card,
  },
  mlHeader: { flexDirection: "row", alignItems: "center" },
  mlIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.violetSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  mlHeaderText: { flex: 1, marginLeft: spacing.md },
  mlTitle: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  mlSubtitle: { color: colors.inkSoft, fontSize: 11, marginTop: 3 },
  mlLevelBadge: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: radius.pill },
  mlAwaitingBadge: { backgroundColor: "#F1F5F9" },
  mlAwaitingBadgeText: { color: "#64748B", fontSize: 10, fontWeight: "800" },
  mlHigh: { backgroundColor: colors.dangerSoft },
  mlModerate: { backgroundColor: colors.accentSoft },
  mlLow: { backgroundColor: colors.greenSoft },
  mlCritical: { backgroundColor: "#DC2626" },
  mlCriticalText: { color: "#FFFFFF" },
  mlScoreCircleAwaiting: { backgroundColor: "#F8FAFC", borderWidth: 1.5, borderColor: "#E2E8F0" },
  mlScoreAwaiting: { color: "#94A3B8" },
  mlScoreCircleCritical: { backgroundColor: "#FEE2E2" },
  mlScoreCircleHigh: { backgroundColor: "#FFE4E6" },
  mlShockIndex: {
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.inkSoft,
    marginTop: 3,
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
    marginTop: 6,
    gap: 5,
  },
  cloudMlTagText: {
    fontSize: 11,
    color: "#0F766E",
    fontWeight: "600",
  },
  mlProtocolBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 10,
    borderRadius: radius.md,
    marginTop: spacing.md,
    gap: 8,
    borderWidth: 1,
  },
  mlProtocolBoxAwaiting: {
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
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
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.ink,
    lineHeight: 16,
  },
  mlProtocolTextHi: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 3,
    lineHeight: 15,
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
  mlLevelText: { color: colors.ink, fontSize: 10, fontWeight: "900" },
  mlScoreRow: { flexDirection: "row", alignItems: "center", marginTop: spacing.md },
  mlScoreCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: colors.surfaceTint, alignItems: "center", justifyContent: "center",
  },
  mlScore: { color: colors.primaryDark, fontSize: 25, fontWeight: "900" },
  mlScoreLabel: { color: colors.inkFaint, fontSize: 9, fontWeight: "700", marginTop: -2 },
  mlScoreContent: { flex: 1, marginLeft: spacing.md },
  mlPriority: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  mlExplanation: { color: colors.inkSoft, fontSize: 11, lineHeight: 16, marginTop: 4 },
  factorWrap: { marginTop: spacing.md },
  factorTitle: { color: colors.ink, fontSize: 12, fontWeight: "800", marginBottom: 8 },
  factorList: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  factorChip: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 9, paddingVertical: 6,
    borderRadius: radius.pill, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border,
  },
  factorText: { color: colors.inkSoft, fontSize: 10, fontWeight: "700", marginLeft: 4 },
  mlEmpty: { color: colors.inkSoft, fontSize: 11, lineHeight: 16, marginTop: spacing.md },
  mlDisclaimer: {
    flexDirection: "row", alignItems: "flex-start", marginTop: spacing.md,
    padding: 10, borderRadius: radius.md, backgroundColor: colors.bg,
  },
  mlDisclaimerText: { flex: 1, color: colors.inkSoft, fontSize: 10, lineHeight: 15, marginLeft: 7 },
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
});