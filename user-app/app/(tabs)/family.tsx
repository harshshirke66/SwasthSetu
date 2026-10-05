import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../../constants/theme';
import { FamilyMember, fetchFamilyMembers, getStoredUser, UserProfile } from '../../lib/api';

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getRelationshipBadge(rel?: string | null): { label: string; bg: string; color: string } {
  const r = (rel || '').toLowerCase();
  if (r === 'self' || r === 'head') {
    return { label: 'Head / Self', bg: '#CCFBF1', color: '#0F766E' };
  }
  if (r === 'spouse' || r === 'wife' || r === 'husband') {
    return { label: 'Spouse', bg: '#FEF3C7', color: '#B45309' };
  }
  if (r === 'son' || r === 'daughter' || r === 'child') {
    return { label: 'Child', bg: '#EEF2FF', color: '#4338CA' };
  }
  if (r === 'mother' || r === 'father' || r === 'parent') {
    return { label: 'Elder', bg: '#FCE7F3', color: '#BE185D' };
  }
  return { label: rel || 'Family', bg: '#F1F5F9', color: '#475569' };
}

export default function FamilyScreen() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadFamily = useCallback(async () => {
    try {
      const stored = await getStoredUser();
      if (!stored) return;
      setUser(stored);

      const members = await fetchFamilyMembers(stored.id);
      setFamilyMembers(members);
    } catch (err) {
      console.warn('Family fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadFamily();
    }, [loadFamily])
  );

  const filteredMembers = familyMembers.filter((m) =>
    m.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.relationship.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Top Header Card */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, Platform.OS === 'ios' ? 52 : 44) }]}>
        <View style={styles.headerTitleRow}>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.headerTitle}>Family Health Roster</Text>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>{familyMembers.length}</Text>
              </View>
            </View>
            <Text style={styles.headerSub}>
              Registered household records under {user?.fullName || 'Household'}
            </Text>
          </View>
        </View>

        {/* Search Box */}
        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={colors.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, relation, or age..."
            placeholderTextColor={colors.inkFaint}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.inkFaint} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Member Cards List */}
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
                loadFamily();
              }}
            />
          }
        >
          {/* ABHA Universal Digital Health Banner */}
          {familyMembers.length > 0 && !searchQuery && (
            <TouchableOpacity
              style={styles.abhaBanner}
              activeOpacity={0.88}
              onPress={() => router.push('/health-card' as any)}
            >
              <LinearGradient
                colors={['#042F2C', '#0F766E']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.abhaBannerGradient}
              >
                <View style={styles.abhaBannerIconCircle}>
                  <Ionicons name="card" size={18} color="#5EEAD4" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.abhaBannerTitle}>Digital ABHA Health Cards</Text>
                    <View style={styles.abhaBannerBadge}>
                      <Text style={styles.abhaBannerBadgeText}>ABDM</Text>
                    </View>
                  </View>
                  <Text style={styles.abhaBannerSub}>
                    Official digital health cards with scannable QR codes for all members.
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#5EEAD4" />
              </LinearGradient>
            </TouchableOpacity>
          )}

          {filteredMembers.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="people-outline" size={36} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>
                {searchQuery ? 'No Matching Members Found' : 'No Family Members Registered'}
              </Text>
              <Text style={styles.emptySub}>
                {searchQuery
                  ? `No family members matched "${searchQuery}". Try searching for another name or relationship.`
                  : 'Add your children, spouse, expecting mothers, or parents to schedule free doorstep checkups and track immunizations.'}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={styles.addMemberEmptyBtn}
                  activeOpacity={0.88}
                  onPress={() => router.push('/add-family-member')}
                >
                  <Ionicons name="add-circle" size={18} color="#FFFFFF" />
                  <Text style={styles.addMemberEmptyBtnText}>+ Register Family Member</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredMembers.map((member) => {
              const relBadge = getRelationshipBadge(member.relationship);
              const initials = getInitials(member.fullName);

              return (
                <TouchableOpacity
                  key={member.id}
                  style={styles.memberCard}
                  activeOpacity={0.88}
                  onPress={() =>
                    router.push({
                      pathname: '/family-member-details',
                      params: { id: member.id },
                    })
                  }
                >
                  <View style={styles.cardTopRow}>
                    <LinearGradient
                      colors={['#0F766E', '#115E59']}
                      style={styles.avatarCircle}
                    >
                      <Text style={styles.avatarText}>{initials}</Text>
                    </LinearGradient>

                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <Text style={styles.memberName} numberOfLines={1}>
                          {member.fullName}
                        </Text>
                        <View style={[styles.relationChip, { backgroundColor: relBadge.bg }]}>
                          <Text style={[styles.relationChipText, { color: relBadge.color }]}>
                            {relBadge.label}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.demographicsRow}>
                        <Text style={styles.memberDemographics}>
                          {member.age} Years · {member.gender}
                        </Text>
                        {member.bloodGroup ? (
                          <View style={styles.bloodChip}>
                            <Text style={styles.bloodChipText}>🩸 {member.bloodGroup}</Text>
                          </View>
                        ) : null}
                        <View style={styles.verifiedPill}>
                          <Ionicons name="checkmark-circle" size={12} color="#059669" />
                          <Text style={styles.verifiedPillText}>Active Profile</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.chevronBox}>
                      <Ionicons name="chevron-forward" size={16} color={colors.inkSoft} />
                    </View>
                  </View>

                  {/* Health Badges */}
                  {(member.pregnant || member.highRisk || member.healthId) && (
                    <View style={styles.badgeRow}>
                      {member.pregnant && (
                        <View style={styles.pregnantBadge}>
                          <Ionicons name="heart" size={12} color="#BE185D" />
                          <Text style={styles.pregnantBadgeText}>🤰 Antenatal Care (Pregnant)</Text>
                        </View>
                      )}
                      {member.highRisk && (
                        <View style={styles.highRiskBadge}>
                          <Ionicons name="warning" size={12} color="#DC2626" />
                          <Text style={styles.highRiskBadgeText}>⚠️ High Priority Case</Text>
                        </View>
                      )}
                      {member.healthId ? (
                        <View style={styles.healthIdBadge}>
                          <Ionicons name="card-outline" size={12} color="#0F766E" />
                          <Text style={styles.healthIdBadgeText}>ID: {member.healthId}</Text>
                        </View>
                      ) : null}
                    </View>
                  )}

                  {/* Quick Action footer */}
                  <View style={styles.cardFooter}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardFooterText} numberOfLines={1}>
                        {member.visits && member.visits.length > 0
                          ? `Last visit: ${new Date(member.visits[0].createdAt).toLocaleDateString()}`
                          : 'No doorstep visits recorded yet'}
                      </Text>
                    </View>

                    <View style={styles.actionLinksRow}>
                      <TouchableOpacity
                        style={styles.abhaCardBtn}
                        activeOpacity={0.8}
                        onPress={() =>
                          router.push({
                            pathname: '/health-card',
                            params: { memberId: member.id },
                          } as any)
                        }
                      >
                        <Ionicons name="card-outline" size={13} color="#0F766E" />
                        <Text style={styles.abhaCardBtnText}>ABHA Card</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.bookCheckupBtn}
                        activeOpacity={0.8}
                        onPress={() => router.push('/book-service')}
                      >
                        <Ionicons name="calendar-outline" size={13} color="#0F766E" />
                        <Text style={styles.bookCheckupBtnText}>Book Visit</Text>
                      </TouchableOpacity>

                      <View style={styles.dossierBtn}>
                        <Text style={styles.viewRecordsText}>Dossier</Text>
                        <Ionicons name="arrow-forward" size={12} color={colors.primary} />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Floating Add Member Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.88}
        onPress={() => router.push('/add-family-member')}
      >
        <LinearGradient
          colors={['#0F766E', '#134E4A']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabGradient}
        >
          <Ionicons name="person-add" size={18} color="#FFFFFF" />
          <Text style={styles.fabText}>Add Member</Text>
        </LinearGradient>
      </TouchableOpacity>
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
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    paddingVertical: 2.5,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 96,
    gap: 12,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadow.card,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  relationChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  relationChipText: {
    fontSize: 10,
    fontWeight: '800',
  },
  demographicsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  memberDemographics: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  bloodChip: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  bloodChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DC2626',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  verifiedPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065F46',
  },
  chevronBox: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  pregnantBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: radius.pill,
  },
  pregnantBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#BE185D',
  },
  highRiskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: radius.pill,
  },
  highRiskBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#DC2626',
  },
  healthIdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  healthIdBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F766E',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 10,
  },
  cardFooterText: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '500',
  },
  actionLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bookCheckupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  bookCheckupBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  dossierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  viewRecordsText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.primary,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 20,
    ...shadow.card,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  addMemberEmptyBtn: {
    marginTop: 18,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...shadow.card,
  },
  addMemberEmptyBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    borderRadius: radius.pill,
    overflow: 'hidden',
    ...shadow.floating,
  },
  fabGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: radius.pill,
    gap: 8,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  abhaBanner: {
    borderRadius: 18,
    marginBottom: 16,
    overflow: 'hidden',
    ...shadow.card,
  },
  abhaBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  abhaBannerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  abhaBannerTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  abhaBannerBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  abhaBannerBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#6EE7B7',
  },
  abhaBannerSub: {
    fontSize: 11.5,
    color: '#CCFBF1',
    marginTop: 2,
    lineHeight: 16,
  },
  abhaCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  abhaCardBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
});
