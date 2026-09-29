import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { colors } from '../constants/theme';

const GRADIENT = [colors.primaryDark, colors.primary, '#134E4A'] as const;

export default function SplashScreen() {
  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(logoScale, { toValue: 1, duration: 1000, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
      Animated.timing(logoOpacity, { toValue: 1, duration: 900, useNativeDriver: true }),
    ]).start();

    Animated.sequence([
      Animated.delay(600),
      Animated.timing(subtitleOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.15, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();

    const timer = setTimeout(async () => {
      try {
        const workerStr = await AsyncStorage.getItem('current_worker');
        if (workerStr) {
          router.replace('/(tabs)');
          return;
        }
      } catch (err) {
        console.warn('Error reading cached session:', err);
      }
      router.replace('/login');
    }, 2400);

    return () => clearTimeout(timer);
  }, [logoOpacity, logoScale, pulse, subtitleOpacity]);

  return (
    <LinearGradient colors={GRADIENT} style={styles.container}>
      <View style={styles.circleTop} />
      <View style={styles.circleBottom} />

      <Animated.View style={[styles.logoOuter, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={[styles.logoInner, { backgroundColor: '#FFFFFF', padding: 4, overflow: 'hidden' }]}>
          <Image
            source={require('../assets/images/icon.png')}
            style={{ width: 64, height: 64, borderRadius: 16 }}
            resizeMode="contain"
          />
        </View>
        <Animated.View style={[styles.ring, { transform: [{ scale: pulse }] }]} />
      </Animated.View>

      <Animated.Text style={[styles.appName, { opacity: logoOpacity }]}>SwasthyaSetu</Animated.Text>
      <Animated.Text style={[styles.subtitle, { opacity: subtitleOpacity }]}>Worker Companion</Animated.Text>
      <Animated.View style={[styles.line, { opacity: subtitleOpacity }]} />
      <Animated.Text style={[styles.tagline, { opacity: subtitleOpacity }]}>Built for the field. Works offline.</Animated.Text>

      <Animated.View style={[styles.dotsRow, { opacity: subtitleOpacity }]}>
        <View style={[styles.dot, { backgroundColor: '#5EEAD4' }]} />
        <View style={[styles.dot, { backgroundColor: 'rgba(94,234,212,0.5)' }]} />
        <View style={[styles.dot, { backgroundColor: 'rgba(94,234,212,0.25)' }]} />
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30, overflow: 'hidden' },
  circleTop: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.05)', top: -100, right: -80 },
  circleBottom: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.04)', bottom: -70, left: -60 },
  logoOuter: { width: 100, height: 100, borderRadius: 32, backgroundColor: 'rgba(204, 251, 241, 0.12)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(204, 251, 241, 0.25)', marginBottom: 22 },
  logoInner: { width: 72, height: 72, borderRadius: 24, backgroundColor: '#CCFBF1', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  ring: { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 1.5, borderColor: 'rgba(94,234,212,0.4)' },
  appName: { fontSize: 36, fontWeight: '800', color: '#FFFFFF', letterSpacing: -1, textAlign: 'center' },
  subtitle: { marginTop: 9, fontSize: 14, fontWeight: '500', color: '#A7F3D0', letterSpacing: 0.5, textAlign: 'center' },
  line: { width: 45, height: 2, borderRadius: 2, backgroundColor: '#5EEAD4', marginTop: 20 },
  tagline: { marginTop: 15, fontSize: 12, color: '#B8D9D6', textAlign: 'center' },
  dotsRow: { flexDirection: 'row', marginTop: 34, gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});