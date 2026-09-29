import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Location from "expo-location";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadow, spacing } from "../constants/theme";
import {
  AppointmentRequest,
  getAllVisits,
  getAssignedAppointments,
  getPatients,
  Patient,
  updatePatientLocation,
  Visit,
} from "../database/database";

type RouteStop = {
  id: string | number;
  stopNumber: number;
  patientId: number;
  appointmentId?: string;
  name: string;
  age: string;
  gender: string;
  phone: string;
  address: string;
  village: string;
  priority: "HIGH" | "NORMAL";
  requestedServices: string[];
  latitude: number | null;
  longitude: number | null;
  distanceMeters: number | null;
  isCompleted: boolean;
  shortCode: string;
};

export default function RouteNavigationScreen() {
  const insets = useSafeAreaInsets();
  const { targetId } = useLocalSearchParams<{ targetId?: string }>();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workerLocation, setWorkerLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number | null;
  } | null>(null);
  const [locationStatus, setLocationStatus] = useState<
    "searching" | "active" | "denied" | "disabled"
  >("searching");

  const [stops, setStops] = useState<RouteStop[]>([]);
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "HIGH" | "DONE">("ALL");
  const [updatingLocationId, setUpdatingLocationId] = useState<number | null>(null);

  // Distance helper in meters using Haversine formula
  const calculateDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const toRad = (v: number) => (v * Math.PI) / 180;
    const R = 6371000; // Earth radius in meters
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // Format meters to human readable distance
  const formatDistance = (meters: number | null) => {
    if (meters === null) return "Locating...";
    if (meters < 100) return `${meters}m (At Doorstep)`;
    if (meters < 1000) return `${meters} m away`;
    return `${(meters / 1000).toFixed(1)} km away`;
  };

  // Request & watch live GPS location
  const acquireLocation = useCallback(async () => {
    try {
      const isEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!isEnabled && Platform.OS === "android") {
        await Location.enableNetworkProviderAsync().catch(() => null);
      }

      const hasEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!hasEnabled) {
        setLocationStatus("disabled");
        return null;
      }

      const permission = await Location.requestForegroundPermissionsAsync().catch(
        () => ({ status: "denied" })
      );
      if (permission.status !== "granted") {
        setLocationStatus("denied");
        return null;
      }

      // Prioritize highest-precision GPS satellite fix for turn-by-turn routing
      let pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation,
      }).catch(() => null);

      if (!pos) {
        pos = await Location.getLastKnownPositionAsync().catch(() => null);
      }

      if (pos?.coords) {
        const loc = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? null,
        };
        setWorkerLocation(loc);
        setLocationStatus("active");
        return loc;
      }
    } catch {
      setLocationStatus("disabled");
    }
    return null;
  }, []);

  // Load cases, patients, and build route sequence
  const loadRouteData = useCallback(async (currentLoc = workerLocation) => {
    try {
      const [appointments, localPatients, allVisits] = await Promise.all([
        getAssignedAppointments().catch(() => [] as AppointmentRequest[]),
        getPatients().catch(() => [] as Patient[]),
        getAllVisits().catch(() => [] as Visit[]),
      ]);

      const completedAppointmentIds = new Set(
        allVisits.map((v) => v.appointmentId).filter(Boolean)
      );
      const completedPatientIds = new Set(
        allVisits.map((v) => Number(v.patientId)).filter(Boolean)
      );

      const routeStops: RouteStop[] = [];

      // 1. Process assigned appointments
      if (appointments.length > 0) {
        for (const appt of appointments) {
          const matchedPatient = localPatients.find(
            (p) =>
              (p.supabaseId && String(p.supabaseId) === String(appt.patientId)) ||
              (appt.patient?.id && String(p.supabaseId) === String(appt.patient.id)) ||
              (appt.patient?.fullName &&
                p.fullName.trim().toLowerCase() ===
                  appt.patient.fullName.trim().toLowerCase())
          );

          const patId = matchedPatient ? matchedPatient.id : (appt.patient?.localDbId || 1);
          const pName = matchedPatient?.fullName || appt.patient?.fullName || "Household Visit";
          const pAge = matchedPatient?.age || appt.patient?.age || "32";
          const pGender = matchedPatient?.gender || appt.patient?.gender || "Female";
          const pPhone = matchedPatient?.phone || appt.patient?.phone || "";
          const pAddr = appt.householdAddress || matchedPatient?.address || "Field Ward";
          const pVillage = appt.serviceArea || matchedPatient?.village || "Virar";
          const pLat = matchedPatient?.latitude ?? appt.patient?.latitude ?? appt.householdLatitude ?? null;
          const pLng = matchedPatient?.longitude ?? appt.patient?.longitude ?? appt.householdLongitude ?? null;

          const isHigh =
            String(appt.priority || "").toUpperCase() === "HIGH" ||
            matchedPatient?.highRisk === 1 ||
            appt.patient?.highRisk === 1;

          const isDone =
            completedAppointmentIds.has(String(appt.id)) ||
            (appt.status && appt.status === "COMPLETED");

          let dist: number | null = null;
          if (currentLoc && pLat != null && pLng != null) {
            dist = calculateDistance(
              currentLoc.latitude,
              currentLoc.longitude,
              pLat,
              pLng
            );
          }

          const rawId = String(appt.id || patId);
          const sCode = rawId.length > 4 ? "#" + rawId.slice(-4).toUpperCase() : "#" + rawId;

          routeStops.push({
            id: appt.id,
            stopNumber: 0,
            patientId: patId,
            appointmentId: String(appt.id),
            name: pName,
            age: pAge,
            gender: pGender,
            phone: pPhone,
            address: pAddr,
            village: pVillage,
            priority: isHigh ? "HIGH" : "NORMAL",
            requestedServices: appt.requestedServices || ["General Screening"],
            latitude: pLat,
            longitude: pLng,
            distanceMeters: dist,
            isCompleted: isDone,
            shortCode: sCode,
          });
        }
      } else if (localPatients.length > 0) {
        // Fallback to local registered patients if no backend cases assigned yet
        for (const p of localPatients) {
          const isDone = completedPatientIds.has(p.id);
          let dist: number | null = null;
          if (currentLoc && p.latitude != null && p.longitude != null) {
            dist = calculateDistance(
              currentLoc.latitude,
              currentLoc.longitude,
              p.latitude,
              p.longitude
            );
          }

          routeStops.push({
            id: p.id,
            stopNumber: 0,
            patientId: p.id,
            name: p.fullName,
            age: p.age,
            gender: p.gender,
            phone: p.phone,
            address: p.address || "Local Household",
            village: p.village,
            priority: p.highRisk === 1 ? "HIGH" : "NORMAL",
            requestedServices: p.pregnant === 1 ? ["Maternal ANC Checkup"] : ["Routine Screening"],
            latitude: p.latitude ?? null,
            longitude: p.longitude ?? null,
            distanceMeters: dist,
            isCompleted: isDone,
            shortCode: "#" + String(p.id).padStart(3, "0"),
          });
        }
      }

      // Sort route sequence:
      // 1. If targetId specified, place that stop first
      // 2. Pending High Priority first
      // 3. Pending Normal sorted by proximity (closest first)
      // 4. Completed visits at the end
      routeStops.sort((a, b) => {
        if (targetId) {
          const isTargetA = String(a.id) === String(targetId) || String(a.patientId) === String(targetId) || String(a.appointmentId) === String(targetId);
          const isTargetB = String(b.id) === String(targetId) || String(b.patientId) === String(targetId) || String(b.appointmentId) === String(targetId);
          if (isTargetA && !isTargetB) return -1;
          if (!isTargetA && isTargetB) return 1;
        }
        if (a.isCompleted !== b.isCompleted) {
          return a.isCompleted ? 1 : -1;
        }
        if (a.priority === "HIGH" && b.priority !== "HIGH") return -1;
        if (b.priority === "HIGH" && a.priority !== "HIGH") return 1;
        if (a.distanceMeters != null && b.distanceMeters != null) {
          return a.distanceMeters - b.distanceMeters;
        }
        return 0;
      });

      // Assign sequence stop numbers (Stop 1, Stop 2...)
      routeStops.forEach((stop, index) => {
        stop.stopNumber = index + 1;
      });

      setStops(routeStops);
    } catch (err) {
      console.error("Error loading route data:", err);
    } finally {
      setLoading(false);
    }
  }, [workerLocation]);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      let subscription: Location.LocationSubscription | null = null;

      (async () => {
        const loc = await acquireLocation();
        if (isMounted) {
          await loadRouteData(loc || undefined);
        }

        // Live continuous GPS tracking with high accuracy while screen is active
        try {
          const permission = await Location.getForegroundPermissionsAsync().catch(() => null);
          if (permission?.status === "granted") {
            subscription = await Location.watchPositionAsync(
              {
                accuracy: Location.Accuracy.BestForNavigation,
                timeInterval: 3000,
                distanceInterval: 2,
              },
              (newPos) => {
                if (isMounted && newPos?.coords) {
                  setWorkerLocation({
                    latitude: newPos.coords.latitude,
                    longitude: newPos.coords.longitude,
                    accuracy: newPos.coords.accuracy ?? null,
                  });
                  setLocationStatus("active");
                }
              }
            );
          }
        } catch {
          // subscription fallback
        }
      })();

      return () => {
        isMounted = false;
        subscription?.remove();
      };
    }, [acquireLocation, loadRouteData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    const loc = await acquireLocation();
    await loadRouteData(loc || undefined);
    setRefreshing(false);
  };

  // Launch native turn-by-turn routing via Google Maps / Apple Maps
  const launchTurnByTurn = async (stop: RouteStop) => {
    if (stop.latitude != null && stop.longitude != null) {
      const lat = stop.latitude;
      const lng = stop.longitude;
      const label = encodeURIComponent(stop.name);

      // On Android, google.navigation:q=lat,lng starts active turn-by-turn directions immediately
      const navUrl = Platform.select({
        android: `google.navigation:q=${lat},${lng}&mode=w`, // mode=w (walking) or driving
        ios: `maps://app?daddr=${lat},${lng}&dirflg=w`,
        default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`,
      });

      const canOpen = await Linking.canOpenURL(navUrl).catch(() => false);
      if (canOpen) {
        await Linking.openURL(navUrl);
        return;
      }

      // Geo intent fallback on Android
      if (Platform.OS === 'android') {
        const geoUrl = `geo:${lat},${lng}?q=${lat},${lng}(${label})`;
        const canGeo = await Linking.canOpenURL(geoUrl).catch(() => false);
        if (canGeo) {
          await Linking.openURL(geoUrl);
          return;
        }
      }

      // Fallback web query
      await Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`
      ).catch(() => {
        Alert.alert("Navigation", "Could not launch map application.");
      });
    } else if (stop.address || stop.village) {
      const query = encodeURIComponent(`${stop.address}, ${stop.village}`);
      await Linking.openURL(
        `https://www.google.com/maps/dir/?api=1&destination=${query}&travelmode=walking`
      ).catch(() => {
        Alert.alert("Navigation", "Could not launch map for this address.");
      });
    } else {
      Alert.alert(
        "Location Missing",
        "No coordinates or address recorded for this household. Tap 'Update GPS' to pin their location."
      );
    }
  };

  // One-tap pin/update patient GPS right from the route stop
  const handlePinLocation = async (stop: RouteStop) => {
    try {
      setUpdatingLocationId(stop.patientId);
      const loc = await acquireLocation();
      if (!loc) {
        Alert.alert(
          "GPS Unavailable",
          "Please enable Location in device settings to capture current coordinates."
        );
        return;
      }

      await updatePatientLocation(
        stop.patientId,
        loc.latitude,
        loc.longitude,
        loc.accuracy
      );

      Alert.alert(
        "GPS Pinned",
        `Household location for ${stop.name} updated to your current position (accuracy ±${Math.round(
          loc.accuracy || 10
        )}m).`
      );

      await loadRouteData(loc);
    } catch {
      Alert.alert("Error", "Could not update location.");
    } finally {
      setUpdatingLocationId(null);
    }
  };

  // Launch visit form preloaded
  const handleStartVisit = (stop: RouteStop) => {
    router.push({
      pathname: "/visit-form",
      params: {
        id: String(stop.patientId),
        name: stop.name,
        age: stop.age,
        gender: stop.gender,
        location: `${stop.address}, ${stop.village}`,
        shortCode: stop.shortCode,
        appointmentId: stop.appointmentId || undefined,
        lat: stop.latitude != null ? String(stop.latitude) : undefined,
        lng: stop.longitude != null ? String(stop.longitude) : undefined,
      },
    });
  };

  // Call patient
  const handleCall = (phone: string) => {
    if (!phone) {
      Alert.alert("No Contact Phone", "No phone number saved for this household.");
      return;
    }
    Linking.openURL(`tel:${phone}`).catch(() => {
      Alert.alert("Dialer Unavailable", "Could not open phone dialer.");
    });
  };

  const filteredStops = stops.filter((s) => {
    if (filter === "PENDING") return !s.isCompleted;
    if (filter === "HIGH") return !s.isCompleted && s.priority === "HIGH";
    if (filter === "DONE") return s.isCompleted;
    return true;
  });

  const nextStop = targetId
    ? stops.find(
        (s) =>
          String(s.id) === String(targetId) ||
          String(s.patientId) === String(targetId) ||
          String(s.appointmentId) === String(targetId)
      ) || stops.find((s) => !s.isCompleted)
    : stops.find((s) => !s.isCompleted);
  const pendingCount = stops.filter((s) => !s.isCompleted).length;
  const highRiskCount = stops.filter((s) => !s.isCompleted && s.priority === "HIGH").length;
  const completedCount = stops.filter((s) => s.isCompleted).length;

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <LinearGradient
        colors={[colors.primaryDark, colors.primary]}
        style={[styles.header, { paddingTop: Math.max(insets.top + 10, 44) }]}
      >
        <View style={styles.navBar}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={colors.surface} />
          </Pressable>
          <View style={styles.navTitleWrap}>
            <Text style={styles.navTitle}>Field Route & Navigation</Text>
            <Text style={styles.navSubtitle}>
              National Health Mission • Daily Shift Planner
            </Text>
          </View>
          <Pressable style={styles.refreshBtn} onPress={onRefresh}>
            <Ionicons name="refresh" size={18} color={colors.surface} />
          </Pressable>
        </View>

        {/* Live GPS Bar */}
        <View style={styles.gpsBar}>
          <View style={styles.gpsStatusRow}>
            <View
              style={[
                styles.gpsDot,
                locationStatus === "active"
                  ? styles.gpsDotActive
                  : styles.gpsDotWarning,
              ]}
            />
            <Text style={styles.gpsText}>
              {locationStatus === "active"
                ? `GPS Fixed • Accuracy ±${Math.round(workerLocation?.accuracy || 10)}m`
                : locationStatus === "disabled"
                ? "Location Services Disabled (Tap to enable)"
                : "Acquiring GPS Fix..."}
            </Text>
          </View>
          {workerLocation ? (
            <Text style={styles.coordsText}>
              {workerLocation.latitude.toFixed(4)}°N, {workerLocation.longitude.toFixed(4)}°E
            </Text>
          ) : null}
        </View>

        {/* Route Stats Pills */}
        <View style={styles.statsPillRow}>
          <View style={styles.statPill}>
            <Ionicons name="location" size={13} color="#CCFBF1" />
            <Text style={styles.statPillText}>{pendingCount} Remaining</Text>
          </View>
          {highRiskCount > 0 ? (
            <View style={[styles.statPill, styles.statPillAlert]}>
              <Ionicons name="alert-circle" size={13} color="#FEE2E2" />
              <Text style={styles.statPillText}>{highRiskCount} High-Risk</Text>
            </View>
          ) : null}
          <View style={styles.statPill}>
            <Ionicons name="checkmark-done" size={13} color="#A7F3D0" />
            <Text style={styles.statPillText}>{completedCount} Completed</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Next Target / Primary Stop Card */}
        {nextStop ? (
          <View style={styles.targetCard}>
            <View style={styles.targetHeader}>
              <View style={styles.targetHeaderLeft}>
                <View style={styles.targetBadge}>
                  <Text style={styles.targetBadgeText}>NEXT TARGET</Text>
                </View>
                <Text style={styles.targetStopIndex}>Stop #{nextStop.stopNumber}</Text>
              </View>

              {nextStop.distanceMeters != null && nextStop.distanceMeters <= 100 ? (
                <View style={styles.inRangeBadge}>
                  <Ionicons name="shield-checkmark" size={12} color="#065F46" />
                  <Text style={styles.inRangeText}>GPS RANGE VERIFIED (≤100m)</Text>
                </View>
              ) : (
                <View style={styles.distanceBadge}>
                  <Ionicons name="walk-outline" size={14} color={colors.primary} />
                  <Text style={styles.distanceBadgeText}>
                    {formatDistance(nextStop.distanceMeters)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.targetBody}>
              <View style={styles.targetAvatar}>
                <Text style={styles.targetAvatarText}>
                  {nextStop.name.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.targetDetails}>
                <View style={styles.nameRow}>
                  <Text style={styles.targetName} numberOfLines={1}>
                    {nextStop.name}
                  </Text>
                  <Text style={styles.targetShortCode}>{nextStop.shortCode}</Text>
                </View>

                <Text style={styles.targetMeta}>
                  {nextStop.age} yrs • {nextStop.gender} • {nextStop.village}
                </Text>

                <View style={styles.addressRow}>
                  <Ionicons
                    name="home-outline"
                    size={13}
                    color={colors.inkSoft}
                  />
                  <Text style={styles.targetAddress} numberOfLines={2}>
                    {nextStop.address}
                  </Text>
                </View>
              </View>
            </View>

            {/* Target Card Action Buttons */}
            <View style={styles.targetActionsRow}>
              <TouchableOpacity
                style={styles.btnNavigate}
                activeOpacity={0.85}
                onPress={() => launchTurnByTurn(nextStop)}
              >
                <Ionicons name="navigate" size={16} color="#FFFFFF" />
                <Text style={styles.btnNavigateText}>Turn-by-Turn GPS</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnStartVisit}
                activeOpacity={0.85}
                onPress={() => handleStartVisit(nextStop)}
              >
                <Ionicons name="play" size={15} color="#FFFFFF" />
                <Text style={styles.btnStartVisitText}>Start Visit</Text>
              </TouchableOpacity>

              {nextStop.phone ? (
                <TouchableOpacity
                  style={styles.btnCallCircle}
                  activeOpacity={0.8}
                  onPress={() => handleCall(nextStop.phone)}
                >
                  <Ionicons name="call" size={16} color={colors.primary} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ) : null}

        {/* Filter Tabs */}
        <View style={styles.filterRow}>
          {(
            [
              { key: "ALL", label: `All (${stops.length})` },
              { key: "PENDING", label: `Pending (${pendingCount})` },
              { key: "HIGH", label: `Urgent (${highRiskCount})` },
              { key: "DONE", label: `Done (${completedCount})` },
            ] as const
          ).map((item) => {
            const isSelected = filter === item.key;
            return (
              <Pressable
                key={item.key}
                style={[
                  styles.filterPill,
                  isSelected && styles.filterPillActive,
                ]}
                onPress={() => setFilter(item.key)}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected && styles.filterTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Stops Sequence Timeline */}
        <View style={styles.timelineSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Shift Route Stops</Text>
            <Text style={styles.sectionSubtitle}>
              Sorted by proximity and high-risk clinical priority
            </Text>
          </View>

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Calculating optimal route...</Text>
            </View>
          ) : filteredStops.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons
                name="checkmark-circle-outline"
                size={40}
                color={colors.primary}
              />
              <Text style={styles.emptyTitle}>No stops in this view</Text>
              <Text style={styles.emptySubtitle}>
                All assigned household checkups are accounted for.
              </Text>
            </View>
          ) : (
            filteredStops.map((stop) => {
              const isHigh = stop.priority === "HIGH";
              const inDoorstepRange =
                stop.distanceMeters != null && stop.distanceMeters <= 100;

              return (
                <View
                  key={`${stop.id}-${stop.patientId}`}
                  style={[
                    styles.stopCard,
                    stop.isCompleted && styles.stopCardDone,
                    isHigh && !stop.isCompleted && styles.stopCardHigh,
                  ]}
                >
                  {/* Left Stop Index Column */}
                  <View style={styles.stopTimelineCol}>
                    <View
                      style={[
                        styles.stopIndexCircle,
                        stop.isCompleted
                          ? styles.stopIndexCircleDone
                          : isHigh
                          ? styles.stopIndexCircleHigh
                          : styles.stopIndexCircleNormal,
                      ]}
                    >
                      {stop.isCompleted ? (
                        <Ionicons name="checkmark" size={15} color="#FFFFFF" />
                      ) : (
                        <Text style={styles.stopIndexText}>
                          {stop.stopNumber}
                        </Text>
                      )}
                    </View>
                    <View style={styles.timelineLine} />
                  </View>

                  {/* Main Stop Content */}
                  <View style={styles.stopCardContent}>
                    <View style={styles.stopTopRow}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.stopNameRow}>
                          <Text
                            style={[
                              styles.stopPatientName,
                              stop.isCompleted && styles.stopTextMuted,
                            ]}
                            numberOfLines={1}
                          >
                            {stop.name}
                          </Text>
                          <Text style={styles.stopShortCode}>
                            {stop.shortCode}
                          </Text>
                        </View>
                        <Text style={styles.stopSubMeta}>
                          {stop.age} yrs • {stop.gender} • {stop.village}
                        </Text>
                      </View>

                      {stop.isCompleted ? (
                        <View style={styles.completedBadge}>
                          <Ionicons
                            name="checkmark-circle"
                            size={12}
                            color="#059669"
                          />
                          <Text style={styles.completedBadgeText}>Visited</Text>
                        </View>
                      ) : isHigh ? (
                        <View style={styles.highBadge}>
                          <Ionicons
                            name="alert-circle"
                            size={12}
                            color={colors.danger}
                          />
                          <Text style={styles.highBadgeText}>Urgent</Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Address & Live Distance */}
                    <View style={styles.stopAddressWrap}>
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color={colors.inkSoft}
                      />
                      <Text style={styles.stopAddressText} numberOfLines={2}>
                        {stop.address}
                      </Text>
                    </View>

                    {/* Services Chips */}
                    <View style={styles.serviceChipsRow}>
                      {stop.requestedServices.map((srv, idx) => (
                        <View key={idx} style={styles.serviceChip}>
                          <Text style={styles.serviceChipText}>{srv}</Text>
                        </View>
                      ))}
                    </View>

                    {/* Distance & GPS verification tag */}
                    <View style={styles.stopFooterRow}>
                      <View style={styles.distanceTag}>
                        <Ionicons
                          name={inDoorstepRange ? "checkmark-circle" : "walk"}
                          size={13}
                          color={inDoorstepRange ? "#059669" : colors.inkSoft}
                        />
                        <Text
                          style={[
                            styles.distanceTagText,
                            inDoorstepRange && styles.distanceTagTextInRange,
                          ]}
                        >
                          {inDoorstepRange
                            ? "Verified in 100m Range"
                            : formatDistance(stop.distanceMeters)}
                        </Text>
                      </View>

                      {stop.latitude == null && (
                        <TouchableOpacity
                          style={styles.btnPinLocation}
                          activeOpacity={0.8}
                          disabled={updatingLocationId === stop.patientId}
                          onPress={() => handlePinLocation(stop)}
                        >
                          {updatingLocationId === stop.patientId ? (
                            <ActivityIndicator
                              size="small"
                              color={colors.primary}
                            />
                          ) : (
                            <>
                              <Ionicons
                                name="pin-outline"
                                size={12}
                                color={colors.primary}
                              />
                              <Text style={styles.btnPinLocationText}>
                                Pin GPS
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>

                    {/* Stop Action Buttons */}
                    {!stop.isCompleted && (
                      <View style={styles.stopActionButtons}>
                        <TouchableOpacity
                          style={styles.btnMiniNav}
                          activeOpacity={0.85}
                          onPress={() => launchTurnByTurn(stop)}
                        >
                          <Ionicons
                            name="navigate-outline"
                            size={14}
                            color={colors.primary}
                          />
                          <Text style={styles.btnMiniNavText}>Navigate</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.btnMiniVisit}
                          activeOpacity={0.85}
                          onPress={() => handleStartVisit(stop)}
                        >
                          <Ionicons name="play" size={13} color="#FFFFFF" />
                          <Text style={styles.btnMiniVisitText}>
                            Start Visit
                          </Text>
                        </TouchableOpacity>

                        {stop.phone ? (
                          <TouchableOpacity
                            style={styles.btnMiniCall}
                            activeOpacity={0.8}
                            onPress={() => handleCall(stop.phone)}
                          >
                            <Ionicons
                              name="call-outline"
                              size={14}
                              color={colors.inkSoft}
                            />
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* NHM Protocol Audit Banner */}
        <View style={styles.auditNoticeCard}>
          <View style={styles.auditNoticeIcon}>
            <Ionicons name="shield-checkmark" size={18} color="#0D9488" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.auditNoticeTitle}>
              National Health Mission • GPS Proof System
            </Text>
            <Text style={styles.auditNoticeText}>
              Household check-ins recorded within 100 meters of registered coordinates are automatically approved for direct bank incentive disbursement.
            </Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    ...shadow.floating,
  },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  navTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },
  navSubtitle: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 11,
    marginTop: 2,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  gpsBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(0,0,0,0.22)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    marginTop: 14,
  },
  gpsStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    flex: 1,
  },
  gpsDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  gpsDotActive: {
    backgroundColor: "#10B981",
  },
  gpsDotWarning: {
    backgroundColor: "#F59E0B",
  },
  gpsText: {
    color: "#F0FDFA",
    fontSize: 11,
    fontWeight: "700",
  },
  coordsText: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  statsPillRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  statPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    gap: 5,
  },
  statPillAlert: {
    backgroundColor: "rgba(239, 68, 68, 0.28)",
  },
  statPillText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  scrollContent: {
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  targetCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.primary,
    ...shadow.floating,
  },
  targetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 10,
    marginBottom: 12,
  },
  targetHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  targetBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  targetBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  targetStopIndex: {
    fontSize: 12.5,
    fontWeight: "800",
    color: colors.inkSoft,
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  distanceBadgeText: {
    color: colors.primaryDark,
    fontSize: 11.5,
    fontWeight: "800",
  },
  inRangeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  inRangeText: {
    color: "#065F46",
    fontSize: 10,
    fontWeight: "900",
  },
  targetBody: {
    flexDirection: "row",
    alignItems: "center",
  },
  targetAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  targetAvatarText: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.primaryDark,
  },
  targetDetails: {
    flex: 1,
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  targetName: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.ink,
    flexShrink: 1,
  },
  targetShortCode: {
    fontSize: 11,
    color: colors.inkFaint,
    fontWeight: "700",
  },
  targetMeta: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  targetAddress: {
    fontSize: 11.5,
    color: colors.inkSoft,
    flex: 1,
  },
  targetActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  btnNavigate: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0284C7", // Sky blue for navigation
    paddingVertical: 10,
    borderRadius: radius.md,
    gap: 6,
    ...shadow.card,
  },
  btnNavigateText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  btnStartVisit: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    paddingVertical: 10,
    borderRadius: radius.md,
    gap: 6,
    ...shadow.card,
  },
  btnStartVisitText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  btnCallCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterRow: {
    flexDirection: "row",
    gap: 7,
    marginBottom: spacing.md,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: colors.inkSoft,
  },
  filterTextActive: {
    color: "#FFFFFF",
  },
  timelineSection: {
    marginTop: 4,
  },
  sectionHeader: {
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.ink,
  },
  sectionSubtitle: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 2,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 12,
    color: colors.inkSoft,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radius.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginVertical: 10,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: colors.ink,
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: colors.inkSoft,
    textAlign: "center",
    marginTop: 4,
  },
  stopCard: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  stopCardDone: {
    opacity: 0.65,
    backgroundColor: "#F8FAFC",
  },
  stopCardHigh: {
    borderLeftWidth: 4,
    borderLeftColor: colors.danger,
  },
  stopTimelineCol: {
    alignItems: "center",
    marginRight: 10,
  },
  stopIndexCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stopIndexCircleNormal: {
    backgroundColor: colors.primarySoft,
  },
  stopIndexCircleHigh: {
    backgroundColor: colors.dangerSoft,
  },
  stopIndexCircleDone: {
    backgroundColor: "#10B981",
  },
  stopIndexText: {
    fontSize: 12,
    fontWeight: "900",
    color: colors.ink,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: colors.border,
    marginTop: 4,
  },
  stopCardContent: {
    flex: 1,
  },
  stopTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  stopNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stopPatientName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.ink,
  },
  stopTextMuted: {
    textDecorationLine: "line-through",
    color: colors.inkFaint,
  },
  stopShortCode: {
    fontSize: 10.5,
    color: colors.inkFaint,
    fontWeight: "700",
  },
  stopSubMeta: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
  },
  completedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  completedBadgeText: {
    color: "#059669",
    fontSize: 9.5,
    fontWeight: "800",
  },
  highBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  highBadgeText: {
    color: colors.danger,
    fontSize: 9.5,
    fontWeight: "800",
  },
  stopAddressWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 6,
  },
  stopAddressText: {
    fontSize: 11,
    color: colors.inkSoft,
    flex: 1,
  },
  serviceChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 7,
  },
  serviceChip: {
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  serviceChipText: {
    fontSize: 10,
    color: colors.primaryDark,
    fontWeight: "700",
  },
  stopFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    paddingTop: 7,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  distanceTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  distanceTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkSoft,
  },
  distanceTagTextInRange: {
    color: "#059669",
    fontWeight: "800",
  },
  btnPinLocation: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  btnPinLocationText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  stopActionButtons: {
    flexDirection: "row",
    gap: 7,
    marginTop: 10,
  },
  btnMiniNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surfaceTint,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  btnMiniNavText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  btnMiniVisit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  btnMiniVisitText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  btnMiniCall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  auditNoticeCard: {
    flexDirection: "row",
    backgroundColor: "#F0FDFA",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "#CCFBF1",
    padding: 12,
    gap: 10,
    marginTop: 14,
  },
  auditNoticeIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#CCFBF1",
    alignItems: "center",
    justifyContent: "center",
  },
  auditNoticeTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#0F766E",
  },
  auditNoticeText: {
    fontSize: 10.5,
    color: "#115E59",
    lineHeight: 15,
    marginTop: 2,
  },
});
