import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';
import { DigitalAbhaCard } from '../components/DigitalAbhaCard';
import { FamilyMember, fetchFamilyMembers, getStoredUser, UserProfile } from '../lib/api';

export default function FamilyMemberDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [member, setMember] = useState<FamilyMember | null>(null);
  const [loading, setLoading] = useState(true);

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
          <Text style={styles.navTitle}>Health Dossier</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Profile Card */}
        <LinearGradient
          colors={[colors.primaryDark, colors.primary]}
          style={styles.profileHeader}
        >
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarTextLarge}>{member.fullName.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.nameHeader}>{member.fullName}</Text>
          <Text style={styles.subHeader}>
            {member.relationship} · {member.age} Years · {member.gender}
          </Text>

          <View style={styles.headerPillsRow}>
            {member.bloodGroup && (
              <View style={styles.headerPill}>
                <Ionicons name="water" size={12} color="#FDE047" />
                <Text style={styles.headerPillText}>Blood: {member.bloodGroup}</Text>
              </View>
            )}
            {member.pregnant && (
              <View style={[styles.headerPill, { backgroundColor: 'rgba(236, 72, 153, 0.3)' }]}>
                <Ionicons name="heart" size={12} color="#FCE7F3" />
                <Text style={styles.headerPillText}>Pregnant</Text>
              </View>
            )}
            {member.highRisk && (
              <View style={[styles.headerPill, { backgroundColor: 'rgba(239, 68, 68, 0.3)' }]}>
                <Ionicons name="warning" size={12} color="#FEE2E2" />
                <Text style={styles.headerPillText}>High Clinical Risk</Text>
              </View>
            )}
          </View>
        </LinearGradient>

        {/* Health ID & Vitals Overview */}
        <View style={styles.body}>
          {/* Official Ayushman Bharat Digital ABHA Card Component */}
          <DigitalAbhaCard member={member} user={user} showActions={true} />

          {member.notes && (
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Clinical Notes / Medical History</Text>
              <Text style={styles.infoVal}>{member.notes}</Text>
            </View>
          )}

          {/* Past Doorstep Visit Records */}
          <Text style={styles.sectionHeading}>Field Worker Visit Records</Text>

          {(!member.visits || member.visits.length === 0) ? (
            <View style={styles.emptyVisitsBox}>
              <Ionicons name="calendar-outline" size={32} color={colors.inkFaint} />
              <Text style={styles.emptyVisitsTitle}>No Visits Recorded Yet</Text>
              <Text style={styles.emptyVisitsSub}>
                When an assigned ASHA worker completes a physical checkup, verified vitals (BP, SpO2, Weight) will appear here.
              </Text>
            </View>
          ) : (
            member.visits.map((v, i) => (
              <View key={v.id || i} style={styles.visitRecordCard}>
                <View style={styles.visitRecordTop}>
                  <View>
                    <Text style={styles.visitDate}>
                      Visit on {new Date(v.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                    <Text style={styles.proofVerifiedTag}>
                      ✓ GPS Verified ({Math.round(v.distanceFromHousehold ?? 0)}m from Doorstep)
                    </Text>
                  </View>
                </View>

                {/* Vitals Grid */}
                <View style={styles.vitalsGrid}>
                  {v.bp && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>Blood Pressure</Text>
                      <Text style={styles.vitalValue}>{v.bp} mmHg</Text>
                    </View>
                  )}
                  {v.spo2 && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>Oxygen (SpO2)</Text>
                      <Text style={styles.vitalValue}>{v.spo2}%</Text>
                    </View>
                  )}
                  {v.temperature && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>Temperature</Text>
                      <Text style={styles.vitalValue}>{v.temperature} °F</Text>
                    </View>
                  )}
                  {v.weight && (
                    <View style={styles.vitalItem}>
                      <Text style={styles.vitalLabel}>Weight</Text>
                      <Text style={styles.vitalValue}>{v.weight} kg</Text>
                    </View>
                  )}
                </View>

                {v.symptoms ? (
                  <View style={styles.symptomsBox}>
                    <Text style={styles.symptomsLabel}>Symptoms Observed:</Text>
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
              params: { familyMemberId: member.id },
            })
          }
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            style={styles.bookGradient}
          >
            <Ionicons name="calendar" size={18} color="#FFFFFF" />
            <Text style={styles.bookBtnText}>Book Healthcare Visit for {member.fullName.split(' ')[0]}</Text>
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
