import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../constants/theme';
import {
  AppointmentItem,
  cancelAppointmentRequest,
  FamilyMember,
  fetchFamilyMembers,
  fetchUserAppointments,
  getStoredUser,
  UserProfile,
} from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { translateGender, translateLocation, translateRelationshipBadge, translateService, useLanguage } from '../../lib/i18n';

function formatLocation(loc?: string | null): string {
  if (!loc || !loc.trim()) return 'Registered Ward';
  const clean = loc.trim();
  if (clean.toLowerCase() === 'irar') return 'Virar';
  return clean
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const { language, setLanguage, t, tName } = useLanguage();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profileModalVisible, setProfileModalVisible] = useState(false);
  const [confirmLogoutVisible, setConfirmLogoutVisible] = useState(false);
  const [emergencyModalVisible, setEmergencyModalVisible] = useState(false);
  const [selectedEmergencyNumber, setSelectedEmergencyNumber] = useState('108');

  const loadData = useCallback(async () => {
    try {
      const stored = await getStoredUser();
      if (!stored) {
        router.replace('/login');
        return;
      }
      setUser(stored);

      const [members, appts] = await Promise.all([
        fetchFamilyMembers(stored.id),
        fetchUserAppointments(stored.id),
      ]);

      setFamilyMembers(members);
      setAppointments(appts);
    } catch (err) {
      console.warn('Dashboard load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();

      const onBackPress = () => {
        // Prevent popping back to registration/login screens
        BackHandler.exitApp();
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleLogout = () => {
    setConfirmLogoutVisible(true);
  };

  const closeProfileModal = () => {
    setConfirmLogoutVisible(false);
    setProfileModalVisible(false);
  };

  const executeLogout = () => {
    setConfirmLogoutVisible(false);
    setProfileModalVisible(false);
    router.replace('/');
    logout().catch(() => {});
  };

  const handleEmergencyCall = (num: string = '108') => {
    setSelectedEmergencyNumber(num);
    setEmergencyModalVisible(true);
  };

  const handleCancelAppointment = (appointmentId: string) => {
    if (!user) return;
    Alert.alert(
      t.cancelConfirmTitle,
      t.cancelConfirmMsg,
      [
        { text: t.confirmNo, style: 'cancel' },
        {
          text: t.confirmYes,
          style: 'destructive',
          onPress: async () => {
            const res = await cancelAppointmentRequest(appointmentId, user.id);
            if (res.success) {
              Alert.alert('Success', t.requestCancelled);
              loadData();
            } else {
              Alert.alert('Error', res.error || 'Failed to cancel appointment.');
            }
          },
        },
      ]
    );
  };

  const activeAppointment = appointments.find(
    (a) => a.status === 'ASSIGNED' || a.status === 'REQUESTED' || a.status === 'WORKER_CONFIRMED'
  );

  const pregnantMembers = familyMembers.filter((m) => m.pregnant);
  const childrenMembers = familyMembers.filter((m) => Number(m.age) <= 5);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const userInitials = getInitials(user?.fullName);
  const formattedLocation = formatLocation(user?.village || user?.serviceArea);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top Hero Card with Rich Gradient & Ambient Glow */}
      <LinearGradient
        colors={['#022C22', '#064E3B', '#0F766E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.hero, { paddingTop: Math.max(insets.top + 8, Platform.OS === 'ios' ? 52 : 44) }]}
      >
        {/* Citizen Profile Row */}
        <View style={styles.topRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 }}>
            {/* Profile Avatar Button */}
            <TouchableOpacity
              style={styles.profileAvatarButton}
              activeOpacity={0.85}
              onPress={() => {
                setConfirmLogoutVisible(false);
                setProfileModalVisible(true);
              }}
            >
              <LinearGradient
                colors={['#14B8A6', '#0F766E']}
                style={styles.profileAvatarGradient}
              >
                <Text style={styles.profileAvatarText}>{userInitials}</Text>
              </LinearGradient>
              <View style={styles.onlineBadgeDot} />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={styles.greetingText}>{t.namaste} 🙏</Text>
              <View style={styles.nameRow}>
                <Text style={styles.householdName} numberOfLines={1}>
                  {tName(user?.fullName || 'Household')}
                </Text>
                <Ionicons name="checkmark-circle" size={17} color="#5EEAD4" />
              </View>

              <View style={styles.locationChip}>
                <Ionicons name="location-sharp" size={12} color="#99F6E4" />
                <Text style={styles.locationChipText} numberOfLines={1}>
                  {translateLocation(formattedLocation, language)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.topActionsRow}>
            {/* Language Switcher Pill */}
            <TouchableOpacity
              style={styles.langPill}
              activeOpacity={0.8}
              onPress={() => setLanguage(language === 'en' ? 'hi' : language === 'hi' ? 'mr' : 'en')}
            >
              <Ionicons name="globe-outline" size={14} color="#5EEAD4" />
              <Text style={styles.langPillText}>
                {language === 'en' ? 'EN' : language === 'hi' ? 'हिन्दी' : 'मराठी'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Floating Glassmorphic Stats Strip */}
        <View style={styles.statsStrip}>
          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => router.push('/(tabs)/family')}
          >
            <View style={styles.statIconValRow}>
              <Ionicons name="people" size={15} color="#5EEAD4" />
              <Text style={styles.statNumber}>{familyMembers.length}</Text>
            </View>
            <Text style={styles.statLabel}>{t.statFamilyMembers}</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => router.push('/(tabs)/appointments')}
          >
            <View style={styles.statIconValRow}>
              <Ionicons name="calendar" size={15} color="#5EEAD4" />
              <Text style={styles.statNumber}>{appointments.length}</Text>
            </View>
            <Text style={styles.statLabel}>{t.statDoorstepVisits}</Text>
          </TouchableOpacity>

          <View style={styles.statDivider} />

          <TouchableOpacity
            style={styles.statBox}
            activeOpacity={0.8}
            onPress={() => router.push('/(tabs)/family')}
          >
            <View style={styles.statIconValRow}>
              <Ionicons name="heart" size={15} color="#FDE047" />
              <Text style={[styles.statNumber, { color: '#FDE047' }]}>
                {pregnantMembers.length}
              </Text>
            </View>
            <Text style={styles.statLabel}>{t.statMaternalCare}</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Main Content Area */}
      <View style={styles.body}>
        {/* 24/7 Rapid Emergency Response Helpline */}
        <TouchableOpacity
          style={styles.emergencyStrip}
          activeOpacity={0.9}
          onPress={() => handleEmergencyCall('108')}
        >
          <View style={styles.emergencyIconRing}>
            <Ionicons name="call" size={16} color="#DC2626" />
          </View>
          <View style={{ flex: 1, paddingRight: 6 }}>
            <Text style={styles.emergencyTitle} numberOfLines={1}>
              {t.emergencyTitle}
            </Text>
            <Text style={styles.emergencyDesc} numberOfLines={1}>
              {t.emergencySub}
            </Text>
          </View>
          <View style={styles.emergencyCallBtn}>
            <Ionicons name="call" size={11} color="#DC2626" />
            <Text style={styles.emergencyCallBtnText}>{t.call108}</Text>
            <Ionicons name="chevron-forward" size={12} color="#DC2626" />
          </View>
        </TouchableOpacity>

        {/* Active Worker Assignment Alert Banner */}
        {activeAppointment ? (
          <View style={styles.activeCard}>
            <View style={styles.activeCardHeader}>
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.statusBadge,
                    activeAppointment.status === 'ASSIGNED'
                      ? { backgroundColor: colors.greenSoft }
                      : { backgroundColor: colors.accentSoft },
                  ]}
                >
                  <Ionicons
                    name={activeAppointment.status === 'ASSIGNED' ? 'shield-checkmark' : 'time'}
                    size={13}
                    color={activeAppointment.status === 'ASSIGNED' ? colors.green : colors.accent}
                  />
                  <Text
                    style={[
                      styles.statusBadgeText,
                      activeAppointment.status === 'ASSIGNED'
                        ? { color: colors.green }
                        : { color: colors.accent },
                    ]}
                  >
                    {activeAppointment.status === 'ASSIGNED'
                      ? t.healthWorkerAssigned
                      : t.requestUnderAllocation}
                  </Text>
                </View>
                <Text style={styles.priorityBadge}>{activeAppointment.priority}</Text>
              </View>

              <Text style={styles.activeCardTitle}>
                {tName(activeAppointment.familyMemberName)} · {activeAppointment.requestedServices.map((s) => translateService(s, language)).join(', ')}
              </Text>
            </View>

            {/* Assigned Worker Security Snapshot if assigned */}
            {activeAppointment.assignedWorker ? (
              <View style={styles.workerSecuritySnippet}>
                <View style={styles.workerAvatarCircle}>
                  <Text style={styles.workerAvatarText}>
                    {activeAppointment.assignedWorker.fullName.charAt(0)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={styles.workerName}>{tName(activeAppointment.assignedWorker.fullName)}</Text>
                    <Ionicons name="checkmark-circle" size={15} color={colors.primary} />
                  </View>
                  <Text style={styles.workerIdTag}>
                    ID: {activeAppointment.assignedWorker.workerId} · {activeAppointment.assignedWorker.designation}
                  </Text>
                  <Text style={styles.visitTimeWindow}>
                    ⏰ {t.timeWindow}: {activeAppointment.preferredTimeSlot || '10:00 AM – 01:00 PM'}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.waitingText}>
                {t.matchingWorker}
              </Text>
            )}

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              <TouchableOpacity
                style={[styles.viewVisitBtn, { flex: 1 }]}
                onPress={() => router.push('/(tabs)/appointments')}
              >
                <Ionicons name="id-card-outline" size={15} color="#FFFFFF" />
                <Text style={styles.viewVisitBtnText}>{t.viewWorkerBadge}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelVisitPill}
                onPress={() => handleCancelAppointment(activeAppointment.id)}
              >
                <Ionicons name="close-circle-outline" size={15} color="#DC2626" />
                <Text style={styles.cancelVisitPillText}>{t.cancelRequest}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Featured AI Triage & Maternal Risk Checker Banner */}
        <TouchableOpacity
          style={styles.aiTriageBanner}
          activeOpacity={0.88}
          onPress={() => router.push('/ai-triage' as any)}
        >
          <LinearGradient
            colors={['#022C22', '#064E3B', '#0F766E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.aiTriageGradient}
          >
            <View style={styles.aiTriageTopRow}>
              <View style={styles.aiTriageBadge}>
                <Ionicons name="pulse" size={13} color="#5EEAD4" />
                <Text style={styles.aiTriageBadgeText}>CLINICAL AI & ML</Text>
              </View>
              <View style={styles.aiTriageLivePill}>
                <View style={styles.aiTriagePulseDot} />
                <Text style={styles.aiTriageLiveText}>Cloud ML Live</Text>
              </View>
            </View>

            <Text style={styles.aiTriageTitle}>
              {language === 'mr'
                ? 'AI लक्षण व मातृ आरोग्य जोखीम तपासणी'
                : language === 'hi'
                ? 'AI लक्षण एवं मातृ स्वास्थ्य जोखिम कैलकुलेटर'
                : 'AI Symptom & Maternal Risk Checker'}
            </Text>
            <Text style={styles.aiTriageDesc}>
              {language === 'mr'
                ? '४१ आजार आणि गर्भधारणा जोखमीचे स्वयंचलित क्लिनिकल विश्लेषण'
                : language === 'hi'
                ? '41 बीमारियों और गर्भावस्था जोखिम का रीयल-टाइम क्लिनिकल विश्लेषण'
                : 'Instant clinical screening for 41 conditions & prenatal health'}
            </Text>

            {/* Capability Feature Pills */}
            <View style={styles.aiTriagePillsRow}>
              <View style={styles.aiTriageTagPill}>
                <Ionicons name="shield-checkmark" size={12} color="#5EEAD4" />
                <Text style={styles.aiTriageTagText}>
                  {language === 'mr' ? 'मातृ जोखीम' : language === 'hi' ? 'मातृ जोखिम' : 'Maternal Risk'}
                </Text>
              </View>
              <View style={styles.aiTriageTagPill}>
                <Ionicons name="medical" size={12} color="#5EEAD4" />
                <Text style={styles.aiTriageTagText}>
                  {language === 'mr' ? '४१ आजार' : language === 'hi' ? '41 रोग' : '41 Conditions'}
                </Text>
              </View>
            </View>

            {/* Bottom Action Footer */}
            <View style={styles.aiTriageFooter}>
              <View style={styles.aiTriageHint}>
                <Ionicons name="flash" size={12} color="#5EEAD4" />
                <Text style={styles.aiTriageHintText}>
                  {language === 'mr' ? 'त्वरित मोफत अहवाल' : language === 'hi' ? 'त्वरित फ्री रिपोर्ट' : 'Instant Screening'}
                </Text>
              </View>
              <View style={styles.aiTriageStartBtn}>
                <Text style={styles.aiTriageStartBtnText}>
                  {language === 'mr' ? 'तपासा' : language === 'hi' ? 'जांचें' : 'Start Check'}
                </Text>
                <Ionicons name="arrow-forward" size={13} color="#0F766E" />
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Section Header: Healthcare Quick Actions */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>{t.quickActions}</Text>
            <Text style={styles.sectionSub}>{t.quickActionsSub}</Text>
          </View>
        </View>

        {/* Quick Action Grid (2x2) */}
        <View style={styles.actionGrid}>
          {/* Row 1 */}
          <View style={styles.actionRow}>
            {/* 1. Book Doorstep Visit */}
            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.82}
              onPress={() => router.push('/book-service')}
            >
              <View style={styles.actionCardTop}>
                <LinearGradient
                  colors={['#0F766E', '#14B8A6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionIconBox}
                >
                  <Ionicons name="medkit" size={20} color="#FFFFFF" />
                </LinearGradient>
                <View style={[styles.actionTag, { backgroundColor: '#CCFBF1' }]}>
                  <Text style={[styles.actionTagText, { color: '#0F766E' }]}>ASHA</Text>
                </View>
              </View>
              <Text style={styles.actionTitle}>{t.bookDoorstepVisit}</Text>
              <Text style={styles.actionSub}>{t.bookVisitSub}</Text>
              <View style={styles.actionArrowRow}>
                <Text style={[styles.actionArrowText, { color: '#0F766E' }]}>{t.bookNow}</Text>
                <Ionicons name="arrow-forward" size={13} color="#0F766E" />
              </View>
            </TouchableOpacity>

            {/* 2. Add Family Member */}
            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.82}
              onPress={() => router.push('/add-family-member')}
            >
              <View style={styles.actionCardTop}>
                <LinearGradient
                  colors={['#D97706', '#F59E0B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionIconBox}
                >
                  <Ionicons name="person-add" size={20} color="#FFFFFF" />
                </LinearGradient>
                <View style={[styles.actionTag, { backgroundColor: '#FEF3C7' }]}>
                  <Text style={[styles.actionTagText, { color: '#B45309' }]}>ROSTER</Text>
                </View>
              </View>
              <Text style={styles.actionTitle}>{t.addMember}</Text>
              <Text style={styles.actionSub}>{t.childSeniorRecords}</Text>
              <View style={styles.actionArrowRow}>
                <Text style={[styles.actionArrowText, { color: '#D97706' }]}>{t.addMemberBtn}</Text>
                <Ionicons name="arrow-forward" size={13} color="#D97706" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Row 2 */}
          <View style={styles.actionRow}>
            {/* 3. Immunization Tracker */}
            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.82}
              onPress={() => router.push('/(tabs)/vaccines')}
            >
              <View style={styles.actionCardTop}>
                <LinearGradient
                  colors={['#4F46E5', '#6366F1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionIconBox}
                >
                  <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
                </LinearGradient>
                <View style={[styles.actionTag, { backgroundColor: '#EEF2FF' }]}>
                  <Text style={[styles.actionTagText, { color: '#4338CA' }]}>UIP</Text>
                </View>
              </View>
              <Text style={styles.actionTitle}>{t.vaccineTracker}</Text>
              <Text style={styles.actionSub}>{t.vaccineTrackerSub}</Text>
              <View style={styles.actionArrowRow}>
                <Text style={[styles.actionArrowText, { color: '#4F46E5' }]}>{t.schedule}</Text>
                <Ionicons name="arrow-forward" size={13} color="#4F46E5" />
              </View>
            </TouchableOpacity>

            {/* 4. AI Health Assistant */}
            <TouchableOpacity
              style={styles.actionCard}
              activeOpacity={0.82}
              onPress={() => router.push('/(tabs)/assistant')}
            >
              <View style={styles.actionCardTop}>
                <LinearGradient
                  colors={['#059669', '#10B981']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionIconBox}
                >
                  <Ionicons name="chatbubbles" size={20} color="#FFFFFF" />
                </LinearGradient>
                <View style={[styles.actionTag, { backgroundColor: '#D1FAE5' }]}>
                  <Text style={[styles.actionTagText, { color: '#065F46' }]}>AI 24/7</Text>
                </View>
              </View>
              <Text style={styles.actionTitle}>{t.aiAssistant}</Text>
              <Text style={styles.actionSub}>{t.aiAssistantSub}</Text>
              <View style={styles.actionArrowRow}>
                <Text style={[styles.actionArrowText, { color: '#059669' }]}>{t.askAi}</Text>
                <Ionicons name="arrow-forward" size={13} color="#059669" />
              </View>
            </TouchableOpacity>
          </View>

          {/* 5. Doctor Prescription Scanner Banner */}
          <TouchableOpacity
            style={styles.prescriptionBannerCard}
            activeOpacity={0.85}
            onPress={() => router.push('/prescription-scanner' as any)}
          >
            <LinearGradient
              colors={['#0F766E', '#0D9488']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.prescriptionBannerGradient}
            >
              <View style={styles.prescriptionIconCircle}>
                <Ionicons name="scan" size={22} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.prescriptionBannerTitle}>{t.scanDoctorPrescription}</Text>
                  <View style={styles.aiBadgePill}>
                    <Text style={styles.aiBadgeText}>AI OCR</Text>
                  </View>
                </View>
                <Text style={styles.prescriptionBannerSub}>
                  {t.scanPrescriptionSub}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#CCFBF1" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Family Members Health Overview */}
        <View style={styles.familyHeaderRow}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.sectionTitle}>{t.familyRoster}</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{familyMembers.length}</Text>
              </View>
            </View>
            <Text style={styles.sectionSub}>{t.familyRosterSub}</Text>
          </View>
          <TouchableOpacity
            style={styles.seeAllBtn}
            onPress={() => router.push('/(tabs)/family')}
          >
            <Text style={styles.seeAllLink}>{t.viewAll}</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {familyMembers.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="people-outline" size={32} color={colors.primary} />
            </View>
            <Text style={styles.emptyStateHeading}>{t.noFamilyEnrolled}</Text>
            <Text style={styles.emptyStateText}>
              {t.noFamilyEnrolledSub}
            </Text>
            <TouchableOpacity
              style={styles.addFirstBtn}
              activeOpacity={0.88}
              onPress={() => router.push('/add-family-member')}
            >
              <Ionicons name="add-circle" size={18} color="#FFFFFF" />
              <Text style={styles.addFirstBtnText}>{t.addMember}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.familyList}>
            {familyMembers.map((member) => {
              const relBadge = translateRelationshipBadge(member.relationship, language);
              const initials = getInitials(member.fullName);

              return (
                <TouchableOpacity
                  key={member.id}
                  style={styles.memberCard}
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: '/family-member-details',
                      params: { id: member.id },
                    })
                  }
                >
                  <LinearGradient
                    colors={['#0F766E', '#115E59']}
                    style={styles.memberAvatar}
                  >
                    <Text style={styles.memberAvatarText}>{initials}</Text>
                  </LinearGradient>

                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <Text style={styles.memberName} numberOfLines={1}>
                        {tName(member.fullName)}
                      </Text>

                      <View style={[styles.relTag, { backgroundColor: relBadge.bg }]}>
                        <Text style={[styles.relTagText, { color: relBadge.color }]}>
                          {relBadge.label}
                        </Text>
                      </View>

                      {member.pregnant && (
                        <View style={styles.pregnantTag}>
                          <Ionicons name="heart" size={10} color="#BE185D" />
                          <Text style={styles.pregnantTagText}>{t.tagExpecting}</Text>
                        </View>
                      )}
                      {member.highRisk && (
                        <View style={styles.highRiskTag}>
                          <Ionicons name="warning" size={10} color={colors.danger} />
                          <Text style={styles.highRiskTagText}>{t.tagHighRisk}</Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.memberMetaRow}>
                      <Text style={styles.memberSub}>
                        {member.age} {t.yearsOld} · {translateGender(member.gender, language)}
                      </Text>

                      {member.bloodGroup ? (
                        <View style={styles.bloodTag}>
                          <Text style={styles.bloodTagText}>🩸 {member.bloodGroup}</Text>
                        </View>
                      ) : null}

                      <View style={styles.abhaLinkedTag}>
                        <Ionicons name="checkmark-done" size={11} color="#059669" />
                        <Text style={styles.abhaLinkedText}>{t.tagVerified}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.memberChevronBox}>
                    <Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* National Health Mission Assurance Trust Card */}
        <View style={styles.trustBanner}>
          <View style={styles.trustIconCircle}>
            <Ionicons name="shield-checkmark" size={20} color="#0F766E" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.trustBannerTitle}>Doorstep Public Health Assurance</Text>
            <Text style={styles.trustBannerText}>
              All doorstep healthcare visits, maternal tracking, and childhood vaccinations are 100% free under public health initiatives.
            </Text>
          </View>
        </View>
      </View>

      {/* Household Profile & Sign Out Confirmation Modal */}
      <Modal
        visible={profileModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeProfileModal}
      >
        <View style={styles.modalOverlay}>
          {confirmLogoutVisible ? (
            <View style={styles.confirmBox}>
              <View style={styles.confirmIconContainer}>
                <View style={styles.confirmIconRing}>
                  <Ionicons name="log-out" size={26} color="#DC2626" />
                </View>
              </View>

              <Text style={styles.confirmTitle}>{t.confirmSignOut}</Text>
              <Text style={styles.confirmSub}>
                {t.confirmSignOutSub}
              </Text>

              <View style={styles.confirmBtnRow}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  activeOpacity={0.8}
                  onPress={() => setConfirmLogoutVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>{t.cancel}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmSignOutBtn}
                  activeOpacity={0.88}
                  onPress={executeLogout}
                >
                  <Ionicons name="log-out-outline" size={16} color="#FFFFFF" />
                  <Text style={styles.confirmSignOutBtnText}>{t.signOut}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.modalBox}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={styles.modalHeaderIcon}>
                    <Ionicons name="card" size={18} color="#0F766E" />
                  </View>
                  <Text style={styles.modalTitle}>{t.householdHealthId}</Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={closeProfileModal}
                >
                  <Ionicons name="close" size={20} color={colors.ink} />
                </TouchableOpacity>
              </View>

              {/* ABHA Digital Health Card Simulation */}
              <LinearGradient
                colors={['#042F2C', '#0F766E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.abhaCardPreview}
              >
                <View style={styles.abhaCardTop}>
                  <Text style={styles.abhaCardLabel}>{t.digitalHealthId}</Text>
                  <Ionicons name="shield-checkmark" size={16} color="#5EEAD4" />
                </View>
                <Text style={styles.abhaCardCitizenName}>{tName(user?.fullName)}</Text>
                <Text style={styles.abhaCardNumber}>
                  ID: {user?.id.slice(0, 8).toUpperCase()}-XXXX
                </Text>
                <View style={styles.abhaCardBottom}>
                  <Text style={styles.abhaCardWard}>📍 {translateLocation(formattedLocation, language)}</Text>
                  <Text style={styles.abhaCardStatus}>{t.tagVerifiedActive}</Text>
                </View>
              </LinearGradient>

              <View style={styles.profileDetail}>
                <Text style={styles.profileLabel}>{t.regMobile}</Text>
                <Text style={styles.profileValue}>{user?.phone}</Text>
              </View>
              <View style={styles.profileDetail}>
                <Text style={styles.profileLabel}>{t.doorstepAddress}</Text>
                <Text style={styles.profileValue}>{translateLocation(user?.address, language) || t.notSpecified}</Text>
              </View>
              <View style={styles.profileDetail}>
                <Text style={styles.profileLabel}>{t.healthcareWard}</Text>
                <Text style={styles.profileValue}>{translateLocation(formattedLocation, language)}</Text>
              </View>

              {/* Regional Language Switcher */}
              <View style={styles.languageSection}>
                <Text style={styles.languageSectionTitle}>🌐 {t.languageSelect}</Text>
                <View style={styles.langBtnRow}>
                  {(['en', 'hi', 'mr'] as const).map((l) => (
                    <TouchableOpacity
                      key={l}
                      style={[
                        styles.langSelectBtn,
                        language === l && styles.langSelectBtnActive,
                      ]}
                      onPress={() => setLanguage(l)}
                    >
                      <Text
                        style={[
                          styles.langSelectBtnText,
                          language === l && styles.langSelectBtnTextActive,
                        ]}
                      >
                        {l === 'en' ? 'English' : l === 'hi' ? 'हिन्दी' : 'मराठी'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={18} color="#DC2626" />
                <Text style={styles.logoutBtnText}>{t.signOut}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>

      {/* Custom Emergency Response Modal */}
      <Modal
        visible={emergencyModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setEmergencyModalVisible(false)}
      >
        <View style={styles.emergencyModalOverlay}>
          <View style={styles.emergencyModalBox}>
            <View style={styles.emergencyModalIconRing}>
              <Ionicons name="call" size={28} color="#DC2626" />
            </View>

            <View style={styles.emergencyModalLiveBadge}>
              <View style={styles.livePulseDotRed} />
              <Text style={styles.emergencyModalLiveText}>{t.tollFreeBadge}</Text>
            </View>

            <Text style={styles.emergencyModalTitle}>{t.emergencyResponseTitle}</Text>
            <Text style={styles.emergencyModalSub}>
              {t.directDispatchNotice}
            </Text>

            {/* Helpline Fast Dial Options */}
            <View style={styles.helplineList}>
              <TouchableOpacity
                style={[
                  styles.helplineCard,
                  selectedEmergencyNumber === '108' && styles.helplineCardActive,
                ]}
                activeOpacity={0.82}
                onPress={() => setSelectedEmergencyNumber('108')}
              >
                <View style={[styles.helplineNumBadge, { backgroundColor: '#FEE2E2' }]}>
                  <Text style={[styles.helplineNumText, { color: '#DC2626' }]}>108</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.helplineName}>National Ambulance Service</Text>
                  <Text style={styles.helplineDesc}>Accidents, trauma & critical care</Text>
                </View>
                {selectedEmergencyNumber === '108' && (
                  <Ionicons name="checkmark-circle" size={18} color="#DC2626" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.helplineCard,
                  selectedEmergencyNumber === '102' && styles.helplineCardActive,
                ]}
                activeOpacity={0.82}
                onPress={() => setSelectedEmergencyNumber('102')}
              >
                <View style={[styles.helplineNumBadge, { backgroundColor: '#FCE7F3' }]}>
                  <Text style={[styles.helplineNumText, { color: '#BE185D' }]}>102</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.helplineName}>Mother & Child Helpline</Text>
                  <Text style={styles.helplineDesc}>Pregnancy, delivery & neonatal care</Text>
                </View>
                {selectedEmergencyNumber === '102' && (
                  <Ionicons name="checkmark-circle" size={18} color="#BE185D" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.helplineCard,
                  selectedEmergencyNumber === '104' && styles.helplineCardActive,
                ]}
                activeOpacity={0.82}
                onPress={() => setSelectedEmergencyNumber('104')}
              >
                <View style={[styles.helplineNumBadge, { backgroundColor: '#CCFBF1' }]}>
                  <Text style={[styles.helplineNumText, { color: '#0F766E' }]}>104</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.helplineName}>Health Advisory Service</Text>
                  <Text style={styles.helplineDesc}>Medical tele-advice & hospital info</Text>
                </View>
                {selectedEmergencyNumber === '104' && (
                  <Ionicons name="checkmark-circle" size={18} color="#0F766E" />
                )}
              </TouchableOpacity>
            </View>

            {/* Action Buttons */}
            <View style={styles.emergencyBtnRow}>
              <TouchableOpacity
                style={styles.emergencyCancelBtn}
                activeOpacity={0.8}
                onPress={() => setEmergencyModalVisible(false)}
              >
                <Text style={styles.emergencyCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.emergencyCallSubmitBtn}
                activeOpacity={0.88}
                onPress={() => {
                  setEmergencyModalVisible(false);
                  Linking.openURL(`tel:${selectedEmergencyNumber}`).catch(() => {});
                }}
              >
                <Ionicons name="call" size={16} color="#FFFFFF" />
                <Text style={styles.emergencyCallSubmitBtnText}>
                  Call {selectedEmergencyNumber} Now
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Hero Section */
  hero: {
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    position: 'relative',
    ...shadow.floating,
  },

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  greetingText: {
    color: '#99F6E4',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  householdName: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: radius.pill,
    marginTop: 7,
    alignSelf: 'flex-start',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  locationChipText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
  langPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  profileAvatarButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    position: 'relative',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    ...shadow.card,
  },
  profileAvatarGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  onlineBadgeDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#042F2C',
  },

  /* Floating Stats Strip */
  statsStrip: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 18,
    marginTop: 20,
    paddingVertical: 14,
    paddingHorizontal: 8,
    justifyContent: 'space-around',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  statIconValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  statLabel: {
    color: '#CCFBF1',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },

  /* Body Content */
  body: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },

  /* 24/7 Rapid Emergency Response Banner */
  emergencyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 18,
    borderWidth: 1.2,
    borderColor: '#FECDD3',
    gap: 12,
    shadowColor: '#F43F5E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  emergencyIconRing: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFE4E6',
    borderWidth: 1.2,
    borderColor: '#FECDD3',
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  emergencyTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#991B1B',
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  emergencyDesc: {
    fontSize: 11,
    color: '#B91C1C',
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 15,
  },
  emergencyCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7.5,
    borderRadius: radius.pill,
    borderWidth: 1.2,
    borderColor: '#FCA5A5',
    flexShrink: 0,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  emergencyCallBtnText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '800',
  },

  /* Active Appointment Alert */
  activeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#99F6E4',
    ...shadow.floating,
  },
  activeCardHeader: {
    marginBottom: 10,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: radius.pill,
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  priorityBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.coral,
    backgroundColor: colors.coralSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  activeCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  workerSecuritySnippet: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDFA',
    borderRadius: 14,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  workerAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerAvatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  workerName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  workerIdTag: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  visitTimeWindow: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
    fontWeight: '600',
  },
  waitingText: {
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 18,
    paddingVertical: 4,
  },
  viewVisitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    ...shadow.card,
  },
  viewVisitBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cancelVisitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  cancelVisitPillText: {
    color: '#DC2626',
    fontSize: 11.5,
    fontWeight: '700',
  },

  /* Section Header */
  sectionHeaderRow: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
    fontWeight: '500',
  },

  /* Quick Action Grid (2x2) */
  actionGrid: {
    gap: 12,
    marginBottom: 22,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    justifyContent: 'space-between',
    minHeight: 160,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  actionCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  actionIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadow.card,
  },
  actionTag: {
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: radius.pill,
  },
  actionTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  actionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.2,
    lineHeight: 18,
  },
  actionSub: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 4,
    lineHeight: 15,
    flex: 1,
  },
  actionArrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  actionArrowText: {
    fontSize: 11,
    fontWeight: '800',
  },

  /* Family Health Roster Section */
  familyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  countBadge: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  countBadgeText: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '800',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllLink: {
    fontSize: 12.5,
    fontWeight: '800',
    color: colors.primary,
  },
  familyList: {
    gap: 10,
    marginBottom: 18,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
    ...shadow.card,
  },
  memberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  memberName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.ink,
  },
  relTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  relTagText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  pregnantTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  pregnantTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#BE185D',
  },
  highRiskTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  highRiskTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.danger,
  },
  memberMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  memberSub: {
    fontSize: 11.5,
    color: colors.inkSoft,
    fontWeight: '600',
  },
  bloodTag: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  bloodTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  abhaLinkedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  abhaLinkedText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#065F46',
  },
  memberChevronBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Empty State */
  emptyState: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 18,
    ...shadow.card,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  emptyStateHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 4,
  },
  emptyStateText: {
    fontSize: 12,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  addFirstBtn: {
    marginTop: 14,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...shadow.card,
  },
  addFirstBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Trust Banner */
  trustBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0FDFA',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 12,
    marginTop: 6,
  },
  trustIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#CCFBF1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trustBannerTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F766E',
  },
  trustBannerText: {
    fontSize: 11,
    color: '#115E59',
    lineHeight: 16,
    marginTop: 2,
    fontWeight: '500',
  },

  /* Profile Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.floating,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalHeaderIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CCFBF1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  abhaCardPreview: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    ...shadow.card,
  },
  abhaCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  abhaCardLabel: {
    fontSize: 9.5,
    color: '#99F6E4',
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  abhaCardCitizenName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  abhaCardNumber: {
    color: '#CCFBF1',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  abhaCardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  abhaCardWard: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  abhaCardStatus: {
    color: '#4ADE80',
    fontSize: 10.5,
    fontWeight: '800',
  },
  profileDetail: {
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  profileLabel: {
    fontSize: 11,
    color: colors.inkSoft,
    fontWeight: '600',
  },
  profileValue: {
    fontSize: 13,
    color: colors.ink,
    fontWeight: '700',
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
    paddingVertical: 12,
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
  },
  logoutBtnText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '800',
  },

  /* Custom Confirmation Modal */
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  confirmBox: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.floating,
  },
  confirmIconContainer: {
    marginBottom: 12,
    alignItems: 'center',
  },
  confirmIconRing: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  confirmSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
    paddingHorizontal: 6,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  confirmSignOutBtn: {
    flex: 1.3,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadow.card,
  },
  confirmSignOutBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Language Switcher */
  languageSection: {
    marginTop: 14,
    marginBottom: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  languageSectionTitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  langBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langSelectBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  langSelectBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTint,
  },
  langSelectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  langSelectBtnTextActive: {
    color: colors.primary,
    fontWeight: '800',
  },

  /* Custom Emergency Modal */
  emergencyModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emergencyModalBox: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.floating,
  },
  emergencyModalIconRing: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emergencyModalLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  livePulseDotRed: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  emergencyModalLiveText: {
    color: '#DC2626',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  emergencyModalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  emergencyModalSub: {
    fontSize: 11.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  helplineList: {
    width: '100%',
    gap: 8,
    marginBottom: 18,
  },
  helplineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    gap: 10,
  },
  helplineCardActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  helplineNumBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helplineNumText: {
    fontSize: 14,
    fontWeight: '900',
  },
  helplineName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  helplineDesc: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 1,
    fontWeight: '500',
  },
  emergencyBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  emergencyCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  emergencyCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  emergencyCallSubmitBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadow.card,
  },
  emergencyCallSubmitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  aiTriageBanner: {
    borderRadius: 22,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 6,
  },
  aiTriageGradient: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(94, 234, 212, 0.32)',
  },
  aiTriageTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiTriageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(45, 212, 191, 0.18)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.35)',
  },
  aiTriageBadgeText: {
    color: '#5EEAD4',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  aiTriageLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
  },
  aiTriagePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#34D399',
  },
  aiTriageLiveText: {
    color: '#6EE7B7',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  aiTriageTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    lineHeight: 24,
  },
  aiTriageDesc: {
    fontSize: 12.5,
    color: '#CCFBF1',
    marginTop: 5,
    lineHeight: 18,
    opacity: 0.95,
  },
  aiTriagePillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 13,
  },
  aiTriageTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  aiTriageTagText: {
    color: '#E0F2FE',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  aiTriageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
  },
  aiTriageHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  aiTriageHintText: {
    color: '#5EEAD4',
    fontSize: 12,
    fontWeight: '700',
  },
  aiTriageStartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 3,
  },
  aiTriageStartBtnText: {
    color: '#0F766E',
    fontSize: 12.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  /* Prescription Scanner Banner Styles */
  prescriptionBannerCard: {
    marginTop: 12,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  prescriptionBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  prescriptionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prescriptionBannerTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  prescriptionBannerSub: {
    color: '#CCFBF1',
    fontSize: 11.5,
    marginTop: 2,
    lineHeight: 16,
  },
  aiBadgePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  aiBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#B45309',
  },
});
