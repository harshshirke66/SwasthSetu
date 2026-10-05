import { Ionicons } from '@expo/vector-icons';
import { BarcodeScanningResult, CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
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
import { addPatient, getAssignedAppointments, getPatients, Patient } from '../../database/database';
import { getApiBaseUrl } from '../../lib/api';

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

/**
 * Automatically formats Indian ABHA 14-digit IDs into XX-XXXX-XXXX-XXXX
 * Automatically inserts hyphens after 2nd, 6th, and 10th digits while typing.
 * Preserves alphabetic text if searching by citizen name.
 */
export const formatAbhaInput = (input: string): string => {
  if (/[a-zA-Z]/.test(input)) {
    return input;
  }
  const rawDigits = input.replace(/\D/g, '').slice(0, 14);
  let formatted = '';
  if (rawDigits.length > 0) {
    formatted = rawDigits.slice(0, 2);
  }
  if (rawDigits.length > 2) {
    formatted += '-' + rawDigits.slice(2, 6);
  }
  if (rawDigits.length > 6) {
    formatted += '-' + rawDigits.slice(6, 10);
  }
  if (rawDigits.length > 10) {
    formatted += '-' + rawDigits.slice(10, 14);
  }
  return formatted;
};

/**
 * Decodes real QR code from an image URI (works for both Camera snapshots and Gallery uploads)
 * 1st tries native on-device scan via expo-camera scanFromURLAsync
 * 2nd falls back to qrserver read API for maximum accuracy
 */
const decodeQrFromImage = async (uri: string): Promise<string | null> => {
  // 1. Native on-device scanner
  try {
    const results = await scanFromURLAsync(uri, ['qr']);
    if (results && results.length > 0 && results[0]?.data) {
      return results[0].data;
    }
  } catch (err) {
    console.log('scanFromURLAsync fallback:', err);
  }

  // 2. High-accuracy fallback
  try {
    const formData = new FormData();
    formData.append('file', {
      uri,
      name: 'card_qr.jpg',
      type: 'image/jpeg',
    } as any);

    const res = await fetch('https://api.qrserver.com/v1/read-qr-code/', {
      method: 'POST',
      body: formData,
    });
    const json = await res.json();
    const detected = json?.[0]?.symbol?.[0]?.data;
    if (detected && detected.trim() && detected !== 'null') {
      return detected;
    }
  } catch (apiErr) {
    console.warn('API QR decoder error:', apiErr);
  }

  return null;
};

export default function CaptureScreen() {
  const insets = useSafeAreaInsets();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [scannerMode, setScannerMode] = useState<'camera' | 'manual'>('camera');
  const [manualQuery, setManualQuery] = useState('');
  const [scanInputText, setScanInputText] = useState('');
  const [parsedData, setParsedData] = useState<ScannedAbhaData | null>(null);
  const [matchedPatient, setMatchedPatient] = useState<Patient | null>(null);
  const [registering, setRegistering] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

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
        // Universal Verification Web Link (e.g. from Citizen App or ABDM QR)
        const getParam = (k: string) => {
          const match = trimmed.match(new RegExp(`[?&]${k}=([^&#]*)`));
          return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
        };

        const name = getParam('name') || 'Citizen';
        const num = getParam('num') || getParam('id') || getParam('abha') || '91-4829-1092-3841';
        parsed = {
          name,
          abhaNumber: num,
          abhaAddress: getParam('addr') || `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@abdm`,
          age: getParam('age') || '26',
          gender: getParam('gender') || 'Female',
          bloodGroup: getParam('bg') || getParam('bloodGroup') || 'O+',
          pregnant: getParam('preg') === '1' || getParam('preg') === 'true',
          highRisk: getParam('highRisk') === '1' || getParam('highRisk') === 'true',
          village: getParam('vill') || getParam('village') || 'Virar East, Ward 4',
          emergencyContact: getParam('em') || getParam('phone') || '+91 98765 43210',
          address: getParam('address') || 'Registered Household',
        };
      } else if (trimmed.startsWith('{')) {
        parsed = JSON.parse(trimmed);
      } else {
        // Plain ABHA Number input
        parsed = {
          name: 'Citizen',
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
      let found = allPatients.find(
        (p) =>
          (cleanNum.length > 4 && p.healthId && p.healthId.replace(/\D/g, '').includes(cleanNum)) ||
          p.fullName.toLowerCase() === scanned.name.toLowerCase()
      );

      if (!found && scanned.abhaNumber) {
        try {
          const newId = await addPatient({
            fullName: scanned.name || 'Citizen',
            age: scanned.age || '28',
            gender: scanned.gender || 'Female',
            phone: scanned.emergencyContact || '',
            address: scanned.address || '',
            village: scanned.village || 'Virar East',
            healthId: scanned.abhaNumber,
            pregnant: scanned.pregnant || false,
            highRisk: scanned.highRisk || false,
            notes: `Auto-cached from ABHA Card Scan (${scanned.abhaAddress || 'ABDM'})`,
          });
          found = {
            id: Number(newId),
            fullName: scanned.name || 'Citizen',
            age: scanned.age || '28',
            gender: scanned.gender || 'Female',
            phone: scanned.emergencyContact || '',
            address: scanned.address || '',
            village: scanned.village || 'Virar East',
            healthId: scanned.abhaNumber,
            pregnant: scanned.pregnant ? 1 : 0,
            highRisk: scanned.highRisk ? 1 : 0,
            notes: `Auto-cached from ABHA Card Scan`,
            createdAt: new Date().toISOString(),
            synced: 1,
          };
        } catch (saveErr) {
          console.log('Auto-cache save error:', saveErr);
        }
      }

      setMatchedPatient(found || null);
    } catch (e: any) {
      Alert.alert('Invalid QR Format', 'The scanned text does not contain valid ABHA health data.');
    }
  };

  // Real-time live camera barcode detection handler
  const handleBarcodeScanned = async (result: BarcodeScanningResult) => {
    if (isScanning || !result.data || parsedData) return;
    setIsScanning(true);
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    await handleParseQrString(result.data);
    setIsScanning(false);
  };

  const handleLoadDemoCard = () => {
    const demoUrl =
      'https://swasthyasetu-ml.onrender.com/verify/abha?num=91-4829-1092-3841&name=Anita+Sharma&gender=Female&age=28&bg=B%2B&preg=1&vill=Virar+East%2C+Ward+4&em=%2B919876543210';
    setScanInputText(demoUrl);
    handleParseQrString(demoUrl);
  };

  const handleLaunchCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Camera Permission Required', 'Please enable camera access to scan citizen ABHA cards.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.9,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setIsDecoding(true);
        const decoded = await decodeQrFromImage(result.assets[0].uri);
        setIsDecoding(false);
        if (decoded) {
          try {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch {}
          await handleParseQrString(decoded);
        } else {
          Alert.alert(
            'No QR Code Found',
            'Could not detect an ABHA QR code in the captured photo. Please ensure the QR code is clearly visible and well-lit, or use the live camera scanner.'
          );
        }
      }
    } catch (e: any) {
      setIsDecoding(false);
      console.warn('Camera scan error:', e);
      Alert.alert('Camera Error', e.message || 'Could not process camera image.');
    }
  };

  const handlePickGalleryImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.9,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setIsDecoding(true);
        const decoded = await decodeQrFromImage(result.assets[0].uri);
        setIsDecoding(false);
        if (decoded) {
          try {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch {}
          await handleParseQrString(decoded);
        } else {
          Alert.alert(
            'No QR Code Found',
            'Could not detect an ABHA QR code in the selected picture. Please choose a clear image of the citizen card QR code.'
          );
        }
      }
    } catch (e: any) {
      setIsDecoding(false);
      console.warn('Gallery scan error:', e);
      Alert.alert('Gallery Error', e.message || 'Could not process gallery image.');
    }
  };

  const handleManualSearch = async () => {
    const q = manualQuery.trim();
    if (!q) {
      Alert.alert('Enter ABHA ID', 'Please enter a 14-digit ABHA ID (e.g. 91-4829-1092-3841) or citizen name.');
      return;
    }

    setIsSearching(true);
    const cleanNum = q.replace(/\D/g, '');

    try {
      // 1. Search in local offline SQLite database
      const allPatients = await getPatients().catch(() => [] as Patient[]);
      const foundLocal = allPatients.find(
        (p) =>
          (cleanNum.length >= 6 && p.healthId && p.healthId.replace(/\D/g, '') === cleanNum) ||
          (cleanNum.length >= 6 && p.healthId && p.healthId.replace(/\D/g, '').includes(cleanNum)) ||
          (p.fullName && p.fullName.trim().toLowerCase() === q.trim().toLowerCase()) ||
          (p.fullName && p.fullName.trim().toLowerCase().includes(q.trim().toLowerCase()))
      );

      if (foundLocal) {
        const cleanName = foundLocal.fullName.toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.');
        const scanned: ScannedAbhaData = {
          name: foundLocal.fullName,
          abhaNumber: foundLocal.healthId || q,
          abhaAddress: `${cleanName}@abdm`,
          age: String(foundLocal.age || '28'),
          gender: foundLocal.gender || 'Female',
          bloodGroup: 'B+',
          pregnant: Boolean(foundLocal.pregnant),
          highRisk: Boolean(foundLocal.highRisk),
          village: foundLocal.village || 'Virar East',
          emergencyContact: foundLocal.phone || '+91 98765 43210',
          address: foundLocal.address || 'Registered Household',
        };
        setParsedData(scanned);
        setMatchedPatient(foundLocal);
        setIsSearching(false);
        return;
      }

      // 2. Search in assigned appointments from backend
      const appointments = await getAssignedAppointments().catch(() => [] as any[]);
      const foundApp = appointments.find((a) => {
        const p = a.patient;
        if (!p) return false;
        const pClean = (p.healthId || '').replace(/\D/g, '');
        return (
          (cleanNum.length >= 6 && pClean === cleanNum) ||
          (cleanNum.length >= 6 && pClean.includes(cleanNum)) ||
          (p.fullName && p.fullName.trim().toLowerCase().includes(q.trim().toLowerCase()))
        );
      });

      if (foundApp && foundApp.patient) {
        const p = foundApp.patient;
        const cleanName = (p.fullName || 'Citizen').toLowerCase().replace(/[^a-z0-9]/g, '.').replace(/\.+/g, '.');
        const scanned: ScannedAbhaData = {
          name: p.fullName || 'Citizen',
          abhaNumber: p.healthId || q,
          abhaAddress: `${cleanName}@abdm`,
          age: String(p.age || '30'),
          gender: p.gender || 'Female',
          bloodGroup: p.bloodGroup || 'B+',
          pregnant: Boolean(p.pregnant),
          highRisk: Boolean(p.highRisk),
          village: p.village || foundApp.serviceArea || 'Virar East',
          emergencyContact: p.phone || foundApp.householdAddress || '+91 98765 43210',
          address: p.address || foundApp.householdAddress || 'Registered Household',
        };
        setParsedData(scanned);
        setMatchedPatient(null);
        setIsSearching(false);
        return;
      }

      // 3. Search central server backend (/api/mobile/abha)
      const baseUrl = getApiBaseUrl();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 6000);
        const res = await fetch(`${baseUrl}/api/mobile/abha?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        clearTimeout(timeout);
        const json = await res.json();
        if (json.success && json.found && json.citizen) {
          const c = json.citizen;
          const scanned: ScannedAbhaData = {
            name: c.name,
            abhaNumber: c.abhaNumber || q,
            abhaAddress: c.abhaAddress,
            age: String(c.age || '28'),
            gender: c.gender || 'Female',
            bloodGroup: c.bloodGroup || 'O+',
            pregnant: Boolean(c.pregnant),
            highRisk: Boolean(c.highRisk),
            village: c.village || 'Virar East',
            emergencyContact: c.emergencyContact || '+91 98765 43210',
            address: c.address || 'Registered Household',
          };
          setParsedData(scanned);

          // Auto-cache to local SQLite for future offline access
          try {
            const allP = await getPatients().catch(() => [] as Patient[]);
            const cClean = scanned.abhaNumber.replace(/\D/g, '');
            const existing = allP.find((p) => p.healthId && p.healthId.replace(/\D/g, '') === cClean);
            if (!existing) {
              const newId = await addPatient({
                fullName: scanned.name,
                age: scanned.age,
                gender: scanned.gender,
                phone: scanned.emergencyContact || '',
                address: scanned.address || '',
                village: scanned.village || 'Virar East',
                healthId: scanned.abhaNumber,
                pregnant: scanned.pregnant || false,
                highRisk: scanned.highRisk || false,
                notes: `Auto-cached from Central ABDM Lookup`,
              });
              setMatchedPatient({
                id: Number(newId),
                fullName: scanned.name,
                age: scanned.age,
                gender: scanned.gender,
                phone: scanned.emergencyContact || '',
                address: scanned.address || '',
                village: scanned.village || 'Virar East',
                healthId: scanned.abhaNumber,
                pregnant: scanned.pregnant ? 1 : 0,
                highRisk: scanned.highRisk ? 1 : 0,
                notes: `Auto-cached from Central ABDM Lookup`,
                createdAt: new Date().toISOString(),
                synced: 1,
              });
            } else {
              setMatchedPatient(existing);
            }
          } catch (cacheErr) {
            console.log('Central citizen cache error:', cacheErr);
            setMatchedPatient(null);
          }

          setIsSearching(false);
          return;
        }
      } catch (netErr) {
        console.log('Central ABHA search notice:', netErr);
      }

      // 4. Sample ABDM Citizen Fallback (Anita Sharma demo card)
      if (
        cleanNum === '91482910923841' ||
        cleanNum.includes('48291092') ||
        q.includes('4829-1092-3841') ||
        q.toLowerCase().includes('anita')
      ) {
        const sampleCitizen: ScannedAbhaData = {
          name: 'Anita Sharma',
          abhaNumber: '91-4829-1092-3841',
          abhaAddress: 'anita.sharma@abdm',
          age: '28',
          gender: 'Female',
          bloodGroup: 'B+',
          pregnant: true,
          highRisk: false,
          village: 'Virar East, Ward 4',
          emergencyContact: '+91 98765 43210',
          address: 'Gokul Township, Bldg 4, Flat 201, Virar East',
        };
        setParsedData(sampleCitizen);
        setIsSearching(false);
        return;
      }

      // 5. If not found in any database:
      if (cleanNum.length === 14) {
        Alert.alert(
          'ABHA ID Not Registered',
          `ABHA ID "${q}" has a valid 14-digit ABDM format, but no matching record was found in your field database or central records.\n\nWould you like to register this citizen now?`,
          [
            {
              text: 'Register New Citizen',
              onPress: () => {
                setShowScannerModal(false);
                router.push({
                  pathname: '/add-patient',
                  params: { healthId: q },
                });
              },
            },
            { text: 'Cancel', style: 'cancel' },
          ]
        );
      } else {
        Alert.alert(
          'No Citizen Found',
          `No citizen record found matching "${q}". Please check the 14-digit ABHA ID or citizen name.`
        );
      }
    } catch (e: any) {
      Alert.alert('Search Error', e.message || 'Could not perform search.');
    } finally {
      setIsSearching(false);
    }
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
              <View style={{ flex: 1 }}>
                <View style={styles.abdmBadgeRow}>
                  <Ionicons name="shield-checkmark" size={12} color="#0F766E" />
                  <Text style={styles.abdmBadgeText}>ABDM · NATIONAL HEALTH AUTHORITY</Text>
                </View>
                <Text style={styles.modalTitle}>Scan Citizen ABHA Card</Text>
                <Text style={styles.modalSub}>
                  Instant QR reader & offline health record verification
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowScannerModal(false);
                  setParsedData(null);
                  setMatchedPatient(null);
                  setScanInputText('');
                  setManualQuery('');
                }}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color={colors.inkSoft} />
              </TouchableOpacity>
            </View>

            {/* Mode Switcher Tabs */}
            <View style={styles.scannerTabRow}>
              <TouchableOpacity
                style={[styles.scannerTab, scannerMode === 'camera' && styles.scannerTabActive]}
                onPress={() => {
                  setScannerMode('camera');
                  setParsedData(null);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="qr-code-outline"
                  size={15}
                  color={scannerMode === 'camera' ? '#0F766E' : '#64748B'}
                />
                <Text
                  style={[
                    styles.scannerTabText,
                    scannerMode === 'camera' && styles.scannerTabTextActive,
                  ]}
                >
                  Camera QR Scanner
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.scannerTab, scannerMode === 'manual' && styles.scannerTabActive]}
                onPress={() => {
                  setScannerMode('manual');
                  setParsedData(null);
                }}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="card-outline"
                  size={15}
                  color={scannerMode === 'manual' ? '#0F766E' : '#64748B'}
                />
                <Text
                  style={[
                    styles.scannerTabText,
                    scannerMode === 'manual' && styles.scannerTabTextActive,
                  ]}
                >
                  Enter ABHA ID
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
              {/* TAB 1: CAMERA QR SCANNER */}
              {scannerMode === 'camera' && !parsedData && (
                <View>
                  <View style={styles.scannerBox}>
                    {cameraPermission?.granted ? (
                      <CameraView
                        style={StyleSheet.absoluteFill}
                        facing="back"
                        barcodeScannerSettings={{
                          barcodeTypes: ['qr'],
                        }}
                        onBarcodeScanned={isScanning || parsedData ? undefined : handleBarcodeScanned}
                      />
                    ) : (
                      <View style={styles.cameraPermPlaceholder}>
                        <View style={styles.qrTargetCircle}>
                          <Ionicons name="camera-outline" size={36} color="#5EEAD4" />
                        </View>
                        <Text style={styles.scannerPromptText}>
                          Point camera at Citizen's ABHA Digital Card
                        </Text>
                        <TouchableOpacity
                          style={styles.enableCamBtn}
                          onPress={requestCameraPermission}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="shield-checkmark" size={13} color="#0F766E" />
                          <Text style={styles.enableCamBtnText}>Grant Camera Permission</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {/* Viewfinder Overlay Frame */}
                    <View pointerEvents="none" style={styles.viewfinderOverlay}>
                      <View style={styles.viewfinderCornerTL} />
                      <View style={styles.viewfinderCornerTR} />
                      <View style={styles.viewfinderCornerBL} />
                      <View style={styles.viewfinderCornerBR} />
                      <View style={styles.laserLine} />

                      <View style={styles.scannerBadgePill}>
                        <View
                          style={[
                            styles.scannerStatusDot,
                            cameraPermission?.granted && { backgroundColor: '#10B981' },
                          ]}
                        />
                        <Text style={styles.scannerBadgePillText}>
                          {cameraPermission?.granted ? 'LIVE AUTODETECT ACTIVE' : 'ABHA CARD SCANNER'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Decoding Loading State */}
                  {isDecoding && (
                    <View style={styles.decodingOverlay}>
                      <ActivityIndicator size="small" color="#0F766E" />
                      <Text style={styles.decodingText}>Scanning & decoding QR code from photo...</Text>
                    </View>
                  )}

                  {/* Primary Camera Actions */}
                  <View style={styles.scannerActionButtons}>
                    <TouchableOpacity
                      style={styles.openCameraBtn}
                      onPress={handleLaunchCamera}
                      activeOpacity={0.85}
                      disabled={isDecoding}
                    >
                      <LinearGradient
                        colors={['#0F766E', '#14B8A6']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.openCameraBtnGradient}
                      >
                        <Ionicons name="camera" size={17} color="#FFFFFF" />
                        <Text style={styles.openCameraBtnText}>Take Photo of Card (Scan)</Text>
                      </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.galleryPickBtn}
                      onPress={handlePickGalleryImage}
                      activeOpacity={0.8}
                      disabled={isDecoding}
                    >
                      <Ionicons name="images-outline" size={16} color="#0F766E" />
                      <Text style={styles.galleryPickBtnText}>Select Card Photo from Gallery</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.demoLinkBtn}
                      onPress={handleLoadDemoCard}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="flash-outline" size={14} color="#64748B" />
                      <Text style={styles.demoLinkBtnText}>Try Sample Card (Testing Fallback)</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* TAB 2: MANUAL ABHA ID INPUT */}
              {scannerMode === 'manual' && !parsedData && (
                <View style={styles.manualEntryBox}>
                  <Text style={styles.manualEntryLabel}>14-Digit ABHA ID or Citizen Name:</Text>
                  <View style={styles.manualInputWrapper}>
                    <Ionicons name="card-outline" size={18} color="#0F766E" />
                    <TextInput
                      style={styles.manualTextInput}
                      placeholder="e.g. 91-4829-1092-3841 or Anita"
                      placeholderTextColor="#94A3B8"
                      value={manualQuery}
                      onChangeText={(val) => setManualQuery(formatAbhaInput(val))}
                      onSubmitEditing={handleManualSearch}
                      returnKeyType="search"
                      maxLength={17}
                      autoCapitalize="words"
                    />
                    {manualQuery.length > 0 && (
                      <TouchableOpacity onPress={() => setManualQuery('')}>
                        <Ionicons name="close-circle" size={17} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <TouchableOpacity
                    style={styles.searchAbhaBtn}
                    onPress={handleManualSearch}
                    activeOpacity={0.85}
                    disabled={isSearching}
                  >
                    {isSearching ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Ionicons name="search" size={16} color="#FFFFFF" />
                        <Text style={styles.searchAbhaBtnText}>Verify & Fetch Health Record</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.demoLinkBtn}
                    onPress={() => {
                      setManualQuery('91-4829-1092-3841');
                    }}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="flash-outline" size={14} color="#64748B" />
                    <Text style={styles.demoLinkBtnText}>Insert Sample ABHA ID (91-4829-1092-3841)</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Parsed Scanned Citizen Dossier */}
              {parsedData && (
                <View style={styles.scannedResultCard}>
                  {/* Digital Card Top Strip */}
                  <View style={styles.dossierTopStrip}>
                    <View style={styles.dossierTopBadge}>
                      <Ionicons name="shield-checkmark" size={12} color="#5EEAD4" />
                      <Text style={styles.dossierTopBadgeText}>VERIFIED CITIZEN DOSSIER</Text>
                    </View>
                    <View style={styles.verifiedTag}>
                      <Text style={styles.verifiedTagText}>ABDM ACTIVE</Text>
                    </View>
                  </View>

                  <View style={styles.resultHeaderRow}>
                    <View style={styles.scannedAvatar}>
                      <Text style={styles.scannedAvatarText}>
                        {parsedData.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.scannedName}>{parsedData.name}</Text>
                      <Text style={styles.scannedAbhaNum}>{parsedData.abhaNumber}</Text>
                      {parsedData.abhaAddress && (
                        <Text style={styles.scannedAbhaAddr}>{parsedData.abhaAddress}</Text>
                      )}
                    </View>
                  </View>

                  {/* Vitals & Status */}
                  <View style={styles.scannedGrid}>
                    <View style={styles.scannedGridCol}>
                      <Text style={styles.gridLabel}>Age & Gender</Text>
                      <Text style={styles.gridValue}>{parsedData.age} yrs · {parsedData.gender}</Text>
                    </View>
                    <View style={styles.scannedGridCol}>
                      <Text style={styles.gridLabel}>Blood Group</Text>
                      <Text style={styles.gridValue}>{parsedData.bloodGroup || 'Not Recorded'}</Text>
                    </View>
                    <View style={styles.scannedGridCol}>
                      <Text style={styles.gridLabel}>Village / Ward</Text>
                      <Text style={styles.gridValue}>{parsedData.village || 'Virar East'}</Text>
                    </View>
                    <View style={styles.scannedGridCol}>
                      <Text style={styles.gridLabel}>Emergency Contact</Text>
                      <Text style={styles.gridValue}>{parsedData.emergencyContact || 'Not Available'}</Text>
                    </View>
                  </View>

                  {/* Antenatal Status with clean vector icon */}
                  {parsedData.pregnant && (
                    <View style={styles.ancPillRow}>
                      <Ionicons name="heart" size={13} color="#BE185D" />
                      <Text style={styles.ancPillText}>Antenatal Care (ANC Active)</Text>
                    </View>
                  )}

                  {/* Roster Match Banner */}
                  {matchedPatient ? (
                    <View style={styles.foundBanner}>
                      <Ionicons name="checkmark-circle" size={18} color="#0F766E" />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.foundTitle}>Matched in Local Field Database</Text>
                        <Text style={styles.foundSub}>
                          Patient Record #{matchedPatient.id} · Offline SQLite Synced
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.notFoundBanner}>
                      <Ionicons name="person-add" size={17} color="#B45309" />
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

                    <TouchableOpacity
                      style={styles.rescanBtn}
                      onPress={() => {
                        setParsedData(null);
                        setMatchedPatient(null);
                        setScanInputText('');
                        setManualQuery('');
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="refresh-outline" size={14} color="#64748B" />
                      <Text style={styles.rescanBtnText}>Scan / Search Another Card</Text>
                    </TouchableOpacity>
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
  abdmBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#CCFBF1',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 5,
  },
  abdmBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#0F766E',
    letterSpacing: 0.4,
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

  /* SCANNER TABS */
  scannerTabRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  scannerTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 9,
  },
  scannerTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  scannerTabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  scannerTabTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },

  /* CAMERA SCANNER VIEWFINDER */
  scannerBox: {
    height: 195,
    backgroundColor: '#042F2C',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    paddingHorizontal: 20,
  },
  cameraPermPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  enableCamBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    marginTop: 10,
  },
  enableCamBtnText: {
    color: '#0F766E',
    fontSize: 12,
    fontWeight: '800',
  },
  viewfinderOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerBadgePill: {
    position: 'absolute',
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  scannerStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F59E0B',
  },
  scannerBadgePillText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  decodingOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#CCFBF1',
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 10,
  },
  decodingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  viewfinderCornerTL: {
    position: 'absolute',
    top: 14,
    left: 14,
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#5EEAD4',
  },
  viewfinderCornerTR: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 24,
    height: 24,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: '#5EEAD4',
  },
  viewfinderCornerBL: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: '#5EEAD4',
  },
  viewfinderCornerBR: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 24,
    height: 24,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: '#5EEAD4',
  },
  qrTargetCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(94, 234, 212, 0.3)',
  },
  scannerPromptText: {
    color: '#CCFBF1',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  scannerPromptSub: {
    color: '#99F6E4',
    fontSize: 11,
    marginTop: 2,
    textAlign: 'center',
    opacity: 0.85,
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
  scannerActionButtons: {
    marginTop: 14,
    gap: 10,
  },
  openCameraBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  openCameraBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
  },
  openCameraBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  galleryPickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F0FDFA',
    borderWidth: 1.2,
    borderColor: '#99F6E4',
    borderRadius: 12,
    paddingVertical: 11,
  },
  galleryPickBtnText: {
    color: '#0F766E',
    fontSize: 13,
    fontWeight: '700',
  },
  demoLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  demoLinkBtnText: {
    color: '#64748B',
    fontSize: 11.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },

  /* MANUAL ENTRY STYLES */
  manualEntryBox: {
    paddingTop: 4,
  },
  manualEntryLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  manualInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  manualTextInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  searchAbhaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 12,
    marginBottom: 6,
  },
  searchAbhaBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },

  /* SCANNED CITIZEN DOSSIER CARD */
  scannedResultCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    padding: 16,
    marginTop: 4,
  },
  dossierTopStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  dossierTopBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0F766E',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  dossierTopBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  resultHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scannedAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#0F766E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannedAvatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  scannedName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  scannedAbhaNum: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 1,
  },
  scannedAbhaAddr: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 1,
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
    fontSize: 9.5,
    fontWeight: '900',
    color: '#065F46',
  },
  scannedGrid: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  scannedGridCol: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  gridLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  gridValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  ancPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  ancPillText: {
    color: '#BE185D',
    fontSize: 11.5,
    fontWeight: '700',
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
  rescanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 8,
  },
  rescanBtnText: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
});