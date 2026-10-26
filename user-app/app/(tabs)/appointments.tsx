import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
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
  fetchUserAppointments,
  getStoredUser,
  UserProfile,
} from '../../lib/api';
import { translateRelationshipBadge, translateService, translateStatus, useLanguage } from '../../lib/i18n';

const SERVICE_CARDS = [
  {
    id: 'vaccination',
    serviceParam: 'Child Vaccination',
    title: 'Child Vaccination',
    desc: 'Govt UIP immunization doses & growth check',
    icon: 'shield-checkmark',
    color: '#0F766E',
    bg: '#F0FDFA',
  },
  {
    id: 'antenatal',
    serviceParam: 'Antenatal / Pregnancy Care',
    title: 'Maternal ANC',
    desc: 'Antenatal checkup, BP & IFA supplements',
    icon: 'heart',
    color: '#D97706',
    bg: '#FEF3C7',
  },
  {
    id: 'vitals',
    serviceParam: 'General Vitals Screening',
    title: 'General Vitals',
    desc: 'Doorstep BP, SpO2 & sugar test',
    icon: 'pulse',
    color: '#2563EB',
    bg: '#EFF6FF',
  },
  {
    id: 'elderly',
    serviceParam: 'Elderly Geriatric Checkup',
    title: 'Elderly Geriatric',
    desc: 'Senior wellness & mobility assessment',
    icon: 'person',
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
];

export default function AppointmentsScreen() {
  const insets = useSafeAreaInsets();
  const { language, t, tName } = useLanguage();
  const [user, setUser] = useState<UserProfile | null>(null);

  const localizedServiceCards = [
    {
      id: 'vaccination',
      serviceParam: 'Child Vaccination',
      title: t.serviceChildVaccine,
      desc: t.serviceChildVaccineSub,
      icon: 'shield-checkmark',
      color: '#0F766E',
      bg: '#F0FDFA',
    },
    {
      id: 'antenatal',
      serviceParam: 'Antenatal / Pregnancy Care',
      title: t.serviceMaternalAnc,
      desc: t.serviceMaternalAncSub,
      icon: 'heart',
      color: '#D97706',
      bg: '#FEF3C7',
    },
    {
      id: 'vitals',
      serviceParam: 'General Vitals Screening',
      title: t.serviceGeneralVitals,
      desc: t.serviceGeneralVitalsSub,
      icon: 'pulse',
      color: '#2563EB',
      bg: '#EFF6FF',
    },
    {
      id: 'elderly',
      serviceParam: 'Elderly Geriatric Checkup',
      title: t.serviceElderly,
      desc: t.serviceElderlySub,
      icon: 'person',
      color: '#7C3AED',
      bg: '#F5F3FF',
    },
  ];
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ACTIVE');

  const loadAppointments = useCallback(async () => {
    try {
      const stored = await getStoredUser();
      if (!stored) return;
      setUser(stored);

      const items = await fetchUserAppointments(stored.id);
      setAppointments(items);
    } catch (err) {
      console.warn('Appointments fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAppointments();
    }, [loadAppointments])
  );

  const callWorker = (phone?: string | null) => {
    if (!phone) {
      Alert.alert('Notice', 'Worker phone number will be available 30 minutes before the scheduled arrival window.');
      return;
    }
    Linking.openURL(`tel:${phone}`);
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
              loadAppointments();
            } else {
              Alert.alert('Error', res.error || 'Failed to cancel appointment.');
            }
          },
        },
      ]
    );
  };

  const filtered = appointments.filter((a) => {
    if (filterTab === 'ACTIVE') {
      return a.status === 'REQUESTED' || a.status === 'ASSIGNED' || a.status === 'WORKER_CONFIRMED';
    }
    if (filterTab === 'COMPLETED') {
      return a.status === 'COMPLETED';
    }
    return true;
  });

  const activeCount = appointments.filter(
    (a) => a.status === 'REQUESTED' || a.status === 'ASSIGNED' || a.status === 'WORKER_CONFIRMED'
  ).length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Top Header */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, Platform.OS === 'ios' ? 52 : 44) }]}>
        <View style={styles.titleRow}>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle} numberOfLines={2}>
              {t.visitsTitle}
            </Text>
            <Text style={styles.headerSub} numberOfLines={2}>
              {t.visitsSubtitle}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.newRequestBtn}
            activeOpacity={0.88}
            onPress={() => router.push('/book-service')}
          >
            <LinearGradient
              colors={['#0F766E', '#115E59']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.newRequestGradient}
            >
              <Ionicons name="calendar-outline" size={14} color="#FFFFFF" />
              <Text style={styles.newRequestBtnText}>Book Visit</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Filter Tabs Segmented Pill */}
        <View style={styles.tabPills}>
          {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((tab) => {
            const count =
              tab === 'ALL'
                ? appointments.length
                : tab === 'ACTIVE'
                ? activeCount
                : appointments.filter((a) => a.status === 'COMPLETED').length;

            return (
              <TouchableOpacity
                key={tab}
                style={[styles.pill, filterTab === tab && styles.pillActive]}
                activeOpacity={0.8}
                onPress={() => setFilterTab(tab)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                  {tab === 'ACTIVE' && activeCount > 0 && (
                    <View style={styles.livePulseDot} />
                  )}
                  <Text style={[styles.pillText, filterTab === tab && styles.pillTextActive]}>
                    {tab === 'ALL'
                      ? `All (${count})`
                      : tab === 'ACTIVE'
                      ? `Active (${count})`
                      : `Past (${count})`}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* List / Content */}
      {loading ? (
        <View style={[styles.container, styles.center]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              colors={[colors.primary]}
              onRefresh={() => {
                setRefreshing(true);
                loadAppointments();
              }}
            />
          }
        >
          {filtered.length === 0 ? (
            <View style={styles.emptyWrapper}>
              {/* Main Empty State Hero Card */}
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="calendar-outline" size={38} color="#0F766E" />
                </View>
                <Text style={styles.emptyTitle}>
                  {filterTab === 'ALL'
                    ? t.noVisitRequests
                    : filterTab === 'ACTIVE'
                    ? t.noActiveVisitsTitle
                    : t.noPastVisitsTitle}
                </Text>
                <Text style={styles.emptySub}>
                  {filterTab === 'ALL'
                    ? t.noVisitRequestsSub
                    : filterTab === 'ACTIVE'
                    ? t.noActiveVisitsSub
                    : t.noPastVisitsSub}
                </Text>

                {/* Service Highlights */}
                <View style={styles.highlightPillsRow}>
                  <View style={styles.highlightPill}>
                    <Text style={styles.highlightPillText}>{t.atDoorstep}</Text>
                  </View>
                  <View style={styles.highlightPill}>
                    <Text style={styles.highlightPillText}>{t.verifiedAsha}</Text>
                  </View>
                  <View style={styles.highlightPill}>
                    <Text style={styles.highlightPillText}>{t.free100Percent}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.bookEmptyBtn}
                  activeOpacity={0.88}
                  onPress={() => router.push('/book-service')}
                >
                  <LinearGradient
                    colors={['#0F766E', '#115E59']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.bookEmptyGradient}
                  >
                    <Ionicons name="calendar-outline" size={17} color="#FFFFFF" />
                    <Text style={styles.bookEmptyBtnText}>{t.scheduleHealthcareVisit}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Quick Doorstep Service Shortcuts with Autoselect */}
              <View style={styles.quickServicesSection}>
                <View style={styles.sectionHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>
                      {language === 'mr' ? 'उपलब्ध घरपोच आरोग्य सेवा' : language === 'hi' ? 'उपलब्ध घरेलू स्वास्थ्य सेवाएं' : 'Available Doorstep Services'}
                    </Text>
                    <Text style={styles.sectionSub}>
                      {language === 'mr' ? 'सेवा निवडून बुकिंग करा' : language === 'hi' ? 'बुकिंग के लिए सेवा चुनें' : 'Tap any service to autoselect in booking'}
                    </Text>
                  </View>
                  <View style={styles.freeBadge}>
                    <Text style={styles.freeBadgeText}>{language === 'mr' ? '१००% मोफत' : language === 'hi' ? '100% निःशुल्क' : '100% FREE'}</Text>
                  </View>
                </View>

                <View style={styles.servicesGrid}>
                  {localizedServiceCards.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.serviceTile}
                      activeOpacity={0.85}
                      onPress={() =>
                        router.push({
                          pathname: '/book-service',
                          params: { service: item.serviceParam },
                        })
                      }
                    >
                      <View style={[styles.serviceTileIcon, { backgroundColor: item.bg }]}>
                        <Ionicons name={item.icon as any} size={20} color={item.color} />
                      </View>
                      <Text style={styles.serviceTileTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={styles.serviceTileDesc} numberOfLines={2}>
                        {item.desc}
                      </Text>
                      <View style={styles.serviceTileFooter}>
                        <Text style={styles.serviceTileLink}>{t.bookVisitAction}</Text>
                        <Ionicons name="arrow-forward" size={12} color="#0F766E" />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          ) : (
            filtered.map((item) => {
              const relBadge = translateRelationshipBadge(item.relationship, language);
              const statusConfig = {
                COMPLETED: {
                  bg: '#D1FAE5',
                  color: '#065F46',
                  label: language === 'mr' ? 'पूर्ण' : language === 'hi' ? 'सम्पन्न' : 'Completed',
                },
                ASSIGNED: {
                  bg: '#CCFBF1',
                  color: '#0F766E',
                  label: language === 'mr' ? 'आशा सेविका नियुक्त' : language === 'hi' ? 'आशा कार्यकर्ता नियुक्त' : 'ASHA Assigned',
                },
                WORKER_CONFIRMED: {
                  bg: '#DBEAFE',
                  color: '#1E40AF',
                  label: language === 'mr' ? 'निश्चित' : language === 'hi' ? 'पुष्ट' : 'Confirmed',
                },
                CANCELLED: {
                  bg: '#FEE2E2',
                  color: '#DC2626',
                  label: language === 'mr' ? 'रद्द' : language === 'hi' ? 'रद्द' : 'Cancelled',
                },
                REQUESTED: {
                  bg: '#FEF3C7',
                  color: '#B45309',
                  label: language === 'mr' ? 'प्रतीक्षेत' : language === 'hi' ? 'प्रतीक्षारत' : 'Pending ASHA',
                },
              }[item.status] || { bg: '#FEF3C7', color: '#B45309', label: item.status.replace('_', ' ') };

              return (
                <View key={item.id} style={styles.appointmentCard}>
                  {/* Status & Patient Info */}
                  <View style={styles.cardHeader}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <View style={styles.patientRow}>
                        <Text style={styles.patientName}>{tName(item.familyMemberName)}</Text>
                        <View style={[styles.relBadge, { backgroundColor: relBadge.bg }]}>
                          <Text style={[styles.relBadgeText, { color: relBadge.color }]}>{relBadge.label}</Text>
                        </View>
                      </View>
                      <View style={styles.serviceTagsRow}>
                        <Ionicons
                          name={
                            item.requestedServices.some((s) => /follow-?up/i.test(s))
                              ? 'repeat-outline'
                              : 'medkit-outline'
                          }
                          size={12}
                          color="#0F766E"
                        />
                        <Text style={styles.serviceTags}>
                          {item.requestedServices.some((s) => /follow-?up/i.test(s))
                            ? (language === 'mr'
                                ? 'पुन्हा भेट · '
                                : language === 'hi'
                                  ? 'फ़ॉलो-अप · '
                                  : 'Follow-up · ')
                            : ''}
                          {item.requestedServices.map((s) => translateService(s, language)).join(' · ')}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: statusConfig.color }]}>
                        {statusConfig.label}
                      </Text>
                    </View>
                  </View>

                  {/* Preferred Time Window Banner */}
                  <View style={styles.timeWindowBox}>
                    <Ionicons name="calendar-outline" size={14} color="#0F766E" />
                    <Text style={styles.timeWindowText}>
                      {item.preferredDate ? `${item.preferredDate} · ` : ''}
                      <Text style={{ fontWeight: '800' }}>{item.preferredTimeSlot || '10:00 AM – 01:00 PM'}</Text>
                    </Text>
                  </View>

                  {/* ASSIGNED HEALTH WORKER SECURITY CARD */}
                  {item.assignedWorker ? (
                    <View style={styles.workerSecurityCard}>
                      <LinearGradient
                        colors={['#0F766E', '#0B5751']}
                        style={styles.workerSecurityHeader}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="shield-checkmark" size={15} color="#34D399" />
                          <Text style={styles.workerSecurityHeaderTitle}>
                            {t.assignedHealthWorker}
                          </Text>
                        </View>
                        <View style={styles.verifiedTag}>
                          <Ionicons name="checkmark" size={11} color="#064E3B" />
                          <Text style={styles.verifiedTagText}>{t.tagVerified}</Text>
                        </View>
                      </LinearGradient>

                      <View style={styles.workerSecurityBody}>
                        <View style={styles.workerProfileRow}>
                          <LinearGradient
                            colors={['#0F766E', '#134E4A']}
                            style={styles.workerAvatar}
                          >
                            <Text style={styles.workerAvatarText}>
                              {item.assignedWorker.fullName.charAt(0)}
                            </Text>
                          </LinearGradient>

                          <View style={{ flex: 1 }}>
                            <Text style={styles.workerFullName}>
                              {tName(item.assignedWorker.fullName)}
                            </Text>
                            <Text style={styles.workerIdDisplay}>
                              {t.workerIdLabel} <Text style={styles.workerIdBold}>{item.assignedWorker.workerId}</Text>
                            </Text>
                            <Text style={styles.workerRole}>
                              {item.assignedWorker.designation} · {item.assignedWorker.serviceArea}
                            </Text>
                          </View>

                          {item.assignedWorker.phone && (
                            <TouchableOpacity
                              style={styles.callWorkerBtn}
                              onPress={() => callWorker(item.assignedWorker?.phone)}
                            >
                              <Ionicons name="call" size={16} color="#FFFFFF" />
                            </TouchableOpacity>
                          )}
                        </View>

                        {/* Official Verification Notice */}
                        <View style={styles.verificationNotice}>
                          <Ionicons name="information-circle" size={14} color="#0F766E" />
                          <Text style={styles.verificationNoticeText}>
                            {t.dispatchedNotice} (<Text style={{ fontWeight: '700' }}>{item.assignedWorker.workerId}</Text>)
                          </Text>
                        </View>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.unassignedBox}>
                      <Ionicons name="hourglass-outline" size={18} color="#D97706" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.unassignedTitle}>{t.matchingAsha}</Text>
                        <Text style={styles.unassignedSub}>
                          {t.matchingWorker}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Visit Completed Proof / Vitals Summary */}
                  {item.lastVisit && (
                    <View style={styles.completedProofBox}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="checkmark-done-circle" size={16} color="#059669" />
                        <Text style={styles.completedProofTitle}>Visit Completed & Field Verified</Text>
                      </View>
                      <Text style={styles.vitalsSummaryText}>
                        Recorded: BP {item.lastVisit.bp || '--'}, SpO2 {item.lastVisit.spo2 ? `${item.lastVisit.spo2}%` : '--'}, Temp {item.lastVisit.temperature ? `${item.lastVisit.temperature}°F` : '--'}
                      </Text>
                    </View>
                  )}

                  {/* Cancel Request Button */}
                  {(item.status === 'REQUESTED' || item.status === 'ASSIGNED') && (
                    <TouchableOpacity
                      style={styles.cancelActionBtn}
                      onPress={() => handleCancelAppointment(item.id)}
                    >
                      <Ionicons name="close-circle-outline" size={15} color="#DC2626" />
                      <Text style={styles.cancelActionBtnText}>{t.cancelRequest}</Text>
                    </TouchableOpacity>
                  )}

                  {/* Cancelled Notice */}
                  {item.status === 'CANCELLED' && (
                    <View style={styles.cancelledNoticeBox}>
                      <Ionicons name="close-circle" size={15} color="#DC2626" />
                      <Text style={styles.cancelledNoticeText}>
                        This visit request was cancelled.
                      </Text>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  topHeader: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    ...shadow.card,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerTextCol: {
    flex: 1,
    paddingRight: 6,
  },
  headerTitle: {
    fontSize: 18.5,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  livePulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0D9488',
  },
  headerSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    marginBottom: 14,
    fontWeight: '500',
    lineHeight: 16,
  },
  newRequestBtn: {
    borderRadius: radius.pill,
    overflow: 'hidden',
    flexShrink: 0,
    marginTop: 2,
    ...shadow.card,
  },
  newRequestGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  newRequestBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  tabPills: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 3,
    gap: 4,
  },
  pill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 11,
  },
  pillActive: {
    backgroundColor: '#FFFFFF',
    ...shadow.card,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  pillTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  emptyWrapper: {
    gap: 14,
  },
  emptyContainer: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 4,
    ...shadow.card,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 8,
    fontWeight: '500',
  },
  highlightPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 7,
    marginTop: 14,
    marginBottom: 6,
  },
  highlightPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  highlightPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  bookEmptyBtn: {
    marginTop: 14,
    borderRadius: radius.pill,
    overflow: 'hidden',
    ...shadow.card,
  },
  bookEmptyGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  bookEmptyBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  quickServicesSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  freeBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  freeBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#065F46',
  },
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  serviceTile: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  serviceTileIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceTileTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 3,
  },
  serviceTileDesc: {
    fontSize: 10.5,
    color: '#64748B',
    lineHeight: 14,
    minHeight: 28,
  },
  serviceTileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  serviceTileLink: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  appointmentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  patientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  patientName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  relBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  relBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#475569',
  },
  serviceTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  serviceTags: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: radius.pill,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  timeWindowBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  timeWindowText: {
    fontSize: 11.5,
    color: '#0F766E',
    fontWeight: '500',
  },
  workerSecurityCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginTop: 4,
  },
  workerSecurityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  workerSecurityHeaderTitle: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#34D399',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  verifiedTagText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#064E3B',
  },
  workerSecurityBody: {
    padding: 12,
  },
  workerProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  workerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerAvatarText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  workerFullName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  workerIdDisplay: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  workerIdBold: {
    fontWeight: '800',
    color: '#0F766E',
  },
  workerRole: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
    fontWeight: '500',
  },
  callWorkerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  verificationNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0FDFA',
    padding: 9,
    borderRadius: 10,
    gap: 6,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  verificationNoticeText: {
    flex: 1,
    fontSize: 10,
    color: '#0F766E',
    lineHeight: 14,
    fontWeight: '500',
  },
  unassignedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    padding: 12,
    borderRadius: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  unassignedTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#B45309',
  },
  unassignedSub: {
    fontSize: 11,
    color: '#92400E',
    lineHeight: 15,
    marginTop: 2,
    fontWeight: '500',
  },
  completedProofBox: {
    backgroundColor: '#D1FAE5',
    padding: 10,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  completedProofTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#065F46',
  },
  vitalsSummaryText: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
    fontWeight: '600',
  },
  cancelActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    marginTop: 10,
  },
  cancelActionBtnText: {
    color: '#DC2626',
    fontSize: 11.5,
    fontWeight: '700',
  },
  cancelledNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    marginTop: 10,
  },
  cancelledNoticeText: {
    color: '#B91C1C',
    fontSize: 11.5,
    fontWeight: '600',
  },
});
