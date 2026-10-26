import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../constants/theme';
import {
  AppointmentRequest,
  getAssignedAppointments,
  getPatients,
  getAllVisits,
  Patient,
  Visit,
} from '../../database/database';
import { syncPendingData } from '../../database/sync';
import { testWorkerNotification } from '../../lib/notifications';

const HERO_GRADIENT = [colors.primaryDark, colors.primary] as const;

type WorkerProfile = {
  id: string;
  workerId: string;
  fullName: string;
  email: string;
  phone: string;
  serviceArea: string;
  status: string;
  role?: string;
};

type CaseItem = {
  id: string | number;
  name: string;
  shortCode?: string;
  status?: string;
  reason: string;
  location: string;
  priority: 'HIGH' | 'NORMAL';
  patientId?: number;
  appointmentId?: string;
  age?: string | number;
  gender?: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string;
};

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Determine time-of-day greeting with formatted date
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning ☀️';
    if (hour < 17) return 'Good afternoon 🌤️';
    return 'Good evening 🌙';
  };

  const getFormattedDate = () => {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  };

  // Load authenticated worker profile and local database stats
  const loadDashboardData = useCallback(async () => {
    try {
      // 1. Load authenticated worker from storage
      const rawWorker = await AsyncStorage.getItem('current_worker');
      let currentWorkerServiceArea = 'Assigned Ward';
      if (rawWorker) {
        const parsed: WorkerProfile = JSON.parse(rawWorker);
        setWorker(parsed);
        if (parsed.serviceArea) {
          currentWorkerServiceArea = parsed.serviceArea;
        }
      }

      // 2. Load assigned appointments first so server cases are cached into local SQLite
      const assignedAppointments = await getAssignedAppointments().catch(() => [] as AppointmentRequest[]);
      const localPatients = await getPatients().catch(() => [] as Patient[]);
      const localVisits = await getAllVisits().catch(() => [] as Visit[]);

      setPatients(localPatients);
      setVisits(localVisits);

      // Build cases display list with clean names, deduplication, and shortcodes
      const displayCases: CaseItem[] = [];
      const seenPatientMap = new Map<string, number>();

      if (assignedAppointments && assignedAppointments.length > 0) {
        for (const appt of assignedAppointments) {
          const matchedPatient = localPatients.find(
            (p) =>
              (p.supabaseId && String(p.supabaseId) === String(appt.patientId)) ||
              (appt.patient?.id && String(p.supabaseId) === String(appt.patient.id)) ||
              (appt.patient?.fullName &&
                p.fullName.trim().toLowerCase() === appt.patient.fullName.trim().toLowerCase())
          );

          // Clean human-friendly name (never raw CUID hashes)
          let resolvedName = matchedPatient?.fullName || appt.patient?.fullName;
          if (!resolvedName || resolvedName.includes('cmtr') || resolvedName.startsWith('#')) {
            resolvedName = 'Household Checkup';
          }

          const caseId = String(appt.id || appt.patientId || '');
          const shortCode = caseId.length > 4 ? '#' + caseId.slice(-4).toUpperCase() : (caseId ? '#' + caseId : '');
          const patAge = matchedPatient?.age || appt.patient?.age || '32';
          const patGender = matchedPatient?.gender || appt.patient?.gender || 'Male';
          const patLat = matchedPatient?.latitude ?? appt.patient?.latitude ?? appt.householdLatitude ?? null;
          const patLng = matchedPatient?.longitude ?? appt.patient?.longitude ?? appt.householdLongitude ?? null;

          const item: CaseItem = {
            id: appt.id,
            name: resolvedName,
            shortCode,
            status: appt.status,
            reason: (appt.requestedServices && appt.requestedServices.length > 0)
              ? appt.requestedServices.join(', ')
              : 'General Vitals Screening',
            location: appt.householdAddress || appt.serviceArea || currentWorkerServiceArea,
            priority:
              String(appt.priority || '').toUpperCase() === 'HIGH' ||
              matchedPatient?.highRisk === 1 ||
              appt.patient?.highRisk === 1
                ? 'HIGH'
                : 'NORMAL',
            patientId: matchedPatient ? matchedPatient.id : (appt.patient?.localDbId || undefined),
            appointmentId: String(appt.id),
            age: patAge,
            gender: patGender,
            latitude: patLat,
            longitude: patLng,
            phone: matchedPatient?.phone || appt.patient?.phone || undefined,
          };

          const dedupeKey = resolvedName.trim().toLowerCase();
          if (seenPatientMap.has(dedupeKey)) {
            const existingIdx = seenPatientMap.get(dedupeKey)!;
            // Prefer completed status so completed cases are accurately reflected
            if (appt.status === 'COMPLETED' && displayCases[existingIdx].status !== 'COMPLETED') {
              displayCases[existingIdx] = item;
            }
          } else {
            seenPatientMap.set(dedupeKey, displayCases.length);
            displayCases.push(item);
          }
        }
      } else if (localPatients && localPatients.length > 0) {
        for (const p of localPatients.slice(0, 5)) {
          displayCases.push({
            id: p.id,
            name: p.fullName || 'Registered Patient',
            shortCode: '#' + String(p.id).padStart(3, '0'),
            reason: p.highRisk === 1
              ? 'High-Risk Maternal Checkup'
              : p.pregnant === 1
              ? 'Maternal Care Visit'
              : 'Routine Health Screening',
            location: p.village || p.address || currentWorkerServiceArea,
            priority: p.highRisk === 1 ? 'HIGH' : 'NORMAL',
            patientId: p.id,
            age: p.age || '32',
            gender: p.gender || 'Male',
            latitude: p.latitude ?? null,
            longitude: p.longitude ?? null,
            phone: p.phone || undefined,
          });
        }
      }

      setCases(displayCases);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadDashboardData();
    } finally {
      setRefreshing(false);
    }
  };

  // Manual cloud sync
  const handleManualSync = async () => {
    setSyncing(true);
    try {
      const result = await syncPendingData();
      if (result.patients > 0 || result.visits > 0) {
        Alert.alert(
          'Sync Complete',
          `Successfully synchronized ${result.patients} patients and ${result.visits} field visits.`
        );
      } else {
        Alert.alert('All Up to Date', 'All records are currently synchronized with the central server.');
      }
      await loadDashboardData();
    } catch {
      Alert.alert('Sync Paused', 'Unable to reach server right now. Records are saved and will sync automatically once connected.');
    } finally {
      setSyncing(false);
    }
  };

  // Worker Logout — close Modal first (Android Alert inside Modal often never fires)
  const performLogout = async () => {
    try {
      await AsyncStorage.multiRemove(['current_worker', 'worker_token']);
    } catch (err) {
      console.warn('Logout storage clear failed:', err);
    }
    setWorker(null);
    setShowProfileModal(false);
    router.replace('/login');
  };

  const handleLogout = () => {
    const name = worker?.fullName || 'SwasthSetu';
    setShowProfileModal(false);
    setTimeout(() => {
      Alert.alert('Sign Out', `Are you sure you want to sign out from ${name}?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: () => {
            void performLogout();
          },
        },
      ]);
    }, 350);
  };

  const handleTestNotification = async () => {
    const ok = await testWorkerNotification();
    if (ok) {
      Alert.alert(
        'Worker Alert Dispatched',
        'High-priority push alert will ring with sound & vibration on your phone in 2 seconds!'
      );
    } else {
      Alert.alert('Permission Required', 'Please enable notifications in phone settings.');
    }
  };

  // Computed metrics
  const assignedTotal = cases.length || patients.length || 0;
  const criticalTotal = cases.filter((c) => c.priority === 'HIGH').length;
  const completedTotal = visits.length;
  const followUpsTotal = Math.max(0, assignedTotal - completedTotal);
  const progressRatio = assignedTotal > 0 ? Math.min(1, completedTotal / assignedTotal) : 0;
  const progressPercent = Math.round(progressRatio * 100);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Header with Profile and Stats */}
      <LinearGradient
        colors={HERO_GRADIENT}
        style={[styles.hero, { paddingTop: Math.max(insets.top + 12, 48) }]}
      >
        <View style={styles.heroCircleOne} />
        <View style={styles.heroCircleTwo} />

        {/* Top bar: Greeting, Worker info, Profile button */}
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <View style={styles.greetingRow}>
              <Text style={styles.greeting}>{getGreeting()}</Text>
              <Text style={styles.dateDot}>·</Text>
              <Text style={styles.dateText}>{getFormattedDate()}</Text>
            </View>

            <Text style={styles.workerName} numberOfLines={1}>
              {worker?.fullName || 'Harsh Shirke'}
            </Text>

            <View style={styles.workerBadgeRow}>
              <View style={styles.idBadge}>
                <Ionicons name="shield-checkmark" size={11} color="#5EEAD4" />
                <Text style={styles.idBadgeText}>
                  {worker?.workerId ? `ID: ${worker.workerId}` : 'ID: SS-W-4934'}
                </Text>
              </View>

              <View style={styles.wardBadge}>
                <Ionicons name="location" size={11} color="#A5F3FC" />
                <Text style={styles.wardBadgeText} numberOfLines={1}>
                  {worker?.serviceArea || 'Virar'}
                </Text>
              </View>
            </View>
          </View>

          {/* Clean Profile Button */}
          <TouchableOpacity
            style={styles.profileAvatarBtn}
            onPress={() => setShowProfileModal(true)}
            activeOpacity={0.85}
          >
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarInitials}>
                {worker?.fullName ? worker.fullName.charAt(0).toUpperCase() : 'H'}
              </Text>
            </View>
            <View style={styles.settingsMiniBadge}>
              <Ionicons name="settings-sharp" size={10} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Visits Progress */}
        <View style={styles.progressWrap}>
          <View style={styles.progressHeaderRow}>
            <Text style={styles.progressLabel}>
              {completedTotal} of {assignedTotal || '—'} household visits recorded
            </Text>
            <Text style={styles.progressPercentText}>{progressPercent}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.max(6, progressRatio * 100)}%` }]} />
          </View>
        </View>

        {/* Integrated Glassmorphism Metrics Bar */}
        <View style={styles.glassStatsCard}>
          <TouchableOpacity
            style={styles.statCol}
            onPress={() => router.push('/(tabs)/cases')}
            activeOpacity={0.75}
          >
            <Text style={styles.statValue}>{assignedTotal}</Text>
            <Text style={styles.statLabel}>Assigned</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statCol}
            onPress={() => router.push({ pathname: '/(tabs)/cases', params: { filter: 'High Priority' } })}
            activeOpacity={0.75}
          >
            <Text style={[styles.statValue, { color: criticalTotal > 0 ? '#FCA5A5' : '#FFFFFF' }]}>
              {criticalTotal}
            </Text>
            <Text style={styles.statLabel}>Critical</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statCol}
            onPress={() => router.push('/(tabs)/cases')}
            activeOpacity={0.75}
          >
            <Text style={[styles.statValue, { color: '#A5F3FC' }]}>{followUpsTotal}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statCol}
            onPress={() => router.push('/(tabs)/earnings')}
            activeOpacity={0.75}
          >
            <Text style={[styles.statValue, { color: '#6EE7B7' }]}>{completedTotal}</Text>
            <Text style={styles.statLabel}>Visits Done</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Quick Actions Row */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.85}
          onPress={() => router.push('/route-navigation')}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="map" size={20} color={colors.primary} />
          </View>
          <Text style={styles.actionTitle}>{"Today's Route"}</Text>
          <Text style={styles.actionSubtitle}>{cases.length} {cases.length === 1 ? 'Stop' : 'Stops'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.85}
          onPress={() => router.push({ pathname: '/(tabs)/cases', params: { filter: 'High Priority' } })}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: criticalTotal > 0 ? '#FEE2E2' : '#FEF3C7' }]}>
            <Ionicons
              name={criticalTotal > 0 ? 'alert-circle' : 'shield-checkmark'}
              size={20}
              color={criticalTotal > 0 ? colors.danger : colors.accent}
            />
          </View>
          <Text style={styles.actionTitle}>Critical Cases</Text>
          <Text style={styles.actionSubtitle}>{criticalTotal > 0 ? `${criticalTotal} Urgent` : 'All Stable'}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          activeOpacity={0.85}
          onPress={() => router.push('/add-patient')}
        >
          <View style={[styles.actionIconWrap, { backgroundColor: colors.greenSoft }]}>
            <Ionicons name="person-add" size={20} color={colors.green} />
          </View>
          <Text style={styles.actionTitle}>Add Patient</Text>
          <Text style={styles.actionSubtitle}>New Family</Text>
        </TouchableOpacity>
      </View>

      {/* Modern Sync & Offline Readiness Card */}
      <View style={styles.syncCard}>
        <View style={styles.syncLeft}>
          <View style={[styles.syncStatusDot, { backgroundColor: syncing ? colors.accent : '#10B981' }]} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.syncTitle}>
              {syncing ? 'Synchronizing with cloud...' : 'All Field Records Synced'}
            </Text>
            <Text style={styles.syncSubtitle}>
              {visits.length} recorded visits · {patients.length} households on device
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.btnSyncAction}
          onPress={handleManualSync}
          activeOpacity={0.8}
          disabled={syncing}
        >
          <Ionicons name="refresh" size={13} color={colors.primary} />
          <Text style={styles.btnSyncActionText}>{syncing ? '...' : 'Sync'}</Text>
        </TouchableOpacity>
      </View>

      {/* Today's Assigned Household Cases */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>{"Today's Cases"}</Text>
            <Text style={styles.sectionSubtitle}>Assigned household visits for your shift</Text>
          </View>
          <TouchableOpacity
            style={styles.viewAllBtn}
            onPress={() => router.push('/(tabs)/cases')}
            activeOpacity={0.7}
          >
            <Text style={styles.viewAllText}>View all ({cases.length})</Text>
            <Ionicons name="arrow-forward" size={13} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {cases.length > 0 ? (
          cases.map((c) => {
            const isHigh = c.priority === 'HIGH';
            return (
              <View key={c.id.toString()} style={[styles.caseCard, isHigh && styles.caseCardHigh]}>
                {/* Card Top Row */}
                <View style={styles.caseTopRow}>
                  <View style={[styles.caseAvatar, isHigh && styles.caseAvatarHigh]}>
                    <Text style={[styles.caseAvatarText, isHigh && styles.caseAvatarTextHigh]}>
                      {c.name.charAt(0).toUpperCase()}
                    </Text>
                    {isHigh && <View style={styles.avatarDot} />}
                  </View>

                  <View style={styles.caseInfoCol}>
                    <View style={styles.caseTitleRow}>
                      <Text style={styles.caseName} numberOfLines={1}>
                        {c.name}
                      </Text>
                      {c.shortCode ? (
                        <View style={styles.shortCodeBadge}>
                          <Text style={styles.shortCodeBadgeText}>{c.shortCode}</Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.caseMetaLine}>
                      <Ionicons name="medkit" size={11} color={colors.primary} />
                      <Text style={styles.caseReason} numberOfLines={1}>
                        {c.reason}
                      </Text>
                    </View>

                    <View style={styles.caseMetaLine}>
                      <Ionicons name="location-sharp" size={11} color={colors.inkFaint} />
                      <Text style={styles.caseLocation} numberOfLines={1}>
                        {c.location}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.priorityPill,
                      isHigh ? styles.priorityPillHigh : styles.priorityPillNormal,
                    ]}
                  >
                    <Ionicons
                      name={isHigh ? 'alert-circle' : 'shield-outline'}
                      size={11}
                      color={isHigh ? colors.danger : colors.primary}
                    />
                    <Text
                      style={[
                        styles.priorityPillText,
                        isHigh ? styles.priorityPillTextHigh : styles.priorityPillTextNormal,
                      ]}
                    >
                      {isHigh ? 'High' : 'Normal'}
                    </Text>
                  </View>
                </View>

                {/* Card Direct Action Buttons */}
                <View style={styles.caseActionRow}>
                  {c.status === 'COMPLETED' ? (
                    <View style={styles.btnCompletedStatus}>
                      <Ionicons name="checkmark-done-circle" size={15} color="#0D9488" />
                      <Text style={styles.btnCompletedStatusText}>Visit Completed ✓</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.btnStartVisit}
                      activeOpacity={0.85}
                      onPress={() => {
                        router.push({
                          pathname: '/visit-form',
                          params: {
                            id: c.patientId ? c.patientId.toString() : '',
                            name: c.name,
                            age: c.age ? String(c.age) : '32',
                            gender: c.gender || 'Male',
                            location: c.location,
                            shortCode: c.shortCode,
                            appointmentId: c.appointmentId || undefined,
                            lat: c.latitude != null ? String(c.latitude) : undefined,
                            lng: c.longitude != null ? String(c.longitude) : undefined,
                            phone: (c as any).phone || undefined,
                          },
                        });
                      }}
                    >
                      <Ionicons name="play" size={13} color="#FFFFFF" />
                      <Text style={styles.btnStartVisitText}>Start Visit</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={styles.btnDetails}
                    activeOpacity={0.8}
                    onPress={() => {
                      if (c.patientId) {
                        router.push({
                          pathname: '/patient-details',
                          params: {
                            id: c.patientId.toString(),
                            appointmentId: c.appointmentId || undefined,
                          },
                        });
                      } else if (c.appointmentId) {
                        router.push({
                          pathname: '/patient-details',
                          params: {
                            appointmentId: c.appointmentId,
                          },
                        });
                      } else {
                        router.push('/(tabs)/cases');
                      }
                    }}
                  >
                    <Ionicons name="eye-outline" size={14} color={colors.primary} />
                    <Text style={styles.btnDetailsText}>Details</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="checkmark-done" size={30} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>All Caught Up!</Text>
            <Text style={styles.emptySubtitle}>
              No pending cases in {worker?.serviceArea || 'your ward'}. Register a new household or record a spontaneous visit.
            </Text>
            <TouchableOpacity
              style={styles.btnAddPatientEmpty}
              onPress={() => router.push('/add-patient')}
              activeOpacity={0.85}
            >
              <Ionicons name="person-add" size={15} color="#FFFFFF" />
              <Text style={styles.btnAddPatientEmptyText}>Register New Patient / Household</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Incentive Earnings Progress Card */}
      <TouchableOpacity
        style={styles.earningsBanner}
        activeOpacity={0.85}
        onPress={() => router.push('/(tabs)/earnings')}
      >
        <LinearGradient
          colors={[colors.primaryDark, colors.primary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.earningsGradient}
        >
          <View style={styles.earningsIconWrap}>
            <Ionicons name="receipt-outline" size={20} color="#5EEAD4" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.earningsEyebrow}>NATIONAL HEALTH MISSION (NHM)</Text>
            <Text style={styles.earningsTitle}>ASHA Activity & Incentive Ledger</Text>
            <Text style={styles.earningsSub}>Verified field visits, DBT claims & task guidelines</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#CCFBF1" />
        </LinearGradient>
      </TouchableOpacity>

      {/* Medical Emergency Hotline Quick Bar */}
      <View style={styles.emergencyCard}>
        <View style={styles.emergencyIconWrap}>
          <Ionicons name="call" size={17} color={colors.danger} />
        </View>
        <View style={{ flex: 1, marginLeft: 11 }}>
          <Text style={styles.emergencyTitle}>Medical Emergency: Dial 108</Text>
          <Text style={styles.emergencySubtitle}>Direct toll-free ambulance & maternal dispatch</Text>
        </View>
        <TouchableOpacity
          style={styles.emergencyCallBtn}
          activeOpacity={0.85}
          onPress={() => Linking.openURL('tel:108')}
        >
          <Text style={styles.emergencyCallBtnText}>Call 108</Text>
        </TouchableOpacity>
      </View>

      {/* Profile & Account Modal */}
      <Modal
        visible={showProfileModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.profileCard, { maxHeight: windowHeight * 0.85 }]}>
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 4 }}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.profileHeader}>
                <View style={styles.modalAvatar}>
                  <Text style={styles.modalAvatarText}>
                    {worker?.fullName ? worker.fullName.charAt(0).toUpperCase() : 'H'}
                  </Text>
                </View>
                <Text style={styles.profileName}>{worker?.fullName || 'Harsh Shirke'}</Text>
                <Text style={styles.profileRole}>
                  {worker?.role || 'ASHA / ANM Community Health Worker'}
                </Text>
              </View>

              <View style={styles.profileDetailsBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Official Worker ID</Text>
                  <Text style={styles.detailValueBold}>{worker?.workerId || 'SS-W-4934'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Assigned Ward</Text>
                  <Text style={styles.detailValue}>{worker?.serviceArea || 'Virar'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Contact Phone</Text>
                  <Text style={styles.detailValue}>{worker?.phone || '+91 98765 43210'}</Text>
                </View>
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailLabel}>Verification Status</Text>
                  <View style={styles.statusVerifiedRow}>
                    <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                    <Text style={styles.statusVerifiedText}>Active & Certified</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.btnTestNotif}
                activeOpacity={0.85}
                onPress={handleTestNotification}
              >
                <Ionicons name="notifications-outline" size={16} color="#0D9488" />
                <Text style={styles.btnTestNotifText}>Test Push Alerts</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnSyncNow}
                activeOpacity={0.85}
                onPress={() => {
                  setShowProfileModal(false);
                  handleManualSync();
                }}
              >
                <Ionicons name="sync" size={16} color="#FFFFFF" />
                <Text style={styles.btnSyncNowText}>Sync Cloud Records</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnLogout}
                activeOpacity={0.85}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={handleLogout}
              >
                <Ionicons name="log-out-outline" size={16} color="#EF4444" />
                <Text style={styles.btnLogoutText}>Sign Out Account</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.btnClose}
                activeOpacity={0.85}
                onPress={() => setShowProfileModal(false)}
              >
                <Text style={styles.btnCloseText}>Close</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  /* Hero Banner */
  hero: {
    paddingBottom: 24,
    paddingHorizontal: spacing.lg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
  },
  heroCircleOne: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.05)',
    top: -80,
    right: -40,
  },
  heroCircleTwo: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.04)',
    bottom: -60,
    left: -30,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greeting: {
    color: '#99F6E4',
    fontSize: 13,
    fontWeight: '700',
  },
  dateDot: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 13,
    fontWeight: '700',
  },
  dateText: {
    color: '#CCFBF1',
    fontSize: 12,
    fontWeight: '600',
  },
  workerName: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '800',
    marginTop: 3,
    letterSpacing: -0.4,
  },
  workerBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  idBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  idBadgeText: {
    color: '#5EEAD4',
    fontSize: 11,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  wardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  wardBadgeText: {
    color: '#E0F2FE',
    fontSize: 11,
    fontWeight: '600',
  },

  /* Profile Avatar */
  profileAvatarBtn: {
    position: 'relative',
    padding: 2,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  settingsMiniBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: colors.primaryDark,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Progress Track */
  progressWrap: {
    marginTop: 16,
  },
  progressHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    color: '#CCFBF1',
    fontSize: 11.5,
    fontWeight: '600',
  },
  progressPercentText: {
    color: '#5EEAD4',
    fontSize: 11.5,
    fontWeight: '800',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#5EEAD4',
  },

  /* Glassmorphic Stats Row */
  glassStatsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statLabel: {
    color: '#99F6E4',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },

  /* Quick Actions */
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginTop: -18,
    gap: 10,
  },
  actionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  actionIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'center',
  },
  actionSubtitle: {
    fontSize: 10.5,
    fontWeight: '600',
    color: colors.inkSoft,
    marginTop: 2,
    textAlign: 'center',
  },

  /* Sync Bar */
  syncCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.lg,
    marginTop: 14,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  syncLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  syncStatusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  syncTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.ink,
  },
  syncSubtitle: {
    fontSize: 10.5,
    color: colors.inkFaint,
    marginTop: 1,
  },
  btnSyncAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  btnSyncActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },

  /* Today's Cases Section */
  section: {
    paddingHorizontal: spacing.lg,
    marginTop: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 1,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primary,
  },

  /* Case Card */
  caseCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    ...shadow.card,
  },
  caseCardHigh: {
    borderLeftColor: colors.danger,
  },
  caseTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  caseAvatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  caseAvatarHigh: {
    backgroundColor: colors.dangerSoft,
  },
  caseAvatarText: {
    color: colors.primaryDark,
    fontSize: 16,
    fontWeight: '800',
  },
  caseAvatarTextHigh: {
    color: colors.danger,
  },
  avatarDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  caseInfoCol: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  caseTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  caseName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.ink,
  },
  shortCodeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  shortCodeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.inkSoft,
    fontFamily: 'monospace',
  },
  caseMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  caseReason: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.inkSoft,
    flex: 1,
  },
  caseLocation: {
    fontSize: 11,
    color: colors.inkFaint,
    flex: 1,
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  priorityPillNormal: {
    backgroundColor: colors.surfaceTint,
  },
  priorityPillHigh: {
    backgroundColor: colors.dangerSoft,
  },
  priorityPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  priorityPillTextNormal: {
    color: colors.primary,
  },
  priorityPillTextHigh: {
    color: colors.danger,
  },

  /* Card Action Row */
  caseActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  btnStartVisit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 9,
    borderRadius: 10,
  },
  btnStartVisitText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  btnCompletedStatus: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#CCFBF1',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  btnCompletedStatusText: {
    color: '#0F766E',
    fontSize: 12.5,
    fontWeight: '800',
  },
  btnDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  btnDetailsText: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '700',
  },

  /* Empty State */
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  emptyIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  emptySubtitle: {
    fontSize: 12,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 16,
  },
  btnAddPatientEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnAddPatientEmptyText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  /* Potential Earnings Banner */
  earningsBanner: {
    marginHorizontal: spacing.lg,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
    ...shadow.card,
  },
  earningsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  earningsIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  earningsEyebrow: {
    color: '#5EEAD4',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  earningsTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
    marginTop: 1,
  },
  earningsSub: {
    color: '#CCFBF1',
    fontSize: 10.5,
    marginTop: 1,
  },

  /* Emergency Helpline Bar */
  emergencyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.lg,
    marginTop: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    ...shadow.card,
  },
  emergencyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergencyTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink,
  },
  emergencySubtitle: {
    fontSize: 10,
    color: colors.inkFaint,
    marginTop: 1,
  },
  emergencyCallBtn: {
    backgroundColor: colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  emergencyCallBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  profileCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 24,
    ...shadow.floating,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    ...shadow.card,
  },
  modalAvatarText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
  },
  profileRole: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
    fontWeight: '600',
    textAlign: 'center',
  },
  profileDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.inkSoft,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12.5,
    color: colors.ink,
    fontWeight: '600',
  },
  detailValueBold: {
    fontSize: 12.5,
    color: colors.primaryDark,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  statusVerifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusVerifiedText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '800',
  },
  btnTestNotif: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#CCFBF1',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  btnTestNotifText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  btnSyncNow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  btnSyncNowText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  btnLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 10,
  },
  btnLogoutText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  btnClose: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  btnCloseText: {
    color: colors.inkSoft,
    fontSize: 13,
    fontWeight: '600',
  },
});