import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';

const { width } = Dimensions.get('window');

export interface StatusModalProps {
  visible: boolean;
  type?: 'success' | 'info' | 'error';
  title: string;
  message: string;
  badgeTag?: string;
  bulletPoints?: string[];
  primaryButtonText?: string;
  onPrimaryPress: () => void;
  secondaryButtonText?: string;
  onSecondaryPress?: () => void;
}

export default function StatusModal({
  visible,
  type = 'success',
  title,
  message,
  badgeTag,
  bulletPoints,
  primaryButtonText = 'Go to Dashboard',
  onPrimaryPress,
  secondaryButtonText,
  onSecondaryPress,
}: StatusModalProps) {
  const isSuccess = type === 'success';
  const isError = type === 'error';

  const iconName = isSuccess
    ? 'checkmark'
    : isError
    ? 'alert-circle'
    : 'information-circle';

  const gradientColors: [string, string] = isSuccess
    ? ['#059669', '#0F766E']
    : isError
    ? ['#DC2626', '#991B1B']
    : ['#2563EB', '#1D4ED8'];

  const outerRingBg = isSuccess
    ? 'rgba(209, 250, 229, 0.7)'
    : isError
    ? 'rgba(254, 226, 226, 0.7)'
    : 'rgba(219, 234, 254, 0.7)';

  const outerRingBorder = isSuccess ? '#A7F3D0' : isError ? '#FECACA' : '#BFDBFE';

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Top Decorative Emblem */}
          <View style={styles.iconContainer}>
            <View style={[styles.outerRing, { backgroundColor: outerRingBg, borderColor: outerRingBorder }]}>
              <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.innerCircle}
              >
                <Ionicons name={iconName as any} size={28} color="#FFFFFF" />
              </LinearGradient>
            </View>
          </View>

          {/* Optional Micro Badge */}
          {badgeTag ? (
            <View style={styles.badgeTag}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeTagText}>{badgeTag}</Text>
            </View>
          ) : null}

          {/* Title & Message */}
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {/* Optional Bullet Points Card */}
          {bulletPoints && bulletPoints.length > 0 ? (
            <View style={styles.bulletsCard}>
              {bulletPoints.map((pt, i) => (
                <View key={i} style={styles.bulletRow}>
                  <Ionicons name="checkmark-circle" size={16} color="#059669" />
                  <Text style={styles.bulletText}>{pt}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Primary Action Button */}
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.88}
            onPress={onPrimaryPress}
          >
            <LinearGradient
              colors={isSuccess ? [colors.primary, colors.primaryDark] : gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btnGradient}
            >
              <Text style={styles.primaryBtnText}>{primaryButtonText}</Text>
              <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>

          {/* Optional Secondary Action Button */}
          {secondaryButtonText && onSecondaryPress ? (
            <TouchableOpacity
              style={styles.secondaryBtn}
              activeOpacity={0.8}
              onPress={onSecondaryPress}
            >
              <Text style={styles.secondaryBtnText}>{secondaryButtonText}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: Math.min(width - 48, 360),
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.floating,
  },
  iconContainer: {
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  badgeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  badgeTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: 0.3,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.4,
  },
  message: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 6,
  },
  bulletsCard: {
    width: '100%',
    backgroundColor: '#F0FDFA',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bulletText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F766E',
    flex: 1,
  },
  primaryBtn: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    ...shadow.card,
  },
  btnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryBtn: {
    paddingVertical: 10,
    marginTop: 4,
  },
  secondaryBtnText: {
    fontSize: 13,
    color: colors.inkSoft,
    fontWeight: '600',
  },
});
