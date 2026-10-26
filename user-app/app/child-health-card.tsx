import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';
import {
  buildLocalGrowthCard,
  fetchChildHealthCard,
  fetchFamilyMembers,
  getStoredUser,
} from '../lib/api';

type CardPayload = {
  type: string;
  disclaimer: string;
  childHealthCardId: string | null;
  officialAbhaId: string | null;
  hasOfficialAbha?: boolean;
  referralPacket?: string;
  member: {
    id: string;
    fullName: string;
    age: string;
    gender: string;
    relationship: string;
    dateOfBirth: string | null;
    memberCategory: string;
    birthWeight: string | null;
    feedingType: string | null;
    nutritionRisk: boolean;
    nextCheckupDue: string | null;
    checkupOverdue: boolean;
    referralStatus: string;
    lastLengthCm: string | null;
    lastWeightKg: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
  };
  household: {
    fullName: string;
    phone: string;
    village: string;
    serviceArea: string;
  };
  audit?: {
    nutritionRiskFlaggedAt: string | null;
    nutritionRiskFlaggedBy: string | null;
    nutritionResolvedAt: string | null;
    nutritionResolvedBy: string | null;
    nutritionRiskReasons: string | null;
  };
  uipSchedule?: Array<{
    id: string;
    name: string;
    recommendedAge: string;
    targetDisease: string;
    status: 'DUE' | 'UPCOMING' | 'GIVEN' | 'OVERDUE';
  }>;
  growthHistory: Array<{
    id: string;
    date: string;
    weightKg: string | null;
    lengthCm: string | null;
    muacCm: string | null;
    feedingHistory: string | null;
    malnutritionRisk: boolean;
    workerName: string | null;
  }>;
  visitHistory: Array<{
    id: string;
    date: string;
    weight: string | null;
    lengthCm: string | null;
    malnutritionRisk: boolean;
    referralNeeded: boolean;
    followUpDueDate: string | null;
    notes: string | null;
    workerName?: string;
  }>;
  upcomingCheckups: Array<{
    id: string;
    status: string;
    preferredDate?: string | null;
    requestedServices?: string[];
    priority?: string;
  }>;
};

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function ChildHealthCardScreen() {
  const { memberId } = useLocalSearchParams<{ memberId: string }>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [card, setCard] = useState<CardPayload | null>(null);

  const load = useCallback(async () => {
    const id = Array.isArray(memberId) ? memberId[0] : memberId;
    if (!id) {
      setError('Missing member id.');
      setLoading(false);
      return;
    }
    try {
      const user = await getStoredUser();
      if (!user) {
        setError('Please log in again.');
        return;
      }

      // 1) Always try local family roster first so screen never goes blank
      const members = await fetchFamilyMembers(user.id);
      const localMember = members.find((m) => m.id === id);
      if (localMember) {
        setCard(buildLocalGrowthCard(localMember, user));
        setError('');
      }

      // 2) Enrich from API when available (UIP schedule, audit, etc.)
      const res = await fetchChildHealthCard(id, user.id);
      if (res.success && res.card) {
        setCard(res.card);
        setError('');
      } else if (!localMember) {
        setError(res.error || 'Could not load growth & nutrition records.');
      }
      // If local card already shown, ignore API failure quietly
    } catch (e: any) {
      if (!card) setError(e?.message || 'Network error.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [memberId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!card) {
    return (
      <View style={[styles.container, styles.center, { padding: spacing.lg }]}>
        <Ionicons name="alert-circle-outline" size={40} color={colors.inkFaint} />
        <Text style={styles.errorTitle}>Growth records unavailable</Text>
        <Text style={styles.errorSub}>{error || 'Could not find this family member.'}</Text>
        <TouchableOpacity style={styles.backLink} onPress={() => router.back()}>
          <Text style={styles.backLinkText}>Go back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.backLink, { marginTop: 10 }]}
          onPress={() => {
            setLoading(true);
            load();
          }}
        >
          <Text style={styles.backLinkText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const m = card.member;
  const audit = card.audit;
  const dueVaccines = (card.uipSchedule || []).filter((v) =>
    ['DUE', 'OVERDUE'].includes(v.status)
  );
  const upcomingVaccines = (card.uipSchedule || []).filter((v) => v.status === 'UPCOMING').slice(0, 4);

  const shareReferralPacket = async () => {
    const text =
      card.referralPacket ||
      `SwasthSetu referral — ${m.fullName} (${card.childHealthCardId || 'child card'})`;
    try {
      await Share.share({ message: text, title: 'PHC Referral Summary' });
    } catch {
      Alert.alert('Share failed', 'Could not open the share sheet.');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.topNav}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>Growth & Nutrition</Text>
          <TouchableOpacity style={styles.navBtn} onPress={shareReferralPacket}>
            <Ionicons name="share-outline" size={18} color={colors.ink} />
          </TouchableOpacity>
        </View>

        <LinearGradient colors={[colors.primaryDark, colors.primary]} style={styles.heroCard}>
          <Text style={styles.heroEyebrow}>GROWTH & NUTRITION RECORDS</Text>
          <Text style={styles.heroName}>{m.fullName}</Text>
          <Text style={styles.heroMeta}>
            {m.memberCategory} · {m.age}
            {m.dateOfBirth ? ` · DOB ${m.dateOfBirth}` : ''}
          </Text>
          <View style={styles.cardIdPill}>
            <Ionicons name="card-outline" size={14} color="#CCFBF1" />
            <Text style={styles.cardIdText}>{card.childHealthCardId || 'Pending ID'}</Text>
          </View>
          <Text style={styles.disclaimer}>{card.disclaimer}</Text>
        </LinearGradient>

        <View style={styles.abhaBanner}>
          {card.hasOfficialAbha || card.officialAbhaId ? (
            <Text style={styles.abhaBannerText}>Official ABHA linked: {card.officialAbhaId}</Text>
          ) : (
            <Text style={styles.abhaBannerText}>
              SwasthSetu card only — official ABHA not linked (no fake ABHA generated).
            </Text>
          )}
        </View>

        {(m.nutritionRisk || m.checkupOverdue) && (
          <View style={styles.alertBanner}>
            <Ionicons name="warning" size={18} color="#92400E" />
            <Text style={styles.alertText}>
              {m.nutritionRisk ? 'Nutrition risk flagged. ' : ''}
              {m.checkupOverdue
                ? `Check-up overdue (due ${m.nextCheckupDue}).`
                : m.nextCheckupDue
                  ? `Next check-up due ${m.nextCheckupDue}.`
                  : ''}
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Guardian & basics</Text>
          <View style={styles.infoGrid}>
            <InfoChip label="Guardian" value={m.guardianName || card.household.fullName} />
            <InfoChip label="Phone" value={m.guardianPhone || card.household.phone} />
            <InfoChip label="Birth weight" value={m.birthWeight ? `${m.birthWeight} kg` : '—'} />
            <InfoChip label="Feeding" value={m.feedingType?.replace(/_/g, ' ') || '—'} />
            <InfoChip label="Last weight" value={m.lastWeightKg ? `${m.lastWeightKg} kg` : '—'} />
            <InfoChip label="Last length" value={m.lastLengthCm ? `${m.lastLengthCm} cm` : '—'} />
            <InfoChip label="Referral" value={m.referralStatus || 'NONE'} />
            <InfoChip
              label="Next check-up"
              value={m.nextCheckupDue || 'Not scheduled'}
              danger={m.checkupOverdue}
            />
          </View>
        </View>

        {(audit?.nutritionRiskFlaggedBy || audit?.nutritionResolvedBy || audit?.nutritionRiskReasons) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Nutrition audit trail</Text>
            {audit.nutritionRiskReasons ? (
              <Text style={styles.listSub}>Reasons: {audit.nutritionRiskReasons}</Text>
            ) : null}
            {audit.nutritionRiskFlaggedBy ? (
              <Text style={styles.listSub}>
                Flagged by {audit.nutritionRiskFlaggedBy}
                {audit.nutritionRiskFlaggedAt
                  ? ` · ${fmtDate(audit.nutritionRiskFlaggedAt)}`
                  : ''}
              </Text>
            ) : null}
            {audit.nutritionResolvedBy ? (
              <Text style={styles.listSub}>
                Resolved by {audit.nutritionResolvedBy}
                {audit.nutritionResolvedAt ? ` · ${fmtDate(audit.nutritionResolvedAt)}` : ''}
              </Text>
            ) : null}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>UIP vaccination schedule</Text>
          {!(card.uipSchedule && card.uipSchedule.length) ? (
            <Text style={styles.emptyLine}>Vaccine catalog unavailable right now.</Text>
          ) : (
            <>
              {dueVaccines.length === 0 ? (
                <Text style={styles.emptyLine}>No vaccines currently due.</Text>
              ) : (
                dueVaccines.map((v) => (
                  <View key={v.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{v.name}</Text>
                      <Text style={styles.listSub}>
                        {v.recommendedAge} · {v.targetDisease}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.prioBadge,
                        v.status === 'OVERDUE' && { backgroundColor: colors.dangerSoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.prioText,
                          v.status === 'OVERDUE' && { color: colors.danger },
                        ]}
                      >
                        {v.status}
                      </Text>
                    </View>
                  </View>
                ))
              )}
              {upcomingVaccines.length > 0 ? (
                <Text style={[styles.listSub, { marginTop: 8 }]}>
                  Upcoming: {upcomingVaccines.map((v) => v.name).join(', ')}
                </Text>
              ) : null}
            </>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming check-ups</Text>
          {card.upcomingCheckups.length === 0 ? (
            <Text style={styles.emptyLine}>No open appointments. Book a doorstep visit below.</Text>
          ) : (
            card.upcomingCheckups.map((a) => (
              <View key={a.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{a.status.replace(/_/g, ' ')}</Text>
                  <Text style={styles.listSub}>
                    {a.preferredDate || 'Date TBD'}
                    {a.requestedServices?.length
                      ? ` · ${a.requestedServices.slice(0, 2).join(', ')}`
                      : ''}
                  </Text>
                </View>
                {a.priority && a.priority !== 'NORMAL' ? (
                  <View style={styles.prioBadge}>
                    <Text style={styles.prioText}>{a.priority}</Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Growth measurements</Text>
          {card.growthHistory.length === 0 ? (
            <Text style={styles.emptyLine}>Growth data will appear after ASHA visits.</Text>
          ) : (
            card.growthHistory.map((g) => (
              <View key={g.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{fmtDate(g.date)}</Text>
                  <Text style={styles.listSub}>
                    {[
                      g.weightKg ? `${g.weightKg} kg` : null,
                      g.lengthCm ? `${g.lengthCm} cm` : null,
                      g.muacCm ? `MUAC ${g.muacCm} cm` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No measurements'}
                    {g.workerName ? ` · ${g.workerName}` : ''}
                  </Text>
                </View>
                {g.malnutritionRisk ? (
                  <Ionicons name="alert-circle" size={18} color={colors.danger} />
                ) : null}
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Visit & nutrition history</Text>
          {card.visitHistory.length === 0 ? (
            <Text style={styles.emptyLine}>No visits recorded yet.</Text>
          ) : (
            card.visitHistory.map((v) => (
              <View key={v.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{fmtDate(v.date)}</Text>
                  <Text style={styles.listSub}>
                    {v.workerName || 'ASHA visit'}
                    {v.followUpDueDate ? ` · Follow-up ${v.followUpDueDate}` : ''}
                  </Text>
                  {v.notes ? (
                    <Text style={styles.notes} numberOfLines={2}>
                      {v.notes}
                    </Text>
                  ) : null}
                </View>
                {(v.malnutritionRisk || v.referralNeeded) && (
                  <View style={styles.riskDot} />
                )}
              </View>
            ))
          )}
        </View>

        <View style={{ height: 140 }} />
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.secondaryBtn} activeOpacity={0.88} onPress={shareReferralPacket}>
          <Ionicons name="medkit-outline" size={18} color={colors.primary} />
          <Text style={styles.secondaryBtnText}>Share PHC referral</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.bookBtn}
          activeOpacity={0.88}
          onPress={() =>
            router.push({
              pathname: '/book-service',
              params: {
                familyMemberId: m.id,
                service: 'Newborn Check-up',
                prefillServices: 'Newborn Check-up,Growth Monitoring,Nutrition Counselling',
                priority: 'HIGH',
              },
            } as any)
          }
        >
          <LinearGradient colors={[colors.primary, colors.primaryDark]} style={styles.bookGradient}>
            <Ionicons name="home" size={18} color="#FFFFFF" />
            <Text style={styles.bookBtnText}>Request doorstep check-up</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function InfoChip({
  label,
  value,
  danger,
}: {
  label: string;
  value: string;
  danger?: boolean;
}) {
  return (
    <View style={styles.chip}>
      <Text style={styles.chipLabel}>{label}</Text>
      <Text style={[styles.chipValue, danger && { color: colors.danger }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  scroll: { paddingBottom: 24 },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: 50,
    paddingBottom: spacing.sm,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  navTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  heroCard: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: '#99F6E4',
    marginBottom: 6,
  },
  heroName: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  heroMeta: { fontSize: 13, color: '#CCFBF1', marginTop: 4 },
  cardIdPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  cardIdText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  disclaimer: {
    marginTop: 12,
    fontSize: 11,
    lineHeight: 16,
    color: 'rgba(204,251,241,0.85)',
  },
  alertBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  alertText: { flex: 1, color: '#78350F', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  section: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 10,
  },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    width: '48%',
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.sm,
    padding: 10,
  },
  chipLabel: { fontSize: 10, fontWeight: '700', color: colors.inkFaint, textTransform: 'uppercase' },
  chipValue: { fontSize: 13, fontWeight: '700', color: colors.ink, marginTop: 2 },
  abhaNote: { marginTop: 10, fontSize: 11, color: colors.inkSoft, lineHeight: 16 },
  emptyLine: { fontSize: 13, color: colors.inkSoft },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
    gap: 8,
  },
  listTitle: { fontSize: 13, fontWeight: '700', color: colors.ink },
  listSub: { fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  notes: { fontSize: 11, color: colors.inkFaint, marginTop: 4, fontStyle: 'italic' },
  prioBadge: {
    backgroundColor: colors.coralSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  prioText: { fontSize: 10, fontWeight: '800', color: colors.coral },
  riskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.danger,
  },
  errorTitle: { marginTop: 12, fontSize: 16, fontWeight: '800', color: colors.ink },
  errorSub: { marginTop: 6, fontSize: 13, color: colors.inkSoft, textAlign: 'center' },
  backLink: { marginTop: 16 },
  backLinkText: { color: colors.primary, fontWeight: '700' },
  abhaBanner: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    backgroundColor: '#F0FDFA',
    borderRadius: radius.sm,
    padding: 10,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  abhaBannerText: { fontSize: 12, color: '#0F766E', fontWeight: '600', lineHeight: 16 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
    backgroundColor: 'rgba(248,250,252,0.96)',
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    gap: 8,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  secondaryBtnText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  bookBtn: { borderRadius: radius.md, overflow: 'hidden' },
  bookGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  bookBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
});
