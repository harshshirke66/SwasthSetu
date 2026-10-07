import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { fetchVaccinesCatalog, VaccineItem } from '../../lib/api';
import { useLanguage } from '../../lib/i18n';

export default function VaccinesScreen() {
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const [govtVaccines, setGovtVaccines] = useState<VaccineItem[]>([]);
  const [pvtVaccines, setPvtVaccines] = useState<VaccineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'GOVERNMENT' | 'PRIVATE'>('GOVERNMENT');

  const loadVaccines = async () => {
    try {
      const data = await fetchVaccinesCatalog();
      setGovtVaccines(data.governmentVaccines);
      setPvtVaccines(data.privateVaccines);
    } catch (err) {
      console.warn('Vaccines load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadVaccines();
  }, []);

  const currentList = activeTab === 'GOVERNMENT' ? govtVaccines : pvtVaccines;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Top Header */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, Platform.OS === 'ios' ? 52 : 44) }]}>
        <View style={styles.titleRow}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.headerTitle}>{t.vaccinesTitle}</Text>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{currentList.length}</Text>
              </View>
            </View>
            <Text style={styles.headerSub}>
              {t.vaccinesSub}
            </Text>
          </View>
        </View>

        {/* Dual Category Toggle */}
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[styles.toggleBtn, activeTab === 'GOVERNMENT' && styles.toggleBtnActive]}
            activeOpacity={0.8}
            onPress={() => setActiveTab('GOVERNMENT')}
          >
            <Ionicons
              name="shield-checkmark"
              size={15}
              color={activeTab === 'GOVERNMENT' ? '#FFFFFF' : '#64748B'}
            />
            <Text style={[styles.toggleBtnText, activeTab === 'GOVERNMENT' && styles.toggleBtnTextActive]}>
              {t.govtTab}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.toggleBtn, activeTab === 'PRIVATE' && styles.toggleBtnActive]}
            activeOpacity={0.8}
            onPress={() => setActiveTab('PRIVATE')}
          >
            <Ionicons
              name="medkit"
              size={15}
              color={activeTab === 'PRIVATE' ? '#FFFFFF' : '#64748B'}
            />
            <Text style={[styles.toggleBtnText, activeTab === 'PRIVATE' && styles.toggleBtnTextActive]}>
              {t.pvtTab}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Vaccine Cards */}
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
                loadVaccines();
              }}
            />
          }
        >
          {/* Informative Notice Banner */}
          <View
            style={[
              styles.noticeCard,
              activeTab === 'GOVERNMENT'
                ? { backgroundColor: '#F0FDFA', borderColor: '#CCFBF1' }
                : { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
            ]}
          >
            <Ionicons
              name={activeTab === 'GOVERNMENT' ? 'shield-checkmark' : 'alert-circle'}
              size={18}
              color={activeTab === 'GOVERNMENT' ? '#0F766E' : '#D97706'}
            />
            <Text
              style={[
                styles.noticeText,
                activeTab === 'GOVERNMENT'
                  ? { color: '#115E59' }
                  : { color: '#92400E' },
              ]}
            >
              {activeTab === 'GOVERNMENT'
                ? 'Government vaccinations are 100% FREE. Administered by certified ASHA/ANM health workers at your doorstep or primary health centre.'
                : 'Private optional vaccines are indicative estimates and vary by private hospital or clinic charges.'}
            </Text>
          </View>

          {currentList.map((v) => (
            <View key={v.id} style={styles.vaccineCard}>
              <View style={styles.cardHeader}>
                <LinearGradient
                  colors={v.isGovernment ? ['#0F766E', '#14B8A6'] : ['#6366F1', '#4F46E5']}
                  style={styles.vaccineIconCircle}
                >
                  <Ionicons
                    name={v.isGovernment ? 'shield-checkmark' : 'medkit'}
                    size={18}
                    color="#FFFFFF"
                  />
                </LinearGradient>

                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.vaccineName}>{v.name}</Text>
                  <Text style={styles.targetDisease}>{t.diseasePrevented}: {v.targetDisease}</Text>
                </View>

                <View
                  style={[
                    styles.costBadge,
                    v.isGovernment
                      ? { backgroundColor: '#D1FAE5' }
                      : { backgroundColor: '#EEF2FF' },
                  ]}
                >
                  <Text
                    style={[
                      styles.costBadgeText,
                      v.isGovernment ? { color: '#065F46' } : { color: '#4338CA' },
                    ]}
                  >
                    {v.isGovernment ? (language === 'mr' ? 'मोफत' : language === 'hi' ? 'निःशुल्क' : 'FREE') : v.cost}
                  </Text>
                </View>
              </View>

              {/* Timing Box */}
              <View style={styles.timingBox}>
                <Ionicons name="calendar" size={14} color="#0F766E" />
                <Text style={styles.timingText}>
                  {t.recommendedAge}: <Text style={{ fontWeight: '800' }}>{v.recommendedAge}</Text>
                </Text>
              </View>

              {/* Dosage Line */}
              <View style={styles.dosesRow}>
                <Text style={styles.dosesLabel}>{t.doses}: </Text>
                <Text style={styles.dosesValue}>{v.doses}</Text>
              </View>

              <Text style={styles.importanceText}>{v.importance}</Text>

              {/* Card Footer with Provider and Book Action */}
              <View style={styles.cardFooter}>
                <View style={styles.providerBox}>
                  <Ionicons name="location-outline" size={13} color="#64748B" />
                  <Text style={styles.providerText} numberOfLines={1}>
                    {v.providerInfo || (v.isGovernment ? (language === 'mr' ? 'आशा सेविका व प्राथमिक आरोग्य केंद्र' : language === 'hi' ? 'आशा कार्यकर्ता व प्राथमिक स्वास्थ्य केंद्र' : 'Doorstep ASHA & Primary Health Centers') : (language === 'mr' ? 'खाजगी दवाखाने' : language === 'hi' ? 'प्राइवेट क्लीनिक' : 'Private Clinics'))}
                  </Text>
                </View>

                {v.isGovernment && (
                  <TouchableOpacity
                    style={styles.bookDoseBtn}
                    activeOpacity={0.8}
                    onPress={() => router.push('/book-service')}
                  >
                    <Text style={styles.bookDoseBtnText}>{language === 'mr' ? 'डोस विनंती' : language === 'hi' ? 'टीका अनुरोध' : 'Request Dose'}</Text>
                    <Ionicons name="arrow-forward" size={12} color="#0F766E" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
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
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  countPill: {
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  countPillText: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '800',
  },
  headerSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 3,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 11,
    gap: 6,
  },
  toggleBtnActive: {
    backgroundColor: '#0F766E',
    ...shadow.card,
  },
  toggleBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  scrollContent: {
    padding: 18,
    gap: 14,
    paddingBottom: 40,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    marginBottom: 2,
  },
  noticeText: {
    flex: 1,
    fontSize: 11.5,
    lineHeight: 17,
    fontWeight: '600',
  },
  vaccineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 10,
  },
  vaccineIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadow.card,
  },
  vaccineName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 19,
  },
  targetDisease: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  costBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  costBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  timingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  timingText: {
    fontSize: 11.5,
    color: '#0F766E',
    fontWeight: '500',
  },
  dosesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dosesLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
  },
  dosesValue: {
    fontSize: 11.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  importanceText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontWeight: '400',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  providerBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  providerText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  bookDoseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  bookDoseBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
});
