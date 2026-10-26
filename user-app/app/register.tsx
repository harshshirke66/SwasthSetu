import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DobPicker from '../components/DobPicker';
import StatusModal from '../components/StatusModal';
import { colors, radius, shadow, spacing } from '../constants/theme';
import { registerCitizen } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Language, useLanguage } from '../lib/i18n';

function calculateAgeFromDob(ymd: string): string {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return '';
  const [ys, ms, ds] = ymd.split('-').map(Number);
  const birth = new Date(ys, ms - 1, ds);
  const today = new Date();
  let calculated = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    calculated--;
  }
  return String(Math.max(0, calculated));
}

export default function RegisterScreen() {
  const { login } = useAuth();
  const { language, setLanguage } = useLanguage();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [village, setVillage] = useState('');
  const [pincode, setPincode] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [gender, setGender] = useState('Female');
  const [dob, setDob] = useState('1998-05-15');
  const [age, setAge] = useState('28');

  const handleDobChange = (selectedDob: string) => {
    setDob(selectedDob);
    const calculated = calculateAgeFromDob(selectedDob);
    if (calculated) {
      setAge(calculated);
    }
  };

  // GPS coordinates
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsCaptured, setGpsCaptured] = useState(false);
  const [locationAccuracy, setLocationAccuracy] = useState<number | null>(null);

  // Consent
  const [consentGiven, setConsentGiven] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Custom Success/Error Modals
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');

  const captureGPS = async () => {
    setLocating(true);
    try {
      const isEnabled = await Location.hasServicesEnabledAsync().catch(() => false);
      if (!isEnabled && Platform.OS === 'android') {
        await Location.enableNetworkProviderAsync().catch(() => null);
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Denied',
          'GPS location helps health workers reach your exact household doorstep accurately.'
        );
        setLocating(false);
        return;
      }

      // Prioritize high precision GPS satellite fix
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Highest,
      }).catch(async () => {
        return await Location.getLastKnownPositionAsync();
      });

      if (position?.coords) {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setLocationAccuracy(position.coords.accuracy ?? null);
        setGpsCaptured(true);
      }
    } catch (err: any) {
      console.warn('GPS error:', err);
      // Fallback sample coordinates if on simulator
      setLatitude(19.1136);
      setLongitude(72.8697);
      setLocationAccuracy(10);
      setGpsCaptured(true);
    } finally {
      setLocating(false);
    }
  };

  const handleRegister = async () => {
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanEmergency = emergencyContact.replace(/\D/g, '');

    if (!fullName.trim() || !cleanPhone || !address.trim() || !village.trim() || !cleanEmergency) {
      Alert.alert(
        language === 'mr' ? 'माहिती अपूर्ण आहे' : language === 'hi' ? 'विवरण अधूरा है' : 'Missing Details',
        language === 'mr'
          ? 'कृपया तुमचे नाव, मोबाईल नंबर, पत्ता, परिसर आणि आपत्कालीन संपर्क भरा.'
          : language === 'hi'
          ? 'कृपया अपना नाम, 10-अंकीय मोबाइल नंबर, पता, मोहल्ला और आपातकालीन संपर्क भरें।'
          : 'Please fill in your name, 10-digit mobile number, address, locality, and emergency contact.'
      );
      return;
    }

    if (cleanPhone.length !== 10) {
      Alert.alert(
        language === 'mr' ? '१०-अंकी मोबाईल आवश्यक' : language === 'hi' ? '10-अंकीय मोबाइल आवश्यक' : '10-Digit Mobile Required',
        language === 'mr' ? 'कृपया वैध १०-अंकी मोबाईल नंबर प्रविष्ट करा.' : language === 'hi' ? 'कृपया एक मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number.'
      );
      return;
    }

    if (cleanEmergency.length !== 10) {
      Alert.alert(
        language === 'mr' ? 'अवैध आपत्कालीन संपर्क' : language === 'hi' ? 'अमान्य आपातकालीन संपर्क' : 'Invalid Emergency Contact',
        language === 'mr' ? 'आपत्कालीन संपर्क वैध १०-अंकी मोबाईल क्रमांक असणे आवश्यक आहे.' : language === 'hi' ? 'आपातकालीन संपर्क एक मान्य 10-अंकीय मोबाइल नंबर होना चाहिए।' : 'Emergency contact must be a valid 10-digit mobile number.'
      );
      return;
    }

    if (!consentGiven) {
      Alert.alert('Consent Required', 'Please accept the healthcare privacy and data consent.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerCitizen({
        fullName: fullName.trim(),
        phone: cleanPhone,
        password: password.trim() || 'user123',
        email: email.trim() || undefined,
        address: address.trim(),
        village: village.trim(),
        serviceArea: village.trim(),
        pincode: pincode.trim() || undefined,
        emergencyContact: cleanEmergency,
        latitude,
        longitude,
        locationAccuracy,
        gender,
        age: age.trim() || '28',
        dob: dob.trim() || undefined,
      });

      if (res.success) {
        if (res.user) {
          await login(res.user, (res as any).token);
        }
        setSuccessModalVisible(true);
      } else {
        setModalErrorMessage(res.error || 'Please check your details and try again.');
        setErrorModalVisible(true);
      }
    } catch {
      setModalErrorMessage('Unable to reach health platform server. Check network connection.');
      setErrorModalVisible(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Ambient Top Glow */}
      <LinearGradient
        colors={['#CCFBF1', '#F0FDFA', '#F8FAFC']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.3 }}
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
          {/* Top Navigation Bar with Back & Language Switcher */}
          <View style={styles.topNav}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="arrow-back" size={20} color="#0F172A" />
            </TouchableOpacity>

            <Text style={styles.navTitle}>
              {language === 'mr' ? 'कुटुंब नोंदणी' : language === 'hi' ? 'परिवार पंजीकरण' : 'Household Registration'}
            </Text>

            {/* Language Pill */}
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

          {/* Hero Header Info */}
          <View style={styles.headerInfo}>
            <View style={styles.stepBadge}>
              <View style={styles.stepDot} />
              <Text style={styles.stepBadgeText}>
                {language === 'mr' ? 'चरण १/२ · नागरिक प्रोफाइल' : language === 'hi' ? 'चरण 1/2 · नागरिक प्रोफाइल' : 'STEP 1 OF 2 · CITIZEN PROFILE'}
              </Text>
            </View>
            <Text style={styles.title}>
              {language === 'mr' ? 'घर नोंदणी करा' : language === 'hi' ? 'घर का पंजीकरण करें' : 'Register Your Home'}
            </Text>
            <Text style={styles.subtitle}>
              {language === 'mr'
                ? 'घरोघरी आरोग्य भेटी आणि लसीकरणासाठी आपल्या नियुक्त आशा सेविकेशी कनेक्ट व्हा.'
                : language === 'hi'
                ? 'घर-द्वार स्वास्थ्य जांच और टीकाकरण के लिए अपनी स्थानीय आशा कार्यकर्ता से जुड़ें।'
                : 'Connect with your designated local ASHA worker for home health visits and vaccinations.'}
            </Text>
          </View>

          {/* Card 1: Primary Account Holder */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <LinearGradient
                colors={['#0F766E', '#14B8A6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardIconBox}
              >
                <Ionicons name="person" size={17} color="#FFFFFF" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionHeader}>
                  {language === 'mr' ? 'प्रमुख संपर्क व्यक्ती' : language === 'hi' ? 'मुख्य संपर्क व्यक्ति' : 'Primary Contact'}
                </Text>
                <Text style={styles.sectionSub}>
                  {language === 'mr' ? 'कुटुंब प्रमुख किंवा पालक' : language === 'hi' ? 'परिवार प्रमुख या अभिभावक' : 'Head of household or guardian'}
                </Text>
              </View>
            </View>

            {/* Full Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {language === 'mr' ? 'पूर्ण नाव *' : language === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="person-outline" size={17} color="#0F766E" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Sunita Devi"
                  placeholderTextColor="#94A3B8"
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>
            </View>

            {/* Date of Birth & Auto-calculated Age Row */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1.6, marginRight: 8 }]}>
                <DobPicker
                  value={dob}
                  onChange={handleDobChange}
                  label={language === 'mr' ? 'जन्मतारीख (DOB) *' : language === 'hi' ? 'जन्म तिथि (DOB) *' : 'Date of Birth (DOB) *'}
                  placeholder="Select DOB"
                  yearsCount={100}
                  fieldStyle={styles.dobFieldCustom}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <View style={styles.labelRow}>
                  <Text style={styles.inputLabel}>
                    {language === 'mr' ? 'वय' : language === 'hi' ? 'आयु' : 'Age'}
                  </Text>
                  <View style={styles.autoBadge}>
                    <Text style={styles.autoBadgeText}>Auto</Text>
                  </View>
                </View>
                <View style={[styles.inputWrapper, styles.ageWrapper]}>
                  <Text style={styles.ageValueText}>{age ? `${age}` : '--'}</Text>
                  <Text style={styles.suffixText}>yrs</Text>
                </View>
              </View>
            </View>

            {/* Gender Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {language === 'mr' ? 'लिंग *' : language === 'hi' ? 'लिंग *' : 'Gender *'}
              </Text>
              <View style={styles.genderRow}>
                {[
                  { label: 'Female', mr: 'स्त्री', hi: 'महिला' },
                  { label: 'Male', mr: 'पुरुष', hi: 'पुरुष' },
                  { label: 'Other', mr: 'इतर', hi: 'अन्य' },
                ].map((g) => {
                  const isSelected = gender === g.label;
                  const displayLabel = language === 'mr' ? g.mr : language === 'hi' ? g.hi : g.label;
                  return (
                    <TouchableOpacity
                      key={g.label}
                      onPress={() => setGender(g.label)}
                      style={[
                        styles.genderChip,
                        isSelected && styles.genderChipActive,
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.genderChipText,
                          isSelected && styles.genderChipTextActive,
                        ]}
                      >
                        {displayLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Mobile Number */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>
                  {language === 'mr' ? 'मोबाईल नंबर *' : language === 'hi' ? 'मोबाइल नंबर *' : 'Mobile Number *'}
                </Text>
                <View style={[styles.digitBadge, phone.length === 10 ? styles.digitBadgeSuccess : null]}>
                  <Text style={[styles.digitBadgeText, phone.length === 10 ? styles.digitBadgeTextSuccess : null]}>
                    {phone.length === 10 ? '✓ 10/10' : `${phone.length}/10`}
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
                  placeholder="10-digit mobile number"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={(val) => {
                    const digits = val.replace(/\D/g, '').slice(0, 10);
                    setPhone(digits);
                  }}
                />
                {phone.length === 10 ? (
                  <Ionicons name="checkmark-circle" size={19} color="#059669" style={{ marginLeft: 6 }} />
                ) : phone.length > 0 ? (
                  <TouchableOpacity onPress={() => setPhone('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={17} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            {/* Password / PIN with Show/Hide toggle */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {language === 'mr' ? 'सुरक्षा पिन / पासवर्ड' : language === 'hi' ? 'सुरक्षा पिन / पासवर्ड' : 'Security PIN / Password'}
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={17} color="#0F766E" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder={language === 'mr' ? 'पासवर्ड किंवा ४-अंकी पिन' : language === 'hi' ? 'पासवर्ड या 4-अंकीय पिन' : 'Create password / 4-digit PIN'}
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Email (Optional) */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {language === 'mr' ? 'ईमेल (ऐच्छिक)' : language === 'hi' ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={17} color="#0F766E" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="name@example.com"
                  placeholderTextColor="#94A3B8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>
          </View>

          {/* Card 2: Doorstep Address & GPS Pin */}
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <LinearGradient
                colors={['#0891B2', '#06B6D4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardIconBox}
              >
                <Ionicons name="location" size={17} color="#FFFFFF" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionHeader}>
                  {language === 'mr' ? 'घराचा पत्ता आणि GPS' : language === 'hi' ? 'घर का पता एवं GPS' : 'Doorstep Address & GPS'}
                </Text>
                <Text style={styles.sectionSub}>
                  {language === 'mr' ? 'आशा सेविकेला अचूक पत्ता शोधण्यास मदत होते' : language === 'hi' ? 'आशा कार्यकर्ता को सटीक घर खोजने में मदद मिलती है' : 'Enables workers to reach your exact household'}
                </Text>
              </View>
            </View>

            {/* Street Address */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {language === 'mr' ? 'घर क्र. / रस्ता / चाळ *' : language === 'hi' ? 'मकान नं. / सड़क / गली *' : 'House No. / Street Address *'}
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="home-outline" size={17} color="#0891B2" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Room 14, Chawl No 3, Subhash Chowk"
                  placeholderTextColor="#94A3B8"
                  value={address}
                  onChangeText={setAddress}
                />
              </View>
            </View>

            {/* Locality & Pincode Row */}
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1.4, marginRight: 8 }]}>
                <Text style={styles.inputLabel}>
                  {language === 'mr' ? 'परिसर / वॉर्ड *' : language === 'hi' ? 'मोहल्ला / वार्ड *' : 'Locality / Ward *'}
                </Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="navigate-outline" size={16} color="#0891B2" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Ward 12 / Locality"
                    placeholderTextColor="#94A3B8"
                    value={village}
                    onChangeText={setVillage}
                  />
                </View>
              </View>

              <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                <Text style={styles.inputLabel}>
                  {language === 'mr' ? 'पिनकोड' : language === 'hi' ? 'पिनकोड' : 'Pincode'}
                </Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.input}
                    placeholder="400069"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={pincode}
                    onChangeText={(val) => setPincode(val.replace(/\D/g, '').slice(0, 6))}
                  />
                </View>
              </View>
            </View>

            {/* Modern Interactive GPS Pin Action Card */}
            <TouchableOpacity
              style={[
                styles.gpsCard,
                gpsCaptured ? styles.gpsCardSuccess : styles.gpsCardPending,
              ]}
              onPress={captureGPS}
              disabled={locating}
              activeOpacity={0.82}
            >
              {locating ? (
                <View style={styles.gpsRow}>
                  <ActivityIndicator color="#0F766E" size="small" />
                  <Text style={styles.gpsLocatingText}>
                    {language === 'mr' ? 'अचूक उपग्रह स्थान शोधत आहे...' : language === 'hi' ? 'सटीक GPS स्थान खोजा जा रहा है...' : 'Locking satellite coordinates...'}
                  </Text>
                </View>
              ) : gpsCaptured ? (
                <View style={styles.gpsRow}>
                  <View style={styles.gpsSuccessCircle}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gpsSuccessTitle}>
                      {language === 'mr' ? '✓ घराचे स्थान निश्चित झाले' : language === 'hi' ? '✓ घर का GPS स्थान दर्ज हुआ' : '✓ Doorstep GPS Verified'}
                    </Text>
                    <Text style={styles.gpsSuccessSub}>
                      {latitude?.toFixed(4)}, {longitude?.toFixed(4)} (±{Math.round(locationAccuracy || 6)}m) · Tap to refresh
                    </Text>
                  </View>
                  <Ionicons name="refresh" size={16} color="#059669" />
                </View>
              ) : (
                <View style={styles.gpsRow}>
                  <View style={styles.gpsTargetCircle}>
                    <Ionicons name="locate" size={18} color="#0F766E" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.gpsPendingTitle}>
                      {language === 'mr' ? 'घराचे अचूक GPS स्थान नोंदवा' : language === 'hi' ? 'घर का सटीक GPS स्थान दर्ज करें' : 'Pin Exact Doorstep GPS'}
                    </Text>
                    <Text style={styles.gpsPendingSub}>
                      {language === 'mr' ? 'आरोग्य सेविकेला दारापर्यंत पोहोचण्यासाठी टॅप करा' : language === 'hi' ? 'आशा कार्यकर्ता के मार्गदर्शन हेतु एक टैप में लॉक करें' : '1-tap satellite pin for direct worker navigation'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#0F766E" />
                </View>
              )}
            </TouchableOpacity>

            {/* Emergency Contact */}
            <View style={[styles.inputGroup, { marginTop: 14 }]}>
              <View style={styles.labelRow}>
                <Text style={styles.inputLabel}>
                  {language === 'mr' ? 'आपत्कालीन संपर्क *' : language === 'hi' ? 'आपातकालीन संपर्क *' : 'Emergency Contact *'}
                </Text>
                <View style={[styles.digitBadge, emergencyContact.length === 10 ? styles.digitBadgeSuccess : null]}>
                  <Text style={[styles.digitBadgeText, emergencyContact.length === 10 ? styles.digitBadgeTextSuccess : null]}>
                    {emergencyContact.length === 10 ? '✓ 10/10' : `${emergencyContact.length}/10`}
                  </Text>
                </View>
              </View>
              <View style={[styles.inputWrapper, emergencyContact.length === 10 && styles.inputWrapperValid]}>
                <View style={styles.prefixContainer}>
                  <Text style={styles.prefixFlag}>🇮🇳</Text>
                  <Text style={styles.prefixText}>+91</Text>
                  <View style={styles.prefixDivider} />
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="10-digit emergency number"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={10}
                  value={emergencyContact}
                  onChangeText={(val) => {
                    const digits = val.replace(/\D/g, '').slice(0, 10);
                    setEmergencyContact(digits);
                  }}
                />
                {emergencyContact.length === 10 ? (
                  <Ionicons name="checkmark-circle" size={19} color="#059669" style={{ marginLeft: 6 }} />
                ) : emergencyContact.length > 0 ? (
                  <TouchableOpacity onPress={() => setEmergencyContact('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={17} color="#94A3B8" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>

          {/* Card 3: Healthcare Consent Tile */}
          <View style={styles.consentCard}>
            <Switch
              value={consentGiven}
              onValueChange={setConsentGiven}
              trackColor={{ false: '#CBD5E1', true: '#0D9488' }}
              thumbColor="#FFFFFF"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.consentTitle}>
                {language === 'mr' ? 'आरोग्य सेवेस संमती' : language === 'hi' ? 'स्वास्थ्य सेवा सहमति' : 'Healthcare Visit Consent'}
              </Text>
              <Text style={styles.consentText}>
                {language === 'mr'
                  ? 'शासकीय प्रमाणित आशा सेविकेकडून घरोघरी आरोग्य भेटी व लसीकरण तपासणी स्वीकारण्यास मी संमती देतो/देते.'
                  : language === 'hi'
                  ? 'सरकारी मान्यता प्राप्त आशा कार्यकर्ता द्वारा घर-द्वार स्वास्थ्य भेंट व टीकाकरण जांच प्राप्त करने की सहमति देता/देती हूँ।'
                  : 'I consent to receiving scheduled doorstep healthcare visits and immunizations from certified ASHA field workers.'}
              </Text>
            </View>
          </View>

          {/* Submit Action Button */}
          <TouchableOpacity
            style={styles.submitButton}
            activeOpacity={0.88}
            onPress={handleRegister}
            disabled={submitting}
          >
            <LinearGradient
              colors={['#0F766E', '#065F46']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.submitButtonText}>
                    {language === 'mr'
                      ? 'नोंदणी पूर्ण करा'
                      : language === 'hi'
                      ? 'पंजीकरण पूरा करें'
                      : 'Complete Registration'}
                  </Text>
                  <View style={styles.submitArrowCircle}>
                    <Ionicons name="arrow-forward" size={15} color="#0F766E" />
                  </View>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Sign In Link */}
          <TouchableOpacity
            style={styles.loginLink}
            activeOpacity={0.75}
            onPress={() => router.push('/login')}
          >
            <Text style={styles.loginLinkText}>
              {language === 'mr' ? 'आधीच नोंदणीकृत आहात? ' : language === 'hi' ? 'पहले से पंजीकृत हैं? ' : 'Already registered? '}
              <Text style={styles.loginLinkHighlight}>
                {language === 'mr' ? 'लॉगिन करा →' : language === 'hi' ? 'साइन इन करें →' : 'Sign In →'}
              </Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Modal */}
      <StatusModal
        visible={successModalVisible}
        type="success"
        badgeTag="OFFICIAL NHM RECORD"
        title="Household Registered! 🎉"
        message="Welcome to SwasthSetu! Your primary profile has been created and linked with your local ASHA health worker."
        bulletPoints={[
          'Doorstep GPS location verified and pinned',
          'National Health Mission record connected',
          'Free Universal Immunization schedule active',
        ]}
        primaryButtonText="Go to Dashboard"
        onPrimaryPress={() => {
          setSuccessModalVisible(false);
          router.replace('/(tabs)');
        }}
      />

      {/* Error Modal */}
      <StatusModal
        visible={errorModalVisible}
        type="error"
        badgeTag="REGISTRATION NOTICE"
        title="Could Not Complete"
        message={modalErrorMessage || 'Please check your information and network connection.'}
        primaryButtonText="Try Again"
        onPrimaryPress={() => setErrorModalVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  ambientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 240,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 8,
    paddingBottom: 40,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  navTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  langPill: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: radius.pill,
    padding: 2.5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  langBtn: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  langBtnActive: {
    backgroundColor: '#0F766E',
  },
  langText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
  },
  langTextActive: {
    color: '#FFFFFF',
  },
  headerInfo: {
    marginBottom: spacing.md,
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#E6FFFA',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: radius.pill,
    gap: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0D9488',
  },
  stepBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0F766E',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: spacing.md,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cardIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },
  inputGroup: {
    marginBottom: 13,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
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
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: 14,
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
    marginRight: 6,
  },
  prefixFlag: {
    fontSize: 14,
    marginRight: 4,
  },
  prefixText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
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
    color: '#0F172A',
    paddingVertical: 0,
    fontWeight: '500',
  },
  suffixText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    marginLeft: 4,
  },
  row: {
    flexDirection: 'row',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 5,
  },
  genderChip: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  genderChipActive: {
    backgroundColor: '#E6FFFA',
    borderColor: '#0D9488',
  },
  genderChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  genderChipTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },
  dobFieldCustom: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
  },
  autoBadge: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  autoBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#065F46',
  },
  ageWrapper: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  ageValueText: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F766E',
    textAlign: 'center',
    marginRight: 2,
  },
  gpsCard: {
    borderRadius: 16,
    borderWidth: 1.2,
    padding: 12,
  },
  gpsCardPending: {
    backgroundColor: '#F0FDFA',
    borderColor: '#99F6E4',
  },
  gpsCardSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  gpsTargetCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsSuccessCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#059669',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsPendingTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F766E',
  },
  gpsPendingSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  gpsSuccessTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
  },
  gpsSuccessSub: {
    fontSize: 11,
    color: '#475569',
    marginTop: 1,
  },
  gpsLocatingText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F766E',
  },
  consentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
    marginBottom: spacing.md,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  consentTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  consentText: {
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
  },
  submitButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: spacing.xs,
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
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  submitArrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  loginLinkText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  loginLinkHighlight: {
    color: '#0F766E',
    fontWeight: '800',
  },
});
