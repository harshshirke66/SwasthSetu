import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../constants/theme';
import { loginCitizen } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function LoginScreen() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone) {
      Alert.alert('Required', 'Please enter your registered 10-digit mobile number.');
      return;
    }
    if (cleanPhone.length !== 10) {
      Alert.alert('10-Digit Mobile Required', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!password.trim()) {
      Alert.alert('Required', 'Please enter your password or PIN.');
      return;
    }

    setLoading(true);
    try {
      const res = await loginCitizen(cleanPhone, password.trim());
      if (res.success && res.user) {
        await login(res.user, (res as any).token);
        router.replace('/(tabs)');
      } else {
        Alert.alert('Login Failed', res.error || 'Invalid credentials. Please verify and try again.');
      }
    } catch (err: any) {
      Alert.alert('Error', 'Unable to reach health platform server. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Soft Ambient Background Glow */}
      <LinearGradient
        colors={['#E6FFFA', '#F0FDFA', '#FFFFFF']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.45 }}
        style={styles.ambientTop}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar Navigation */}
          <View style={styles.topNav}>
            <View style={styles.govBadge}>
              <View style={styles.pulseDot} />
              <Text style={styles.govBadgeText}>National Health Mission · Connected</Text>
            </View>
          </View>

          {/* Hero Branding & Logo */}
          <View style={styles.heroSection}>
            <View style={[styles.logoOuter, { backgroundColor: '#FFFFFF', padding: 4, elevation: 5, shadowColor: '#0F766E', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8 }]}>
              <Image
                source={require('../assets/images/icon.png')}
                style={{ width: 56, height: 56, borderRadius: 14 }}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.brandTitle}>
              Swasthya<Text style={{ color: colors.primary }}>Setu</Text>
            </Text>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>
              Sign in to manage your household health records, vaccination tracking, and verified ASHA visits.
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formContainer}>
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>10-Digit Mobile Number</Text>
                <View style={[styles.digitBadge, phone.length === 10 ? styles.digitBadgeSuccess : null]}>
                  <Text style={[styles.digitBadgeText, phone.length === 10 ? styles.digitBadgeTextSuccess : null]}>
                    {phone.length}/10
                  </Text>
                </View>
              </View>
              <View style={[styles.inputWrapper, phone.length === 10 && styles.inputWrapperValid]}>
                <View style={styles.prefixContainer}>
                  <Text style={styles.prefixFlag}>🇮🇳</Text>
                  <Text style={styles.prefixText}>+91</Text>
                  <View style={styles.prefixDivider} />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Enter 10-digit mobile number"
                  placeholderTextColor={colors.inkFaint}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  maxLength={10}
                  value={phone}
                  onChangeText={(val) => {
                    const digits = val.replace(/\D/g, '').slice(0, 10);
                    setPhone(digits);
                  }}
                />
                {phone.length === 10 ? (
                  <Ionicons name="checkmark-circle" size={20} color="#059669" style={{ marginLeft: 6 }} />
                ) : phone.length > 0 ? (
                  <TouchableOpacity onPress={() => setPhone('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={18} color={colors.inkFaint} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password / PIN</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.icon} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password / PIN"
                  placeholderTextColor={colors.inkFaint}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={19}
                    color={colors.icon}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              style={styles.loginButton}
              activeOpacity={0.88}
              onPress={handleLogin}
              disabled={loading}
            >
              <LinearGradient
                colors={[colors.primary, colors.primaryDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.loginButtonText}>Sign In</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.registerPrompt}>
              <Text style={styles.registerPromptText}>New to SwasthyaSetu? </Text>
              <TouchableOpacity onPress={() => router.push('/register')}>
                <Text style={styles.registerLink}>Register Household</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom Security & Trust Section */}
          <View style={styles.trustSection}>
            <View style={styles.trustItem}>
              <Ionicons name="shield-checkmark" size={14} color="#059669" />
              <Text style={styles.trustItemText}>100% Secure & ABHA Integrated</Text>
            </View>
            <View style={styles.trustDivider} />
            <View style={styles.trustItem}>
              <Ionicons name="home" size={14} color="#0F766E" />
              <Text style={styles.trustItemText}>Doorstep ASHA Care</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 10,
    paddingBottom: 28,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  govBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    gap: 6,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    ...shadow.card,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#059669',
  },
  govBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F766E',
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#99F6E4',
  },
  logoInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  brandTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.ink,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: colors.inkSoft,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    padding: spacing.lg,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.floating,
  },
  inputGroup: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  digitBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  digitBadgeSuccess: {
    backgroundColor: '#D1FAE5',
  },
  digitBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
  },
  digitBadgeTextSuccess: {
    color: '#065F46',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 48,
  },
  inputWrapperValid: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  prefixContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  prefixFlag: {
    fontSize: 14,
    marginRight: 4,
  },
  prefixText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    letterSpacing: 0.2,
  },
  prefixDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#CBD5E1',
    marginLeft: 8,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 0,
  },
  eyeButton: {
    padding: 6,
  },
  loginButton: {
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: spacing.sm,
    ...shadow.floating,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  registerPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  registerPromptText: {
    fontSize: 12,
    color: colors.inkSoft,
  },
  registerLink: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  trustSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F0FDFA',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 12,
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trustItemText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  trustDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#99F6E4',
  },
});
