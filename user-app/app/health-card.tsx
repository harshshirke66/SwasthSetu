import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { DigitalAbhaCard } from '../components/DigitalAbhaCard';
import { colors, radius, shadow } from '../constants/theme';
import { FamilyMember, fetchFamilyMembers, getStoredUser, UserProfile } from '../lib/api';
import { formatOrGenerateAbhaNumber, generateAbhaAddress } from '../lib/abha';
import { useLanguage } from '../lib/i18n';

export default function HealthCardScreen() {
  const insets = useSafeAreaInsets();
  const { memberId } = useLocalSearchParams<{ memberId?: string }>();
  const { t, tName, language } = useLanguage();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCapturing, setIsCapturing] = useState(false);
  const cardRef = useRef<View>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getStoredUser();
        if (stored) {
          setUser(stored);
          const members = await fetchFamilyMembers(stored.id);
          setFamilyMembers(members);

          if (memberId) {
            const found = members.find((m) => m.id === memberId);
            setSelectedMember(found || members[0] || null);
          } else if (members.length > 0) {
            setSelectedMember(members[0]);
          }
        }
      } catch (err) {
        console.warn('Error loading health card data:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [memberId]);

  const handleShare = async () => {
    if (!selectedMember) return;
    const memberName = tName(selectedMember.fullName);
    try {
      setIsCapturing(true);

      if (cardRef.current) {
        // Capture crystal-clear PNG photo of the actual digital card
        const uri = await captureRef(cardRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });

        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: `Ayushman Bharat Health Card - ${memberName}`,
            UTI: 'public.png',
          });
          return;
        }
      }
    } catch (err: any) {
      console.log('Image capture notice, falling back:', err.message);
    } finally {
      setIsCapturing(false);
    }

    // Text fallback if sharing photos is not supported on platform
    const abhaNum = formatOrGenerateAbhaNumber(selectedMember);
    const abhaAddr = generateAbhaAddress(selectedMember);

    const message = `🩺 Ayushman Bharat Digital Health ID (ABHA)
Name: ${memberName}
ABHA Number: ${abhaNum}
ABHA Address: ${abhaAddr}
Verified Certificate: https://swasthyasetu-ml.onrender.com/verify/abha?num=${abhaNum}&name=${encodeURIComponent(memberName)}
Registered with SwasthSetu Public Digital Health Platform.`;

    try {
      await Share.share({ message });
    } catch (e) {
      await Clipboard.setStringAsync(message);
      Alert.alert(
        language === 'mr' ? 'कॉपी केले!' : language === 'hi' ? 'कॉपी किया गया!' : 'Copied!',
        language === 'mr' ? 'आरोग्य ओळखपत्र तपशील क्लिपबोर्डवर कॉपी केले.' : language === 'hi' ? 'स्वास्थ्य आईडी विवरण क्लिपबोर्ड पर कॉपी हो गया।' : 'Health ID details copied to clipboard.'
      );
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#0F766E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top Header */}
      <LinearGradient
        colors={['#042F2C', '#0F766E', '#115E59']}
        style={[styles.header, { paddingTop: Math.max(insets.top + 8, 48) }]}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              {language === 'mr'
                ? 'डिजिटल आभा आरोग्य ओळखपत्र'
                : language === 'hi'
                ? 'डिजिटल आभा स्वास्थ्य पहचान पत्र'
                : 'Digital ABHA Health ID Card'}
            </Text>
            <Text style={styles.headerSub}>
              {language === 'mr'
                ? 'आयुष्मान भारत राष्ट्रीय आरोग्य अभियान'
                : language === 'hi'
                ? 'आयुष्मान भारत डिजिटल स्वास्थ्य मिशन'
                : 'National Digital Health Mission Compliant'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.shareIconBtn}
            onPress={handleShare}
            activeOpacity={0.8}
            disabled={isCapturing}
          >
            {isCapturing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="share-social" size={18} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        </View>

        {/* Member Selector Pill Strip */}
        {familyMembers.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.memberTabs}
            contentContainerStyle={{ paddingRight: 16 }}
          >
            {familyMembers.map((m) => {
              const isSelected = selectedMember?.id === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.memberTab, isSelected && styles.memberTabActive]}
                  onPress={() => setSelectedMember(m)}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={m.pregnant ? 'heart' : m.gender === 'female' ? 'female' : 'person'}
                    size={14}
                    color={isSelected ? '#0F766E' : '#CCFBF1'}
                  />
                  <Text
                    style={[styles.memberTabText, isSelected && styles.memberTabTextActive]}
                  >
                    {tName(m.fullName)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </LinearGradient>

      {/* Main Card View */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={{ paddingBottom: 60 }}
        showsVerticalScrollIndicator={false}
      >
        {selectedMember ? (
          <View>
            {/* The Digital ABHA Card Component */}
            <DigitalAbhaCard
              cardRef={cardRef}
              member={selectedMember}
              user={user}
              showActions={true}
              onBookPress={() =>
                router.push(
                  `/book-service?familyMemberId=${selectedMember.id}&service=General Vitals Screening` as any
                )
              }
            />

            {/* Verification Security Advisory Card */}
            <View style={styles.advisoryCard}>
              <View style={styles.advisoryHeader}>
                <Ionicons name="shield-checkmark" size={18} color="#0F766E" />
                <Text style={styles.advisoryTitle}>
                  {language === 'mr' ? 'अधिकृत पडताळणी मानके' : language === 'hi' ? 'आधिकारिक सत्यापन मानक' : 'Official Verification Standards'}
                </Text>
              </View>
              <Text style={styles.advisoryText}>
                {language === 'mr'
                  ? '• हे डिजिटल आरोग्य कार्ड भारत सरकारच्या ABDM परिसंस्थेशी जोडलेले आहे.'
                  : language === 'hi'
                  ? '• यह डिजिटल स्वास्थ्य कार्ड भारत सरकार के ABDM इकोसिस्टम से जुड़ा है।'
                  : '• This Digital Health Card is linked to the Government of India ABDM ecosystem.'}
              </Text>
              <Text style={styles.advisoryText}>
                {language === 'mr'
                  ? '• आशा आणि एएनएम आरोग्य सेविका इंटरनेटशिवाय लसीकरण इतिहास, प्रसूतीपूर्व तपासणी आणि वैद्यकीय नोंदी मिळवण्यासाठी हा QR स्कॅन करू शकतात.'
                  : language === 'hi'
                  ? '• आशा और एएनएम स्वास्थ्य कार्यकर्ता बिना इंटरनेट टीकाकरण इतिहास, प्रसवपूर्व जांच और मेडिकल रिकॉर्ड देखने के लिए क्यूआर स्कैन कर सकती हैं।'
                  : '• ASHA and ANM field health workers can scan the embedded QR code to retrieve immunization history, prenatal vitals, and family medical records without internet.'}
              </Text>
              <Text style={styles.advisoryText}>
                {language === 'mr'
                  ? '• प्राथमिक आरोग्य केंद्र (PHC) भेट आणि लसीकरण शिबिरांमध्ये आपला आभा क्रमांक जवळ ठेवा.'
                  : language === 'hi'
                  ? '• प्राथमिक स्वास्थ्य केंद्र (PHC) विजिट और टीकाकरण शिविरों के दौरान अपना आभा नंबर पास रखें।'
                  : '• Keep your ABHA number handy during Primary Health Centre (PHC) visits and vaccination camps.'}
              </Text>
            </View>

            {/* Quick Actions */}
            <View style={styles.footerActionCard}>
              <TouchableOpacity
                style={styles.shareBigBtn}
                onPress={handleShare}
                activeOpacity={0.85}
                disabled={isCapturing}
              >
                {isCapturing ? (
                  <ActivityIndicator size="small" color="#0F766E" />
                ) : (
                  <Ionicons name="image-outline" size={19} color="#0F766E" />
                )}
                <Text style={styles.shareBigBtnText}>
                  {isCapturing
                    ? (language === 'mr' ? 'कार्ड फोटो काढत आहे...' : language === 'hi' ? 'कार्ड फोटो खींचा जा रहा है...' : 'Capturing Card Photo...')
                    : (language === 'mr' ? 'कार्ड फोटो / इमेज शेअर करा' : language === 'hi' ? 'कार्ड फोटो / इमेज शेयर करें' : 'Share Card Photo / Image')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.triageBtn}
                onPress={() => router.push('/ai-triage' as any)}
                activeOpacity={0.85}
              >
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                <Text style={styles.triageBtnText}>
                  {language === 'mr'
                    ? 'या सदस्यासाठी AI आरोग्य तपासणी करा'
                    : language === 'hi'
                    ? 'इस सदस्य के लिए AI स्वास्थ्य जांच चलाएं'
                    : 'Run AI Health Triage for this Member'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={[styles.center, { padding: 40 }]}>
            <Text style={{ color: colors.inkSoft }}>
              {language === 'mr' ? 'कोणतेही कुटुंब सदस्य नोंदवलेले नाहीत.' : language === 'hi' ? 'कोई परिवार सदस्य पंजीकृत नहीं है।' : 'No family members registered.'}
            </Text>
          </View>
        )}
      </ScrollView>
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
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...shadow.floating,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  headerSub: {
    fontSize: 12,
    color: '#CCFBF1',
    fontWeight: '500',
    marginTop: 2,
  },
  shareIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberTabs: {
    marginTop: 14,
  },
  memberTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
  },
  memberTabActive: {
    backgroundColor: '#FFFFFF',
    ...shadow.card,
  },
  memberTabText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#CCFBF1',
  },
  memberTabTextActive: {
    color: '#0F766E',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  advisoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: 18,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  advisoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  advisoryTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  advisoryText: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    marginBottom: 6,
  },
  footerActionCard: {
    marginTop: 16,
    gap: 10,
  },
  shareBigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0F766E',
    paddingVertical: 13,
    borderRadius: radius.md,
    ...shadow.card,
  },
  shareBigBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F766E',
  },
  triageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingVertical: 14,
    borderRadius: radius.md,
    ...shadow.floating,
  },
  triageBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
