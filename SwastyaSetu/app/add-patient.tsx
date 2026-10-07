import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import * as Location from "expo-location";
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import VoiceAssistantModal, { AnyStepId } from "../components/VoiceAssistantModal";
import { colors, radius, shadow, spacing } from "../constants/theme";
import { addPatient } from "../database/database";
import { syncPendingData } from "../database/sync";
import { ParsedPatientVoiceData } from "../lib/voiceParser";

type Gender = "Female" | "Male" | "Other" | "";

export default function AddPatientScreen() {
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [village, setVillage] = useState("");
  const [healthId, setHealthId] = useState("");
  const [pregnant, setPregnant] = useState(false);
  const [highRisk, setHighRisk] = useState(false);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [voiceInitialStep, setVoiceInitialStep] = useState<AnyStepId | undefined>(undefined);
  const [capturingGps, setCapturingGps] = useState(false);
  const [gps, setGps] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);

  const handleVoiceApply = (data: ParsedPatientVoiceData) => {
    const filled: string[] = [];
    if (data.fullName) {
      setFullName(data.fullName);
      filled.push(data.fullName);
    }
    if (data.age) {
      setAge(data.age);
      filled.push(`Age ${data.age}`);
    }
    if (data.gender) {
      setGender(data.gender as Gender);
      filled.push(data.gender);
    }
    if (data.phone) {
      setPhone(data.phone);
      filled.push(data.phone);
    }
    if (data.village) {
      setVillage(data.village);
      filled.push(data.village);
    }
    if (data.address) {
      setAddress(data.address);
      filled.push('Address');
    }
    if (data.pregnant) {
      setPregnant(true);
      filled.push('Pregnant');
    }
    if (data.highRisk) {
      setHighRisk(true);
      filled.push('High risk');
    }
    if (data.notes) {
      setNotes((prev) => (prev ? `${prev}. ${data.notes}` : data.notes));
      filled.push('Notes');
    }
    if (filled.length > 0) {
      Alert.alert('फॉर्म भर गया ✓', filled.join(' · '));
    }
  };

  const handleCaptureGps = async () => {
    try {
      setCapturingGps(true);

      const isServicesEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!isServicesEnabled && Platform.OS === "android") {
        await Location.enableNetworkProviderAsync().catch(() => null);
      }

      const servicesActive = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!servicesActive) {
        Alert.alert(
          "Location Services Disabled",
          "Please enable Location / GPS in your device quick settings to capture coordinates."
        );
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: 'denied' }));

      if (status !== "granted") {
        Alert.alert(
          "Location Permission Needed",
          "Please allow location access so this household can be verified during future visits."
        );
        return;
      }

      // Prioritize live satellite GPS fix with highest accuracy
      let location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      }).catch(() => null);

      if (!location) {
        location = await Location.getLastKnownPositionAsync().catch(() => null);
      }

      if (!location?.coords) {
        Alert.alert(
          "Location Unavailable",
          "Could not acquire current GPS fix. Please ensure your device has location enabled."
        );
        return;
      }

      const { latitude, longitude, accuracy } = location.coords;

      setGps({
        latitude,
        longitude,
        accuracy: accuracy ?? null,
      });

      Alert.alert(
        "GPS Captured",
        `Household location saved.
Accuracy: ${
          accuracy ? `${Math.round(accuracy)} m` : "Unavailable"
        }`
      );
    } catch (error) {
      console.error("Failed to capture GPS:", error);
      Alert.alert(
        "GPS Capture Failed",
        "Could not get the current location. Please make sure Location is enabled and try again."
      );
    } finally {
      setCapturingGps(false);
    }
  };

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert("Missing information", "Please enter the patient's name.");
      return;
    }

    if (!age.trim()) {
      Alert.alert("Missing information", "Please enter the patient's age.");
      return;
    }

    if (!gender) {
      Alert.alert(
        "Missing information",
        "Please select the patient's gender."
      );
      return;
    }

    if (!village.trim()) {
      Alert.alert("Missing information", "Please enter the village/locality.");
      return;
    }

    try {
      setSaving(true);

      await addPatient({
        fullName: fullName.trim(),
        age: age.trim(),
        gender,
        phone: phone.trim(),
        address: address.trim(),
        village: village.trim(),
        healthId: healthId.trim(),
        pregnant,
        highRisk,
        notes: notes.trim(),
        latitude: gps?.latitude ?? null,
        longitude: gps?.longitude ?? null,
        locationAccuracy: gps?.accuracy ?? null,
      });

      syncPendingData()
        .then((res) => console.log("Immediate patient sync:", res))
        .catch((err) => console.warn("Sync warning:", err));

      Alert.alert(
        "Patient Registered",
        `${fullName.trim()} has been registered successfully.`,
        [
          {
            text: "View Cases",
            onPress: () => router.replace("/(tabs)/cases"),
          },
        ]
      );
    } catch (error) {
      console.error("Failed to save patient:", error);

      Alert.alert(
        "Save Failed",
        "The patient could not be saved. Please try again."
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
      >
        {/* Header */}
        <LinearGradient
          colors={[colors.primaryDark, colors.primary]}
          style={styles.header}
        >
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

          <View style={styles.headerIcon}>
            <Ionicons
              name="person-add"
              size={28}
              color={colors.surface}
            />
          </View>

          <Text style={styles.headerTitle}>Add New Patient</Text>

          <Text style={styles.headerSubtitle}>
            Create a patient record for your next visit
          </Text>
        </LinearGradient>

        {/* Voice fill for Add Patient — different questions than Visit form */}
        <Pressable
          style={styles.voiceBannerCard}
          onPress={() => {
            setVoiceInitialStep(undefined);
            setShowVoiceModal(true);
          }}
        >
          <LinearGradient
            colors={[colors.primaryDark, colors.primary]}
            style={styles.voiceBannerGradient}
          >
            <View style={styles.voiceBannerIcon}>
              <Ionicons name="mic" size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.voiceBannerTitle}>बोलकर मरीज़ जोड़ें</Text>
              <Text style={styles.voiceBannerSub}>
                नाम → उम्र → लिंग → गाँव… एक-एक करके
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#CCFBF1" />
          </LinearGradient>
        </Pressable>

        {/* Basic Details */}
        <SectionHeader
          icon="person-outline"
          title="Basic Details"
          subtitle="Enter the patient's information"
        />

        <Field
          label="Full Name"
          icon="person-outline"
          placeholder="e.g. Rani Devi"
          value={fullName}
          onChangeText={setFullName}
        />

        <Field
          label="Age"
          icon="calendar-outline"
          placeholder="Enter age"
          value={age}
          onChangeText={setAge}
          keyboardType="numeric"
        />

        {/* Gender */}
        <Text style={styles.label}>Gender</Text>

        <View style={styles.genderRow}>
          {(["Female", "Male", "Other"] as const).map((item) => {
            const selected = gender === item;

            return (
              <Pressable
                key={item}
                style={[
                  styles.genderButton,
                  selected && styles.genderButtonSelected,
                ]}
                onPress={() => setGender(item)}
              >
                <Ionicons
                  name={
                    item === "Female"
                      ? "female-outline"
                      : item === "Male"
                      ? "male-outline"
                      : "person-outline"
                  }
                  size={19}
                  color={
                    selected ? colors.surface : colors.inkSoft
                  }
                />

                <Text
                  style={[
                    styles.genderText,
                    selected && styles.genderTextSelected,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Field
          label="Mobile Number"
          icon="call-outline"
          placeholder="Optional"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <Field
          label="Health ID / ABHA ID"
          icon="card-outline"
          placeholder="Optional"
          value={healthId}
          onChangeText={setHealthId}
        />

        {/* Location */}
        <SectionHeader
          icon="location-outline"
          title="Location"
          subtitle="Help workers find the patient later"
        />

        <Field
          label="Village / Locality"
          icon="home-outline"
          placeholder="e.g. Vartak Nagar"
          value={village}
          onChangeText={setVillage}
        />

        <Text style={styles.label}>Full Address</Text>

        <View style={styles.textAreaWrapper}>
          <Ionicons
            name="location-outline"
            size={20}
            color={colors.inkFaint}
            style={styles.textAreaIcon}
          />

          <TextInput
            style={styles.textArea}
            placeholder="House number, street, landmark..."
            placeholderTextColor={colors.inkFaint}
            value={address}
            onChangeText={setAddress}
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* GPS */}
        <Pressable
          style={[styles.gpsCard, gps && styles.gpsCardCaptured]}
          onPress={handleCaptureGps}
          disabled={capturingGps}
        >
          <View style={[styles.gpsIcon, gps && styles.gpsIconCaptured]}>
            <Ionicons
              name={gps ? "checkmark-circle-outline" : "navigate-outline"}
              size={22}
              color={colors.primary}
            />
          </View>

          <View style={styles.gpsContent}>
            <Text style={styles.gpsTitle}>
              {gps ? "GPS Location Captured" : "Capture GPS Location"}
            </Text>

            <Text style={styles.gpsSubtitle}>
              {gps
                ? `Accuracy ±${gps.accuracy ? Math.round(gps.accuracy) : "—"} m • ${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`
                : "Save the household location for future visit verification"}
            </Text>
          </View>

          {capturingGps ? (
            <Ionicons name="sync-outline" size={20} color={colors.primary} />
          ) : (
            <Ionicons
              name={gps ? "refresh-outline" : "chevron-forward"}
              size={20}
              color={colors.inkFaint}
            />
          )}
        </Pressable>

        {/* Risk Information */}
        <SectionHeader
          icon="medical-outline"
          title="Health Information"
          subtitle="Important information for prioritisation"
        />

        <ToggleCard
          icon="woman-outline"
          title="Pregnancy"
          subtitle="Patient is currently pregnant"
          value={pregnant}
          onPress={() => setPregnant(!pregnant)}
        />

        <ToggleCard
          icon="warning-outline"
          title="High-Risk Case"
          subtitle="Requires additional monitoring"
          value={highRisk}
          danger
          onPress={() => setHighRisk(!highRisk)}
        />

        {/* Notes */}
        <Text style={styles.label}>Initial Notes</Text>

        <View style={styles.notesWrapper}>
          <TextInput
            style={styles.notesInput}
            placeholder="Add symptoms, observations or other important notes..."
            placeholderTextColor={colors.inkFaint}
            value={notes}
            onChangeText={setNotes}
            multiline
            textAlignVertical="top"
          />

          <Pressable
            style={styles.voiceButton}
            onPress={() => {
              setVoiceInitialStep('notes');
              setShowVoiceModal(true);
            }}
          >
            <Ionicons
              name="mic-outline"
              size={21}
              color={colors.primary}
            />

            <Text style={styles.voiceText}>Dictate</Text>
          </Pressable>
        </View>

        {/* Save */}
        <Pressable
          style={({ pressed }) => [
            styles.saveButton,
            pressed && styles.saveButtonPressed,
            saving && styles.saveButtonDisabled,
          ]}
          onPress={handleSave}
          disabled={saving}
        >
          <LinearGradient
            colors={[colors.primaryDark, colors.primary]}
            style={styles.saveGradient}
          >
            <Ionicons
              name={saving ? "hourglass-outline" : "checkmark-circle-outline"}
              size={23}
              color={colors.surface}
            />

            <Text style={styles.saveText}>
              {saving ? "Saving Patient..." : "Save Patient"}
            </Text>
          </LinearGradient>
        </Pressable>

        <View style={styles.bottomSpace} />
      </ScrollView>

      <VoiceAssistantModal
        visible={showVoiceModal}
        onClose={() => {
          setShowVoiceModal(false);
          setVoiceInitialStep(undefined);
        }}
        formKind="patient"
        initialStepId={voiceInitialStep}
        patientName={fullName || "New Patient"}
        onApplyPatient={handleVoiceApply}
      />
    </KeyboardAvoidingView>
  );
}

/* ---------------- Components ---------------- */

function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Ionicons
          name={icon}
          size={20}
          color={colors.primary}
        />
      </View>

      <View>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

function Field({
  label,
  icon,
  placeholder,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: "default" | "numeric" | "phone-pad";
}) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>{label}</Text>

      <View style={styles.inputWrapper}>
        <Ionicons
          name={icon}
          size={20}
          color={colors.inkFaint}
        />

        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
        />
      </View>
    </View>
  );
}

function ToggleCard({
  icon,
  title,
  subtitle,
  value,
  onPress,
  danger = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  value: boolean;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      style={[
        styles.toggleCard,
        value && {
          borderColor: danger
            ? colors.danger
            : colors.primary,
        },
      ]}
      onPress={onPress}
    >
      <View
        style={[
          styles.toggleIcon,
          {
            backgroundColor: danger
              ? colors.dangerSoft
              : colors.primarySoft,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={21}
          color={danger ? colors.danger : colors.primary}
        />
      </View>

      <View style={styles.toggleContent}>
        <Text style={styles.toggleTitle}>{title}</Text>
        <Text style={styles.toggleSubtitle}>{subtitle}</Text>
      </View>

      <View
        style={[
          styles.switch,
          value && {
            backgroundColor: danger
              ? colors.danger
              : colors.primary,
          },
        ]}
      >
        <View
          style={[
            styles.switchThumb,
            value && styles.switchThumbActive,
          ]}
        />
      </View>
    </Pressable>
  );
}

/* ---------------- Styles ---------------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  scrollContent: {
    paddingBottom: spacing.xl,
  },

  header: {
    paddingTop: 58,
    paddingHorizontal: spacing.lg,
    paddingBottom: 28,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },

  headerIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.surface,
  },

  headerSubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: "rgba(255,255,255,0.78)",
  },

  offlineCard: {
    marginHorizontal: spacing.lg,
    marginTop: -12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    ...shadow.card,
  },

  offlineIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  offlineText: {
    flex: 1,
    marginLeft: 12,
  },

  offlineTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },

  offlineSubtitle: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 17,
    color: colors.inkSoft,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing.lg,
    marginTop: 28,
    marginBottom: 14,
  },

  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 11,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.ink,
  },

  sectionSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: colors.inkSoft,
  },

  fieldContainer: {
    marginHorizontal: spacing.lg,
    marginBottom: 15,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
    marginBottom: 8,
    marginHorizontal: spacing.lg,
  },

  

  inputWrapper: {
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
  },

  input: {
    flex: 1,
    marginLeft: 10,
    color: colors.ink,
    fontSize: 15,
  },

  genderRow: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    gap: 8,
    marginBottom: 16,
  },

  genderButton: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  genderButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },

  genderText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.inkSoft,
  },

  genderTextSelected: {
    color: colors.surface,
  },

  textAreaWrapper: {
    marginHorizontal: spacing.lg,
    minHeight: 105,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  textAreaIcon: {
    marginTop: 2,
  },

  textArea: {
    flex: 1,
    marginLeft: 10,
    minHeight: 80,
    color: colors.ink,
    fontSize: 15,
  },

  gpsCard: {
    marginHorizontal: spacing.lg,
    marginTop: 14,
    padding: 15,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTint,
    flexDirection: "row",
    alignItems: "center",
  },

  gpsCardCaptured: {
    borderWidth: 1,
    borderColor: colors.primary,
  },

  gpsIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  gpsIconCaptured: {
    backgroundColor: colors.greenSoft,
  },

  gpsContent: {
    flex: 1,
    marginLeft: 12,
  },

  gpsTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },

  gpsSubtitle: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 3,
  },

  toggleCard: {
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
  },

  toggleIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  toggleContent: {
    flex: 1,
    marginLeft: 12,
  },

  toggleTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },

  toggleSubtitle: {
    marginTop: 3,
    fontSize: 12,
    color: colors.inkSoft,
  },

  switch: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.border,
    padding: 3,
    justifyContent: "center",
  },

  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },

  switchThumbActive: {
    alignSelf: "flex-end",
  },

  notesWrapper: {
    marginHorizontal: spacing.lg,
    minHeight: 140,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },

  notesInput: {
    minHeight: 90,
    color: colors.ink,
    fontSize: 14,
  },

  voiceButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },

  voiceText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },

  voiceBannerCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: 4,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadow.card,
  },
  voiceBannerGradient: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  voiceBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  voiceBannerTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  voiceBannerSub: {
    color: "#CCFBF1",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "600",
  },

  saveButton: {
    marginHorizontal: spacing.lg,
    marginTop: 28,
    borderRadius: radius.lg,
    overflow: "hidden",
    ...shadow.floating,
  },

  saveButtonPressed: {
    opacity: 0.85,
  },

  saveButtonDisabled: {
    opacity: 0.65,
  },

  saveGradient: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  saveText: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "800",
  },

  bottomSpace: {
    height: 30,
  },
});