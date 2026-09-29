import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing, type } from '../../constants/theme';

type Tool = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  tint: string;
  tintSoft: string;
  comingSoon?: boolean;
};

const tools: Tool[] = [
  {
    icon: 'mic',
    title: 'Voice Note',
    subtitle: 'Dictate in your language',
    tint: colors.primary,
    tintSoft: colors.primarySoft,
  },
  {
    icon: 'scan',
    title: 'Scan Test',
    subtitle: 'RDT strip result',
    tint: colors.accent,
    tintSoft: colors.accentSoft,
    comingSoon: true,
  },
  {
    icon: 'heart',
    title: 'Record Vitals',
    subtitle: 'Weight, BP, temperature',
    tint: colors.green,
    tintSoft: colors.greenSoft,
  },
  {
    icon: 'create',
    title: 'Add Note',
    subtitle: 'Register new patient/note',
    tint: colors.violet,
    tintSoft: colors.violetSoft,
  },
  {
    icon: 'location',
    title: 'Record Visit',
    subtitle: 'Log location + time',
    tint: colors.coral,
    tintSoft: colors.coralSoft,
  },
];

export default function CaptureScreen() {
  const insets = useSafeAreaInsets();
  const handleToolPress = (tool: Tool) => {
    if (tool.comingSoon) {
      Alert.alert(
        'RDT Optical Scanner',
        'Optical test strip scanning is scheduled for the upcoming update. Please record manual vitals in the meantime.'
      );
      return;
    }

    if (tool.title === 'Record Vitals' || tool.title === 'Record Visit') {
      router.push('/(tabs)/cases');
    } else if (tool.title === 'Add Note') {
      router.push('/add-patient');
    } else if (tool.title === 'Voice Note') {
      Alert.alert(
        'Voice Dictation',
        'Voice dictation is active during household visit checkups. Select any patient from Cases to start recording.'
      );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <LinearGradient
        colors={[colors.primaryDark, colors.primary]}
        style={[styles.hero, { paddingTop: Math.max(insets.top + 14, 50) }]}
      >
        <View style={styles.heroCircle} />

        <Text style={styles.heroTitle}>Quick Capture</Text>

        <Text style={styles.heroSub}>
          Log field data — works fully offline
        </Text>
      </LinearGradient>

      <View style={styles.grid}>
        {tools.map((tool) => (
          <TouchableOpacity
            key={tool.title}
            style={styles.toolCard}
            activeOpacity={0.85}
            onPress={() => handleToolPress(tool)}
          >
            <View
              style={[
                styles.toolIcon,
                { backgroundColor: tool.tintSoft },
              ]}
            >
              <Ionicons
                name={tool.icon}
                size={24}
                color={tool.tint}
              />
            </View>

            <Text style={styles.toolTitle}>
              {tool.title}
            </Text>

            <Text style={styles.toolSubtitle}>
              {tool.subtitle}
            </Text>

            {tool.comingSoon && (
              <View style={styles.comingSoonBadge}>
                <Text style={styles.comingSoonText}>
                  Coming soon
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}

        <View style={styles.summaryCard}>
          <Ionicons
            name="documents-outline"
            size={22}
            color="#fff"
          />

          <Text style={styles.summaryNumber}>
            12
          </Text>

          <Text style={styles.summaryLabel}>
            captured today
          </Text>
        </View>
      </View>

      <View style={styles.offlineBanner}>
        <Ionicons
          name="cloud-offline-outline"
          size={20}
          color={colors.primary}
        />

        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={styles.offlineTitle}>
            Offline mode active
          </Text>

          <Text style={styles.offlineText}>
            Everything you capture is saved to this device and
            syncs automatically once connected.
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={type.h2}>
          Recently captured
        </Text>

        <TouchableOpacity
          style={styles.recentCard}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/cases')}
        >
          <View
            style={[
              styles.recentIcon,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Ionicons
              name="mic"
              size={16}
              color={colors.primary}
            />
          </View>

          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.recentTitle}>
              Voice Note — Case Dictation
            </Text>

            <Text style={styles.recentSub}>
              Tap to view assigned cases
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.recentCard}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/cases')}
        >
          <View
            style={[
              styles.recentIcon,
              { backgroundColor: colors.coralSoft },
            ]}
          >
            <Ionicons
              name="location"
              size={16}
              color={colors.coral}
            />
          </View>

          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.recentTitle}>
              GPS Household Visit Proof
            </Text>

            <Text style={styles.recentSub}>
              Tap to view visit verification logs
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.inkFaint} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  hero: {
    paddingTop: 64,
    paddingBottom: 30,
    paddingHorizontal: spacing.lg,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },

  heroCircle: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -60,
    right: -40,
  },

  heroTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
  },

  heroSub: {
    color: colors.primarySoft,
    fontSize: 13,
    marginTop: 6,
  },

  grid: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  toolCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadow.card,
  },

  toolIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  toolTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.ink,
  },

  toolSubtitle: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 3,
    lineHeight: 16,
  },

  comingSoonBadge: {
    marginTop: 10,
    backgroundColor: colors.surfaceTint,
    borderRadius: radius.pill,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignSelf: 'flex-start',
  },

  comingSoonText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.inkSoft,
  },

  summaryCard: {
    width: '48%',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    justifyContent: 'center',
    ...shadow.card,
  },

  summaryNumber: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    marginTop: 10,
  },

  summaryLabel: {
    color: colors.primarySoft,
    fontSize: 11.5,
    marginTop: 2,
  },

  offlineBanner: {
    flexDirection: 'row',
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    alignItems: 'flex-start',
  },

  offlineTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: colors.primaryDark,
  },

  offlineText: {
    fontSize: 12,
    color: colors.primaryDark,
    marginTop: 4,
    lineHeight: 17,
    opacity: 0.85,
  },

  section: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },

  recentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.md,
    ...shadow.card,
  },

  recentIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recentTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },

  recentSub: {
    fontSize: 11,
    color: colors.inkFaint,
    marginTop: 2,
  },
});