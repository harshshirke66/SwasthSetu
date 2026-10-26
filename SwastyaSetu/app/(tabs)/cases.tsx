import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadow, spacing } from "../../constants/theme";
import {
  AppointmentRequest,
  confirmAppointmentAsWorker,
  getAssignedAppointments,
  getPatients,
  Patient,
} from "../../database/database";

const FILTERS = [
  "All",
  "High Priority",
  "Pending",
  "Completed",
] as const;

type Filter = (typeof FILTERS)[number];

type AssignedCase = {
  patient: Patient;
  appointment: AppointmentRequest;
};

export default function CasesScreen() {
  const insets = useSafeAreaInsets();
  const [cases, setCases] = useState<AssignedCase[]>([]);
  const [activeFilter, setActiveFilter] =
    useState<Filter>("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | number | null>(
    null
  );

  /*
   * Load:
   * 1. Local SQLite patients
   * 2. Real assigned appointment requests from Backend API / Neon DB
   */
  const loadCases = useCallback(async () => {
    try {
      const localPatients = await getPatients().catch(() => [] as Patient[]);
      const appointments = await getAssignedAppointments().catch(() => [] as AppointmentRequest[]);

      const assignedCases: AssignedCase[] = [];
      const seenPatientMap = new Map<string, number>();

      for (const appointment of appointments) {
        // 1. Try to find patient from local SQLite database
        let patient = localPatients.find(
          (item) =>
            (item.supabaseId && String(item.supabaseId) === String(appointment.patientId)) ||
            (appointment.patient?.id && String(item.supabaseId) === String(appointment.patient.id)) ||
            (appointment.patient?.fullName &&
              item.fullName.trim().toLowerCase() === appointment.patient.fullName.trim().toLowerCase())
        );

        // 2. If not found in local SQLite, synthesize from appointment.patient
        if (!patient && appointment.patient) {
          const p = appointment.patient;
          let cleanName = p.fullName;
          if (!cleanName || cleanName.includes('cmtr') || cleanName.startsWith('#')) {
            cleanName = 'Household Visit #' + String(appointment.patientId || appointment.id).slice(-4).toUpperCase();
          }
          const remoteId = String(p.id || appointment.patientId || '');
          patient = {
            // Prefer real local SQLite row id; never default every case to id=1
            id: p.localDbId || 0,
            supabaseId: remoteId,
            fullName: cleanName,
            age: String(p.age || '30'),
            gender: p.gender || 'Other',
            phone: p.phone || '',
            address: p.address || appointment.householdAddress || '',
            village: p.village || appointment.serviceArea || '',
            healthId: p.healthId || '',
            pregnant: p.pregnant ? 1 : 0,
            highRisk: p.highRisk ? 1 : 0,
            notes: p.notes || '',
            createdAt: appointment.createdAt,
            synced: 1,
            latitude: p.latitude ?? appointment.householdLatitude ?? null,
            longitude: p.longitude ?? appointment.householdLongitude ?? null,
            locationAccuracy: appointment.householdLocationAccuracy ?? null,
          };
        }

        if (patient) {
          const patientKey = String(
            patient.supabaseId ||
            appointment.patientId ||
            patient.fullName.trim().toLowerCase()
          );

          if (seenPatientMap.has(patientKey)) {
            // If already present, prefer the COMPLETED one so completed status shows cleanly
            const existingIdx = seenPatientMap.get(patientKey)!;
            if (appointment.status === 'COMPLETED' && assignedCases[existingIdx].appointment.status !== 'COMPLETED') {
              assignedCases[existingIdx] = { patient, appointment };
            }
          } else {
            seenPatientMap.set(patientKey, assignedCases.length);
            assignedCases.push({
              patient,
              appointment,
            });
          }
        }
      }

      setCases(assignedCases);

      console.log(
        `Loaded ${assignedCases.length} assigned cases`
      );
    } catch (error) {
      console.error("Error loading assigned cases:", error);

      Alert.alert(
        "Unable to load cases",
        "Please check your internet connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCases();
    }, [loadCases])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);

    try {
      await loadCases();
    } finally {
      setRefreshing(false);
    }
  }, [loadCases]);

  /*
   * Appointment status helpers
   */

  const isPendingAppointment = (
    appointment: AppointmentRequest
  ) => {
    return (
      appointment.status === "REQUESTED" ||
      appointment.status === "ASSIGNED"
    );
  };

  const isCompletedAppointment = (
    appointment: AppointmentRequest
  ) => {
    return appointment.status === "COMPLETED";
  };

  const isConfirmedAppointment = (
    appointment: AppointmentRequest
  ) => {
    return (
      appointment.status === "WORKER_CONFIRMED" ||
      appointment.status === "USER_CONFIRMED"
    );
  };

  /*
   * Search + filters
   */

  const filteredCases = useMemo(() => {
    const query = search.trim().toLowerCase();

    return cases.filter(({ patient, appointment }) => {
      let matchesFilter = true;

      if (activeFilter === "High Priority") {
        matchesFilter = patient.highRisk === 1;
      } else if (activeFilter === "Pending") {
        matchesFilter = isPendingAppointment(appointment);
      } else if (activeFilter === "Completed") {
        matchesFilter = isCompletedAppointment(appointment);
      }

      if (!matchesFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const services =
        appointment.requestedServices.join(" ").toLowerCase();

      return (
        patient.fullName.toLowerCase().includes(query) ||
        patient.village.toLowerCase().includes(query) ||
        patient.healthId.toLowerCase().includes(query) ||
        appointment.serviceArea
          .toLowerCase()
          .includes(query) ||
        services.includes(query)
      );
    });
  }, [cases, activeFilter, search]);

  /*
   * Dashboard statistics
   */

  const totalCases = cases.length;

  const highRiskCount = cases.filter(
    ({ patient }) => patient.highRisk === 1
  ).length;

  const pendingCount = cases.filter(({ appointment }) =>
    isPendingAppointment(appointment)
  ).length;

  const completedCount = cases.filter(({ appointment }) =>
    isCompletedAppointment(appointment)
  ).length;

  /*
   * Helpers
   */

  const getInitials = (name: string) => {
    const parts = name.trim().split(/\s+/);

    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }

    return (
      parts[0].charAt(0) +
      parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  };

  const formatDate = (date: string | null) => {
    if (!date) {
      return "Date not selected";
    }

    try {
      const parsed = new Date(`${date}T00:00:00`);

      return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return date;
    }
  };

  const formatTime = (time: string | null) => {
    if (!time) {
      return "Time not selected";
    }

    const parts = time.split(":");
    const hour = Number(parts[0]);
    const minute = parts[1] ?? "00";

    if (Number.isNaN(hour)) {
      return time;
    }

    const suffix = hour >= 12 ? "PM" : "AM";
    const displayHour =
      hour % 12 === 0 ? 12 : hour % 12;

    return `${displayHour}:${minute} ${suffix}`;
  };

  const formatTimeRange = (
    start: string | null,
    end: string | null
  ) => {
    if (!start && !end) {
      return "Flexible timing";
    }

    if (start && end) {
      return `${formatTime(start)} – ${formatTime(end)}`;
    }

    if (start) {
      return formatTime(start);
    }

    return formatTime(end);
  };

  const getAppointmentStatus = (
    appointment: AppointmentRequest
  ) => {
    switch (appointment.status) {
      case "REQUESTED":
        return {
          label: "New Request",
          icon: "notifications-outline" as const,
          background: colors.accentSoft,
          foreground: colors.accent,
        };

      case "ASSIGNED":
        return {
          label: "Awaiting Confirmation",
          icon: "time-outline" as const,
          background: colors.accentSoft,
          foreground: colors.accent,
        };

      case "WORKER_CONFIRMED":
        return {
          label: "Slot Confirmed",
          icon: "checkmark-circle-outline" as const,
          background: colors.primarySoft,
          foreground: colors.primary,
        };

      case "USER_CONFIRMED":
        return {
          label: "User Confirmed",
          icon: "people-outline" as const,
          background: colors.greenSoft,
          foreground: colors.green,
        };

      case "COMPLETED":
        return {
          label: "Completed",
          icon: "checkmark-done-circle-outline" as const,
          background: colors.greenSoft,
          foreground: colors.green,
        };

      case "RESCHEDULE_REQUESTED":
        return {
          label: "Reschedule Requested",
          icon: "calendar-outline" as const,
          background: colors.violetSoft,
          foreground: colors.violet,
        };

      case "CANCELLED":
        return {
          label: "Cancelled",
          icon: "close-circle-outline" as const,
          background: colors.dangerSoft,
          foreground: colors.danger,
        };

      default:
        return {
          label: appointment.status,
          icon: "information-circle-outline" as const,
          background: colors.surfaceTint,
          foreground: colors.inkSoft,
        };
    }
  };

  /*
   * Worker confirms appointment
   */

  const confirmVisit = async (
    appointment: AppointmentRequest
  ) => {
    if (confirmingId !== null) {
      return;
    }

    setConfirmingId(appointment.id);

    try {
      await confirmAppointmentAsWorker(appointment.id);

      Alert.alert(
        "Visit slot confirmed",
        "The user will now receive the worker confirmation."
      );

      await loadCases();
    } catch (error) {
      console.error(
        "Error confirming appointment:",
        error
      );

      Alert.alert(
        "Confirmation failed",
        "We could not confirm this visit. Please try again."
      );
    } finally {
      setConfirmingId(null);
    }
  };

  const openPatient = (patient: Patient, appointment?: AppointmentRequest) => {
    router.push({
      pathname: "/patient-details",
      params: {
        id: String(patient.id),
        appointmentId: appointment ? String(appointment.id) : undefined,
      },
    });
  };

  const startVisit = (patient: Patient, appointment: AppointmentRequest) => {
    const remoteMemberId = String(
      patient.supabaseId || appointment.patient?.id || appointment.patientId || ''
    );
    router.push({
      pathname: "/visit-form",
      params: {
        // Prefer Neon family-member cuid so visit sync attaches to the correct baby
        id: remoteMemberId || String(patient.id),
        name: patient.fullName,
        age: String(patient.age),
        gender: patient.gender,
        location: patient.village || patient.address || appointment.householdAddress || "",
        shortCode: appointment.id ? '#' + String(appointment.id).slice(-4).toUpperCase() : undefined,
        appointmentId: String(appointment.id),
        healthId: patient.healthId || undefined,
        lat: (patient.latitude ?? appointment.householdLatitude) != null ? String(patient.latitude ?? appointment.householdLatitude) : undefined,
        lng: (patient.longitude ?? appointment.householdLongitude) != null ? String(patient.longitude ?? appointment.householdLongitude) : undefined,
        phone: patient.phone || appointment.patient?.phone || undefined,
      },
    });
  };

  const navigateToHousehold = async (patient: Patient, appointment: AppointmentRequest) => {
    const lat = patient.latitude ?? appointment.householdLatitude;
    const lng = patient.longitude ?? appointment.householdLongitude;

    if (lat != null && lng != null) {
      const navUrl = Platform.select({
        android: `google.navigation:q=${lat},${lng}&mode=w`,
        ios: `maps://app?daddr=${lat},${lng}&dirflg=w`,
        default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`,
      });

      try {
        const can = await Linking.canOpenURL(navUrl);
        if (can) {
          await Linking.openURL(navUrl);
          return;
        }
      } catch {
        // Fallback to route navigation screen
      }
    }

    router.push({
      pathname: "/route-navigation",
      params: { targetId: String(appointment.id || patient.id) },
    });
  };

  const formatLocationDisplay = (
    address?: string | null,
    village?: string | null,
    serviceArea?: string | null
  ) => {
    const cleanStr = (s?: string | null) => {
      if (!s) return "";
      const trimmed = s.trim();
      if (trimmed.toLowerCase() === "irar") return "Virar";
      return trimmed;
    };

    const cleanVillage = cleanStr(village);
    const cleanArea = cleanStr(serviceArea);
    const cleanAddr = cleanStr(address);

    const primaryLoc = cleanVillage || cleanArea || "Virar";
    if (cleanAddr && cleanAddr.toLowerCase() !== primaryLoc.toLowerCase()) {
      return `${cleanAddr} • ${primaryLoc}`;
    }
    return primaryLoc;
  };

  /*
   * Patient card
   */

  const renderCase = ({
    item,
  }: {
    item: AssignedCase;
  }) => {
    const { patient, appointment } = item;

    const highRisk = patient.highRisk === 1;
    const pregnant = patient.pregnant === 1;
    const synced = patient.synced === 1;

    const status = getAppointmentStatus(appointment);

    const canConfirm =
      appointment.status === "REQUESTED" ||
      appointment.status === "ASSIGNED";

    return (
      <Pressable
        onPress={() => openPatient(patient, appointment)}
        style={({ pressed }) => [
          styles.patientCard,
          pressed && styles.patientCardPressed,
        ]}
      >
        {/* Top row */}
        <View style={styles.cardTopRow}>
          <View
            style={[
              styles.avatar,
              highRisk && styles.avatarDanger,
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                highRisk && styles.avatarTextDanger,
              ]}
            >
              {getInitials(patient.fullName)}
            </Text>
          </View>

          <View style={styles.patientInfo}>
            <View style={styles.nameRow}>
              <Text
                style={styles.patientName}
                numberOfLines={1}
              >
                {patient.fullName}
              </Text>

              {highRisk && (
                <View style={styles.highRiskDot}>
                  <Ionicons
                    name="warning"
                    size={10}
                    color={colors.danger}
                  />
                </View>
              )}
            </View>

            <Text style={styles.patientDetails}>
              {patient.age} years • {patient.gender}
            </Text>

            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={13}
                color={colors.inkFaint}
              />

              <Text
                style={styles.locationText}
                numberOfLines={1}
              >
                {formatLocationDisplay(
                  patient.address,
                  patient.village,
                  appointment.serviceArea
                )}
              </Text>
            </View>
          </View>

          <View style={styles.arrow}>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.inkFaint}
            />
          </View>
        </View>

        {/* Status */}
        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: status.background,
              },
            ]}
          >
            <Ionicons
              name={status.icon}
              size={12}
              color={status.foreground}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: status.foreground,
                },
              ]}
            >
              {status.label}
            </Text>
          </View>

          {highRisk && (
            <View style={styles.riskBadge}>
              <Text style={styles.riskText}>
                HIGH RISK
              </Text>
            </View>
          )}

          {pregnant && (
            <View style={styles.pregnancyBadge}>
              <Ionicons
                name="heart-outline"
                size={11}
                color={colors.primary}
              />

              <Text style={styles.pregnancyText}>
                Pregnancy
              </Text>
            </View>
          )}

          <View
            style={[
              styles.syncBadge,
              synced
                ? styles.syncedBadge
                : styles.pendingBadge,
            ]}
          >
            <Ionicons
              name={
                synced
                  ? "cloud-done-outline"
                  : "cloud-upload-outline"
              }
              size={11}
              color={
                synced
                  ? colors.primary
                  : colors.accent
              }
            />

            <Text
              style={[
                styles.syncText,
                {
                  color: synced
                    ? colors.primary
                    : colors.accent,
                },
              ]}
            >
              {synced ? "Synced" : "Local"}
            </Text>
          </View>
        </View>

        {/* Appointment information */}
        <View style={styles.appointmentCard}>
          <View style={styles.appointmentHeader}>
            <View style={styles.appointmentHeaderLeft}>
              <View style={styles.calendarIcon}>
                <Ionicons
                  name="calendar-outline"
                  size={17}
                  color={colors.primary}
                />
              </View>

              <View>
                <Text style={styles.appointmentTitle}>
                  Visit Request
                </Text>

                <Text style={styles.appointmentSubtitle}>
                  Preferred household visit
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.appointmentInfoRow}>
            <View style={styles.infoItem}>
              <Ionicons
                name="calendar-clear-outline"
                size={15}
                color={colors.inkSoft}
              />

              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>
                  DATE
                </Text>

                <Text style={styles.infoValue}>
                  {formatDate(
                    appointment.preferredDate
                  )}
                </Text>
              </View>
            </View>

            <View style={styles.infoItem}>
              <Ionicons
                name="time-outline"
                size={15}
                color={colors.inkSoft}
              />

              <View style={styles.infoTextWrapper}>
                <Text style={styles.infoLabel}>
                  TIME
                </Text>

                <Text
                  style={styles.infoValue}
                  numberOfLines={1}
                >
                  {formatTimeRange(
                    appointment.preferredStartTime,
                    appointment.preferredEndTime
                  )}
                </Text>
              </View>
            </View>
          </View>

          {/* Requested services */}
          {appointment.requestedServices.length > 0 && (
            <View style={styles.servicesSection}>
              <Text style={styles.servicesLabel}>
                REQUESTED SERVICES
              </Text>

              <View style={styles.servicesRow}>
                {appointment.requestedServices
                  .slice(0, 4)
                  .map((service, index) => (
                    <View
                      key={`${service}-${index}`}
                      style={styles.serviceChip}
                    >
                      <Ionicons
                        name="medical-outline"
                        size={11}
                        color={colors.primary}
                      />

                      <Text
                        style={styles.serviceText}
                        numberOfLines={1}
                      >
                        {service}
                      </Text>
                    </View>
                  ))}

                {appointment.requestedServices.length >
                  4 && (
                  <View style={styles.moreChip}>
                    <Text style={styles.moreText}>
                      +
                      {appointment.requestedServices
                        .length - 4}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Action Buttons */}
          {!isCompletedAppointment(appointment) && (
            <View style={styles.actionContainer}>
              {canConfirm && (
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    confirmVisit(appointment);
                  }}
                  disabled={confirmingId === appointment.id}
                  style={({ pressed }) => [
                    styles.confirmButtonFull,
                    pressed &&
                      confirmingId !== appointment.id &&
                      styles.confirmButtonPressed,
                    confirmingId === appointment.id &&
                      styles.confirmButtonDisabled,
                  ]}
                >
                  {confirmingId === appointment.id ? (
                    <ActivityIndicator
                      size="small"
                      color={colors.primary}
                    />
                  ) : (
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={16}
                      color={colors.primary}
                    />
                  )}

                  <Text style={styles.confirmButtonFullText}>
                    {confirmingId === appointment.id
                      ? "Confirming Slot..."
                      : "Confirm Visit Request"}
                  </Text>
                </Pressable>
              )}

              <View style={styles.actionButtonsRow}>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    navigateToHousehold(patient, appointment);
                  }}
                  style={({ pressed }) => [
                    styles.navButtonSecondary,
                    pressed && styles.confirmButtonPressed,
                  ]}
                >
                  <Ionicons
                    name="navigate"
                    size={14}
                    color="#0F766E"
                  />
                  <Text style={styles.navButtonSecondaryText}>
                    Navigate
                  </Text>
                </Pressable>

                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    startVisit(patient, appointment);
                  }}
                  style={({ pressed }) => [
                    styles.startVisitButton,
                    pressed && styles.startVisitButtonPressed,
                  ]}
                >
                  <Ionicons
                    name="play"
                    size={14}
                    color="#FFFFFF"
                  />
                  <Text style={styles.startVisitButtonText}>
                    Start Visit
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={13}
                    color="#FFFFFF"
                  />
                </Pressable>
              </View>
            </View>
          )}

          {isConfirmedAppointment(appointment) && (
            <View style={styles.confirmedBanner}>
              <View style={styles.confirmedIcon}>
                <Ionicons
                  name="checkmark"
                  size={13}
                  color={colors.green}
                />
              </View>

              <View style={styles.confirmedTextWrapper}>
                <Text style={styles.confirmedTitle}>
                  Visit slot confirmed
                </Text>

                <Text style={styles.confirmedSubtitle}>
                  Ready for household visit.
                </Text>
              </View>
            </View>
          )}

          {isCompletedAppointment(appointment) && (
            <View style={styles.completedBanner}>
              <Ionicons
                name="checkmark-done-circle"
                size={18}
                color={colors.green}
              />

              <Text style={styles.completedText}>
                This household visit has been completed.
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  /*
   * Header
   */

  const listHeader = (
    <>
      {/* Hero */}
      <LinearGradient
        colors={[
          colors.primaryDark,
          colors.primary,
        ]}
        style={[styles.hero, { paddingTop: Math.max(insets.top + 14, 50) }]}
      >
        <View style={styles.heroTop}>
          <View style={styles.heroText}>
            <View style={styles.eyebrowRow}>
              <Ionicons name="shield-checkmark" size={13} color="#5EEAD4" />
              <Text style={styles.heroEyebrow}>
                FIELD WORKER
              </Text>
            </View>

            <Text style={styles.heroTitle}>
              My Cases
            </Text>

            <Text style={styles.heroSubtitle}>
              Assigned households & visit requests
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>
              {totalCases}
            </Text>

            <Text style={styles.statLabel}>
              ASSIGNED
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.stat}>
            <Text style={styles.statNumber}>
              {highRiskCount}
            </Text>

            <Text style={styles.statLabel}>
              HIGH RISK
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.stat}>
            <Text style={styles.statNumber}>
              {pendingCount}
            </Text>

            <Text style={styles.statLabel}>
              PENDING
            </Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.stat}>
            <Text style={styles.statNumber}>
              {completedCount}
            </Text>

            <Text style={styles.statLabel}>
              DONE
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Assignment information */}
      <TouchableOpacity
        style={styles.assignmentWrapper}
        activeOpacity={0.85}
        onPress={() => router.push('/route-navigation')}
      >
        <View style={styles.assignmentCard}>
          <View style={styles.assignmentIcon}>
            <Ionicons
              name="navigate-circle"
              size={20}
              color={colors.primary}
            />
          </View>

          <View style={styles.assignmentText}>
            <Text style={styles.assignmentTitle}>
              Today's Field Route Planner
            </Text>

            <Text style={styles.assignmentSubtitle} numberOfLines={1}>
              Sequential stops, live GPS & navigation
            </Text>
          </View>

          <View style={styles.assignmentBadge}>
            <Ionicons
              name="map"
              size={12}
              color={colors.primary}
            />

            <Text style={styles.assignmentBadgeText}>
              VIEW ROUTE
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={20}
            color={colors.inkFaint}
          />

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search patients, area or service..."
            placeholderTextColor={colors.inkFaint}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {search.length > 0 && (
            <Pressable
              onPress={() => setSearch("")}
            >
              <Ionicons
                name="close-circle"
                size={19}
                color={colors.inkFaint}
              />
            </Pressable>
          )}
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filterSection}>
        <Text style={styles.filterLabel}>
          FILTER CASES
        </Text>

        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(item) => item}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => {
            const active = activeFilter === item;

            return (
              <Pressable
                onPress={() => setActiveFilter(item)}
                style={[
                  styles.filterChip,
                  active && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          }}
        />
      </View>

      {/* Section */}
      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>
            Assigned Households
          </Text>

          <Text style={styles.sectionSubtitle}>
            {filteredCases.length}{" "}
            {filteredCases.length === 1
              ? "case"
              : "cases"}{" "}
            showing
          </Text>
        </View>
      </View>
    </>
  );

  /*
   * Screen
   */

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredCases}
        keyExtractor={({ appointment }) =>
          String(appointment.id)
        }
        renderItem={renderCase}
        ListHeaderComponent={listHeader}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator
                size="large"
                color={colors.primary}
              />

              <Text style={styles.emptyTitle}>
                Loading assigned cases...
              </Text>

              <Text style={styles.emptyText}>
                Checking your worker assignments and
                visit requests.
              </Text>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name={
                    search
                      ? "search-outline"
                      : "calendar-outline"
                  }
                  size={30}
                  color={colors.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                {search
                  ? "No matching cases"
                  : activeFilter === "Pending"
                  ? "No pending visit requests"
                  : activeFilter === "Completed"
                  ? "No completed visits"
                  : "No assigned cases yet"}
              </Text>

              <Text style={styles.emptyText}>
                {search
                  ? "Try another patient name, service, Health ID or service area."
                  : "New households will appear here automatically after they are allocated to your worker account."}
              </Text>

              <Pressable
                onPress={onRefresh}
                style={styles.refreshButton}
              >
                <Ionicons
                  name="refresh-outline"
                  size={17}
                  color={colors.surface}
                />

                <Text style={styles.refreshButtonText}>
                  Refresh Assignments
                </Text>
              </Pressable>
            </View>
          )
        }
      />

      <Pressable
        style={styles.fab}
        onPress={() => router.push("/add-patient")}
      >
        <Ionicons name="person-add" size={18} color={colors.surface} />
        <Text style={styles.fabText}>Add Patient</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  fab: {
    position: "absolute",
    bottom: 24,
    right: 20,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    gap: 8,
    ...shadow.floating,
    elevation: 6,
  },

  fabText: {
    color: colors.surface,
    fontSize: 13.5,
    fontWeight: "700",
  },

  listContent: {
    paddingBottom: 85,
  },

  /*
   * HERO
   */

  hero: {
    paddingTop: 64,
    paddingHorizontal: spacing.lg,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },

  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  heroText: {
    flex: 1,
  },

  heroEyebrow: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 5,
  },

  heroTitle: {
    color: colors.surface,
    fontSize: 29,
    fontWeight: "800",
  },

  heroSubtitle: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12.5,
    marginTop: 4,
  },

  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },

  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 21,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.16)",
  },

  stat: {
    flex: 1,
    alignItems: "center",
  },

  statNumber: {
    color: colors.surface,
    fontSize: 19,
    fontWeight: "800",
  },

  statLabel: {
    color: "rgba(255,255,255,0.62)",
    fontSize: 8.5,
    fontWeight: "800",
    marginTop: 3,
  },

  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: "rgba(255,255,255,0.18)",
  },

  /*
   * ASSIGNMENT CARD
   */

  assignmentWrapper: {
    paddingHorizontal: spacing.lg,
    marginTop: 15,
  },

  assignmentCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    ...shadow.card,
  },

  assignmentIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  assignmentText: {
    flex: 1,
    marginLeft: 11,
    marginRight: 8,
  },

  assignmentTitle: {
    color: colors.ink,
    fontSize: 12.5,
    fontWeight: "800",
  },

  assignmentSubtitle: {
    color: colors.inkFaint,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },

  assignmentBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 5,
  },

  assignmentBadgeText: {
    color: colors.primary,
    fontSize: 7.5,
    fontWeight: "800",
    marginLeft: 3,
  },

  /*
   * SEARCH
   */

  searchWrapper: {
    paddingHorizontal: spacing.lg,
    marginTop: 15,
  },

  searchBox: {
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    ...shadow.card,
  },

  searchInput: {
    flex: 1,
    color: colors.ink,
    fontSize: 12.5,
    marginLeft: 9,
  },

  /*
   * FILTERS
   */

  filterSection: {
    marginTop: 17,
  },

  filterLabel: {
    color: colors.inkFaint,
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 1,
    marginLeft: spacing.lg,
    marginBottom: 8,
  },

  filterList: {
    paddingHorizontal: spacing.lg,
  },

  filterChip: {
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 7,
    ...shadow.card,
  },

  filterChipActive: {
    backgroundColor: colors.primary,
  },

  filterText: {
    color: colors.inkSoft,
    fontSize: 11,
    fontWeight: "700",
  },

  filterTextActive: {
    color: colors.surface,
  },

  /*
   * SECTION HEADER
   */

  sectionHeader: {
    paddingHorizontal: spacing.lg,
    marginTop: 21,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
  },

  sectionSubtitle: {
    color: colors.inkFaint,
    fontSize: 10.5,
    marginTop: 2,
  },

  offlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },

  offlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginRight: 5,
  },

  offlineText: {
    color: colors.primary,
    fontSize: 8.5,
    fontWeight: "800",
  },

  /*
   * PATIENT CARD
   */

  patientCard: {
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    padding: 13,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    ...shadow.card,
  },

  patientCardPressed: {
    opacity: 0.72,
    transform: [{ scale: 0.99 }],
  },

  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 50,
    height: 50,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  avatarDanger: {
    backgroundColor: colors.dangerSoft,
  },

  avatarText: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: "800",
  },

  avatarTextDanger: {
    color: colors.danger,
  },

  patientInfo: {
    flex: 1,
    marginLeft: 11,
    minWidth: 0,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  patientName: {
    flexShrink: 1,
    color: colors.ink,
    fontSize: 14.5,
    fontWeight: "800",
  },

  highRiskDot: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: colors.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },

  patientDetails: {
    color: colors.inkSoft,
    fontSize: 10.5,
    marginTop: 2,
  },

  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },

  locationText: {
    flex: 1,
    color: colors.inkFaint,
    fontSize: 10.5,
    marginLeft: 3,
  },

  arrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 7,
  },

  /*
   * BADGES
   */

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    marginTop: 10,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 5,
    marginBottom: 3,
  },

  statusText: {
    fontSize: 8.5,
    fontWeight: "800",
    marginLeft: 4,
  },

  pregnancyBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginRight: 5,
    marginBottom: 3,
  },

  pregnancyText: {
    color: colors.primary,
    fontSize: 8.5,
    fontWeight: "700",
    marginLeft: 3,
  },

  riskBadge: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginRight: 5,
    marginBottom: 3,
  },

  riskText: {
    color: colors.danger,
    fontSize: 8,
    fontWeight: "800",
  },

  syncBadge: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginBottom: 3,
  },

  syncedBadge: {
    backgroundColor: colors.primarySoft,
  },

  pendingBadge: {
    backgroundColor: colors.surfaceTint,
  },

  syncText: {
    fontSize: 8.5,
    fontWeight: "700",
    marginLeft: 3,
  },

  /*
   * APPOINTMENT
   */

  appointmentCard: {
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.md,
    marginTop: 11,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },

  appointmentHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  appointmentHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  calendarIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  appointmentTitle: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    marginLeft: 9,
  },

  appointmentSubtitle: {
    color: colors.inkFaint,
    fontSize: 9.5,
    marginLeft: 9,
    marginTop: 2,
  },

  appointmentInfoRow: {
    flexDirection: "row",
    marginTop: 12,
  },

  infoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 0,
  },

  infoTextWrapper: {
    flex: 1,
    marginLeft: 7,
  },

  infoLabel: {
    color: colors.inkFaint,
    fontSize: 7.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },

  infoValue: {
    color: colors.ink,
    fontSize: 10.5,
    fontWeight: "700",
    marginTop: 2,
  },

  /*
   * SERVICES
   */

  servicesSection: {
    marginTop: 12,
  },

  servicesLabel: {
    color: colors.inkFaint,
    fontSize: 7.5,
    fontWeight: "800",
    letterSpacing: 0.7,
    marginBottom: 6,
  },

  servicesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  serviceChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginRight: 5,
    marginBottom: 5,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: "85%",
  },

  serviceText: {
    color: colors.primaryDark,
    fontSize: 8.5,
    fontWeight: "700",
    marginLeft: 4,
  },

  moreChip: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 5,
  },

  moreText: {
    color: colors.primary,
    fontSize: 8.5,
    fontWeight: "800",
  },

  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 5,
  },

  /*
   * ACTION BUTTONS
   */

  actionContainer: {
    marginTop: 12,
    gap: 8,
  },

  confirmButtonFull: {
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  confirmButtonFullText: {
    color: colors.primary,
    fontSize: 12.5,
    fontWeight: "800",
  },

  actionButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  navButtonSecondary: {
    flex: 1,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: "#F0FDFA",
    borderWidth: 1.5,
    borderColor: "#5EEAD4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },

  navButtonSecondaryText: {
    color: "#0F766E",
    fontSize: 12.5,
    fontWeight: "800",
  },

  startVisitButton: {
    flex: 1.15,
    height: 42,
    borderRadius: radius.md,
    backgroundColor: "#0D9488",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    ...shadow.card,
    elevation: 2,
  },

  startVisitButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },

  startVisitButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },

  confirmButton: {
    marginTop: 10,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },

  confirmButtonPressed: {
    opacity: 0.8,
  },

  confirmButtonDisabled: {
    opacity: 0.65,
  },

  confirmButtonText: {
    color: colors.surface,
    fontSize: 11.5,
    fontWeight: "800",
    marginLeft: 6,
  },

  /*
   * CONFIRMED
   */

  confirmedBanner: {
    marginTop: 10,
    backgroundColor: colors.greenSoft,
    borderRadius: radius.md,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  confirmedIcon: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  confirmedTextWrapper: {
    marginLeft: 8,
    flex: 1,
  },

  confirmedTitle: {
    color: colors.green,
    fontSize: 10.5,
    fontWeight: "800",
  },

  confirmedSubtitle: {
    color: colors.inkSoft,
    fontSize: 9,
    marginTop: 2,
  },

  /*
   * COMPLETED
   */

  completedBanner: {
    marginTop: 10,
    backgroundColor: colors.greenSoft,
    borderRadius: radius.md,
    padding: 9,
    flexDirection: "row",
    alignItems: "center",
  },

  completedText: {
    flex: 1,
    color: colors.green,
    fontSize: 9.5,
    fontWeight: "700",
    marginLeft: 6,
  },

  /*
   * EMPTY
   */

  emptyContainer: {
    alignItems: "center",
    paddingHorizontal: 40,
    paddingTop: 50,
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  emptyTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },

  emptyText: {
    color: colors.inkFaint,
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 6,
  },

  refreshButton: {
    marginTop: 18,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 17,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    ...shadow.card,
  },

  refreshButtonText: {
    color: colors.surface,
    fontSize: 11.5,
    fontWeight: "800",
    marginLeft: 5,
  },
});