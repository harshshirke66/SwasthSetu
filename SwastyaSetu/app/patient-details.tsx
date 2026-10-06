import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadow, spacing } from "../constants/theme";
import {
  getPatients,
  getVisitsByPatient,
  getAssignedAppointments,
  Patient,
  Visit,
} from "../database/database";
import { syncPendingData } from "../database/sync";

export default function PatientDetailsScreen() {
  const insets = useSafeAreaInsets();
  const { id, appointmentId } = useLocalSearchParams<{ id: string; appointmentId?: string }>();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [visitsLoading, setVisitsLoading] = useState(true);

  const loadPatient = useCallback(async () => {
    try {
      setLoading(true);
      setVisitsLoading(true);

      const patients = await getPatients();

      let foundPatient = patients.find(
        (item) =>
          String(item.id) === String(id) ||
          (item.supabaseId && String(item.supabaseId) === String(id))
      );

      if (!foundPatient) {
        const appointments = await getAssignedAppointments();
        const matchedAppt = appointments.find(
          (a) => String(a.patientId) === String(id) || String(a.id) === String(appointmentId || id)
        );
        if (matchedAppt?.patient) {
          const p = matchedAppt.patient;
          foundPatient = {
            id: p.localDbId || (typeof matchedAppt.patientId === 'number' ? matchedAppt.patientId : 1),
            supabaseId: p.id || matchedAppt.patientId,
            fullName: p.fullName || 'Registered Patient',
            age: String(p.age || '30'),
            gender: p.gender || 'Other',
            phone: p.phone || '',
            address: p.address || matchedAppt.householdAddress || '',
            village: p.village || matchedAppt.serviceArea || '',
            healthId: p.healthId || '',
            pregnant: p.pregnant ? 1 : 0,
            highRisk: p.highRisk ? 1 : 0,
            notes: p.notes || '',
            createdAt: matchedAppt.createdAt,
            synced: 1,
            latitude: p.latitude ?? matchedAppt.householdLatitude ?? null,
            longitude: p.longitude ?? matchedAppt.householdLongitude ?? null,
            locationAccuracy: matchedAppt.householdLocationAccuracy ?? null,
          };
        }
      }

      setPatient(foundPatient ?? null);
      if (foundPatient) {
        const patientVisits = await getVisitsByPatient(foundPatient.id);
        setVisits(patientVisits);
      } else {
        setVisits([]);
      }
    } catch (error) {
      console.error("Failed to load patient:", error);
      setPatient(null);
    } finally {
      setLoading(false);
      setVisitsLoading(false);
    }
  }, [id, appointmentId]);

  // Refresh patient + visit data every time this screen becomes active.
  // This is important because the visit can be synced while this screen
  // is not actively re-rendering.
  useFocusEffect(
    useCallback(() => {
      let active = true;

      const refreshScreen = async () => {
        try {
          // First try any pending sync while the device is online.
          // If offline, syncPendingData simply returns without changing data.
          await syncPendingData();
        } catch (error) {
          console.error("Background sync on patient details failed:", error);
        }

        if (active) {
          await loadPatient();
        }
      };

      refreshScreen();

      return () => {
        active = false;
      };
    }, [loadPatient])
  );

  const callPatient = async () => {
    if (!patient?.phone) {
      Alert.alert(
        "No phone number",
        "This patient does not have a phone number saved."
      );
      return;
    }

    try {
      await Linking.openURL(`tel:${patient.phone}`);
    } catch {
      Alert.alert(
        "Unable to call",
        "Your device could not open the phone application."
      );
    }
  };

  const handleNavigate = async () => {
    if (!patient) return;

    Alert.alert(
      "Household Navigation",
      `Navigate to ${patient.fullName}'s household?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Shift Route Map",
          onPress: () => {
            router.push({
              pathname: "/route-navigation",
              params: { targetId: String(patient.id) },
            });
          },
        },
        {
          text: "Start GPS Driving/Walk",
          onPress: async () => {
            if (patient.latitude && patient.longitude) {
              const lat = patient.latitude;
              const lng = patient.longitude;
              const navUrl = Platform.select({
                android: `google.navigation:q=${lat},${lng}&mode=w`,
                ios: `maps://app?daddr=${lat},${lng}&dirflg=w`,
                default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`,
              });

              const canOpen = await Linking.canOpenURL(navUrl).catch(() => false);
              if (canOpen) {
                await Linking.openURL(navUrl);
                return;
              }
              await Linking.openURL(
                `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`
              ).catch(() => {
                Alert.alert("Navigation", "Could not open maps application.");
              });
            } else if (patient.address || patient.village) {
              const destination = encodeURIComponent(
                `${patient.address || ""} ${patient.village || ""}`.trim()
              );
              const url = `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=walking`;
              await Linking.openURL(url).catch(() => {
                Alert.alert("Navigation", "Could not open maps application.");
              });
            } else {
              router.push({
                pathname: "/route-navigation",
                params: { targetId: String(patient.id) },
              });
            }
          },
        },
      ]
    );
  };

  const handleVisit = () => {
    if (!patient) {
      Alert.alert(
        "Patient unavailable",
        "Patient details could not be loaded. Please go back and open the patient again."
      );
      return;
    }

    console.log("Opening Visit Form for:", patient.fullName);
    console.log("Patient ID:", patient.id, "Appointment ID:", appointmentId);

    router.push({
      pathname: "/visit-form",
      params: {
        id: String(patient.id),
        name: patient.fullName,
        age: String(patient.age),
        gender: patient.gender,
        location: patient.village || patient.address,
        shortCode: appointmentId ? '#' + String(appointmentId).slice(-4).toUpperCase() : undefined,
        appointmentId: appointmentId ? String(appointmentId) : undefined,
        lat: patient.latitude != null ? String(patient.latitude) : undefined,
        lng: patient.longitude != null ? String(patient.longitude) : undefined,
        phone: patient.phone || undefined,
      },
    });
  };

  const handleSOS = () => {
    Alert.alert(
      "Emergency SOS",
      "The live GPS SOS system will alert the nearest PHC doctor and ambulance driver once connected.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Continue",
          style: "destructive",
          onPress: () => {
            console.log(
              "Emergency SOS requested for patient:",
              patient?.id
            );
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />

        <Text style={styles.loadingText}>
          Loading patient...
        </Text>
      </View>
    );
  }

  if (!patient) {
    return (
      <View style={styles.loadingScreen}>
        <View style={styles.notFoundIcon}>
          <Ionicons
            name="person-outline"
            size={32}
            color={colors.primary}
          />
        </View>

        <Text style={styles.notFoundTitle}>
          Patient not found
        </Text>

        <Pressable
          style={styles.backHomeButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backHomeText}>
            Go Back
          </Text>
        </Pressable>
      </View>
    );
  }

  const initials = patient.fullName
    .split(" ")
    .map((name) => name[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isHighRisk = patient.highRisk === 1;
  const isPregnant = patient.pregnant === 1;
  const isPending = patient.synced === 0;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* HEADER */}
        <LinearGradient
          colors={
            isHighRisk
              ? [colors.danger, "#B91C1C"]
              : [colors.primaryDark, colors.primary]
          }
          style={[styles.header, { paddingTop: Math.max(insets.top + 12, 48) }]}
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

          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {initials}
              </Text>
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.patientName}>
                {patient.fullName}
              </Text>

              <Text style={styles.patientMeta}>
                {patient.age} years • {patient.gender}
              </Text>

              <View style={styles.locationRow}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color="rgba(255,255,255,0.75)"
                />

                <Text style={styles.locationText}>
                  {patient.village}
                </Text>
              </View>
            </View>
          </View>

          {isHighRisk && (
            <View style={styles.criticalBanner}>
              <Ionicons
                name="warning"
                size={17}
                color={colors.surface}
              />

              <Text style={styles.criticalText}>
                HIGH-RISK PATIENT
              </Text>
            </View>
          )}
        </LinearGradient>

        {/* QUICK ACTIONS */}
        <View style={styles.actionRow}>
          <ActionButton
            icon="call-outline"
            label="Call"
            onPress={callPatient}
          />

          <ActionButton
            icon="navigate-outline"
            label="Navigate"
            onPress={handleNavigate}
          />

          <ActionButton
            icon="medical-outline"
            label="Visit"
            onPress={handleVisit}
          />
        </View>

        {/* SYNC STATUS */}
        <View
          style={[
            styles.syncCard,
            isPending
              ? styles.syncPending
              : styles.syncComplete,
          ]}
        >
          <View style={styles.syncIcon}>
            <Ionicons
              name={
                isPending
                  ? "cloud-upload-outline"
                  : "cloud-done-outline"
              }
              size={21}
              color={
                isPending
                  ? colors.accent
                  : colors.primary
              }
            />
          </View>

          <View style={styles.syncContent}>
            <Text style={styles.syncTitle}>
              {isPending
                ? "Pending Sync"
                : "Data Synced"}
            </Text>

            <Text style={styles.syncSubtitle}>
              {isPending
                ? "Saved locally. It will sync when network is available."
                : "Patient information is synced with the server."}
            </Text>
          </View>
        </View>

        {/* PATIENT INFORMATION */}
        <SectionTitle
          icon="person-outline"
          title="Patient Information"
        />

        <View style={styles.infoCard}>
          <InfoRow
            icon="person-outline"
            label="Full Name"
            value={patient.fullName}
          />

          <InfoRow
            icon="calendar-outline"
            label="Age"
            value={`${patient.age} years`}
          />

          <InfoRow
            icon={
              patient.gender === "Female"
                ? "female-outline"
                : patient.gender === "Male"
                ? "male-outline"
                : "person-outline"
            }
            label="Gender"
            value={patient.gender}
          />

          <InfoRow
            icon="call-outline"
            label="Mobile"
            value={patient.phone || "Not provided"}
          />

          <InfoRow
            icon="card-outline"
            label="Health ID"
            value={patient.healthId || "Not provided"}
          />
        </View>

        {/* LOCATION */}
        <SectionTitle
          icon="location-outline"
          title="Location"
        />

        <View style={styles.locationCard}>
          <View style={styles.locationIcon}>
            <Ionicons
              name="location"
              size={24}
              color={colors.primary}
            />
          </View>

          <View style={styles.locationContent}>
            <Text style={styles.locationVillage}>
              {patient.village}
            </Text>

            <Text style={styles.locationAddress}>
              {patient.address || "Full address not provided"}
            </Text>

            {patient.latitude != null && patient.longitude != null ? (
              <View style={styles.locationCoordsRow}>
                <Ionicons name="navigate" size={11} color="#0D9488" />
                <Text style={styles.locationCoordsText}>
                  {patient.latitude.toFixed(4)}°N, {patient.longitude.toFixed(4)}°E
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.locationNavBtn}
            activeOpacity={0.8}
            onPress={() => {
              if (patient.latitude != null && patient.longitude != null) {
                const navUrl = Platform.select({
                  android: `google.navigation:q=${patient.latitude},${patient.longitude}&mode=w`,
                  ios: `maps://app?daddr=${patient.latitude},${patient.longitude}&dirflg=w`,
                  default: `https://www.google.com/maps/dir/?api=1&destination=${patient.latitude},${patient.longitude}&travelmode=walking`,
                });
                Linking.canOpenURL(navUrl).then((can) => {
                  if (can) Linking.openURL(navUrl);
                  else router.push({ pathname: '/route-navigation', params: { targetId: String(patient.id) } });
                }).catch(() => {
                  router.push({ pathname: '/route-navigation', params: { targetId: String(patient.id) } });
                });
              } else {
                router.push({ pathname: '/route-navigation', params: { targetId: String(patient.id) } });
              }
            }}
          >
            <Ionicons name="navigate" size={14} color="#FFFFFF" />
            <Text style={styles.locationNavBtnText}>Route</Text>
          </TouchableOpacity>
        </View>

        {/* HEALTH STATUS */}
        <SectionTitle
          icon="heart-outline"
          title="Health Status"
        />

        <View style={styles.statusGrid}>
          <StatusCard
            icon="woman-outline"
            title="Pregnancy"
            value={isPregnant ? "Yes" : "No"}
            active={isPregnant}
          />

          <StatusCard
            icon="warning-outline"
            title="Risk Level"
            value={isHighRisk ? "High" : "Normal"}
            active={isHighRisk}
            danger={isHighRisk}
          />
        </View>

        {/* VISIT HISTORY */}
<SectionTitle
  icon="time-outline"
  title="Visit History"
/>

{visitsLoading ? (
  <View style={styles.visitLoadingCard}>
    <ActivityIndicator
      size="small"
      color={colors.primary}
    />
    <Text style={styles.visitLoadingText}>
      Loading visit history...
    </Text>
  </View>
) : visits.length === 0 ? (
  <View style={styles.emptyVisitCard}>
    <View style={styles.emptyVisitIcon}>
      <Ionicons
        name="clipboard-outline"
        size={24}
        color={colors.primary}
      />
    </View>

    <View style={styles.emptyVisitContent}>
      <Text style={styles.emptyVisitTitle}>
        No visits recorded
      </Text>

      <Text style={styles.emptyVisitText}>
        Complete a visit for this patient and it will appear here.
      </Text>
    </View>
  </View>
) : (
  <View style={styles.visitHistoryList}>
    {visits.map((visit) => (
      <View key={visit.id} style={styles.visitCard}>
        <View style={styles.visitCardHeader}>
          <View style={styles.visitDateRow}>
            <View style={styles.visitIcon}>
              <Ionicons
                name="medical-outline"
                size={18}
                color={colors.primary}
              />
            </View>

            <View>
              <Text style={styles.visitTitle}>
                Health Visit
              </Text>

              <Text style={styles.visitDate}>
                {new Date(visit.createdAt).toLocaleDateString(
                  "en-IN",
                  {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  }
                )}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.visitSyncBadge,
              visit.synced === 0 && styles.visitPendingBadge,
            ]}
          >
            <View
              style={[
                styles.visitSyncDot,
                visit.synced === 0 && styles.visitPendingDot,
              ]}
            />

            <Text
              style={[
                styles.visitSyncText,
                visit.synced === 0 && styles.visitPendingText,
              ]}
            >
              {visit.synced === 0 ? "Pending Sync" : "Synced"}
            </Text>
          </View>
        </View>

        <View style={styles.visitMeasurements}>
          {visit.temperature ? (
            <VisitMeasurement
              icon="thermometer-outline"
              label="Temperature"
              value={`${visit.temperature}°`}
            />
          ) : null}

          {visit.bp ? (
            <VisitMeasurement
              icon="heart-outline"
              label="Blood Pressure"
              value={visit.bp}
            />
          ) : null}

          {visit.pulse ? (
            <VisitMeasurement
              icon="pulse-outline"
              label="Pulse"
              value={`${visit.pulse} bpm`}
            />
          ) : null}

          {visit.spo2 ? (
            <VisitMeasurement
              icon="water-outline"
              label="SpO₂"
              value={`${visit.spo2}%`}
            />
          ) : null}

          {visit.weight ? (
            <VisitMeasurement
              icon="fitness-outline"
              label="Weight"
              value={`${visit.weight} kg`}
            />
          ) : null}
        </View>

        {(visit.pregnant ||
          visit.vaccinationDue ||
          visit.malnutritionRisk ||
          visit.highRisk) ? (
          <View style={styles.visitFlags}>
            {visit.pregnant ? (
              <View style={styles.visitFlag}>
                <Ionicons
                  name="woman-outline"
                  size={14}
                  color={colors.primary}
                />
                <Text style={styles.visitFlagText}>
                  Pregnancy
                </Text>
              </View>
            ) : null}

            {visit.vaccinationDue ? (
              <View style={styles.visitFlag}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={14}
                  color={colors.primary}
                />
                <Text style={styles.visitFlagText}>
                  Vaccination Due
                </Text>
              </View>
            ) : null}

            {visit.malnutritionRisk ? (
              <View style={styles.visitFlag}>
                <Ionicons
                  name="nutrition-outline"
                  size={14}
                  color={colors.primary}
                />
                <Text style={styles.visitFlagText}>
                  Nutrition Risk
                </Text>
              </View>
            ) : null}

            {visit.highRisk ? (
              <View style={styles.visitFlagDanger}>
                <Ionicons
                  name="warning-outline"
                  size={14}
                  color={colors.danger}
                />
                <Text style={styles.visitFlagDangerText}>
                  High Risk
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {visit.symptoms ? (
          <View style={styles.visitDetailRow}>
            <Text style={styles.visitDetailLabel}>
              Symptoms
            </Text>
            <Text style={styles.visitDetailValue}>
              {visit.symptoms}
            </Text>
          </View>
        ) : null}

        {visit.notes ? (
          <View style={styles.visitDetailRow}>
            <Text style={styles.visitDetailLabel}>
              Visit Notes
            </Text>
            <Text style={styles.visitDetailValue}>
              {visit.notes}
            </Text>
          </View>
        ) : null}
      </View>
    ))}
  </View>
)}

        {/* NOTES */}
        <SectionTitle
          icon="document-text-outline"
          title="Notes"
        />

        <View style={styles.notesCard}>
          <Ionicons
            name="document-text-outline"
            size={20}
            color={colors.primary}
          />

          <Text style={styles.notesText}>
            {patient.notes ||
              "No additional notes recorded for this patient."}
          </Text>
        </View>

        {/* SOS */}
        <Pressable
          style={({ pressed }) => [
            styles.sosButton,
            pressed && styles.pressed,
          ]}
          onPress={handleSOS}
        >
          <View style={styles.sosIcon}>
            <Ionicons
              name="warning"
              size={24}
              color={colors.danger}
            />
          </View>

          <View style={styles.sosContent}>
            <Text style={styles.sosTitle}>
              Emergency SOS
            </Text>

            <Text style={styles.sosSubtitle}>
              Alert PHC doctor & ambulance
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={21}
            color={colors.danger}
          />
        </Pressable>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </View>
  );
}

/* ACTION BUTTON */

function ActionButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.actionButton,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      <View style={styles.actionIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={colors.primary}
        />
      </View>

      <Text style={styles.actionText}>
        {label}
      </Text>
    </Pressable>
  );
}

function VisitMeasurement({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.visitMeasurement}>
      <Ionicons
        name={icon}
        size={16}
        color={colors.primary}
      />

      <View style={styles.visitMeasurementContent}>
        <Text style={styles.visitMeasurementLabel}>
          {label}
        </Text>

        <Text style={styles.visitMeasurementValue}>
          {value}
        </Text>
      </View>
    </View>
  );
}

/* SECTION TITLE */

function SectionTitle({
  icon,
  title,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons
        name={icon}
        size={19}
        color={colors.primary}
      />

      <Text style={styles.sectionTitle}>
        {title}
      </Text>
    </View>
  );
}

/* INFORMATION ROW */

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons
          name={icon}
          size={18}
          color={colors.inkSoft}
        />
      </View>

      <Text style={styles.infoLabel}>
        {label}
      </Text>

      <Text style={styles.infoValue}>
        {value}
      </Text>
    </View>
  );
}

/* STATUS CARD */

function StatusCard({
  icon,
  title,
  value,
  active,
  danger = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  value: string;
  active: boolean;
  danger?: boolean;
}) {
  return (
    <View
      style={[
        styles.statusCard,
        active && {
          borderColor: danger
            ? colors.danger
            : colors.primary,
        },
      ]}
    >
      <View style={styles.statusIcon}>
        <Ionicons
          name={icon}
          size={21}
          color={
            danger
              ? colors.danger
              : colors.primary
          }
        />
      </View>

      <Text style={styles.statusTitle}>
        {title}
      </Text>

      <Text
        style={[
          styles.statusValue,
          active &&
            (danger
              ? styles.statusDanger
              : styles.statusActive),
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

/* STYLES */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  content: {
    paddingBottom: spacing.xl,
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.inkSoft,
  },

  notFoundIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  notFoundTitle: {
    marginTop: 15,
    fontSize: 18,
    fontWeight: "800",
    color: colors.ink,
  },

  backHomeButton: {
    marginTop: 18,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },

  backHomeText: {
    color: colors.surface,
    fontWeight: "800",
  },

  header: {
    paddingTop: 58,
    paddingHorizontal: spacing.lg,
    paddingBottom: 25,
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

  profileRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarText: {
    color: colors.surface,
    fontSize: 21,
    fontWeight: "800",
  },

  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },

  patientName: {
    color: colors.surface,
    fontSize: 23,
    fontWeight: "800",
  },

  patientMeta: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 13,
    marginTop: 4,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
  },

  locationText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    marginLeft: 4,
  },

  criticalBanner: {
    marginTop: 19,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: "rgba(0,0,0,0.16)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },

  criticalText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  actionRow: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    marginTop: -5,
    gap: 9,
  },

  actionButton: {
    flex: 1,
    minHeight: 78,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },

  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  actionText: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: "800",
    color: colors.ink,
  },

  syncCard: {
    marginHorizontal: spacing.lg,
    marginTop: 15,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
  },

  syncPending: {
    backgroundColor: "#FFFAF2",
    borderColor: "#F4D7A5",
  },

  syncComplete: {
    backgroundColor: colors.primarySoft,
    borderColor: "#B7E4DF",
  },

  syncIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  syncContent: {
    flex: 1,
    marginLeft: 11,
  },

  syncTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },

  syncSubtitle: {
    marginTop: 3,
    fontSize: 11,
    lineHeight: 16,
    color: colors.inkSoft,
  },

  sectionTitleRow: {
    marginHorizontal: spacing.lg,
    marginTop: 24,
    marginBottom: 11,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.ink,
  },

  infoCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },

  infoRow: {
    minHeight: 57,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },

  infoLabel: {
    marginLeft: 10,
    fontSize: 12,
    color: colors.inkSoft,
    width: 72,
  },

  infoValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
    textAlign: "right",
  },

  locationCard: {
    marginHorizontal: spacing.lg,
    padding: 15,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    ...shadow.card,
  },

  locationIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  locationContent: {
    flex: 1,
    marginLeft: 12,
  },

  locationVillage: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.ink,
  },

  locationAddress: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.inkSoft,
    marginTop: 4,
  },

  locationCoordsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 5,
  },

  locationCoordsText: {
    fontSize: 11,
    color: "#0F766E",
    fontWeight: "700",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },

  locationNavBtn: {
    alignSelf: "center",
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
  },

  locationNavBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  statusGrid: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    gap: 10,
  },

  statusCard: {
    flex: 1,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },

  statusIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  statusTitle: {
    marginTop: 10,
    fontSize: 12,
    color: colors.inkSoft,
  },

  statusValue: {
    marginTop: 3,
    fontSize: 16,
    fontWeight: "800",
    color: colors.ink,
  },

  statusActive: {
    color: colors.primary,
  },

  statusDanger: {
    color: colors.danger,
  },

  notesCard: {
    marginHorizontal: spacing.lg,
    padding: 15,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "flex-start",
    ...shadow.card,
  },

  notesText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    lineHeight: 20,
    color: colors.inkSoft,
  },

  sosButton: {
    marginHorizontal: spacing.lg,
    marginTop: 24,
    padding: 15,
    borderRadius: radius.lg,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: "#F4B8B8",
    flexDirection: "row",
    alignItems: "center",
  },

  sosIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  sosContent: {
    flex: 1,
    marginLeft: 12,
  },

  sosTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.danger,
  },

  sosSubtitle: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 3,
  },

  pressed: {
    opacity: 0.8,
  },

  bottomSpace: {
    height: 35,
  },
    visitLoadingCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },

  visitLoadingText: {
    marginLeft: 10,
    fontSize: 13,
    color: colors.inkSoft,
  },

  emptyVisitCard: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    ...shadow.card,
  },

  emptyVisitIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyVisitContent: {
    flex: 1,
    marginLeft: 12,
  },

  emptyVisitTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
  },

  emptyVisitText: {
    marginTop: 4,
    fontSize: 12,
    lineHeight: 18,
    color: colors.inkSoft,
  },

  visitHistoryList: {
    marginHorizontal: spacing.lg,
  },

  visitCard: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },

  visitCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  visitDateRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  visitIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  visitTitle: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },

  visitDate: {
    marginLeft: 10,
    marginTop: 2,
    fontSize: 12,
    color: colors.inkSoft,
  },

  visitSyncBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },

  visitPendingBadge: {
    backgroundColor: colors.accent + "18",
  },

  visitSyncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 5,
  },

  visitPendingDot: {
    backgroundColor: colors.accent,
  },

  visitSyncText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.primary,
  },

  visitPendingText: {
    color: colors.accent,
  },

  visitMeasurements: {
    marginTop: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  visitMeasurement: {
    width: "48%",
    minHeight: 58,
    padding: 9,
    borderRadius: radius.md,
    backgroundColor: colors.bg,
    flexDirection: "row",
    alignItems: "center",
  },

  visitMeasurementContent: {
    flex: 1,
    marginLeft: 8,
  },

  visitMeasurementLabel: {
    fontSize: 10,
    color: colors.inkFaint,
  },

  visitMeasurementValue: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
  },

  visitFlags: {
    marginTop: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },

  visitFlag: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },

  visitFlagText: {
    marginLeft: 5,
    fontSize: 10,
    fontWeight: "600",
    color: colors.primary,
  },

  visitFlagDanger: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
  },

  visitFlagDangerText: {
    marginLeft: 5,
    fontSize: 10,
    fontWeight: "600",
    color: colors.danger,
  },

  visitDetailRow: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  visitDetailLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkFaint,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  visitDetailValue: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: colors.inkSoft,
  },
});