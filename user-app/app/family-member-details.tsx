import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';
import { DigitalAbhaCard } from '../components/DigitalAbhaCard';
import {
  deleteFamilyMember,
  FamilyMember,
  fetchFamilyMembers,
  getStoredUser,
  isChildTrackMember,
  UserProfile,
} from '../lib/api';
import { useLanguage, translateRelationship, translateGender } from '../lib/i18n';

export default function FamilyMemberDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, tName, language } = useLanguage();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [member, setMember] = useState<FamilyMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = () => {
    if (!member || !user) return;
    if (member.relationship.toLowerCase() === 'self') {
      Alert.alert(
        language === 'mr' ? 'सूचना' : language === 'hi' ? 'सूचना' : 'Notice',
        t.cannotDeleteSelf
      );
      return;
    }

    const memberSummary = `${tName(member.fullName)} (${translateRelationship(member.relationship, language)})`;

    if (Platform.OS === 'web') {
      if (
        typeof window !== 'undefined' &&
        window.confirm(`${t.deleteMemberConfirmTitle}\n\n${memberSummary}`)
      ) {
        doDelete();
      }
      return;
    }

    Alert.alert(
      t.deleteMemberConfirmTitle,
      `${t.deleteMemberConfirmMsg}\n\n• ${memberSummary}`,
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.deleteMember,
          style: 'destructive',
          onPress: doDelete,
        },
      ]
    );
  };

  const doDelete = async () => {
    if (!member || !user) return;
    setDeleting(true);
    try {
      const res = await deleteFamilyMember(member.id, user.id);
      if (res.success) {
        Alert.alert(
          language === 'mr' ? 'यशस्वी' : language === 'hi' ? 'सफल' : 'Success',
          `${tName(member.fullName)} - ${t.deleteMemberSuccess}`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
        if (Platform.OS === 'web') {
          router.back();
        }
      } else {
        Alert.alert(
          language === 'mr' ? 'त्रुटी' : language === 'hi' ? 'त्रुटि' : 'Error',
          res.error || 'Failed to remove family member.'
        );
      }
    } catch (err: any) {
      Alert.alert(
        language === 'mr' ? 'त्रुटी' : language === 'hi' ? 'त्रुटि' : 'Error',
        err.message || 'Network error.'
      );
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    async function load() {
      try {
        const stored = await getStoredUser();
        if (!stored) return;
        setUser(stored);
        const members = await fetchFamilyMembers(stored.id);
        const found = members.find((m) => m.id === id);
        setMember(found || null);
      } catch (err) {
        console.warn('Failed to load member details:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!member) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={{ color: colors.inkSoft }}>Family member not found.</Text>
        <TouchableOpacity style={{ marginTop: 12 }} onPress={() => router.back()}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Top App Bar */}
        <View style={styles.topNav}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>{t.healthDossier}</Text>
          {member.relationship.toLowerCase() !== 'self' ? (
            <TouchableOpacity
              style={styles.dossierDeleteBtn}
              onPress={confirmDelete}
              disabled={deleting}
              accessibilityLabel={`Delete ${tName(member.fullName)}`}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#FCA5A5" />
              ) : (
                <Ionicons name="trash-outline" size={19} color="#FCA5A5" />
              )}
            </TouchableOpacity>
          ) : (
            <View style={{ width: 38 }} />
          )}
        </View>

        {/* Profile Card */}
        <LinearGradient
          colors={[colors.primaryDark, colors.primary]}
          style={styles.profileHeader}
        >
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarTextLarge}>{tName(member.fullName).charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.nameHeader}>{tName(member.fullName)}</Text>
          <Text style={styles.subHeader}>
            {translateRelationship(member.relationship, language)} · {member.age} {language === 'mr' ? 'वर्षे' : language === 'hi' ? 'वर्ष' : 'Years'} · {translateGender(member.gender, language)}
          </Text>

          <View style={styles.headerPillsRow}>
            {member.bloodGroup && (
              <View style={styles.headerPill}>
                <Ionicons name="water" size={12} color="#FDE047" />
                <Text style={styles.headerPillText}>
                  {language === 'mr' ? 'रक्तगट:' : language === 'hi' ? 'रक्त:' : 'Blood:'} {member.bloodGroup}
                </Text>
              </View>
            )}
            {isChildTrackMember(member) && (
              <View style={[styles.headerPill, { backgroundColor: 'rgba(45, 212, 191, 0.35)' }]}>
                <Ionicons name="happy-outline" size={12} color="#CCFBF1" />
                <Text style={styles.headerPillText}>Child</Text>
              </View>
            )}
            {member.nutritionRisk && (
              <View style={[styles.headerPill, { backgroundColor: 'rgba(245, 158, 11, 0.4)' }]}>
                <Ionicons name="nutrition" size={12} color="#FEF3C7" />
                <Text style={styles.headerPillText}>Nutrition risk</Text>
              </View>
            )}
            {member.pregnant && (
              <View style={[styles.headerPill, { backgroundColor: 'rgba(236, 72, 153, 0.3)' }]}>
                <Ionicons name="heart" size={12} color="#FCE7F3" />
                <Text style={styles.headerPillText}>
                  {t.tagExpecting || (language === 'mr' ? 'गरोदर' : language === 'hi' ? 'गर्भवती' : 'Pregnant')}
                </Text>
              </View>
            )}
            {member.highRisk && (
              <View style={[styles.headerPill, { backgroundColor: 'rgba(239, 68, 68, 0.3)' }]}>
                <Ionicons name="warning" size={12} color="#FEE2E2" />
                <Text style={styles.headerPillText}>
                  {t.tagHighRisk || (language === 'mr' ? 'उच्च वैद्यकीय जोखीम' : language === 'hi' ? 'उच्च चिकित्सीय जोखिम' : 'High Clinical Risk')}
                </Text>
              </View>
            )}
          </View>
        </LinearGradient>

        {/* Health ID & Vitals Overview — universal ABHA card for everyone (incl. children) */}
        <View style={styles.body}>
          <DigitalAbhaCard member={member} user={user} showActions={true} />

          {isChildTrackMember(member) ? (
            <TouchableOpacity
              style={styles.childCardCta}
              activeOpacity={0.88}
              onPress={() =>
                router.push({
                  pathname: '/child-health-card',
                  params: { memberId: member.id },
                } as any)
              }
            >
              <View style={styles.childCardIcon}>
                <Ionicons name="nutrition-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.childCardTitle}>Growth & nutrition records</Text>
                <Text style={styles.childCardSub}>
                  Visit history, UIP schedule and check-ups (not a separate ID card)
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.inkFaint} />
            </TouchableOpacity>
          ) : null}

          {member.notes && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>
                {t.clinicalNotes || (language === 'mr' ? 'वैद्यकीय नोंदी / इतिहास' : language === 'hi' ? 'क्लीनिकल नोट्स / मेडिकल इतिहास' : 'Clinical Notes / Medical History')}
              </Text>
              <Text style={styles.infoVal}>{member.notes}</Text>
            </View>
          )}

          {/* Past Doorstep Visit Records */}
          <Text style={styles.sectionHeading}>
            {t.fieldWorkerVisits || (language === 'mr' ? 'आरोग्य सेविका भेट नोंदी' : language === 'hi' ? 'स्वास्थ्य कार्यकर्ता गृह-भेंट रिकॉर्ड' : 'Field Worker Visit Records')}
          </Text>

          {(!member.visits || member.visits.length === 0) ? (
            <View style={styles.emptyVisitsBox}>
              <Ionicons name="calendar-outline" size={32} color={colors.inkFaint} />
              <Text style={styles.emptyVisitsTitle}>
                {t.noVisitsRecorded || (language === 'mr' ? 'अद्याप कोणतीही भेट नोंदवलेली नाही' : language === 'hi' ? 'अभी तक कोई भेंट दर्ज नहीं की गई' : 'No Visits Recorded Yet')}
              </Text>
              <Text style={styles.emptyVisitsSub}>
                {t.noVisitsRecordedSub || (language === 'mr' ? 'जेव्हा नियुक्त आशा सेविका तपासणी पूर्ण करतील, तेव्हा बीपी, ऑक्सिजन, वजन येथे दिसतील.' : language === 'hi' ? 'जब नियुक्त आशा कार्यकर्ता जांच पूरी करेंगी, तो बीपी, ऑक्सीजन व वजन यहां दिखेंगे।' : 'When an assigned ASHA worker completes a physical checkup, verified vitals (BP, SpO2, Weight) will appear here.')}
              </Text>
            </View>
          ) : (
            member.visits.map((v, i) => (
              <View key={v.id || i} style={styles.visitRecordCard}>
                <View style={styles.visitRecordTop}>
                  <View>
                    <Text style={styles.visitDate}>
                      {language === 'mr' ? 'भेट दिनांक' : language === 'hi' ? 'भेंट तारीख' : 'Visit on'} {new Date(v.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                    <Text style={styles.proofVerifiedTag}>
                      ✓ {language === 'mr' ? 'GPS सत्यापित' : language === 'hi' ? 'GPS सत्यापित' : 'GPS Verified'} ({Math.round(v.distanceFromHousehold ?? 0)}m {language === 'mr' ? 'घरापासून' : language === 'hi' ? 'घर से' : 'from Doorstep'})
                    </Text>
                  </View>
                </View>

                {/* Vitals Grid */}
                <View style={styles.vitalsGrid}>
                  {v.bp && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>
                        {language === 'mr' ? 'रक्तदाब' : language === 'hi' ? 'रक्तचाप' : 'Blood Pressure'}
                      </Text>
                      <Text style={styles.vitalValue}>{v.bp} mmHg</Text>
                    </View>
                  )}
                  {v.spo2 && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>
                        {language === 'mr' ? 'ऑक्सिजन (SpO2)' : language === 'hi' ? 'ऑक्सीजन (SpO2)' : 'Oxygen (SpO2)'}
                      </Text>
                      <Text style={styles.vitalValue}>{v.spo2}%</Text>
                    </View>
                  )}
                  {v.temperature && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>
                        {language === 'mr' ? 'तापमान' : language === 'hi' ? 'तापमान' : 'Temperature'}
                      </Text>
                      <Text style={styles.vitalValue}>{v.temperature} °F</Text>
                    </View>
                  )}
                  {v.weight && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>
                        {language === 'mr' ? 'वजन' : language === 'hi' ? 'वजन' : 'Weight'}
                      </Text>
                      <Text style={styles.vitalValue}>{v.weight} kg</Text>
                    </View>
                  )}
                </View>

                {v.symptoms ? (
                  <View style={styles.symptomsBox}>
                    <Text style={styles.symptomsLabel}>
                      {language === 'mr' ? 'आढळलेली लक्षणे:' : language === 'hi' ? 'देखे गए लक्षण:' : 'Symptoms Observed:'}
                    </Text>
                    <Text style={styles.symptomsText}>{v.symptoms}</Text>
                  </View>
                ) : null}

                {v.notes ? (
                  <Text style={styles.visitNotes}>“{v.notes}”</Text>
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating CTA to Book Service */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.bookBtn}
          activeOpacity={0.88}
          onPress={() =>
            router.push({
              pathname: '/book-service',
              params: isChildTrackMember(member)
                ? {
                    familyMemberId: member.id,
                    service: 'Newborn Check-up',
                    prefillServices:
                      'Newborn Check-up,Growth Monitoring,Nutrition Counselling',
                    priority: 'HIGH',
                  }
                : { familyMemberId: member.id },
            })
          }
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            style={styles.bookGradient}
          >
            <Ionicons name="calendar" size={18} color="#FFFFFF" />
            <Text style={styles.bookBtnText}>
              {isChildTrackMember(member)
                ? `Book check-up for ${tName(member.fullName).split(' ')[0]}`
                : language === 'mr'
                ? `${tName(member.fullName).split(' ')[0]} यांच्यासाठी भेट बुक करा`
                : language === 'hi'
                ? `${tName(member.fullName).split(' ')[0]} के लिए गृह-भेंट बुक करें`
                : `Book Healthcare Visit for ${tName(member.fullName).split(' ')[0]}`}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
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
    paddingBottom: 100,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 50,
    paddingBottom: spacing.sm,
    backgroundColor: colors.primaryDark,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dossierDeleteBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileHeader: {
    alignItems: 'center',
    paddingBottom: 28,
    paddingHorizontal: spacing.lg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    ...shadow.card,
  },
  avatarTextLarge: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.primary,
  },
  nameHeader: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subHeader: {
    fontSize: 13,
    color: '#CCFBF1',
    marginTop: 2,
  },
  headerPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  headerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  headerPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: 12,
  },
  childCardCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#99F6E4',
    ...shadow.card,
  },
  childCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  childCardSub: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  infoCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadow.card,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
    marginBottom: 4,
  },
  infoValHighlight: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.violet,
    letterSpacing: 0.5,
  },
  infoVal: {
    fontSize: 13,
    color: colors.ink,
    lineHeight: 18,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 8,
  },
  emptyVisitsBox: {
    backgroundColor: colors.surface,
    padding: 24,
    borderRadius: radius.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyVisitsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    marginTop: 8,
  },
  emptyVisitsSub: {
    fontSize: 12,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  visitRecordCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    ...shadow.card,
  },
  visitRecordTop: {
    marginBottom: 10,
  },
  visitDate: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  proofVerifiedTag: {
    fontSize: 11,
    color: colors.green,
    fontWeight: '700',
    marginTop: 2,
  },
  vitalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  vitalItem: {
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primarySoft,
  },
  vitalLabel: {
    fontSize: 10,
    color: colors.inkSoft,
  },
  vitalValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: 1,
  },
  symptomsBox: {
    backgroundColor: colors.bg,
    padding: 8,
    borderRadius: radius.sm,
    marginBottom: 6,
  },
  symptomsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  symptomsText: {
    fontSize: 12,
    color: colors.ink,
    marginTop: 2,
  },
  visitNotes: {
    fontSize: 12,
    fontStyle: 'italic',
    color: colors.inkSoft,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bookBtn: {
    borderRadius: radius.md,
    overflow: 'hidden',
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
    fontSize: 14,
    fontWeight: '800',
  },
});
