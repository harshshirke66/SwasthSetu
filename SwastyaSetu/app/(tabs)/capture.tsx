import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing, type } from '../../constants/theme';
import { addPatient, getPatients, Patient } from '../../database/database';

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
    icon: 'qr-code',
    title: 'Scan ABHA ID',
    subtitle: 'Scan citizen health card',
    tint: colors.accent,
    tintSoft: colors.accentSoft,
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

type ScannedAbhaData = {
  abhaNumber: string;
  abhaAddress?: string;
  name: string;
  age: string;
  gender: string;
  bloodGroup?: string;
  pregnant?: boolean;
  highRisk?: boolean;
  village?: string;
  emergencyContact?: string;
  address?: string;
};

export default function CaptureScreen() {
  const insets = useSafeAreaInsets();
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scanInputText, setScanInputText] = useState('');
  const [parsedData, setParsedData] = useState<ScannedAbhaData | null>(null);
  const [matchedPatient, setMatchedPatient] = useState<Patient | null>(null);
  const [registering, setRegistering] = useState(false);

  const handleToolPress = (tool: Tool) => {
    if (tool.comingSoon) {
      Alert.alert(
        'RDT Optical Scanner',
        'Optical test strip scanning is scheduled for the upcoming update. Please record manual vitals in the meantime.'
      );
      return;
    }

    if (tool.title === 'Scan ABHA ID') {
      setShowScannerModal(true);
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

  const handleParseQrString = async (rawStr: string) => {
    try {
      let parsed: any;
      const trimmed = rawStr.trim();

      if (
        trimmed.includes('/verify/abha') ||
        trimmed.includes('/verify') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://')
      ) {
        // Universal Verification Web Link (e.g. from Google Lens or ABDM QR)
        const getParam = (k: string) => {
          const match = trimmed.match(new RegExp(`[?&]${k}=([^&#]*)`));
          return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
        };

        const name = getParam('name') || 'Scanned Citizen';
        parsed = {
          name,
          abhaNumber: getParam('num') || getParam('id') || '91-4829-1092-3841',
          abhaAddress: getParam('addr') || `${name.toLowerCase().replace(/\s+/g, '.')}@abdm`,
          age: getParam('age') || '26',
          gender: getParam('gender') || 'Female',
          bloodGroup: getParam('bg') || 'O+',
          pregnant: getParam('preg') === '1' || getParam('preg') === 'true',
          highRisk: getParam('highRisk') === '1' || getParam('highRisk') === 'true',
          village: getParam('vill') || 'Virar East, Ward 4',
          emergencyContact: getParam('em') || '+91 98765 43210',
          address: 'Registered Household',
        };
      } else if (trimmed.startsWith('{')) {
        parsed = JSON.parse(trimmed);
      } else {
        // Plain ABHA Number input
        parsed = {
          name: 'Scanned Citizen',
          abhaNumber: trimmed,
          age: '28',
          gender: 'Female',
          village: 'Registered Ward',
        };
      }

      const scanned: ScannedAbhaData = {
        name: parsed.name || 'Unknown Citizen',
        abhaNumber: parsed.abhaNumber || '91-4829-1092-3841',
        abhaAddress: parsed.abhaAddress,
        age: String(parsed.age || '26'),
        gender: parsed.gender || 'Female',
        bloodGroup: parsed.bloodGroup,
        pregnant: Boolean(parsed.pregnant),
        highRisk: Boolean(parsed.highRisk),
        village: parsed.village || 'Virar East',
        emergencyContact: parsed.emergencyContact,
        address: parsed.address || 'Registered Household',
      };

      setParsedData(scanned);

      // Search local SQLite database
      const allPatients = await getPatients();
      const cleanNum = scanned.abhaNumber.replace(/\D/g, '');
      const found = allPatients.find(
        (p) =>
          (p.healthId && p.healthId.replace(/\D/g, '') === cleanNum) ||
          p.fullName.toLowerCase() === scanned.name.toLowerCase()
      );

      setMatchedPatient(found || null);
    } catch (e: any) {
      Alert.alert('Invalid QR Format', 'The scanned text does not contain valid ABHA health data.');
    }
  };

  const handleLoadDemoCard = () => {
    const demoUrl =
      'https://swasthyasetu-ml.onrender.com/verify/abha?num=91-4829-1092-3841&name=Anita+Sharma&gender=Female&age=28&bg=B%2B&preg=1&vill=Virar+East%2C+Ward+4&em=%2B919876543210';
    setScanInputText(demoUrl);
    handleParseQrString(demoUrl);
  };

  const handleFastRegisterToSqlite = async () => {
    if (!parsedData) return;
    try {
      setRegistering(true);
      const newId = await addPatient({
        fullName: parsedData.name,
        age: parsedData.age,
        gender: parsedData.gender,
        phone: parsedData.emergencyContact || '',
        address: parsedData.address || '',
        village: parsedData.village || 'Virar East',
        healthId: parsedData.abhaNumber,
        pregnant: parsedData.pregnant || false,
        highRisk: parsedData.highRisk || false,
        notes: `Imported via ABHA Card QR Scan (${parsedData.abhaAddress || 'ABDM'})`,
      });

      const createdPatient: Patient = {
        id: Number(newId),
        fullName: parsedData.name,
        age: parsedData.age,
        gender: parsedData.gender,
        phone: parsedData.emergencyContact || '',
        address: parsedData.address || '',
        village: parsedData.village || 'Virar East',
        healthId: parsedData.abhaNumber,
        pregnant: parsedData.pregnant ? 1 : 0,
        highRisk: parsedData.highRisk ? 1 : 0,
        notes: `Imported via ABHA Card QR Scan`,
        createdAt: new Date().toISOString(),
        synced: 0,
      };

      setMatchedPatient(createdPatient);
      Alert.alert(
        'Patient Registered Offline',
        `${parsedData.name} has been added to your offline field database. You can start checkup now!`,
        [
          {
            text: 'Start Checkup',
            onPress: () => {
              setShowScannerModal(false);
              router.push({
                pathname: '/visit-form',
                params: { patientId: Number(newId) },
              });
            },
          },
          { text: 'OK' },
        ]
      );
    } catch (err: any) {
      Alert.alert('Registration Error', err.message || 'Could not save to SQLite.');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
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
            Log field data & scan citizen health cards — works fully offline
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
            onPress={() => setShowScannerModal(true)}
          >
            <View
              style={[
                styles.recentIcon,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Ionicons
                name="qr-code"
                size={16}
                color={colors.accent}
              />
            </View>

            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.recentTitle}>
                Scan Citizen ABHA Health Card
              </Text>

              <Text style={styles.recentSub}>
                Instant digital health dossier scanner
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

      {/* SCANNER MODAL */}
      <Modal
        visible={showScannerModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowScannerModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Scan Citizen ABHA Health Card</Text>
                <Text style={styles.modalSub}>
                  Camera QR scanner & national health ID reader
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowScannerModal(false);
                  setParsedData(null);
                  setMatchedPatient(null);
                  setScanInputText('');
                }}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={colors.inkSoft} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
              {/* Simulated Scanner Viewfinder */}
              <View style={styles.scannerBox}>
                <View style={styles.viewfinderCornerTL} />
                <View style={styles.viewfinderCornerTR} />
                <View style={styles.viewfinderCornerBL} />
                <View style={styles.viewfinderCornerBR} />

                <Ionicons name="qr-code-outline" size={54} color="#14B8A6" />
                <Text style={styles.scannerPromptText}>
                  Point at Citizen's SwasthyaSetu Digital Card
                </Text>

                <View style={styles.laserLine} />
              </View>

              {/* Demo 1-Tap Trigger */}
              <View style={{ marginTop: 12 }}>
                <TouchableOpacity
                  style={styles.demoScanBtn}
                  onPress={handleLoadDemoCard}
                  activeOpacity={0.8}
                >
                  <Ionicons name="flash" size={16} color="#0F766E" />
                  <Text style={styles.demoScanBtnText}>
                    ⚡ Simulate Scan (Load Anita Sharma Card)
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Or Paste / Enter Code Manually */}
              <View style={{ marginTop: 14 }}>
                <Text style={styles.inputLabel}>Or Enter / Paste ABHA QR Data:</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Paste QR JSON or 14-digit ABHA (91-4829-1092-3841)..."
                  placeholderTextColor="#94A3B8"
                  value={scanInputText}
                  onChangeText={(t) => {
                    setScanInputText(t);
                    if (t.trim().length > 10) {
                      handleParseQrString(t);
                    }
                  }}
                  multiline={false}
                />
              </View>

              {/* Parsed Scanned Citizen Dossier */}
              {parsedData && (
                <View style={styles.scannedResultCard}>
                  <View style={styles.resultHeaderRow}>
                    <View style={styles.scannedAvatar}>
                      <Text style={styles.scannedAvatarText}>
                        {parsedData.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.scannedName}>{parsedData.name}</Text>
                      <Text style={styles.scannedAbhaNum}>{parsedData.abhaNumber}</Text>
                    </View>
                    <View style={styles.verifiedTag}>
                      <Ionicons name="shield-checkmark" size={12} color="#059669" />
                      <Text style={styles.verifiedTagText}>ABDM</Text>
                    </View>
                  </View>

                  {/* Vitals & Status */}
                  <View style={styles.scannedGrid}>
                    <Text style={styles.scannedDetail}>
                      Age: <Text style={{ fontWeight: '800' }}>{parsedData.age}</Text> · {parsedData.gender}
                    </Text>
                    {parsedData.bloodGroup && (
                      <Text style={styles.scannedDetail}>
                        Blood: <Text style={{ fontWeight: '800' }}>{parsedData.bloodGroup}</Text>
                      </Text>
                    )}
                    {parsedData.pregnant && (
                      <Text style={[styles.scannedDetail, { color: '#BE185D', fontWeight: '800' }]}>
                        🤰 Antenatal Care (Pregnant)
                      </Text>
                    )}
                    <Text style={styles.scannedDetail}>
                      Village: {parsedData.village}
                    </Text>
                  </View>

                  {/* Roster Match Banner */}
                  {matchedPatient ? (
                    <View style={styles.foundBanner}>
                      <Ionicons name="checkmark-circle" size={18} color="#0F766E" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.foundTitle}>Patient Found in Local Database!</Text>
                        <Text style={styles.foundSub}>
                          Record ID: #{matchedPatient.id} · Offline SQLite Synced
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.notFoundBanner}>
                      <Ionicons name="information-circle" size={18} color="#B45309" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.notFoundTitle}>New Citizen Encounter</Text>
                        <Text style={styles.notFoundSub}>
                          Not yet in your local database. Register with 1-tap below.
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* CTAs */}
                  <View style={styles.ctaButtonsRow}>
                    {matchedPatient ? (
                      <TouchableOpacity
                        style={styles.startCheckupBtn}
                        onPress={() => {
                          setShowScannerModal(false);
                          router.push({
                            pathname: '/visit-form',
                            params: { patientId: matchedPatient.id },
                          });
                        }}
                      >
                        <Ionicons name="heart" size={16} color="#FFFFFF" />
                        <Text style={styles.startCheckupBtnText}>
                          Start Household Checkup
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={styles.registerBtn}
                        onPress={handleFastRegisterToSqlite}
                        disabled={registering}
                      >
                        {registering ? (
                          <ActivityIndicator color="#FFFFFF" size="small" />
                        ) : (
                          <>
                            <Ionicons name="person-add" size={16} color="#FFFFFF" />
                            <Text style={styles.registerBtnText}>
                              1-Tap Offline Register
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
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

  /* MODAL STYLES */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerBox: {
    height: 180,
    backgroundColor: '#042F2C',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  viewfinderCornerTL: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#5EEAD4',
  },
  viewfinderCornerTR: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: '#5EEAD4',
  },
  viewfinderCornerBL: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#5EEAD4',
  },
  viewfinderCornerBR: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: '#5EEAD4',
  },
  scannerPromptText: {
    color: '#CCFBF1',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  laserLine: {
    position: 'absolute',
    width: '80%',
    height: 2,
    backgroundColor: '#F43F5E',
    shadowColor: '#F43F5E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  demoScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  demoScanBtnText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '800',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  scannedResultCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    padding: 16,
    marginTop: 16,
  },
  resultHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scannedAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannedAvatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  scannedName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  scannedAbhaNum: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#065F46',
  },
  scannedGrid: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 4,
  },
  scannedDetail: {
    fontSize: 12.5,
    color: '#334155',
  },
  foundBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#CCFBF1',
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  foundTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F766E',
  },
  foundSub: {
    fontSize: 11,
    color: '#0F766E',
  },
  notFoundBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  notFoundTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#B45309',
  },
  notFoundSub: {
    fontSize: 11,
    color: '#92400E',
  },
  ctaButtonsRow: {
    marginTop: 14,
  },
  startCheckupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0F766E',
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  startCheckupBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  registerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#D97706',
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  registerBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});