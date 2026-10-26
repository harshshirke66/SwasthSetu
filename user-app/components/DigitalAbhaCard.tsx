import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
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
  hasOfficialAbha,
} from '../lib/abha';
import { useLanguage, translateGender, translateLocation } from '../lib/i18n';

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

/** Age already may include "mo" / "newborn" — don't append Yrs on top. */
function formatAgeForCard(age?: string | null, language?: string): string {
  const a = (age || '').trim();
  if (!a) return language === 'hi' || language === 'mr' ? '—' : '—';
  const lower = a.toLowerCase();
  if (
    lower.includes('mo') ||
    lower.includes('newborn') ||
    lower.includes('infant') ||
    lower.includes('y ') ||
    lower.includes('yr') ||
    lower.includes('वर्ष')
  ) {
    return a;
  }
  if (language === 'hi') return `${a} वर्ष`;
  if (language === 'mr') return `${a} वर्षे`;
  return `${a} Yrs`;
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
  const { t, tName, language } = useLanguage();
  const [isFlipped, setIsFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  const official = hasOfficialAbha(member);
  const abhaNumber = formatOrGenerateAbhaNumber(member);
  const abhaAddress = generateAbhaAddress(member);
  const qrPayload = official ? buildAbhaQrPayload(member, user) : '';
  const qrUrl = official ? getAbhaQrCodeUrl(qrPayload) : '';

  const displayName = tName(member.fullName);
  const initials = displayName
    ? displayName
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  const handleCopyAbha = () => {
    if (!official || !abhaNumber) {
      Alert.alert(
        'ABHA not linked',
        'No official ABHA ID on file. This profile uses SwasthSetu family tracking only — we never invent a fake ABHA number.'
      );
      return;
    }
    void Clipboard.setStringAsync(abhaNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    Alert.alert(
      language === 'mr' ? 'कॉपी केले!' : language === 'hi' ? 'कॉपी किया गया!' : 'Copied!',
      `${t.abhaNumber} ${abhaNumber} ${language === 'mr' ? 'क्लिपबोर्डवर सेव्ह केले.' : language === 'hi' ? 'क्लिपबोर्ड पर कॉपी किया गया।' : 'copied to clipboard.'}`
    );
  };

  const rawVillage = user?.village || user?.serviceArea || 'Virar East, Ward 4';
  const displayVillage = rawVillage.replace(/^irar/i, 'Virar East');

  if (!official) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.notLinkedCard}>
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.notLinkedTitle}>SwasthSetu family profile</Text>
            <Text style={styles.notLinkedSub}>
              Official ABHA is not linked. No fake ABHA is generated. Link a real ABHA ID when available through authorised ABDM flow.
            </Text>
          </View>
        </View>
      </View>
    );
  }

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
              <Text style={styles.cardIssuerGovt}>{t.nationalHealthMission}</Text>
            </View>
          </View>

          {/* FRONT OF CARD */}
          {!isFlipped ? (
            <View style={styles.cardBodyFront}>
              <View style={styles.frontContentRow}>
                <View style={styles.frontLeftCol}>
                  <View style={styles.avatarRow}>
                    <View style={styles.cardAvatar}>
                      <Text style={styles.cardAvatarText}>{initials}</Text>
                      <View style={styles.verifiedShield}>
                        <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                      </View>
                    </View>

                    <View style={{ flex: 1, marginLeft: 8, minWidth: 0 }}>
                      <Text style={styles.cardMemberName} numberOfLines={1}>
                        {displayName}
                      </Text>
                      {abhaAddress ? (
                        <Text style={styles.cardAbhaAddress} numberOfLines={1}>
                          {abhaAddress}
                        </Text>
                      ) : (
                        <Text style={styles.cardAbhaAddress} numberOfLines={1}>
                          Universal ABHA health ID
                        </Text>
                      )}
                    </View>
                  </View>

                  <View style={styles.abhaNumberBox}>
                    <Text style={styles.abhaNumberLabel}>{t.abhaNumber}</Text>
                    <View style={styles.abhaNumberValueRow}>
                      <Text
                        style={styles.abhaNumberValue}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}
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
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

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
              </View>

              {/* Full-width demos — never overlaps QR / scan text */}
              <View style={styles.demographicsGrid}>
                <View style={styles.demoItem}>
                  <Text style={styles.demoLabel}>{t.gender}</Text>
                  <Text style={styles.demoValue} numberOfLines={1}>
                    {translateGender(member.gender || 'Female', language)}
                  </Text>
                </View>

                <View style={[styles.demoItem, { flex: 1.4 }]}>
                  <Text style={styles.demoLabel}>{t.age}</Text>
                  <Text style={styles.demoValue} numberOfLines={1}>
                    {formatAgeForCard(member.age, language)}
                  </Text>
                </View>

                <View style={styles.demoItem}>
                  <Text style={styles.demoLabel}>
                    {language === 'mr' ? 'रक्तगट' : language === 'hi' ? 'रक्त' : 'Blood'}
                  </Text>
                  <Text style={styles.demoValue} numberOfLines={1}>
                    {member.bloodGroup || 'O+'}
                  </Text>
                </View>

                {member.pregnant ? (
                  <View style={styles.demoItem}>
                    <Text style={[styles.demoLabel, { color: '#F472B6' }]}>Care</Text>
                    <Text style={[styles.demoValue, { color: '#FBCFE8' }]}>ANC</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.hologramBar}>
                <TouchableOpacity
                  style={styles.hologramLeft}
                  onPress={() => Linking.openURL(qrPayload)}
                  activeOpacity={0.75}
                >
                  <Ionicons name="qr-code-outline" size={12} color="#5EEAD4" />
                  <Text style={styles.hologramText}>
                    {language === 'mr'
                      ? 'तपासण्यासाठी टॅप'
                      : language === 'hi'
                        ? 'सत्यापित करें'
                        : 'Tap to verify'}
                  </Text>
                </TouchableOpacity>
                <Text style={styles.validThruText}>
                  {language === 'mr' ? 'आजीवन वैध' : language === 'hi' ? 'आजीवन मान्य' : 'VALID LIFETIME'}
                </Text>
              </View>
            </View>
          ) : (
            /* BACK OF CARD: EMERGENCY & CLINICAL DOSSIER */
            <View style={styles.cardBodyBack}>
              <View style={styles.backHeader}>
                <Ionicons name="medkit" size={14} color="#5EEAD4" />
                <Text style={styles.backHeaderText}>
                  {t.healthDossier}
                </Text>
              </View>

              <View style={styles.backInfoGrid}>
                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>{t.headOfHousehold}:</Text>
                  <Text style={styles.backInfoVal} numberOfLines={1}>
                    {tName(user?.fullName || member.fullName || 'Self')}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>
                    {language === 'mr' ? 'नोंदणीकृत गाव/प्रभाग:' : language === 'hi' ? 'पंजीकृत गांव/वार्ड:' : 'Registered Village/Ward:'}
                  </Text>
                  <Text style={styles.backInfoVal} numberOfLines={1}>
                    {translateLocation(displayVillage, language)}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>
                    {language === 'mr' ? 'तातडीचा संपर्क:' : language === 'hi' ? 'आपातकालीन संपर्क:' : 'Emergency Contact:'}
                  </Text>
                  <Text
                    style={[styles.backInfoVal, { color: '#5EEAD4', fontWeight: '800' }]}
                    numberOfLines={1}
                  >
                    📞 {formatPhoneNumber(user?.emergencyContact || user?.phone || member.phone || '8390432804')}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>
                    {language === 'mr' ? 'सार्वत्रिक लसीकरण:' : language === 'hi' ? 'सार्वभौमिक टीकाकरण:' : 'Universal Immunization:'}
                  </Text>
                  <Text style={styles.backInfoVal}>
                    {language === 'mr' ? 'ट्रॅक केले' : language === 'hi' ? 'ट्रैक किया गया' : 'UIP Tracked'}
                  </Text>
                </View>

                <View style={styles.backInfoRow}>
                  <Text style={styles.backInfoLabel}>
                    {language === 'mr' ? '२४/७ हेल्पलाइन:' : language === 'hi' ? '24/7 हेल्पलाइन:' : '24/7 Helpline:'}
                  </Text>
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
                  {language === 'mr'
                    ? 'हे कार्ड राष्ट्रीय आरोग्य अभियानांतर्गत अखंड, कागदविरहित घरोघरी आरोग्य सेवा सुलभ करते. अधिकृत आशा सेविका ऑफलाइन तपासणी डेटा जिल्हा सर्व्हरशी समक्रमित करण्यासाठी हा QR स्कॅन करू शकतात.'
                    : language === 'hi'
                    ? 'यह कार्ड राष्ट्रीय स्वास्थ्य मिशन प्रोटोकॉल के तहत निर्बाध, पेपरलेस डोरस्टेप स्वास्थ्य सेवा वितरण की सुविधा प्रदान करता है। अधिकृत आशा कार्यकर्ता ऑफ़लाइन महत्वपूर्ण डेटा को जिला सर्वर के साथ सिंक करने के लिए क्यूआर स्कैन कर सकती हैं।'
                    : 'This card facilitates seamless, paperless doorstep healthcare delivery under National Health Mission protocols. Authorized ASHA workers can scan the QR to synchronize offline vitals with district servers.'}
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
            {language === 'mr'
              ? 'NDHM प्रमाणित रेकॉर्ड • थेट प्रमाणपत्र पाहण्यासाठी टॅप करा'
              : language === 'hi'
              ? 'NDHM सत्यापित रिकॉर्ड • लाइव प्रमाणपत्र देखने के लिए टैप करें'
              : 'NDHM Verified Record • Tap to open Live Certificate'}
          </Text>
        </View>
        <View style={styles.liveWebVerifyBtn}>
          <Text style={styles.liveWebVerifyBtnText}>
            {language === 'mr' ? 'उघडा ↗' : language === 'hi' ? 'खोलें ↗' : 'Open ↗'}
          </Text>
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
                {isFlipped
                  ? (language === 'mr' ? 'पुढील बाजू पहा' : language === 'hi' ? 'आगे का भाग देखें' : 'View Front Side')
                  : (language === 'mr' ? 'मागील बाजू पहा' : language === 'hi' ? 'पीछे का भाग पलटें' : 'Flip to Back')}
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
                {copied
                  ? (language === 'mr' ? 'कॉपी केले!' : language === 'hi' ? 'कॉपी किया गया!' : 'Copied!')
                  : (language === 'mr' ? 'आभा कॉपी करा' : language === 'hi' ? 'आभा कॉपी करें' : 'Copy ABHA')}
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
            <Text style={styles.primaryCtaText}>
              {language === 'mr' ? 'घरोघरी तपासणी बुक करा' : language === 'hi' ? 'घर पर जांच बुक करें' : 'Book Doorstep Checkup'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notLinkedCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: 16,
    padding: 14,
  },
  notLinkedTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.ink,
  },
  notLinkedSub: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 4,
    lineHeight: 17,
  },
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
    flexWrap: 'nowrap',
    gap: 6,
    marginTop: 10,
    width: '100%',
  },
  demoItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 6,
    minWidth: 0,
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
  qrFrame: {
    width: 92,
    height: 92,
    flexShrink: 0,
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
  hologramBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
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
