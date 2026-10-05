import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Clipboard,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow } from '../constants/theme';
import { FamilyMember, UserProfile } from '../lib/api';
import {
  buildAbhaQrPayload,
  formatOrGenerateAbhaNumber,
  generateAbhaAddress,
  getAbhaQrCodeUrl,
} from '../lib/abha';

function formatPhoneNumber(raw?: string | null): string {
  if (!raw || !raw.trim()) return '+91 108';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits === '108') {
    return '108 (Ambulance)';
  }
  return raw;
}

interface DigitalAbhaCardProps {
  member: FamilyMember;
  user?: UserProfile | null;
  onBookPress?: () => void;
  showActions?: boolean;
  cardRef?: React.RefObject<any>;
}

export function DigitalAbhaCard({
  member,
  user,
  onBookPress,
  showActions = true,
  cardRef,
}: DigitalAbhaCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  const abhaNumber = formatOrGenerateAbhaNumber(member);
  const abhaAddress = generateAbhaAddress(member);
  const qrPayload = buildAbhaQrPayload(member, user);
  const qrUrl = getAbhaQrCodeUrl(qrPayload);

  const initials = member.fullName
    ? member.fullName
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const handleCopyAbha = () => {
    Clipboard.setString(abhaNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert('Copied!', `ABHA Number ${abhaNumber} copied to clipboard.`);
  };

  const rawVillage = user?.village || user?.serviceArea || 'Virar East, Ward 4';
  const displayVillage = rawVillage.replace(/^irar/i, 'Virar East');

  return (
    <View style={styles.wrapper}>
      {/* The Physical Card Container */}
      <View
        ref={cardRef}
        collapsable={false}
        style={styles.cardContainer}
      >
        {/* Tricolor Ribbon */}
        <View style={styles.tricolorRibbon}>
          <View style={[styles.triColorStripe, { backgroundColor: '#FF9933' }]} />
          <View style={[styles.triColorStripe, { backgroundColor: '#FFFFFF' }]} />
          <View style={[styles.triColorStripe, { backgroundColor: '#138808' }]} />
        </View>

        <LinearGradient
          colors={['#042F2C', '#0B3A36', '#0F766E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradient}
        >
          {/* Card Top Branding Header */}
          <View style={styles.cardHeader}>
            <View style={styles.brandRow}>
              <View style={styles.emblemIconCircle}>
                <Ionicons name="medical" size={13} color="#5EEAD4" />
              </View>
              <Text style={styles.cardIssuerGovt}>NATIONAL DIGITAL HEALTH MISSION</Text>
            </View>
          </View>

          {/* FRONT OF CARD */}
          {!isFlipped ? (
            <View style={styles.cardBodyFront}>
              <View style={styles.frontContentRow}>
                {/* Left Side: Avatar, Name & Demographics */}
                <View style={styles.frontLeftCol}>
                  <View style={styles.avatarRow}>
                    <View style={styles.cardAvatar}>
                      <Text style={styles.cardAvatarText}>{initials}</Text>
                      <View style={styles.verifiedShield}>
                        <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                      </View>
                    </View>

                    <View style={{ flex: 1, marginLeft: 8 }}>
                      <Text style={styles.cardMemberName} numberOfLines={1}>
                        {member.fullName}
                      </Text>
                      <Text style={styles.cardAbhaAddress} numberOfLines={1}>
                        {abhaAddress}
                      </Text>
                    </View>
                  </View>

                  {/* 14-Digit ABHA Number Display - Clean Single Line with Copy Action */}
                  <View style={styles.abhaNumberBox}>
                    <Text style={styles.abhaNumberLabel}>ABHA NUMBER</Text>
                    <View style={styles.abhaNumberValueRow}>
                      <Text
                        style={styles.abhaNumberValue}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.75}
                      >
                        {abhaNumber}
                      </Text>
                      <TouchableOpacity
                        onPress={handleCopyAbha}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        activeOpacity={0.65}
                        style={styles.copyBadge}
                      >
                        <Ionicons
                          name={copied ? 'checkmark-circle' : 'copy-outline'}
                          size={13}
                          color={copied ? '#34D399' : '#5EEAD4'}
                        />
                        {copied && <Text style={styles.copiedMiniText}>Copied</Text>}
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Demographics Strip */}
                  <View style={styles.demographicsGrid}>
                    <View style={styles.demoItem}>
                      <Text style={styles.demoLabel}>GENDER</Text>
                      <Text style={styles.demoValue}>{member.gender || 'Female'}</Text>
                    </View>

                    <View style={styles.demoItem}>
                      <Text style={styles.demoLabel}>AGE</Text>
                      <Text style={styles.demoValue}>{member.age || '26'} Yrs</Text>
                    </View>

                    <View style={styles.demoItem}>
                      <Text style={styles.demoLabel}>BLOOD</Text>
                      <Text style={styles.demoValue}>
                        {member.bloodGroup ? member.bloodGroup : 'O+'}
                      </Text>
                    </View>

                    {member.pregnant && (
                      <View style={styles.demoItem}>
                        <Text style={[styles.demoLabel, { color: '#F472B6' }]}>CARE</Text>
                        <Text style={[styles.demoValue, { color: '#FBCFE8' }]}>ANC</Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Right Side: QR Code - Tappable & Scannable (High-density unobstructed QR) */}
                <View style={styles.qrCol}>
                  <TouchableOpacity
                    style={styles.qrFrame}
                    activeOpacity={0.8}
                    onPress={() => Linking.openURL(qrPayload)}
                  >
                    <Image
                      source={{ uri: qrUrl }}
                      style={styles.qrImage}
                      contentFit="contain"
                      transition={200}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Linking.openURL(qrPayload)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.qrScanText}>Scan or Tap to Verify ↗</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Bottom Hologram Security Strip */}
              <View style={styles.hologramBar}>
                <View style={styles.hologramLeft}>
                  <Text style={styles.hologramText}>SECURE HEALTH ID • GOI-NDHM-VERIFIED</Text>
                </View>
                <Text style={styles.validThruText}>VALID LIFETIME</Text>
              </View>
            </View>
          ) : (
            /* BACK OF CARD: EMERGENCY & CLINICAL DOSSIER */
            <View style={styles.cardBodyBack}>
              <View style={styles.backHeader}>
                <Ionicons name="medkit" size={14} color="#5EEAD4" />
                <Text style={styles.backHeaderText}>
                  EMERGENCY & HOUSEHOLD CLINICAL DOSSIER
                </Text>
              </View>

              <View style={styles.backInfoGrid}>
                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>Head of Family:</Text>
                  <Text style={styles.backInfoVal} numberOfLines={1}>
                    {user?.fullName || member.fullName || 'Self'}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>Registered Village/Ward:</Text>
                  <Text style={styles.backInfoVal} numberOfLines={1}>
                    {displayVillage}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>Emergency Contact:</Text>
                  <Text
                    style={[styles.backInfoVal, { color: '#5EEAD4', fontWeight: '800' }]}
                    numberOfLines={1}
                  >
                    📞 {formatPhoneNumber(user?.emergencyContact || user?.phone || member.phone || '8390432804')}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>Universal Immunization:</Text>
                  <Text style={styles.backInfoVal}>UIP Tracked</Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>24/7 Helpline:</Text>
                  <Text
                    style={[styles.backInfoVal, { color: '#F87171', fontWeight: '800' }]}
                    numberOfLines={1}
                  >
                    108 (Amb) · 181 (Women)
                  </Text>
                </View>
              </View>

              <View style={styles.backNoticeBox}>
                <Text style={styles.backNoticeText}>
                  This card facilitates seamless, paperless doorstep healthcare delivery under
                  National Health Mission protocols. Authorized ASHA workers can scan the QR to
                  synchronize offline vitals with district servers.
                </Text>
              </View>

              {/* Barcode Strip */}
              <View style={styles.barcodeStrip}>
                <View style={styles.barcodeLines}>
                  {[...Array(28)].map((_, i) => (
                    <View
                      key={i}
                      style={{
                        width: i % 3 === 0 ? 3 : 1.5,
                        height: 16,
                        backgroundColor: 'rgba(255, 255, 255, 0.65)',
                        marginRight: 2.5,
                      }}
                    />
                  ))}
                </View>
                <Text style={styles.barcodeSerial}>{abhaNumber.replace(/-/g, ' ')}</Text>
              </View>
            </View>
          )}
        </LinearGradient>
      </View>

      {/* Live Web Verification Link Banner */}
      <TouchableOpacity
        style={styles.liveWebVerifyBanner}
        onPress={() => Linking.openURL(qrPayload)}
        activeOpacity={0.85}
      >
        <View style={styles.liveWebVerifyLeft}>
          <Ionicons name="shield-checkmark" size={15} color="#0D9488" />
          <Text style={styles.liveWebVerifyText}>
            NDHM Verified Record • Tap to open Live Certificate
          </Text>
        </View>
        <View style={styles.liveWebVerifyBtn}>
          <Text style={styles.liveWebVerifyBtnText}>Open ↗</Text>
        </View>
      </TouchableOpacity>

      {/* Action Buttons Below Card */}
      {showActions && (
        <View style={styles.actionsContainer}>
          {/* Row 1: Flip & Copy (Utility Row) */}
          <View style={styles.utilityRow}>
            <TouchableOpacity
              style={styles.utilityBtn}
              onPress={() => setIsFlipped(!isFlipped)}
              activeOpacity={0.8}
            >
              <Ionicons name="repeat" size={15} color="#0F766E" />
              <Text style={styles.utilityBtnText}>
                {isFlipped ? 'View Front Side' : 'Flip to Back'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.utilityBtn}
              onPress={handleCopyAbha}
              activeOpacity={0.8}
            >
              <Ionicons
                name={copied ? 'checkmark-circle' : 'copy-outline'}
                size={15}
                color={copied ? '#10B981' : '#0F766E'}
              />
              <Text style={[styles.utilityBtnText, copied && { color: '#10B981' }]}>
                {copied ? 'Copied!' : 'Copy ABHA'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Row 2: Book Checkup (Primary CTA) */}
          <TouchableOpacity
            style={styles.primaryCtaBtn}
            onPress={
              onBookPress ||
              (() =>
                router.push(
                  `/book-service?familyMemberId=${member.id}&service=General Vitals Screening` as any
                ))
            }
            activeOpacity={0.85}
          >
            <Ionicons name="calendar" size={15} color="#FFFFFF" />
            <Text style={styles.primaryCtaText}>Book Doorstep Checkup</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 12,
  },
  cardContainer: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.35)',
    ...shadow.card,
  },
  tricolorRibbon: {
    flexDirection: 'row',
    height: 4,
    width: '100%',
  },
  triColorStripe: {
    flex: 1,
    height: '100%',
  },
  cardGradient: {
    padding: 16,
    minHeight: 215,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.12)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emblemIconCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(20, 184, 166, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.4)',
  },
  cardIssuerGovt: {
    fontSize: 10,
    fontWeight: '800',
    color: '#99F6E4',
    letterSpacing: 0.8,
  },
  cardBodyFront: {
    paddingTop: 12,
  },
  frontContentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  frontLeftCol: {
    flex: 1,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#5EEAD4',
    position: 'relative',
  },
  cardAvatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  verifiedShield: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
  },
  cardMemberName: {
    fontSize: 15,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  cardAbhaAddress: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#99F6E4',
    marginTop: 1,
  },
  abhaNumberBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  abhaNumberLabel: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  abhaNumberValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 1,
  },
  abhaNumberValue: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  copyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  copiedMiniText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#34D399',
  },
  demographicsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  demoItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  demoLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#94A3B8',
  },
  demoValue: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 1,
  },
  qrCol: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrFrame: {
    width: 98,
    height: 98,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadow.card,
  },
  qrImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  qrScanText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#99F6E4',
    marginTop: 6,
    textAlign: 'center',
  },
  hologramBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  hologramLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hologramText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#5EEAD4',
    letterSpacing: 0.4,
  },
  validThruText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#A7F3D0',
    letterSpacing: 0.3,
  },
  cardBodyBack: {
    paddingTop: 10,
  },
  backHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  backHeaderText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#5EEAD4',
    letterSpacing: 0.5,
  },
  backInfoGrid: {
    backgroundColor: 'rgba(0, 0, 0, 0.24)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 4.5,
  },
  backInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  backInfoLabel: {
    fontSize: 10.5,
    color: '#CBD5E1',
    fontWeight: '600',
    flexShrink: 0,
  },
  backInfoVal: {
    fontSize: 10.5,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
  },
  backNoticeBox: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
  backNoticeText: {
    fontSize: 9,
    color: '#CCFBF1',
    lineHeight: 12.5,
    fontStyle: 'italic',
  },
  barcodeStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  barcodeLines: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barcodeSerial: {
    fontSize: 9.5,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: '#FFFFFF',
    fontWeight: '700',
  },
  actionsContainer: {
    marginTop: 10,
    gap: 8,
  },
  utilityRow: {
    flexDirection: 'row',
    gap: 10,
  },
  utilityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#99F6E4',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    ...shadow.card,
  },
  utilityBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  primaryCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingVertical: 11,
    borderRadius: 12,
    ...shadow.card,
  },
  primaryCtaText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  liveWebVerifyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 10,
    ...shadow.card,
  },
  liveWebVerifyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  liveWebVerifyText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
    flex: 1,
  },
  liveWebVerifyBtn: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  liveWebVerifyBtnText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
