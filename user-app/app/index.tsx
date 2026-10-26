import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect } from 'react';
import {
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
import { Language, useLanguage } from '../lib/i18n';

export default function WelcomeScreen() {
  const { user } = useAuth();
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    if (user && user.id) {
      router.replace('/(tabs)');
    }
  }, [user]);

  const features = [
    {
      id: '1',
      icon: 'home',
      gradient: ['#0F766E', '#14B8A6'] as const,
      lightBg: '#F0FDFA',
      title: language === 'mr' ? 'घरोघरी आरोग्य तपासणी' : language === 'hi' ? 'घर-द्वार स्वास्थ्य भेंट' : 'Home Health Visits',
      description: language === 'mr' ? 'मातृ आणि बाल आरोग्य तपासणी थेट आपल्या दारात.' : language === 'hi' ? 'मातृ और शिशु स्वास्थ्य जांच सीधे आपके घर पर।' : 'Scheduled maternal & child health checkups right at your doorstep.',
    },
    {
      id: '2',
      icon: 'shield-checkmark',
      gradient: ['#0891B2', '#06B6D4'] as const,
      lightBg: '#ECFEFF',
      title: language === 'mr' ? 'प्रमाणित आशा सेविका' : language === 'hi' ? 'सत्यापित आशा कार्यकर्ता' : 'Verified ASHA Workers',
      description: language === 'mr' ? 'अधिकृत ओळखपत्रासह शासकीय आरोग्य सेविका.' : language === 'hi' ? 'आधिकारिक पहचान पत्र के साथ सरकारी मान्यता प्राप्त कार्यकर्ता।' : 'Government-authorized field workers with official identification.',
    },
    {
      id: '3',
      icon: 'bandage',
      gradient: ['#6366F1', '#818CF8'] as const,
      lightBg: '#EEF2FF',
      title: language === 'mr' ? 'लसीकरण व कुटुंब नोंद' : language === 'hi' ? 'टीकाकरण व परिवार रिकॉर्ड' : 'Vaccines & Family Records',
      description: language === 'mr' ? 'मोफत राष्ट्रीय लसीकरण वेळापत्रक व डिजिटल आरोग्य नोंदी.' : language === 'hi' ? 'निःशुल्क राष्ट्रीय टीकाकरण सारणी और डिजिटल स्वास्थ्य रिकॉर्ड।' : 'Track free UIP immunization schedules and digital health records.',
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Soft Ambient Background Glow */}
      <LinearGradient
        colors={['#CCFBF1', '#F0FDFA', '#FFFFFF']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.45 }}
        style={styles.ambientTop}
      />

      {/* Decorative Blur Circles for depth */}
      <View style={styles.decorativeOrb1} />
      <View style={styles.decorativeOrb2} />

      {/* Top Header Row with Language Switcher */}
      <View style={[styles.topNavRow, { justifyContent: 'flex-end' }]}>

        {/* Clean Language Pill */}
        <View style={styles.langPill}>
          {(['en', 'hi', 'mr'] as Language[]).map((l) => {
            const isActive = language === l;
            return (
              <TouchableOpacity
                key={l}
                onPress={() => setLanguage(l)}
                style={[styles.langBtn, isActive && styles.langBtnActive]}
                activeOpacity={0.7}
              >
                <Text style={[styles.langText, isActive && styles.langTextActive]}>
                  {l === 'en' ? 'EN' : l === 'hi' ? 'हिंदी' : 'मराठी'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.content}>
        {/* Modern Emblem Logo */}
        <View style={styles.logoWrapper}>
          <View style={styles.logoOuterGlow}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/images/icon.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
          </View>
        </View>

        {/* Clean Hero Typography */}
        <View style={styles.heroText}>
          <Text style={styles.brandTitle}>
            SWASTH<Text style={{ color: colors.primary }}>SETU</Text>
          </Text>

          <Text style={styles.headline}>
            {language === 'mr' ? (
              <>आपल्या कुटुंबासाठी{'\n'}<Text style={styles.headlineHighlight}>आरोग्य सेवा दारात.</Text></>
            ) : language === 'hi' ? (
              <>आपके परिवार के लिए{'\n'}<Text style={styles.headlineHighlight}>घर-द्वार स्वास्थ्य सेवा।</Text></>
            ) : (
              <>Doorstep healthcare{'\n'}<Text style={styles.headlineHighlight}>for your family.</Text></>
            )}
          </Text>

          <Text style={styles.subtext}>
            {language === 'mr'
              ? 'मातृ तपासणी, लहान मुलांचे लसीकरण आणि आपल्या स्थानिक आशा सेविकेसह खात्रीशीर आरोग्य सेवा.'
              : language === 'hi'
              ? 'मातृ जांच, शिशु टीकाकरण और स्थानीय आशा कार्यकर्ता के साथ विश्वसनीय स्वास्थ्य देखभाल।'
              : 'Maternal checkups, infant immunizations, and routine healthcare with your local ASHA worker.'}
          </Text>
        </View>

        {/* Modern Glassmorphic Feature Cards */}
        <View style={styles.featuresList}>
          {features.map((item) => (
            <View key={item.id} style={styles.featureCard}>
              {/* Gradient Icon Badge */}
              <LinearGradient
                colors={item.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconGradientBox}
              >
                <Ionicons name={item.icon as any} size={20} color="#FFFFFF" />
              </LinearGradient>

              {/* Text Info */}
              <View style={styles.featureTextBox}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDescription}>{item.description}</Text>
              </View>

              <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
            </View>
          ))}
        </View>
      </View>

      {/* Modern Floating Action Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.primaryButton}
          activeOpacity={0.88}
          onPress={() => router.push('/register')}
        >
          <LinearGradient
            colors={['#0F766E', '#065F46']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            <Text style={styles.primaryButtonText}>
              {language === 'mr'
                ? 'घर नोंदणी करा'
                : language === 'hi'
                ? 'घर का पंजीकरण करें'
                : 'Register Household'}
            </Text>
            <View style={styles.arrowCircle}>
              <Ionicons name="arrow-forward" size={15} color="#0F766E" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          activeOpacity={0.75}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.secondaryButtonText}>
            {language === 'mr' ? 'आधीच खाते आहे? ' : language === 'hi' ? 'पहले से खाता है? ' : 'Already registered? '}
            <Text style={styles.signInLink}>
              {language === 'mr' ? 'लॉगिन करा →' : language === 'hi' ? 'साइन इन करें →' : 'Sign In →'}
            </Text>
          </Text>
        </TouchableOpacity>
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
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 320,
  },
  decorativeOrb1: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(20, 184, 166, 0.12)',
  },
  decorativeOrb2: {
    position: 'absolute',
    top: 100,
    left: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
  },
  topNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: 8,
    zIndex: 10,
  },
  langPill: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  langBtnActive: {
    backgroundColor: '#0F766E',
  },
  langText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  langTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  logoWrapper: {
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  logoOuterGlow: {
    padding: 6,
    borderRadius: 28,
    backgroundColor: 'rgba(204, 251, 241, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(153, 246, 228, 0.8)',
  },
  logoContainer: {
    backgroundColor: '#FFFFFF',
    padding: 4,
    borderRadius: 22,
    elevation: 8,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
  },
  logoImage: {
    width: 62,
    height: 62,
    borderRadius: 18,
  },
  heroText: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  brandTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.ink,
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  headline: {
    fontSize: 27,
    fontWeight: '900',
    color: '#0F172A',
    lineHeight: 33,
    letterSpacing: -0.6,
    textAlign: 'center',
    marginBottom: 6,
  },
  headlineHighlight: {
    color: '#0F766E',
  },
  subtext: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  featuresList: {
    gap: 10,
    marginTop: 4,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  iconGradientBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  featureTextBox: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  featureDescription: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  bottomBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 14 : 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  primaryButton: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    gap: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  arrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 4,
  },
  secondaryButtonText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  signInLink: {
    color: '#0F766E',
    fontWeight: '800',
  },
});
