import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../constants/theme';
import {
  deleteMedicineReminder,
  ExtractedMedicine,
  getSavedMedicineReminders,
  saveMedicineReminders,
  scanPrescriptionApi,
  toggleMedicineReminder,
} from '../lib/api';
import { testPushNotification } from '../lib/notifications';
import { useLanguage } from '../lib/i18n';

export default function PrescriptionScannerScreen() {
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();

  const [activeTab, setActiveTab] = useState<'scan' | 'active'>('scan');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [s3UploadedUrl, setS3UploadedUrl] = useState<string | null>(null);

  // Extracted Prescription details
  const [doctorName, setDoctorName] = useState<string>('');
  const [prescriptionDate, setPrescriptionDate] = useState<string>('');
  const [clinicName, setClinicName] = useState<string>('');
  const [diagnosis, setDiagnosis] = useState<string>('');
  const [extractedMedicines, setExtractedMedicines] = useState<ExtractedMedicine[]>([]);
  const [isVerifiedStep, setIsVerifiedStep] = useState(false);

  // Active alarms list
  const [savedAlarms, setSavedAlarms] = useState<ExtractedMedicine[]>([]);
  const [loadingAlarms, setLoadingAlarms] = useState(false);

  // Load existing alarms
  const loadAlarms = async () => {
    setLoadingAlarms(true);
    try {
      const list = await getSavedMedicineReminders();
      setSavedAlarms(list);
    } catch {
      // Ignored
    } finally {
      setLoadingAlarms(false);
    }
  };

  useEffect(() => {
    loadAlarms();
  }, []);

  const handlePickImage = async (useCamera: boolean) => {
    try {
      let result;
      if (useCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            language === 'mr' ? 'कॅमेरा परवानगी आवश्यक' : language === 'hi' ? 'कैमरा अनुमति आवश्यक' : 'Camera Permission Required',
            language === 'mr' ? 'औषध चिठ्ठीचा फोटो काढण्यासाठी कॅमेरा परवानगी आवश्यक आहे.' : language === 'hi' ? 'डॉक्टर के पर्चे का फोटो खींचने के लिए कैमरे की अनुमति आवश्यक है।' : 'Camera access is needed to scan doctor prescriptions.'
          );
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.7,
          base64: true,
        });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            language === 'mr' ? 'गॅलरी परवानगी आवश्यक' : language === 'hi' ? 'गैलरी अनुमति आवश्यक' : 'Gallery Permission Required',
            language === 'mr' ? 'फोटो निवडण्यासाठी गॅलरी परवानगी आवश्यक आहे.' : language === 'hi' ? 'फोटो चुनने के लिए गैलरी की अनुमति आवश्यक है।' : 'Photo library access is needed to select prescriptions.'
          );
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.7,
          base64: true,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setImageUri(asset.uri);
        let b64 = asset.base64;
        if (!b64 && asset.uri) {
          try {
            b64 = await FileSystem.readAsStringAsync(asset.uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
          } catch (readErr) {
            console.warn('Could not read image as base64:', readErr);
          }
        }
        if (b64) {
          setImageBase64(`data:image/jpeg;base64,${b64}`);
        } else {
          setImageBase64(asset.uri);
        }
        setIsVerifiedStep(false);
      }
    } catch (err: any) {
      console.error('Prescription pick error:', err);
      Alert.alert(
        language === 'mr' ? 'त्रुटी' : language === 'hi' ? 'त्रुटि' : 'Error',
        err.message || 'Could not capture or select prescription image.'
      );
    }
  };

  const handleAnalyzePrescription = async () => {
    if (!imageBase64 && !imageUri) {
      Alert.alert('No Image', 'Please capture or pick a doctor prescription photo first.');
      return;
    }

    setAnalyzing(true);
    try {
      const response = await scanPrescriptionApi(imageBase64 || imageUri || '');
      if (response.success && response.medicines && response.medicines.length > 0) {
        setDoctorName(response.doctorName || 'Doctor');
        setPrescriptionDate(response.prescriptionDate || new Date().toLocaleDateString('en-IN'));
        setClinicName(response.clinicOrHospital || 'Primary Health Centre');
        setDiagnosis(response.diagnosis || '');
        setExtractedMedicines(response.medicines);
        setS3UploadedUrl(response.s3Url || null);
        setIsVerifiedStep(true);
      } else {
        Alert.alert(
          'Could not read medicines',
          'The prescription image could not be parsed clearly. Please try retaking with good lighting or enter manually.'
        );
      }
    } catch (err: any) {
      Alert.alert('Scan Failed', err.message || 'Unable to scan prescription right now.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUpdateMedicine = (index: number, field: keyof ExtractedMedicine, value: any) => {
    const updated = [...extractedMedicines];
    updated[index] = { ...updated[index], [field]: value };
    setExtractedMedicines(updated);
  };

  const handleRemoveMedicine = (index: number) => {
    const updated = extractedMedicines.filter((_, i) => i !== index);
    setExtractedMedicines(updated);
  };

  const handleAddMedicine = () => {
    const newMed: ExtractedMedicine = {
      id: `manual-${Date.now()}`,
      name: '',
      dosage: '1 Tablet',
      frequency: '1-0-1',
      timingText: 'Morning & Night',
      foodRelation: 'After Food',
      durationDays: 5,
      scheduledTimes: ['08:30 AM', '08:30 PM'],
      confidence: 'HIGH',
      notes: '',
    };
    setExtractedMedicines([...extractedMedicines, newMed]);
  };

  const handleConfirmAndSetAlarms = async () => {
    const valid = extractedMedicines.filter((m) => m.name.trim().length > 0);
    if (valid.length === 0) {
      Alert.alert('No Medicines', 'Please enter at least one valid medicine name.');
      return;
    }

    try {
      await saveMedicineReminders(valid);
      await loadAlarms();
      Alert.alert(
        'Alarms Scheduled',
        `Successfully verified ${valid.length} medicines.\nDaily reminder notifications have been set!`,
        [
          {
            text: 'View Alarms',
            onPress: () => {
              setIsVerifiedStep(false);
              setImageUri(null);
              setImageBase64(null);
              setActiveTab('active');
            },
          },
        ]
      );
    } catch {
      Alert.alert('Error', 'Could not save medicine alarms.');
    }
  };

  const handleToggleAlarm = async (id: string) => {
    await toggleMedicineReminder(id);
    await loadAlarms();
  };

  const handleDeleteAlarm = async (id: string) => {
    Alert.alert('Delete Reminder', 'Are you sure you want to remove this medicine alarm?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteMedicineReminder(id);
          await loadAlarms();
        },
      },
    ]);
  };

  const handleTestNotification = async () => {
    const ok = await testPushNotification();
    if (ok) {
      Alert.alert(
        'Notification Dispatched',
        'A test medicine alarm notification will ring on your phone in 2 seconds!'
      );
    } else {
      Alert.alert('Permission Required', 'Please enable notifications in your device settings.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: Math.max(insets.top + 10, 40) }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color={colors.ink} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>{t.prescriptionScannerTitle}</Text>
            <Text style={styles.headerSubtitle}>
              {language === 'mr'
                ? 'AI स्मार्ट स्कॅनर · दैनंदिन औषध अलार्म'
                : language === 'hi'
                ? 'AI स्मार्ट स्कैनर · दैनिक दवा अलार्म'
                : 'Smart AI Scanner · Daily Medicine Alarms'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={handleTestNotification}
            activeOpacity={0.7}
            accessibilityLabel="Test Alarm"
          >
            <Ionicons name="notifications-outline" size={19} color="#0F766E" />
          </TouchableOpacity>
        </View>

        {/* Tab Selector */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'scan' && styles.tabBtnActive]}
            onPress={() => setActiveTab('scan')}
            activeOpacity={0.7}
          >
            <Ionicons
              name={activeTab === 'scan' ? 'scan' : 'scan-outline'}
              size={17}
              color={activeTab === 'scan' ? '#0F766E' : '#64748B'}
            />
            <Text style={[styles.tabText, activeTab === 'scan' && styles.tabTextActive]}>
              {t.scanNew || (language === 'mr' ? 'चिठ्ठी स्कॅन करा' : language === 'hi' ? 'पर्ची स्कैन करें' : 'Scan Prescription')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'active' && styles.tabBtnActive]}
            onPress={() => setActiveTab('active')}
            activeOpacity={0.7}
          >
            <Ionicons
              name={activeTab === 'active' ? 'alarm' : 'alarm-outline'}
              size={17}
              color={activeTab === 'active' ? '#0F766E' : '#64748B'}
            />
            <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
              {language === 'mr' ? 'सक्रिय अलार्म' : language === 'hi' ? 'सक्रिय अलार्म' : 'Active Alarms'}
            </Text>
            <View style={[styles.tabBadge, activeTab === 'active' && styles.tabBadgeActive]}>
              <Text style={[styles.tabBadgeText, activeTab === 'active' && styles.tabBadgeTextActive]}>
                {savedAlarms.length}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* TAB 1: SCAN & VERIFICATION FLOW */}
        {activeTab === 'scan' && (
          <View>
            {!isVerifiedStep ? (
              /* Step 1: Upload / Capture Card */
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardIconBox}>
                    <Ionicons name="document-text" size={22} color="#0F766E" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {language === 'mr' ? 'डॉक्टरांची औषध चिठ्ठी' : language === 'hi' ? 'डॉक्टर की पर्ची' : "Doctor's Prescription Slip"}
                    </Text>
                    <Text style={styles.cardSubtitle}>
                      {t.scanInstructions}
                    </Text>
                  </View>
                </View>

                {/* Image Preview Box */}
                {imageUri ? (
                  <View style={styles.imagePreviewWrap}>
                    <View style={styles.previewBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#059669" />
                      <Text style={styles.previewBadgeText}>
                        {language === 'mr' ? 'फोटो निवडला गेला' : language === 'hi' ? 'फोटो चुना गया' : 'Prescription Selected'}
                      </Text>
                    </View>
                    <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="contain" />
                    <TouchableOpacity
                      style={styles.retakeBtn}
                      onPress={() => {
                        setImageUri(null);
                        setImageBase64(null);
                      }}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="refresh" size={15} color="#FFFFFF" />
                      <Text style={styles.retakeBtnText}>
                        {language === 'mr' ? 'फोटो बदला' : language === 'hi' ? 'फोटो बदलें' : 'Change Photo'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <View style={styles.uploadIconCircle}>
                      <Ionicons name="document-text-outline" size={30} color="#0F766E" />
                    </View>
                    <Text style={styles.uploadPrompt}>
                      {language === 'mr' ? 'औषध चिठ्ठीचा फोटो जोडा' : language === 'hi' ? 'पर्चे का फोटो जोड़ें' : 'Upload Prescription Slip'}
                    </Text>
                    <Text style={styles.uploadSub}>
                      {language === 'mr'
                        ? 'कॅमेऱ्याने थेट फोटो काढा किंवा गॅलरीतून निवडा. औषधांची नावे स्पष्ट दिसावीत.'
                        : language === 'hi'
                        ? 'कैमरे से सीधा फोटो खींचें या गैलरी से चुनें। दवाइयों के नाम साफ दिखें।'
                        : 'Take a clear photo or upload from gallery. Ensure medicine names and dosing (1-0-1) are readable.'}
                    </Text>

                    {/* Feature Pills */}
                    <View style={styles.featurePillsRow}>
                      <View style={styles.featurePill}>
                        <Ionicons name="flash" size={12} color="#0F766E" />
                        <Text style={styles.featurePillText}>AI Auto-Detect</Text>
                      </View>
                      <View style={styles.featurePill}>
                        <Ionicons name="alarm" size={12} color="#0F766E" />
                        <Text style={styles.featurePillText}>Daily Alarms</Text>
                      </View>
                      <View style={styles.featurePill}>
                        <Ionicons name="shield-checkmark" size={12} color="#0F766E" />
                        <Text style={styles.featurePillText}>100% Private</Text>
                      </View>
                    </View>

                    {/* Action Buttons Stack (Full-width, eliminates clipping & overlap) */}
                    <View style={styles.uploadActionStack}>
                      <TouchableOpacity
                        style={styles.btnCameraNew}
                        onPress={() => handlePickImage(true)}
                        activeOpacity={0.85}
                      >
                        <LinearGradient
                          colors={['#0F766E', '#115E59']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.btnCameraGradient}
                        >
                          <View style={styles.btnCameraIconWrap}>
                            <Ionicons name="camera" size={18} color="#FFFFFF" />
                          </View>
                          <Text style={styles.btnCameraTextNew}>
                            {t.takePhoto || (language === 'mr' ? 'कॅमेऱ्याने फोटो काढा' : language === 'hi' ? 'कैमरे से फोटो खींचें' : 'Take Photo with Camera')}
                          </Text>
                        </LinearGradient>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.btnGalleryNew}
                        onPress={() => handlePickImage(false)}
                        activeOpacity={0.85}
                      >
                        <View style={styles.btnGalleryIconWrap}>
                          <Ionicons name="images" size={18} color="#0F766E" />
                        </View>
                        <Text style={styles.btnGalleryTextNew}>
                          {t.uploadGallery || (language === 'mr' ? 'गॅलरीमधून निवडा' : language === 'hi' ? 'गैलरी से फोटो चुनें' : 'Upload from Gallery')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Analyze CTA */}
                {imageUri && (
                  <TouchableOpacity
                    style={[styles.btnAnalyze, analyzing && styles.btnDisabled]}
                    onPress={handleAnalyzePrescription}
                    disabled={analyzing}
                    activeOpacity={0.88}
                  >
                    <LinearGradient
                      colors={analyzing ? ['#94A3B8', '#64748B'] : ['#0F766E', '#0D9488']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.gradientAnalyze}
                    >
                      {analyzing ? (
                        <View style={styles.analyzingRow}>
                          <ActivityIndicator size="small" color="#FFFFFF" />
                          <Text style={styles.btnAnalyzeText}>
                            {language === 'mr' ? 'चिठ्ठी तपासत आहे (AI विश्लेषण)...' : language === 'hi' ? 'पर्ची की जांच जारी है (AI विश्लेषण)...' : 'Analyzing Prescription with AI...'}
                          </Text>
                        </View>
                      ) : (
                        <View style={styles.analyzingRow}>
                          <Ionicons name="sparkles" size={18} color="#FDE047" />
                          <Text style={styles.btnAnalyzeText}>
                            {language === 'mr' ? 'AI द्वारे चिठ्ठी तपासा' : language === 'hi' ? 'AI द्वारा पर्ची का विश्लेषण करें' : 'Analyze Prescription with AI'}
                          </Text>
                          <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
                        </View>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              /* Step 2: SAFETY VERIFICATION & ALARM SCHEDULING SCREEN */
              <View>
                {/* Clinical Safety Warning Badge */}
                <View style={styles.safetyWarningBox}>
                  <Ionicons name="shield-checkmark" size={24} color="#D97706" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.safetyWarningTitle}>
                      {language === 'mr' ? 'सुरक्षा तपासणी: खात्री करून पुष्टी करा' : language === 'hi' ? 'सुरक्षा जांच: पुष्टि करने से पहले जांचें' : 'Safety Check: Review Before Confirming'}
                    </Text>
                    <Text style={styles.safetyWarningText}>
                      {language === 'mr'
                        ? 'डॉक्टरांच्या चिठ्ठीशी औषधांची नावे आणि वेळेचे मिलान करा. योग्य असल्यास "अलार्म सेट करा" दाबा.'
                        : language === 'hi'
                        ? 'डॉक्टर की पर्ची से दवाइयों के नाम और समय का मिलान करें। सही होने पर ही "अलार्म सेट करें" दबाएं।'
                        : 'Doctor ki parchi se dawaiyon ke naam aur time ka milan karein. Sahi hone par hi "Confirm & Set Alarms" dabayein.'}
                    </Text>
                  </View>
                </View>

                {/* Prescription Meta Card */}
                <View style={styles.rxMetaCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rxDoctorName}>{doctorName}</Text>
                    <Text style={styles.rxClinicName}>{clinicName}</Text>
                    {diagnosis ? <Text style={styles.rxDiagnosis}>Rx: {diagnosis}</Text> : null}
                  </View>
                  <View style={styles.rxDateBadge}>
                    <Text style={styles.rxDateText}>{prescriptionDate}</Text>
                  </View>
                </View>

                {/* Extracted Medicines List */}
                <View style={styles.medicinesContainer}>
                  <View style={styles.medsHeaderRow}>
                    <Text style={styles.medsSectionTitle}>
                      {language === 'mr' ? `ओळखलेली औषधे (${extractedMedicines.length})` : language === 'hi' ? `पहचानी गई दवाइयां (${extractedMedicines.length})` : `Detected Medicines (${extractedMedicines.length})`}
                    </Text>
                    <TouchableOpacity style={styles.addMedBtn} onPress={handleAddMedicine}>
                      <Ionicons name="add" size={16} color="#0F766E" />
                      <Text style={styles.addMedBtnText}>
                        {language === 'mr' ? 'औषध जोडा' : language === 'hi' ? 'दवा जोड़ें' : 'Add Medicine'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {extractedMedicines.map((med, index) => (
                    <View key={med.id || index} style={styles.medCard}>
                      <View style={styles.medCardTop}>
                        <View style={styles.medPillIcon}>
                          <Ionicons name="medical" size={16} color="#0F766E" />
                        </View>
                        <TextInput
                          style={styles.medNameInput}
                          value={med.name}
                          onChangeText={(val) => handleUpdateMedicine(index, 'name', val)}
                          placeholder={language === 'mr' ? 'औषधाचे नाव' : language === 'hi' ? 'दवा का नाम' : 'Medicine Name (e.g. Paracetamol 650mg)'}
                          placeholderTextColor="#94A3B8"
                        />
                        <TouchableOpacity
                          onPress={() => handleRemoveMedicine(index)}
                          style={styles.deleteMedBtn}
                        >
                          <Ionicons name="trash-outline" size={17} color="#DC2626" />
                        </TouchableOpacity>
                      </View>

                      {/* Dosage, Frequency & Food Row */}
                      <View style={styles.medDetailsGrid}>
                        <View style={styles.medDetailItem}>
                          <Text style={styles.medDetailLabel}>
                            {language === 'mr' ? 'डोस' : language === 'hi' ? 'खुराक' : 'Dosage'}
                          </Text>
                          <TextInput
                            style={styles.medDetailInput}
                            value={med.dosage}
                            onChangeText={(val) => handleUpdateMedicine(index, 'dosage', val)}
                            placeholder="1 Tablet"
                          />
                        </View>

                        <View style={styles.medDetailItem}>
                          <Text style={styles.medDetailLabel}>
                            {language === 'mr' ? 'वारंवारता' : language === 'hi' ? 'आवृत्ति (1-0-1)' : 'Frequency'}
                          </Text>
                          <TextInput
                            style={styles.medDetailInput}
                            value={med.frequency}
                            onChangeText={(val) => handleUpdateMedicine(index, 'frequency', val)}
                            placeholder="1-0-1"
                          />
                        </View>

                        <View style={styles.medDetailItem}>
                          <Text style={styles.medDetailLabel}>
                            {language === 'mr' ? 'जेवणाचे नियम' : language === 'hi' ? 'भोजन निर्देश' : 'Meal Instruction'}
                          </Text>
                          <TextInput
                            style={styles.medDetailInput}
                            value={med.foodRelation}
                            onChangeText={(val) => handleUpdateMedicine(index, 'foodRelation', val)}
                            placeholder="After Food"
                          />
                        </View>
                      </View>

                      {/* Alarm Schedule Chips */}
                      <View style={styles.alarmTimesRow}>
                        <Ionicons name="alarm-outline" size={15} color="#0F766E" />
                        <Text style={styles.alarmTimesLabel}>
                          {language === 'mr' ? 'अलार्म वेळ:' : language === 'hi' ? 'अलार्म समय:' : 'Alarm Times:'}
                        </Text>
                        {(med.scheduledTimes || []).map((t, tIdx) => (
                          <View key={tIdx} style={styles.timeChip}>
                            <Text style={styles.timeChipText}>{t}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>

                {/* Big Confirm CTA */}
                <TouchableOpacity
                  style={styles.btnConfirmAlarms}
                  onPress={handleConfirmAndSetAlarms}
                  activeOpacity={0.88}
                >
                  <LinearGradient
                    colors={['#0F766E', '#115E59']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.btnConfirmAlarmsGradient}
                  >
                    <Ionicons name="notifications-circle" size={24} color="#FFFFFF" />
                    <Text style={styles.btnConfirmAlarmsText}>
                      {language === 'mr' ? 'खात्री करा व दैनंदिन अलार्म सेट करा' : language === 'hi' ? 'पुष्टि करें और दैनिक अलार्म लगाएं' : 'Confirm & Set Daily Alarms'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnCancelVerify}
                  onPress={() => setIsVerifiedStep(false)}
                >
                  <Text style={styles.btnCancelVerifyText}>
                    {language === 'mr' ? 'मागे जा' : language === 'hi' ? 'फोटो पर वापस जाएं' : 'Back to Photo'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* TAB 2: ACTIVE MEDICINE ALARMS */}
        {activeTab === 'active' && (
          <View>
            {/* Notification Status Banner */}
            <View style={styles.notificationBanner}>
              <View style={styles.notificationBannerLeft}>
                <View style={styles.notificationIconWrap}>
                  <Ionicons name="notifications" size={18} color="#0D9488" />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.notificationBannerTitle}>
                    {language === 'mr' ? 'पुश अलार्म सक्रिय' : language === 'hi' ? 'पुश अलार्म सक्रिय' : 'Push Alarms Active'}
                  </Text>
                  <Text style={styles.notificationBannerSub}>
                    {language === 'mr' ? 'आवाज आणि कंपनासह दररोज स्मरणपत्र' : language === 'hi' ? 'आवाज और कंपन के साथ दैनिक अनुस्मारक' : 'Daily repeating reminders with sound & vibration'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.notificationTestBtn}
                onPress={handleTestNotification}
                activeOpacity={0.7}
              >
                <Ionicons name="play" size={13} color="#FFFFFF" />
                <Text style={styles.notificationTestBtnText}>
                  {language === 'mr' ? 'अलार्म चाचणी' : language === 'hi' ? 'अलार्म टेस्ट' : 'Test Alarm'}
                </Text>
              </TouchableOpacity>
            </View>

            {loadingAlarms ? (
              <ActivityIndicator size="large" color="#0F766E" style={{ marginTop: 40 }} />
            ) : savedAlarms.length === 0 ? (
              <View style={styles.emptyAlarmsCard}>
                <Ionicons name="alarm-outline" size={48} color="#94A3B8" />
                <Text style={styles.emptyAlarmsTitle}>
                  {language === 'mr' ? 'कोणतेही सक्रिय औषध अलार्म नाहीत' : language === 'hi' ? 'कोई सक्रिय दवा अलार्म नहीं' : 'No Active Medicine Alarms'}
                </Text>
                <Text style={styles.emptyAlarmsSub}>
                  {language === 'mr'
                    ? 'दैनंदिन औषध अलार्म आपोआप सेट करण्यासाठी डॉक्टरांची चिठ्ठी स्कॅन करा.'
                    : language === 'hi'
                    ? 'दैनिक दवा अलार्म स्वचालित रूप से सेट करने के लिए डॉक्टर की पर्ची स्कैन करें।'
                    : "Scan a doctor's prescription slip to automatically configure daily medicine reminders."}
                </Text>
                <TouchableOpacity style={styles.btnScanNow} onPress={() => setActiveTab('scan')}>
                  <Ionicons name="camera" size={18} color="#FFFFFF" />
                  <Text style={styles.btnScanNowText}>
                    {language === 'mr' ? 'आता चिठ्ठी स्कॅन करा' : language === 'hi' ? 'अभी पर्ची स्कैन करें' : 'Scan Prescription Now'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {savedAlarms.map((item) => (
                  <View key={item.id} style={styles.activeAlarmCard}>
                    <View style={styles.activeAlarmHeader}>
                      <View style={styles.alarmIconCircle}>
                        <Ionicons name="medkit" size={20} color="#0F766E" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.alarmMedName}>{item.name}</Text>
                        <Text style={styles.alarmMedSub}>
                          {item.dosage} · {item.frequency} · {item.foodRelation}
                        </Text>
                      </View>
                      <Switch
                        value={item.isActive !== false}
                        onValueChange={() => handleToggleAlarm(item.id)}
                        trackColor={{ false: '#CBD5E1', true: '#99F6E4' }}
                        thumbColor={item.isActive !== false ? '#0F766E' : '#F1F5F9'}
                      />
                    </View>

                    <View style={styles.activeAlarmTimesRow}>
                      <Ionicons name="time-outline" size={14} color="#64748B" />
                      <Text style={styles.activeAlarmTimeLabel}>
                        {language === 'mr' ? 'दररोज या वेळेस:' : language === 'hi' ? 'दैनिक समय:' : 'Scheduled Daily At:'}
                      </Text>
                      {(item.scheduledTimes || []).map((time, idx) => (
                        <View key={idx} style={styles.activeTimePill}>
                          <Text style={styles.activeTimePillText}>{time}</Text>
                        </View>
                      ))}
                      <TouchableOpacity
                        style={styles.deleteAlarmBtn}
                        onPress={() => handleDeleteAlarm(item.id)}
                      >
                        <Ionicons name="trash-outline" size={16} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  headerActionBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#CCFBF1',
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#0F766E',
    fontWeight: '600',
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: radius.pill,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    gap: 6,
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#0F766E',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  tabText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },
  tabBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
    marginLeft: 2,
  },
  tabBadgeActive: {
    backgroundColor: '#CCFBF1',
  },
  tabBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  tabBadgeTextActive: {
    color: '#0F766E',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  cardIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.ink,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 17,
  },
  imagePreviewWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    marginBottom: 16,
    position: 'relative',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  previewBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    gap: 5,
    zIndex: 10,
    elevation: 2,
  },
  previewBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#065F46',
  },
  previewImage: {
    width: '100%',
    height: 250,
  },
  retakeBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  retakeBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  uploadPlaceholder: {
    backgroundColor: '#F0FDFA',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#5EEAD4',
    borderStyle: 'dashed',
    padding: 20,
    alignItems: 'center',
    marginBottom: 6,
  },
  uploadIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  uploadPrompt: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  uploadSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 17,
  },
  featurePillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
    marginBottom: 16,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    gap: 4,
  },
  featurePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  uploadActionStack: {
    width: '100%',
    gap: 10,
  },
  btnCameraNew: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#0F766E',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  btnCameraGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 10,
  },
  btnCameraIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCameraTextNew: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  btnGalleryNew: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0F766E',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    gap: 10,
  },
  btnGalleryIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGalleryTextNew: {
    color: '#0F766E',
    fontSize: 14,
    fontWeight: '800',
  },
  btnAnalyze: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 12,
    elevation: 3,
    shadowColor: '#0F766E',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  gradientAnalyze: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnAnalyzeText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  btnDisabled: {
    opacity: 0.75,
  },

  /* Verification Step Styles */
  safetyWarningBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: radius.md,
    padding: 12,
    gap: 12,
    marginBottom: 14,
    alignItems: 'center',
  },
  safetyWarningTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#92400E',
  },
  safetyWarningText: {
    fontSize: 11,
    color: '#B45309',
    marginTop: 2,
    lineHeight: 16,
  },
  rxMetaCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  rxDoctorName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  rxClinicName: {
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  rxDiagnosis: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F766E',
    marginTop: 4,
  },
  rxDateBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  rxDateText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  medicinesContainer: {
    marginBottom: 20,
  },
  medsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  medsSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
  },
  addMedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E6FFFA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  addMedBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F766E',
  },
  medCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  medCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  medPillIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E6FFFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medNameInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    paddingVertical: 2,
  },
  deleteMedBtn: {
    padding: 4,
  },
  medDetailsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  medDetailItem: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: radius.sm,
    padding: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  medDetailLabel: {
    fontSize: 9.5,
    color: '#64748B',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  medDetailInput: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
    padding: 0,
    marginTop: 2,
  },
  alarmTimesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  alarmTimesLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  timeChip: {
    backgroundColor: '#E6FFFA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  timeChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F766E',
  },
  btnConfirmAlarms: {
    borderRadius: 14,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#0F766E',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  btnConfirmAlarmsGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 16,
    gap: 10,
  },
  btnConfirmAlarmsText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  btnCancelVerify: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 6,
  },
  btnCancelVerifyText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },

  /* Active Alarms Tab */
  emptyAlarmsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 20,
  },
  emptyAlarmsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
    marginTop: 12,
  },
  emptyAlarmsSub: {
    fontSize: 12,
    color: colors.inkSoft,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
    lineHeight: 18,
  },
  btnScanNow: {
    backgroundColor: '#0F766E',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: radius.md,
    gap: 8,
  },
  btnScanNowText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  activeAlarmCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  activeAlarmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  alarmIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E6FFFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alarmMedName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: colors.ink,
  },
  alarmMedSub: {
    fontSize: 11.5,
    color: colors.inkSoft,
    marginTop: 2,
  },
  activeAlarmTimesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  activeAlarmTimeLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  activeTimePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  activeTimePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  deleteAlarmBtn: {
    marginLeft: 'auto',
    padding: 4,
  },
  notificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
  },
  notificationBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  notificationIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F766E',
  },
  notificationBannerSub: {
    fontSize: 11,
    color: '#115E59',
    marginTop: 1,
  },
  notificationTestBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0D9488',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  notificationTestBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
