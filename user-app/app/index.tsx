import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../constants/theme';

import { useAuth } from '../lib/auth';

const FEATURES = [
  {
    id: '1',
    icon: 'home-outline',
    iconColor: '#0F766E',
    iconBg: '#CCFBF1',
    title: 'Home Health Visits',
    description: 'Scheduled maternal and child health checkups right at your doorstep.',
  },
  {
    id: '2',
    icon: 'shield-checkmark-outline',
    iconColor: '#059669',
    iconBg: '#D1FAE5',
    title: 'Verified ASHA Workers',
    description: 'Government-authorized field workers with official identification.',
  },
  {
    id: '3',
    icon: 'bandage-outline',
    iconColor: '#6366F1',
    iconBg: '#EEF2FF',
    title: 'Vaccines & Family Records',
    description: 'Track free UIP immunization schedules and digital health records.',
  },
];

export default function WelcomeScreen() {
  const { user } = useAuth();

  useEffect(() => {
    if (user && user.id) {
      router.replace('/(tabs)');
    }
  }, [user]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Soft Ambient Background Glow */}
      <LinearGradient
        colors={['#E6FFFA', '#F0FDFA', '#FFFFFF']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.4 }}
        style={styles.ambientTop}
      />

      <View style={styles.content}>
        {/* National Health Mission Pill */}
        <View style={styles.govBadge}>
          <View style={styles.pulseDot} />
          <Text style={styles.govBadgeText}>National Health Mission · Connected</Text>
        </View>

        {/* Official Brand Logo */}
        <View style={styles.logoWrapper}>
          <View style={[styles.logoOuterCircle, { backgroundColor: '#FFFFFF', padding: 4, elevation: 6, shadowColor: '#0F766E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10 }]}>
            <Image
              source={require('../assets/images/icon.png')}
              style={{ width: 72, height: 72, borderRadius: 18 }}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Clean Typography */}
        <View style={styles.heroText}>
          <Text style={styles.brandTitle}>
            Swasthya<Text style={{ color: colors.primary }}>Setu</Text>
          </Text>
          <Text style={styles.headline}>
            Doorstep healthcare{'\n'}for your family.
          </Text>
          <Text style={styles.subtext}>
            Maternal checkups, infant immunizations, and routine healthcare with your local ASHA worker.
          </Text>
        </View>

        {/* 3 Normal, Genuine Feature Items */}
        <View style={styles.featuresList}>
          {FEATURES.map((item) => (
            <View key={item.id} style={styles.featureItem}>
              <View style={[styles.iconBox, { backgroundColor: item.iconBg }]}>
                <Ionicons name={item.icon as any} size={22} color={item.iconColor} />
              </View>
              <View style={styles.featureTextBox}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDescription}>{item.description}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Normal, Solid Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.primaryButton}
          activeOpacity={0.88}
          onPress={() => router.push('/register')}
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            <Text style={styles.primaryButtonText}>Register Household</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          activeOpacity={0.8}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.secondaryButtonText}>
            Already registered? <Text style={styles.signInLink}>Sign In</Text>
          </Text>
        </TouchableOpacity>

        <View style={styles.footerNote}>
          <Ionicons name="shield-checkmark" size={12} color="#059669" />
          <Text style={styles.footerNoteText}>
            100% Free Public Healthcare · ABHA Integrated
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 16,
    justifyContent: 'center',
  },
  govBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'center',
    gap: 6,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    ...shadow.card,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#059669',
  },
  govBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    letterSpacing: 0.2,
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  logoOuterCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#99F6E4',
  },
  logoInnerCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  heroText: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  brandTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: 0.8,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  headline: {
    fontSize: 27,
    fontWeight: '900',
    color: colors.ink,
    lineHeight: 33,
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtext: {
    fontSize: 13,
    color: colors.inkSoft,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  featuresList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
    ...shadow.card,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextBox: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 16,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 14 : 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  primaryButton: {
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadow.floating,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryButton: {
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 2,
  },
  secondaryButtonText: {
    fontSize: 13,
    color: colors.inkSoft,
    fontWeight: '500',
  },
  signInLink: {
    color: colors.primary,
    fontWeight: '800',
    textDecorationLine: 'underline',
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingTop: 2,
  },
  footerNoteText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
});
