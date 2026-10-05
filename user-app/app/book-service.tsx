import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';
import {
  bookAppointmentRequest,
  FamilyMember,
  fetchFamilyMembers,
  getStoredUser,
  UserProfile,
} from '../lib/api';

const SERVICES_CATALOG = [
  { id: 'vaccination', title: 'Child Vaccination', icon: 'shield-checkmark', desc: 'Govt UIP immunization doses & growth check' },
  { id: 'antenatal', title: 'Antenatal / Pregnancy Care', icon: 'heart', desc: 'Maternal health, blood pressure, TT booster' },
  { id: 'vitals', title: 'General Vitals Screening', icon: 'pulse', desc: 'BP, SpO2, pulse, and temperature monitoring' },
  { id: 'nutrition', title: 'Nutrition & Diet Guidance', icon: 'nutrition', desc: 'Infant weaning advice, IFA supplements' },
  { id: 'followup', title: 'Follow-up / Medication Review', icon: 'repeat', desc: 'Routine recovery check after treatment' },
  { id: 'elderly', title: 'Elderly Geriatric Checkup', icon: 'person', desc: 'Chronic hypertension & mobility assessment' },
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
  const { familyMemberId, service } = useLocalSearchParams<{ familyMemberId?: string; service?: string }>();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(familyMemberId || '');

  const getMatchedServiceName = (svcParam?: string): string => {
    if (!svcParam) return 'Child Vaccination';
    const found = SERVICES_CATALOG.find(
      (s) =>
        s.id.toLowerCase() === svcParam.toLowerCase() ||
        s.title.toLowerCase().includes(svcParam.toLowerCase()) ||
        svcParam.toLowerCase().includes(s.title.toLowerCase())
    );
    return found ? found.title : svcParam;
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

  const [selectedServices, setSelectedServices] = useState<string[]>([getMatchedServiceName(service)]);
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
        badgeTag: 'VISITING HOURS NOTICE',
        title: "Today's Visits Concluded",
        message:
          'Doorstep visiting hours for today have concluded (8:30 AM – 5:00 PM). Would you like to schedule for Tomorrow?',
        primaryBtn: 'Book for Tomorrow',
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
        badgeTag: 'WINDOW PASSED',
        title: 'Time Window Passed',
        message: `The ${slot.label} window has already passed for today. We can schedule this visit for Tomorrow.`,
        primaryBtn: 'Schedule for Tomorrow',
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
      setSelectedServices([getMatchedServiceName(service)]);
    }
  }, [service]);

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

    if (selectedServices.length === 0) {
      setInfoModalConfig({
        badgeTag: 'SERVICE REQUIRED',
        title: 'Select Healthcare Service',
        message: 'Please choose at least one healthcare service for the visiting ASHA worker.',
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

      const res = await bookAppointmentRequest({
        userId: user.id,
        familyMemberId: selectedMemberId,
        requestedServices: selectedServices,
        preferredDate: dateString,
        preferredStartTime: selectedSlot.start,
        preferredEndTime: selectedSlot.end,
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
          <Text style={styles.navTitle}>Book Doorstep Healthcare</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.headerSubtitle}>
          Schedule an authorized ASHA/ANM health worker visit to your registered address at your preferred time window.
        </Text>

        {/* 1. Family Member Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Select Family Member</Text>
          {familyMembers.length === 0 ? (
            <TouchableOpacity
              style={styles.addMemberPrompt}
              onPress={() => router.push('/add-family-member')}
            >
              <Text style={styles.addMemberPromptText}>+ Please register a family member first</Text>
            </TouchableOpacity>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.memberChips}>
              {familyMembers.map((m) => {
                const isSelected = m.id === selectedMemberId;
                return (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => setSelectedMemberId(m.id)}
                    style={[styles.memberChip, isSelected && styles.memberChipActive]}
                  >
                    <View style={[styles.miniAvatar, isSelected && styles.miniAvatarActive]}>
                      <Text style={[styles.miniAvatarText, isSelected && { color: '#FFFFFF' }]}>
                        {m.fullName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View>
                      <Text style={[styles.memberChipName, isSelected && styles.memberChipNameActive]}>
                        {m.fullName}
                      </Text>
                      <Text style={styles.memberChipRel}>
                        {m.relationship} {m.pregnant ? '(ANC)' : ''}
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
                {selectedMember.pregnant ? 'Antenatal care detected' : 'High clinical watch'}: Assigned high priority in the allocation engine.
              </Text>
            </View>
          )}
        </View>

        {/* 2. Healthcare Service Needed */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>2. Required Healthcare Services</Text>
          <Text style={styles.subtext}>You may select multiple services for this visit:</Text>

          <View style={styles.servicesGrid}>
            {SERVICES_CATALOG.map((svc) => {
              const isSelected = selectedServices.includes(svc.title);
              return (
                <TouchableOpacity
                  key={svc.id}
                  style={[styles.serviceOption, isSelected && styles.serviceOptionActive]}
                  onPress={() => toggleService(svc.title)}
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

        {/* 3. Availability / Preferred Time Slot */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>3. Preferred Time Availability</Text>
          <Text style={styles.subtext}>
            ASHA workers visit households during your chosen availability window:
          </Text>

          {/* Date Selector with Real Dates & Availability Status */}
          <View style={styles.dateSelectorRow}>
            {datesConfig.options.map((d) => {
              const isSelected = selectedDate === d.key;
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
                    {d.label}
                  </Text>
                  <Text
                    style={[
                      styles.dateChipSub,
                      isSelected && styles.dateChipSubActive,
                      !d.available && styles.dateChipSubDisabled,
                    ]}
                  >
                    {d.available ? d.dateStr : 'Closed'}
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
                Same-day booking cutoff has passed (ASHA hours 8:30 AM – 5:00 PM). Booking is scheduled for Tomorrow.
              </Text>
            </View>
          )}

          {/* Time Slot Cards in Chronological Order with Real-Time Availability */}
          <View style={styles.timeSlotList}>
            {TIME_SLOTS.map((slot) => {
              const isSelected = selectedSlot.id === slot.id;
              const status = getSlotAvailability(slot, selectedDate);
              const isAvailable = status.available;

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
                          <Text style={styles.expiredBadgeText}>Passed</Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.slotNote,
                        !isAvailable && { color: '#94A3B8' },
                      ]}
                    >
                      {!isAvailable ? 'Booking window closed for today' : slot.note}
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
            <Text style={styles.sectionTitle}>4. Doorstep Visit Address</Text>
            {doorstepGps ? (
              <View style={styles.gpsActiveBadge}>
                <Ionicons name="checkmark-circle" size={12} color="#059669" />
                <Text style={styles.gpsActiveBadgeText}>GPS Pinned</Text>
              </View>
            ) : null}
          </View>
          <View style={styles.addressBox}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.addressText}>{user?.address}</Text>
              <Text style={styles.wardText}>
                {user?.village || user?.serviceArea} {user?.pincode ? `· Pincode ${user?.pincode}` : ''}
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
                    <Text style={styles.gpsCoordsLabel}>Turn-by-Turn GPS Ready</Text>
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
                      <Text style={styles.btnRePinGpsText}>Re-pin</Text>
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
                      Pin Live Doorstep GPS (Recommended)
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
            <Text style={styles.gpsHelpText}>
              Allows the visiting health worker to navigate directly to your house doorstep via turn-by-turn routing.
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
                <Text style={styles.bookBtnText}>Confirm Visit Request</Text>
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
        badgeTag="DOORSTEP VISIT SCHEDULED"
        title="Request Submitted! 🎉"
        message={`Your visit request has been logged. The Smart Allocation Engine is matching an available ASHA worker for your doorstep.`}
        bulletPoints={[
          `Time Window: ${selectedSlot.label}`,
          `Service: ${selectedServices.join(', ')}`,
          `Recipient: ${selectedMember?.fullName || 'Family Member'}`,
        ]}
        primaryButtonText="View Visit Status"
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
