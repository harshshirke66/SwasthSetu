import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, radius, shadow, spacing } from "../../constants/theme";
import { getEarningsSummary, getAllVisits, getWorkerPayments, Visit, WorkerPayment } from "../../database/database";

function formatDate(value: string) {
  const date = new Date(value);
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const [summary, setSummary] = useState({ verified: 0, pending: 0, verifiedVisits: 0, pendingVisits: 0 });
  const [visits, setVisits] = useState<Visit[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [payments, setPayments] = useState<WorkerPayment[]>([]);

  const load = useCallback(async () => {
    const nextSummary = await getEarningsSummary();
    const nextVisits = await getAllVisits();
    const nextPayments = await getWorkerPayments();
    setSummary(nextSummary);
    setVisits(nextVisits.slice(0, 12));
    setPayments(nextPayments);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load().catch((error) => console.error("Unable to load earnings:", error));
    }, [load])
  );

  const refresh = async () => {
    setRefreshing(true);
    try { await load(); } finally { setRefreshing(false); }
  };

  const totalVisits = summary.verifiedVisits + summary.pendingVisits;
  const totalAmount = summary.verified + summary.pending;
  const avgPerVisit = totalVisits > 0 ? Math.round(totalAmount / totalVisits) : 50;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
    >
      <LinearGradient colors={[colors.primaryDark, colors.primary]} style={[styles.hero, { paddingTop: Math.max(insets.top + 14, 50) }]}>
        <View style={styles.heroCircle} />
        <Text style={styles.heroEyebrow}>Eligible incentive balance</Text>
        <Text style={styles.heroAmount}>₹{summary.verified.toLocaleString("en-IN")}</Text>
        <View style={styles.heroRow}>
          <View style={styles.heroPill}>
            <Ionicons name="checkmark-circle" size={15} color="#A7F3D0" />
            <Text style={styles.heroPillText}>{summary.verifiedVisits} verified visits</Text>
          </View>
          <View style={styles.heroPill}>
            <Ionicons name="time" size={15} color={colors.accent} />
            <Text style={styles.heroPillText}>₹{summary.pending} pending</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.statsCard}>
        <View style={styles.stat}>
          <Text style={styles.statValue}>{totalVisits}</Text>
          <Text style={styles.statLabel}>Total visits</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>₹{totalAmount.toLocaleString("en-IN")}</Text>
          <Text style={styles.statLabel}>Calculated</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat}>
          <Text style={styles.statValue}>₹{avgPerVisit}</Text>
          <Text style={styles.statLabel}>Avg / visit</Text>
        </View>
      </View>

      <View style={styles.infoBanner}>
        <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
        <Text style={styles.infoText}>Only verified visits with valid GPS proof are approved for NHM disbursement. Direct bank transfer is processed monthly following PHC Medical Officer audit.</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Visit incentive ledger</Text>
            <Text style={styles.sectionSubtitle}>Every visit is tracked separately</Text>
          </View>
          <View style={styles.countBadge}><Text style={styles.countText}>{visits.length}</Text></View>
        </View>

        {visits.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="wallet-outline" size={32} color={colors.primary} />
            <Text style={styles.emptyTitle}>No incentives yet</Text>
            <Text style={styles.emptyText}>Complete a verified household visit and your incentive will appear here.</Text>
          </View>
        ) : visits.map((visit) => {
          const eligible = visit.incentiveStatus === "eligible";
          const proofVerified = visit.proofStatus === "verified";
          return (
            <View key={visit.id} style={styles.entryCard}>
              <View style={[styles.entryIcon, { backgroundColor: proofVerified ? colors.primarySoft : colors.surfaceTint }]}>
                <Ionicons name={proofVerified ? "location" : "time-outline"} size={19} color={proofVerified ? colors.primary : colors.inkSoft} />
              </View>
              <View style={styles.entryBody}>
                <Text style={styles.entryTitle}>Household visit #{visit.id}</Text>
                <Text style={styles.entryMeta}>{formatDate(visit.createdAt)} · {proofVerified ? "GPS verified" : "Proof pending"}</Text>
              </View>
              <View style={styles.entryRight}>
                <Text style={styles.entryAmount}>₹{Number(visit.incentiveAmount ?? 0)}</Text>
                <Text style={[styles.entryStatus, { color: eligible ? colors.primary : colors.inkSoft }]}>{eligible ? "Eligible" : "Pending"}</Text>
              </View>
            </View>
          );
        })}
      </View>

      <View style={styles.paymentSection}>
        <Text style={styles.sectionTitle}>Payment history</Text>
        {payments.length === 0 ? (
          <View style={styles.paymentCard}>
            <View style={styles.paymentIcon}><Ionicons name="card-outline" size={22} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.paymentTitle}>No payments yet</Text>
              <Text style={styles.paymentText}>Approved payment batches will appear here with their status and transaction reference.</Text>
            </View>
          </View>
        ) : payments.map((payment) => (
          <View key={payment.id} style={styles.paymentCard}>
            <View style={styles.paymentIcon}><Ionicons name={payment.status === "paid" ? "checkmark-circle" : "card-outline"} size={22} color={colors.primary} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.paymentTitle}>₹{Number(payment.amount).toLocaleString("en-IN")}</Text>
              <Text style={styles.paymentText}>{formatDate(payment.period_start)} – {formatDate(payment.period_end)} · {payment.status}</Text>
              {payment.transaction_reference ? <Text style={styles.paymentReference}>{payment.transaction_reference}</Text> : null}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 40 },
  hero: { paddingTop: 60, paddingHorizontal: spacing.lg, paddingBottom: 34, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg, overflow: "hidden" },
  heroCircle: { position: "absolute", width: 190, height: 190, borderRadius: 95, right: -55, top: -75, backgroundColor: "rgba(255,255,255,0.06)" },
  heroEyebrow: { color: colors.primarySoft, fontSize: 13, fontWeight: "700" },
  heroAmount: { color: colors.surface, fontSize: 40, fontWeight: "900", marginTop: 7, letterSpacing: -1 },
  heroRow: { flexDirection: "row", marginTop: 20, gap: 10 },
  heroPill: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.1)", borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 7 },
  heroPillText: { color: colors.surface, fontSize: 11, fontWeight: "700", marginLeft: 6 },
  statsCard: { flexDirection: "row", alignItems: "center", marginHorizontal: spacing.lg, marginTop: -18, backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.md, ...shadow.floating },
  stat: { flex: 1, alignItems: "center" },
  statValue: { color: colors.ink, fontSize: 17, fontWeight: "900" },
  statLabel: { color: colors.inkFaint, fontSize: 10.5, marginTop: 3 },
  divider: { width: 1, height: 32, backgroundColor: colors.border },
  infoBanner: { flexDirection: "row", marginHorizontal: spacing.lg, marginTop: spacing.lg, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "flex-start" },
  infoText: { flex: 1, marginLeft: 10, color: colors.primaryDark, fontSize: 11.5, lineHeight: 17 },
  section: { marginHorizontal: spacing.lg, marginTop: spacing.xl },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  sectionSubtitle: { color: colors.inkFaint, fontSize: 11.5, marginTop: 3 },
  countBadge: { backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  countText: { color: colors.primaryDark, fontSize: 11, fontWeight: "800" },
  entryCard: { flexDirection: "row", alignItems: "center", marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.surface, borderRadius: radius.md, ...shadow.card },
  entryIcon: { width: 40, height: 40, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  entryBody: { flex: 1, marginLeft: 11 },
  entryTitle: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  entryMeta: { color: colors.inkFaint, fontSize: 10.5, marginTop: 3 },
  entryRight: { alignItems: "flex-end", marginLeft: 8 },
  entryAmount: { color: colors.ink, fontSize: 14, fontWeight: "900" },
  entryStatus: { fontSize: 10, fontWeight: "800", marginTop: 2 },
  emptyCard: { marginTop: spacing.md, padding: spacing.xl, backgroundColor: colors.surface, borderRadius: radius.lg, alignItems: "center", ...shadow.card },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: "800", marginTop: 10 },
  emptyText: { color: colors.inkSoft, fontSize: 11.5, lineHeight: 17, textAlign: "center", marginTop: 5 },
  paymentSection: { marginHorizontal: spacing.lg, marginTop: spacing.lg },
  paymentCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.sm, ...shadow.card, borderWidth: 1, borderColor: colors.border },
  paymentIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center", marginRight: 12 },
  paymentTitle: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  paymentText: { color: colors.inkSoft, fontSize: 11.5, lineHeight: 16, marginTop: 2 },
  paymentReference: { color: colors.primary, fontSize: 10.5, fontWeight: "800", marginTop: 5 },
});
