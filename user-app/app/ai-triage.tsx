import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, spacing } from '../constants/theme';
import {
  FamilyMember,
  fetchFamilyMembers,
  fetchSymptomsCatalogFromMl,
  getStoredUser,
  MlDiseaseResult,
  MlMaternalRiskResult,
  predictDiseaseFromMl,
  predictMaternalRiskFromMl,
  SymptomItem,
  UserProfile,
} from '../lib/api';
import { useLanguage } from '../lib/i18n';

interface DangerSign {
  id: string;
  icon: string;
  label: string;
  labelHi: string;
  labelMr: string;
  subtitle: string;
  subtitleHi: string;
  subtitleMr: string;
  clinicalMeaning: string;
  clinicalMeaningHi: string;
  clinicalMeaningMr: string;
  critical: boolean;
}

const PREGNANCY_DANGER_SIGNS: DangerSign[] = [
  {
    id: 'severe_headache_vision',
    icon: 'eye-outline',
    label: 'Severe Headache / Blurred Vision',
    labelHi: 'तेज सिरदर्द / आँखों के आगे अंधेरा',
    labelMr: 'तीव्र डोकेदुखी / डोळ्यांसमोर अंधारी',
    subtitle: 'Sign of dangerous high BP (Pre-eclampsia)',
    subtitleHi: 'उच्च रक्तचाप (Pre-eclampsia) का संकेत',
    subtitleMr: 'उच्च रक्तदाब (Pre-eclampsia) चे लक्षण',
    clinicalMeaning: 'Pre-eclampsia / dangerous BP spike risk',
    clinicalMeaningHi: 'उच्च रक्तचाप / प्री-एक्लेम्पसिया का खतरा',
    clinicalMeaningMr: 'अतिउच्च रक्तदाबाचा संभाव्य धोका',
    critical: true,
  },
  {
    id: 'swelling_face_hands',
    icon: 'water-outline',
    label: 'Sudden Swelling in Face, Hands, Feet',
    labelHi: 'हाथ, पैर या चेहरे पर अचानक अत्यधिक सूजन',
    labelMr: 'हात, पाय किंवा चेहऱ्यावर अचानक आलेली सूज',
    subtitle: 'Fluid retention & protein alert',
    subtitleHi: 'शरीर में सूजन व प्रोटीन रिसाव का संकेत',
    subtitleMr: 'शरीरात पाणी साठणे व सूज',
    clinicalMeaning: 'Fluid retention & proteinuria warning',
    clinicalMeaningHi: 'मूत्र में प्रोटीन व सूजन चेतावनी',
    clinicalMeaningMr: 'शरीरात पाणी साठणे व प्रोटीन चे लक्षण',
    critical: false,
  },
  {
    id: 'reduced_fetal_movement',
    icon: 'heart-dislike-outline',
    label: 'Baby Movement Stopped / Very Low',
    labelHi: 'शिशु की हलचल कम होना या बंद होना',
    labelMr: 'बाळाची हालचाल मंदावणे किंवा थांबणे',
    subtitle: 'Foetal kick count dangerously low',
    subtitleHi: 'शिशु को तुरंत जांच की आवश्यकता',
    subtitleMr: 'बाळाची हालचाल तपासणे गरजेचे',
    clinicalMeaning: 'Potential foetal distress requiring urgent Doppler / NST scan',
    clinicalMeaningHi: 'गर्भस्थ शिशु की धड़कन / ऑक्सीजन की जांच जरूरी',
    clinicalMeaningMr: 'गर्भस्थ बाळाला तातडीने डॉक्टर तपासणीची गरज',
    critical: true,
  },
  {
    id: 'bleeding_watery_discharge',
    icon: 'alert-circle-outline',
    label: 'Vaginal Bleeding or Water Leakage',
    labelHi: 'रक्तस्राव (Bleeding) या पानी छूटना (Leakage)',
    labelMr: 'रक्तस्त्राव किंवा अंगावरून पाणी जाणे',
    subtitle: 'Risk of early labor or placenta issue',
    subtitleHi: 'समय पूर्व प्रसव या नाल की समस्या',
    subtitleMr: 'अकाली प्रसूती किंवा नाळेची समस्या',
    clinicalMeaning: 'Risk of placenta praevia, abruption or premature membrane rupture',
    clinicalMeaningHi: 'नाल से रक्तस्राव या समय पूर्व प्रसव का गंभीर खतरा',
    clinicalMeaningMr: 'वार निसटणे किंवा अकाली प्रसूतीचा गंभीर धोका',
    critical: true,
  },
  {
    id: 'severe_abdominal_pain',
    icon: 'flash-outline',
    label: 'Severe Abdominal Pain / Contractions',
    labelHi: 'पेट में असहनीय दर्द या तेज मरोड़',
    labelMr: 'पोटाच्या भागात तीव्र वेदना / कळा',
    subtitle: 'Uterine stress or premature contractions',
    subtitleHi: 'गर्भाशय में तेज ऐंठन का संकेत',
    subtitleMr: 'गर्भाशयात तीव्र वेदना',
    clinicalMeaning: 'Preterm labor contractions or uterine distress',
    clinicalMeaningHi: 'समय पूर्व प्रसव या गर्भाशय पीड़ा का संकेत',
    clinicalMeaningMr: 'अकाली कळा किंवा गर्भाशय ताणाचे लक्षण',
    critical: true,
  },
  {
    id: 'high_fever_chills',
    icon: 'thermometer-outline',
    label: 'High Fever with Chills / Shivering',
    labelHi: 'कंपकंपी के साथ तेज बुखार (Chills / Fever)',
    labelMr: 'थंडी वाजून तीव्र ताप येणे',
    subtitle: 'Potential maternal or amniotic infection',
    subtitleHi: 'इन्फेक्शन या संक्रमण का खतरा',
    subtitleMr: 'संसर्गाचा संभाव्य धोका',
    clinicalMeaning: 'Severe maternal or amniotic infection risk',
    clinicalMeaningHi: 'गंभीर इन्फेक्शन या गर्भजल संक्रमण का खतरा',
    clinicalMeaningMr: 'गंभीर संसर्ग किंवा गर्भजल संसर्गाचा धोका',
    critical: false,
  },
];

const POPULAR_SYMPTOMS = [
  { id: 'high_fever', label: 'High Fever', icon: 'thermometer' },
  { id: 'chills', label: 'Chills', icon: 'snow' },
  { id: 'headache', label: 'Headache', icon: 'skull-outline' },
  { id: 'cough', label: 'Cough', icon: 'fitness-outline' },
  { id: 'shivering', label: 'Shivering', icon: 'body-outline' },
  { id: 'vomiting', label: 'Vomiting', icon: 'alert-circle-outline' },
  { id: 'joint_pain', label: 'Joint Pain', icon: 'bandage-outline' },
  { id: 'skin_rash', label: 'Skin Rash', icon: 'color-palette-outline' },
  { id: 'fatigue', label: 'Fatigue', icon: 'battery-dead-outline' },
  { id: 'breathlessness', label: 'Breathlessness', icon: 'pulse-outline' },
  { id: 'chest_pain', label: 'Chest Pain', icon: 'heart-dislike-outline' },
  { id: 'yellowish_skin', label: 'Yellow Skin (Jaundice)', icon: 'eye-outline' },
];

export default function AiTriageScreen() {
  const insets = useSafeAreaInsets();
  const { language, t, tName } = useLanguage();

  const [activeTab, setActiveTab] = useState<'maternal' | 'disease'>('maternal');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  // Maternal Form State
  const [selectedDangerSigns, setSelectedDangerSigns] = useState<string[]>([]);
  const [showVitalsSlip, setShowVitalsSlip] = useState(false);
  const [age, setAge] = useState('');
  const [systolicBp, setSystolicBp] = useState('');
  const [diastolicBp, setDiastolicBp] = useState('');
  const [bloodSugar, setBloodSugar] = useState('');
  const [bodyTemp, setBodyTemp] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [maternalLoading, setMaternalLoading] = useState(false);
  const [maternalResult, setMaternalResult] = useState<MlMaternalRiskResult | null>(null);

  // Disease Form State
  const [catalog, setCatalog] = useState<SymptomItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [symptomText, setSymptomText] = useState('');
  const [diseaseLoading, setDiseaseLoading] = useState(false);
  const [diseaseResult, setDiseaseResult] = useState<MlDiseaseResult | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await getStoredUser();
        if (stored) {
          setUser(stored);
          const members = await fetchFamilyMembers(stored.id);
          setFamilyMembers(members);
        }
      } catch (err) {
        console.warn('Init error:', err);
      }

      // Fetch 130 symptoms catalog
      try {
        const syms = await fetchSymptomsCatalogFromMl();
        setCatalog(syms);
      } catch (e) {
        // Fallback already in lib/api.ts
      }
    })();
  }, []);

  const handleSelectMember = (member: FamilyMember) => {
    if (selectedMember?.id === member.id) {
      setSelectedMember(null);
      setAge('');
    } else {
      setSelectedMember(member);
      if (member.age && !isNaN(Number(member.age))) {
        setAge(member.age);
      }
    }
  };

  const toggleDangerSign = (signId: string) => {
    if (selectedDangerSigns.includes(signId)) {
      setSelectedDangerSigns(selectedDangerSigns.filter((s) => s !== signId));
    } else {
      setSelectedDangerSigns([...selectedDangerSigns, signId]);
    }
  };

  const handleMaternalPreset = (preset: 'normal' | 'hypertension' | 'diabetes') => {
    setShowVitalsSlip(true);
    if (preset === 'normal') {
      setAge('25');
      setSystolicBp('118');
      setDiastolicBp('76');
      setBloodSugar('6.8');
      setBodyTemp('98.6');
      setHeartRate('74');
    } else if (preset === 'hypertension') {
      setAge('32');
      setSystolicBp('154');
      setDiastolicBp('98');
      setBloodSugar('7.2');
      setBodyTemp('99.2');
      setHeartRate('88');
    } else if (preset === 'diabetes') {
      setAge('29');
      setSystolicBp('130');
      setDiastolicBp('85');
      setBloodSugar('12.5');
      setBodyTemp('98.6');
      setHeartRate('82');
    }
  };

  const handleAssessMaternalRisk = async (routineMode = false) => {
    if (routineMode) {
      setSelectedDangerSigns([]);
      setMaternalResult({
        success: true,
        risk_level: 'LOW',
        risk_score: 12,
        primary_drivers: [
          language === 'mr'
            ? 'कोणतेही गंभीर धोक्याचे लक्षण नाही'
            : language === 'hi'
            ? 'कोई गंभीर खतरे का लक्षण नहीं पाया गया'
            : 'No acute danger signs reported',
          language === 'mr'
            ? 'नियमित तपासणी व लसीकरण पूर्ण ठेवा'
            : language === 'hi'
            ? 'नियमित जांच व टीकाकरण जारी रखें'
            : 'Maintain scheduled ANC checkups & vaccination',
        ],
        action_protocol:
          'Routine Antenatal Care (ANC): Continue daily Iron & Folic Acid (IFA) and Calcium tablets. Schedule your monthly checkup at your local PHC on the 9th of every month (PMSMA Clinic). Keep your assigned ASHA worker updated.',
        action_protocol_hi:
          'नियमित प्रसव पूर्व देखभाल: प्रतिदिन आयरन-फोलिक एसिड (IFA) और कैल्शियम की गोली लें। हर महीने की 9 तारीख को PMSMA क्लिनिक में निःशुल्क डॉक्टर जांच कराएं। आशा दीदी के संपर्क में रहें।',
        action_protocol_mr:
          'नियमित प्रसूतीपूर्व काळजी: दररोज आयर्न-फॉलिक अ‍ॅसिड आणि कॅल्शियमच्या गोळ्या घ्या. दर महिन्याच्या ९ तारखेला PMSMA क्लिनिकमध्ये मोफत तपासणी करून घ्या आणि आशा सेविकेशी संपर्कात राहा.',
        emergency_108: false,
      });
      return;
    }

    const a = parseFloat(age);
    const sbp = parseFloat(systolicBp);
    const dbp = parseFloat(diastolicBp);
    const bs = parseFloat(bloodSugar);
    const bt = parseFloat(bodyTemp);
    const hr = parseFloat(heartRate);

    const hasVitals = !isNaN(a) && !isNaN(sbp) && !isNaN(dbp);
    const hasDangerSigns = selectedDangerSigns.length > 0;

    if (!hasVitals && !hasDangerSigns) {
      Alert.alert(
        language === 'mr' ? 'माहिती आवश्यक' : language === 'hi' ? 'लक्षण चुनें' : 'Selection Required',
        language === 'mr'
          ? 'कृपया वरील धोक्याची लक्षणे निवडा किंवा डॉक्टरांच्या पावतीतील बीपी/साखर भरा. अथवा खालील नियमित काळजी बटण दाबा.'
          : language === 'hi'
          ? 'कृपया ऊपर दिए गए खतरे के लक्षण चुनें या डॉक्टर की पर्ची से BP/Sugar भरें। या नीचे दिए गए नियमित देखभाल बटन पर टैप करें।'
          : 'Please select any observed danger signs above or enter doctor slip vitals, or tap "Routine Care Guidance".'
      );
      return;
    }

    setMaternalLoading(true);
    setMaternalResult(null);

    // If clinical vitals were provided, query ML service
    let mlRes: MlMaternalRiskResult | null = null;
    if (hasVitals) {
      mlRes = await predictMaternalRiskFromMl({
        age: a,
        systolic_bp: sbp,
        diastolic_bp: dbp,
        blood_sugar: isNaN(bs) ? undefined : bs,
        body_temp: isNaN(bt) ? undefined : bt,
        heart_rate: isNaN(hr) ? undefined : hr,
      });
    }

    setMaternalLoading(false);

    // Compile Danger Signs drivers
    const dangerDrivers: string[] = [];
    let hasCriticalDanger = false;

    selectedDangerSigns.forEach((signId) => {
      const found = PREGNANCY_DANGER_SIGNS.find((s) => s.id === signId);
      if (found) {
        if (found.critical) hasCriticalDanger = true;
        const labelText =
          language === 'mr' ? found.labelMr : language === 'hi' ? found.labelHi : found.label;
        const meaningText =
          language === 'mr' ? found.clinicalMeaningMr : language === 'hi' ? found.clinicalMeaningHi : found.clinicalMeaning;
        dangerDrivers.push(`${labelText} - ${meaningText}`);
      }
    });

    if (hasVitals && mlRes && mlRes.success) {
      // Merge ML model vitals with Danger Signs
      const combinedDrivers = [...dangerDrivers, ...mlRes.primary_drivers];
      const isCritical = hasCriticalDanger || mlRes.risk_level === 'CRITICAL' || mlRes.risk_level === 'HIGH';
      const score = Math.max(mlRes.risk_score, hasCriticalDanger ? 88 : dangerDrivers.length > 0 ? 65 : 20);

      setMaternalResult({
        ...mlRes,
        risk_level: isCritical ? (hasCriticalDanger && mlRes.risk_level === 'CRITICAL' ? 'CRITICAL' : 'HIGH') : mlRes.risk_level,
        risk_score: score,
        primary_drivers: combinedDrivers,
        emergency_108: hasCriticalDanger || mlRes.emergency_108,
      });
    } else {
      // Direct clinical evaluation based on Danger Signs
      if (hasCriticalDanger) {
        setMaternalResult({
          success: true,
          risk_level: 'HIGH',
          risk_score: 85,
          primary_drivers: dangerDrivers,
          action_protocol:
            'CRITICAL PREGNANCY WARNING SIGNS: Immediate hospital evaluation required. Please call 108 Emergency Ambulance or visit the nearest First Referral Unit (FRU) / Sub-district Hospital immediately. An urgent ASHA home visit is also recommended.',
          action_protocol_hi:
            'गंभीर खतरे के लक्षण: तुरंत अस्पताल जाने की आवश्यकता है। कृपया तुरंत 108 एम्बुलेंस पर कॉल करें या नजदीकी उप-जिला अस्पताल / FRU पहुंचें। आशा दीदी को भी तुरंत सूचित करें।',
          action_protocol_mr:
            'धोक्याची गंभीर लक्षणे: तातडीने रुग्णालयात जाण्याची गरज आहे. कृपया त्वरित १०८ रुग्णवाहिकेशी संपर्क साधा किंवा जवळच्या उपजिल्हा रुग्णालयात दाखल व्हा. आशा सेविकेला त्वरित कळवा.',
          emergency_108: true,
        });
      } else if (hasDangerSigns) {
        setMaternalResult({
          success: true,
          risk_level: 'MODERATE',
          risk_score: 60,
          primary_drivers: dangerDrivers,
          action_protocol:
            'MODERATE MATERNAL RISK: Swelling or persistent fever requires timely clinical evaluation. Book an ASHA home visit for blood pressure check, urine protein strip test, and arrange a clinical checkup at the PHC.',
          action_protocol_hi:
            'मध्यम जोखिम (Moderate Risk): सूजन या बुखार की समय पर जांच आवश्यक है। BP और यूरिन प्रोटीन टेस्ट के लिए आशा दीदी का होम विजिट बुक करें और नजदीकी स्वास्थ्य केंद्र जाएं।',
          action_protocol_mr:
            'मध्यम जोखीम: सूज किंवा तापाची वेळेवर तपासणी आवश्यक आहे. बीपी व लघवी तपासणीसाठी आशा सेविकेची भेट बुक करा आणि प्राथमिक आरोग्य केंद्रात जा.',
          emergency_108: false,
        });
      } else {
        Alert.alert(
          'Service Notice',
          'Please select danger signs or enter clinic slip vitals to assess.'
        );
      }
    }
  };

  const toggleSymptom = (slug: string) => {
    if (selectedSymptoms.includes(slug)) {
      setSelectedSymptoms(selectedSymptoms.filter((s) => s !== slug));
    } else {
      setSelectedSymptoms([...selectedSymptoms, slug]);
    }
  };

  const handleAnalyzeDisease = async () => {
    if (selectedSymptoms.length === 0 && !symptomText.trim()) {
      Alert.alert('No Symptoms Selected', 'Please select at least 1 symptom or type your symptoms.');
      return;
    }

    setDiseaseLoading(true);
    setDiseaseResult(null);

    const res = await predictDiseaseFromMl(
      selectedSymptoms,
      symptomText.trim() ? symptomText.trim() : undefined
    );

    setDiseaseLoading(false);
    if (res && res.success) {
      setDiseaseResult(res);
    } else {
      Alert.alert(
        'Analysis Unavailable',
        'Unable to query the ML classifier right now. Please seek advice at your nearest Primary Health Centre or dial 108 for emergency.'
      );
    }
  };

  const filteredCatalog = catalog.filter(
    (item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
                ? 'AI क्लिनिकल लक्षण व आरोग्य तपासणी'
                : language === 'hi'
                ? 'AI स्वास्थ्य एवं लक्षण जांच'
                : 'AI Health & Symptom Checker'}
            </Text>
            <Text style={styles.headerSub}>
              {language === 'mr'
                ? 'स्वायत्त मशीन लर्निंग निदान सेवा'
                : language === 'hi'
                ? 'मशीन लर्निंग स्वचालित प्राथमिक स्क्रीनिंग'
                : 'Powered by SwasthSetu ML Engine'}
            </Text>
          </View>

          {/* Cloud Live Badge */}
          <View style={styles.cloudBadge}>
            <View style={styles.pulseDot} />
            <Text style={styles.cloudBadgeText}>ML LIVE</Text>
          </View>
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'maternal' && styles.tabItemActive]}
            onPress={() => setActiveTab('maternal')}
            activeOpacity={0.85}
          >
            <Ionicons
              name="heart-circle"
              size={18}
              color={activeTab === 'maternal' ? '#0F766E' : '#99F6E4'}
            />
            <Text
              style={[styles.tabItemText, activeTab === 'maternal' && styles.tabItemTextActive]}
            >
              {language === 'mr' ? 'मातृ आरोग्य जोखीम' : language === 'hi' ? 'मातृ स्वास्थ्य जोखिम' : 'Maternal Risk'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabItem, activeTab === 'disease' && styles.tabItemActive]}
            onPress={() => setActiveTab('disease')}
            activeOpacity={0.85}
          >
            <Ionicons
              name="fitness"
              size={18}
              color={activeTab === 'disease' ? '#0F766E' : '#99F6E4'}
            />
            <Text
              style={[styles.tabItemText, activeTab === 'disease' && styles.tabItemTextActive]}
            >
              {language === 'mr' ? 'लक्षण आजार तपासणी' : language === 'hi' ? 'लक्षण रोग जांच' : 'Symptom Checker'}
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Main Form Body */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.body}
          contentContainerStyle={{ paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Family Member Selector Strip */}
          {familyMembers.length > 0 && (
            <View style={styles.memberPickerCard}>
              <Text style={styles.fieldSectionLabel}>
                {language === 'mr'
                  ? 'कुटुंब सदस्य निवडा:'
                  : language === 'hi'
                  ? 'परिवार सदस्य चुनें:'
                  : 'Select Family Member for Assessment:'}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                {familyMembers.map((m) => {
                  const isSelected = selectedMember?.id === m.id;
                  return (
                    <TouchableOpacity
                      key={m.id}
                      style={[styles.memberChip, isSelected && styles.memberChipSelected]}
                      onPress={() => handleSelectMember(m)}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={m.pregnant ? 'heart' : m.gender === 'female' ? 'female' : 'person'}
                        size={14}
                        color={isSelected ? '#0F766E' : '#475569'}
                      />
                      <Text
                        style={[styles.memberChipText, isSelected && styles.memberChipTextSelected]}
                      >
                        {tName(m.fullName)} {m.pregnant ? '(ANC)' : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* TAB 1: MATERNAL HEALTH RISK */}
          {activeTab === 'maternal' && (
            <View>
              {/* Notice Banner: PMSMA Danger Signs Protocol */}
              <View style={styles.maternalNoticeCard}>
                <View style={styles.maternalNoticeHeader}>
                  <View style={styles.maternalNoticeIcon}>
                    <Ionicons name="shield-checkmark" size={20} color="#0F766E" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.maternalNoticeTitle}>
                      {language === 'mr'
                        ? 'मातृ आरोग्य व धोक्याची लक्षणे (PMSMA)'
                        : language === 'hi'
                        ? 'मातृ स्वास्थ्य व खतरे के लक्षण (PMSMA)'
                        : 'Maternal Warning Signs (PMSMA Protocol)'}
                    </Text>
                    <Text style={styles.maternalNoticeSub}>
                      {language === 'mr'
                        ? 'गरोदर मातेमध्ये खालीलपैकी कोणतेही लक्षण आढळल्यास त्वरित निवडून जोखीम तपासा'
                        : language === 'hi'
                        ? 'गर्भवती महिला में कोई भी चेतावनी लक्षण दिखने पर तुरंत चुनें'
                        : 'Recognize critical warning signs recommended under National Health Mission'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Danger Signs Checklist */}
              <View style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <View>
                    <Text style={styles.cardHeaderTitle}>
                      {language === 'mr' ? 'धोक्याची लक्षणे (Tap to Select)' : language === 'hi' ? 'खतरे के लक्षण (Tap to Select)' : 'Pregnancy Danger Signs'}
                    </Text>
                    <Text style={styles.cardHeaderSub}>
                      {language === 'mr'
                        ? 'मातेमध्ये जाणवणारी लक्षणे सिलेक्ट करा'
                        : language === 'hi'
                        ? 'महिला में दिखने वाले लक्षण चुनें'
                        : 'Select signs observed in the mother'}
                    </Text>
                  </View>
                  {selectedDangerSigns.length > 0 && (
                    <TouchableOpacity onPress={() => setSelectedDangerSigns([])} activeOpacity={0.7}>
                      <Text style={{ fontSize: 12, color: '#E11D48', fontWeight: '700' }}>Clear All</Text>
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.dangerSignsContainer}>
                  {PREGNANCY_DANGER_SIGNS.map((item) => {
                    const isSelected = selectedDangerSigns.includes(item.id);
                    const label = language === 'mr' ? item.labelMr : language === 'hi' ? item.labelHi : item.label;
                    const sub = language === 'mr' ? item.subtitleMr : language === 'hi' ? item.subtitleHi : item.subtitle;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[styles.dangerCard, isSelected && styles.dangerCardSelected]}
                        onPress={() => toggleDangerSign(item.id)}
                        activeOpacity={0.8}
                      >
                        {/* 1 Single Premium Icon Box */}
                        <View
                          style={[
                            styles.dangerIconBox,
                            item.critical ? styles.dangerIconBoxCritical : styles.dangerIconBoxNormal,
                            isSelected && styles.dangerIconBoxSelected,
                          ]}
                        >
                          <Ionicons
                            name={item.icon as any}
                            size={21}
                            color={isSelected ? '#FFFFFF' : item.critical ? '#E11D48' : '#0F766E'}
                          />
                        </View>

                        {/* Title & Subtitle */}
                        <View style={styles.dangerCardBody}>
                          <Text
                            style={[styles.dangerCardTitle, isSelected && styles.dangerCardTitleSelected]}
                            numberOfLines={2}
                          >
                            {label}
                          </Text>
                          <Text
                            style={[styles.dangerCardSub, isSelected && styles.dangerCardSubSelected]}
                            numberOfLines={2}
                          >
                            {sub}
                          </Text>
                        </View>

                        {/* Right Status Meta: Badge + Selection Indicator */}
                        <View style={styles.dangerCardMeta}>
                          {item.critical && (
                            <View style={[styles.urgentBadge, isSelected && styles.urgentBadgeSelected]}>
                              <Text style={[styles.urgentBadgeText, isSelected && styles.urgentBadgeTextSelected]}>
                                {language === 'mr' ? 'तातडीचे' : language === 'hi' ? 'गंभीर' : 'Critical'}
                              </Text>
                            </View>
                          )}
                          <Ionicons
                            name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                            size={22}
                            color={isSelected ? '#E11D48' : '#CBD5E1'}
                          />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Doctor / ASHA Slip Accordion (Optional Vitals) */}
              <View style={styles.slipAccordionCard}>
                <TouchableOpacity
                  style={styles.slipAccordionHeader}
                  onPress={() => setShowVitalsSlip(!showVitalsSlip)}
                  activeOpacity={0.8}
                >
                  <View style={styles.slipIconBox}>
                    <Ionicons name="document-text" size={20} color="#0F766E" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.slipAccordionTitle}>
                      {language === 'mr'
                        ? 'डॉक्टर / आशा पावतीतील बीपी-साखर आहे? (पर्यायी)'
                        : language === 'hi'
                        ? 'क्या डॉक्टर या आशा पर्ची का BP / Sugar है? (वैकल्पिक)'
                        : 'Have Clinic / ASHA Checkup Slip? (Optional Vitals)'}
                    </Text>
                    <Text style={styles.slipAccordionSub}>
                      {language === 'mr'
                        ? 'पडताळणीसाठी पावतीतील आकडे भरून ML द्वारे तपासा'
                        : language === 'hi'
                        ? 'सटीक जांच के लिए पर्ची के नंबर भरें व ML मॉडल चलाएं'
                        : 'Enter numbers from ANC slip to run UCI ML Model'}
                    </Text>
                  </View>
                  <Ionicons
                    name={showVitalsSlip ? 'chevron-up' : 'chevron-down'}
                    size={20}
                    color="#0F766E"
                  />
                </TouchableOpacity>

                {showVitalsSlip && (
                  <View style={styles.slipContentBox}>
                    {/* Presets */}
                    <View style={styles.presetsCard}>
                      <Text style={styles.presetTitle}>Quick Clinical Presets:</Text>
                      <View style={styles.presetButtonsRow}>
                        <TouchableOpacity
                          style={styles.presetBtn}
                          onPress={() => handleMaternalPreset('normal')}
                        >
                          <Text style={styles.presetBtnText}>Normal Prenatal</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.presetBtn, { borderColor: '#F43F5E' }]}
                          onPress={() => handleMaternalPreset('hypertension')}
                        >
                          <Text style={[styles.presetBtnText, { color: '#E11D48' }]}>High BP Alert</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.presetBtn, { borderColor: '#D97706' }]}
                          onPress={() => handleMaternalPreset('diabetes')}
                        >
                          <Text style={[styles.presetBtnText, { color: '#B45309' }]}>Sugar Alert</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Vitals Form Inputs */}
                    <View style={styles.inputGrid}>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputLabel}>Mother's Age (Yrs)</Text>
                        <TextInput
                          style={styles.textInput}
                          keyboardType="numeric"
                          value={age}
                          onChangeText={setAge}
                          placeholder="e.g. 26"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputLabel}>Heart Rate (bpm)</Text>
                        <TextInput
                          style={styles.textInput}
                          keyboardType="numeric"
                          value={heartRate}
                          onChangeText={setHeartRate}
                          placeholder="e.g. 76"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                    </View>

                    <View style={styles.inputGrid}>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputLabel}>Systolic BP (mmHg)</Text>
                        <TextInput
                          style={[styles.textInput, Number(systolicBp) >= 140 ? styles.inputWarning : null]}
                          keyboardType="numeric"
                          value={systolicBp}
                          onChangeText={setSystolicBp}
                          placeholder="e.g. 120"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputLabel}>Diastolic BP (mmHg)</Text>
                        <TextInput
                          style={[styles.textInput, Number(diastolicBp) >= 90 ? styles.inputWarning : null]}
                          keyboardType="numeric"
                          value={diastolicBp}
                          onChangeText={setDiastolicBp}
                          placeholder="e.g. 80"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                    </View>

                    <View style={styles.inputGrid}>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputLabel}>Blood Sugar (mmol/L)</Text>
                        <TextInput
                          style={styles.textInput}
                          keyboardType="numeric"
                          value={bloodSugar}
                          onChangeText={setBloodSugar}
                          placeholder="e.g. 7.0"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputLabel}>Temperature (°F)</Text>
                        <TextInput
                          style={styles.textInput}
                          keyboardType="numeric"
                          value={bodyTemp}
                          onChangeText={setBodyTemp}
                          placeholder="e.g. 98.6"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                    </View>
                  </View>
                )}
              </View>

              {/* Assessment Action Buttons */}
              <View style={{ marginTop: 6, gap: 10, marginBottom: 14 }}>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => handleAssessMaternalRisk(false)}
                  disabled={maternalLoading}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={selectedDangerSigns.length > 0 ? ['#BE123C', '#E11D48'] : ['#0F766E', '#14B8A6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.btnGradient}
                  >
                    {maternalLoading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Ionicons
                          name={selectedDangerSigns.length > 0 ? 'alert-circle' : 'shield-checkmark'}
                          size={18}
                          color="#FFFFFF"
                        />
                        <Text style={styles.btnText}>
                          {selectedDangerSigns.length > 0
                            ? language === 'mr'
                              ? `धोक्याची जोखीम तपासा (${selectedDangerSigns.length} लक्षणे)`
                              : language === 'hi'
                              ? `खतरे की जांच करें (${selectedDangerSigns.length} लक्षण)`
                              : `Assess Maternal Risk (${selectedDangerSigns.length} Signs)`
                            : language === 'mr'
                            ? 'मातृ जोखीम तपासा (Check Risk)'
                            : language === 'hi'
                            ? 'मातृ जोखिम की जांच करें'
                            : 'Check Maternal Health Risk'}
                        </Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.routineCareBtn}
                  onPress={() => handleAssessMaternalRisk(true)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="checkmark-circle-outline" size={17} color="#059669" />
                  <Text style={styles.routineCareBtnText}>
                    {language === 'mr'
                      ? 'कोणतेही लक्षण नाही (नियमित काळजी सल्ला)'
                      : language === 'hi'
                      ? 'कोई खतरे का लक्षण नहीं (नियमित देखभाल सलाह)'
                      : 'No Danger Signs (Routine Care Schedule)'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Maternal Result Display */}
              {/* Maternal Result Display */}
              {maternalResult && (() => {
                const isCritical = maternalResult.risk_level === 'CRITICAL';
                const isHigh = maternalResult.risk_level === 'HIGH';
                const isMod = maternalResult.risk_level === 'MODERATE';

                const rawProtocol =
                  language === 'mr' && maternalResult.action_protocol_mr
                    ? maternalResult.action_protocol_mr
                    : language === 'hi' && maternalResult.action_protocol_hi
                    ? maternalResult.action_protocol_hi
                    : maternalResult.action_protocol;

                const cleanProtocol = rawProtocol.replace(
                  /^(CRITICAL PREGNANCY WARNING SIGNS|MODERATE MATERNAL RISK|ROUTINE ANTENATAL CARE \(ANC\)|नियमित प्रसव पूर्व देखभाल|गंभीर खतरे के लक्षण|मध्यम जोखिम \(Moderate Risk\)|धोक्याची गंभीर लक्षणे|मध्यम जोखीम|नियमित प्रसूतीपूर्व काळजी):\s*/i,
                  ''
                );

                const bannerColors = isCritical
                  ? ['#991B1B', '#DC2626']
                  : isHigh
                  ? ['#9F1239', '#E11D48']
                  : isMod
                  ? ['#92400E', '#D97706']
                  : ['#065F46', '#059669'];

                const statusTitle =
                  language === 'mr'
                    ? isCritical
                      ? 'अति-गंभीर जोखीम'
                      : isHigh
                      ? 'उच्च जोखीम पातळी'
                      : isMod
                      ? 'मध्यम जोखीम पातळी'
                      : 'सामान्य व सुरक्षित'
                    : language === 'hi'
                    ? isCritical
                      ? 'अति-गंभीर जोखिम'
                      : isHigh
                      ? 'उच्च जोखिम स्तर'
                      : isMod
                      ? 'मध्यम जोखिम स्तर'
                      : 'सामान्य व सुरक्षित'
                    : `${maternalResult.risk_level} RISK LEVEL`;

                return (
                  <View
                    style={[
                      styles.maternalResultCard,
                      isCritical
                        ? styles.cardBorderCritical
                        : isHigh
                        ? styles.cardBorderHigh
                        : isMod
                        ? styles.cardBorderMod
                        : styles.cardBorderLow,
                    ]}
                  >
                    {/* Top Gradient Banner Header */}
                    <LinearGradient
                      colors={bannerColors as any}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.resultBanner}
                    >
                      <View style={styles.resultBannerLeft}>
                        <View style={styles.resultShieldBox}>
                          <Ionicons
                            name={isCritical || isHigh ? 'warning' : isMod ? 'alert-circle' : 'shield-checkmark'}
                            size={22}
                            color="#FFFFFF"
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.resultBannerSub}>
                            {language === 'mr'
                              ? 'क्लिनिकल आरोग्य तपासणी अहवाल'
                              : language === 'hi'
                              ? 'क्लिनिकल स्वास्थ्य जांच रिपोर्ट'
                              : 'CLINICAL HEALTH ASSESSMENT'}
                          </Text>
                          <Text style={styles.resultBannerTitle}>{statusTitle}</Text>
                        </View>
                      </View>

                      {/* Score Badge */}
                      <View style={styles.resultScoreBadge}>
                        <Text style={styles.resultScoreNumber}>{maternalResult.risk_score}</Text>
                        <Text style={styles.resultScoreMax}>/100</Text>
                      </View>
                    </LinearGradient>

                    <View style={styles.resultContentBody}>
                      {/* Visual Color-Coded Risk Gauge Bar */}
                      <View style={styles.riskGaugeContainer}>
                        <View style={styles.gaugeTrackWrapper}>
                          <View style={styles.gaugeTrack}>
                            <View style={[styles.gaugeSegment, { backgroundColor: '#10B981', flex: 1 }]} />
                            <View style={[styles.gaugeSegment, { backgroundColor: '#FBBF24', flex: 1 }]} />
                            <View style={[styles.gaugeSegment, { backgroundColor: '#F97316', flex: 1 }]} />
                            <View style={[styles.gaugeSegment, { backgroundColor: '#EF4444', flex: 1 }]} />
                          </View>
                          <View
                            style={[
                              styles.gaugePointer,
                              { left: `${Math.max(4, Math.min(95, maternalResult.risk_score))}%` },
                            ]}
                          >
                            <View
                              style={[
                                styles.gaugePointerDot,
                                { backgroundColor: isCritical ? '#DC2626' : isHigh ? '#E11D48' : isMod ? '#D97706' : '#10B981' },
                              ]}
                            />
                          </View>
                        </View>
                        <View style={styles.gaugeLabelsRow}>
                          <Text style={styles.gaugeLabel}>Low (0-25)</Text>
                          <Text style={styles.gaugeLabel}>Moderate</Text>
                          <Text style={styles.gaugeLabel}>High</Text>
                          <Text style={styles.gaugeLabel}>Critical (80+)</Text>
                        </View>
                      </View>

                      {/* Primary Drivers / Detected Warning Signs */}
                      {maternalResult.primary_drivers.length > 0 && (
                        <View style={styles.driverSectionBox}>
                          <View style={styles.driverSectionHeader}>
                            <Ionicons name="warning-outline" size={15} color={isCritical || isHigh ? '#BE123C' : '#D97706'} />
                            <Text style={styles.driverSectionTitle}>
                              {language === 'mr'
                                ? 'तपासणीत आढळलेले धोक्याचे घटक:'
                                : language === 'hi'
                                ? 'पहचाने गए खतरे के प्रमुख कारण:'
                                : 'Identified Clinical Risk Drivers:'}
                            </Text>
                          </View>

                          <View style={{ gap: 8, marginTop: 8 }}>
                            {maternalResult.primary_drivers.map((d, i) => {
                              const parts = d.split(' - ');
                              const title = parts[0];
                              const note = parts.slice(1).join(' - ');

                              return (
                                <View key={i} style={styles.driverPillCard}>
                                  <View style={styles.driverPillIconBox}>
                                    <Ionicons name="alert-circle" size={16} color="#E11D48" />
                                  </View>
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.driverPillTitle}>{title}</Text>
                                    {note ? <Text style={styles.driverPillNote}>{note}</Text> : null}
                                  </View>
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      )}

                      {/* Recommended Clinical Protocol */}
                      <View
                        style={[
                          styles.protocolCard,
                          isCritical || isHigh
                            ? styles.protocolCardDanger
                            : isMod
                            ? styles.protocolCardWarning
                            : styles.protocolCardSafe,
                        ]}
                      >
                        <View style={styles.protocolCardHeader}>
                          <Ionicons
                            name={isCritical || isHigh ? 'medkit' : isMod ? 'alert-circle' : 'shield-checkmark'}
                            size={16}
                            color={isCritical || isHigh ? '#BE123C' : isMod ? '#B45309' : '#047857'}
                          />
                          <Text
                            style={[
                              styles.protocolCardHeaderTitle,
                              { color: isCritical || isHigh ? '#9F1239' : isMod ? '#92400E' : '#065F46' },
                            ]}
                          >
                            {language === 'mr'
                              ? 'वैद्यकीय सल्ला व पुढील कृती'
                              : language === 'hi'
                              ? 'चिकित्सीय सलाह व अगला कदम'
                              : 'Recommended Medical Action Protocol'}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.protocolCardBodyText,
                            { color: isCritical || isHigh ? '#881337' : isMod ? '#78350F' : '#064E3B' },
                          ]}
                        >
                          {cleanProtocol}
                        </Text>
                      </View>

                      {/* Action CTAs */}
                      <View style={styles.resultActionsRow}>
                        {maternalResult.emergency_108 && (
                          <TouchableOpacity
                            style={styles.ambulanceBtn}
                            onPress={() => Linking.openURL('tel:108')}
                            activeOpacity={0.85}
                          >
                            <LinearGradient
                              colors={['#DC2626', '#B91C1C']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={styles.ambulanceBtnGradient}
                            >
                              <View style={styles.ambulanceIconBubble}>
                                <Ionicons name="call" size={16} color="#DC2626" />
                              </View>
                              <Text style={styles.ambulanceBtnText}>
                                {language === 'mr'
                                  ? '१०८ आपत्कालीन रुग्णवाहिका बोलवा'
                                  : language === 'hi'
                                  ? '108 आपातकालीन एम्बुलेंस बुलाएं'
                                  : 'Call 108 Emergency Ambulance'}
                              </Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          style={styles.ashaBookBtn}
                          onPress={() =>
                            router.push(
                              `/book-service?service=Antenatal / Pregnancy Care&familyMemberId=${
                                selectedMember?.id || ''
                              }` as any
                            )
                          }
                          activeOpacity={0.85}
                        >
                          <View style={styles.ashaIconBubble}>
                            <Ionicons name="calendar" size={16} color="#0F766E" />
                          </View>
                          <Text style={styles.ashaBookBtnText}>
                            {language === 'mr'
                              ? 'आशा सेविकेची घरभेट बुक करा (मोफत)'
                              : language === 'hi'
                              ? 'आशा दीदी का होम विजिट बुक करें (निःशुल्क)'
                              : 'Book ASHA Home Visit (Free ANC Care)'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.recheckAction}
                          onPress={() => {
                            setMaternalResult(null);
                            setSelectedDangerSigns([]);
                            setAge('');
                            setSystolicBp('');
                            setDiastolicBp('');
                            setBloodSugar('');
                            setBodyTemp('');
                            setHeartRate('');
                          }}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="refresh-outline" size={15} color="#64748B" />
                          <Text style={styles.recheckActionText}>
                            {language === 'mr'
                              ? 'पुन्हा तपासणी करा / नवीन लक्षणे निवडा'
                              : language === 'hi'
                              ? 'दोबारा जांच करें / नए लक्षण चुनें'
                              : 'Clear & Re-evaluate Symptoms'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                );
              })()}
            </View>
          )}

          {/* TAB 2: MULTI-DISEASE SYMPTOM CHECKER */}
          {activeTab === 'disease' && (
            <View>
              {/* Quick Popular Symptoms Chips */}
              <View style={styles.card}>
                <Text style={styles.cardHeaderTitle}>Common Symptoms (Tap to Select)</Text>
                <Text style={styles.cardHeaderSub}>
                  Select symptoms observed in patient to match against 41 clinical conditions.
                </Text>

                <View style={styles.popularTagsGrid}>
                  {POPULAR_SYMPTOMS.map((item) => {
                    const isSelected = selectedSymptoms.includes(item.id);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[styles.symptomTag, isSelected && styles.symptomTagSelected]}
                        onPress={() => toggleSymptom(item.id)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={item.icon as any}
                          size={14}
                          color={isSelected ? '#FFFFFF' : '#0F766E'}
                        />
                        <Text
                          style={[styles.symptomTagText, isSelected && styles.symptomTagTextSelected]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Search Bar for 130 Symptoms */}
                <View style={styles.searchBar}>
                  <Ionicons name="search" size={17} color="#94A3B8" />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search all 130 symptoms (e.g. chills, rash)..."
                    placeholderTextColor="#94A3B8"
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                      <Ionicons name="close-circle" size={18} color="#94A3B8" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Filtered Search Results */}
                {searchQuery.trim().length > 0 && (
                  <View style={styles.searchResultsBox}>
                    <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
                      {filteredCatalog.slice(0, 10).map((item) => {
                        const isSelected = selectedSymptoms.includes(item.id);
                        return (
                          <TouchableOpacity
                            key={item.id}
                            style={[
                              styles.searchResultItem,
                              isSelected && { backgroundColor: '#CCFBF1' },
                            ]}
                            onPress={() => toggleSymptom(item.id)}
                          >
                            <Text
                              style={[
                                styles.searchResultText,
                                isSelected && { color: '#0F766E', fontWeight: '700' },
                              ]}
                            >
                              {item.label}
                            </Text>
                            <Ionicons
                              name={isSelected ? 'checkmark-circle' : 'add-circle-outline'}
                              size={18}
                              color={isSelected ? '#0F766E' : '#94A3B8'}
                            />
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}

                {/* Selected Symptoms Chips Tray */}
                <View style={{ marginTop: 14 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <Text style={styles.fieldSectionLabel}>
                      Selected Symptoms ({selectedSymptoms.length}):
                    </Text>
                    {selectedSymptoms.length > 0 && (
                      <TouchableOpacity onPress={() => setSelectedSymptoms([])} activeOpacity={0.7}>
                        <Text style={{ fontSize: 12, color: '#E11D48', fontWeight: '700' }}>Clear All</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <View style={styles.selectedTray}>
                    {selectedSymptoms.length === 0 ? (
                      <Text style={{ fontSize: 13, color: '#94A3B8', fontStyle: 'italic' }}>
                        No symptoms selected yet. Tap above or type below.
                      </Text>
                    ) : (
                      selectedSymptoms.map((slug) => {
                        const found = catalog.find((c) => c.id === slug);
                        const label = found ? found.label : slug.replace(/_/g, ' ');
                        return (
                          <View key={slug} style={styles.selectedPill}>
                            <Text style={styles.selectedPillText}>{label}</Text>
                            <TouchableOpacity onPress={() => toggleSymptom(slug)}>
                              <Ionicons name="close" size={14} color="#0F766E" />
                            </TouchableOpacity>
                          </View>
                        );
                      })
                    )}
                  </View>
                </View>

                {/* Free Text / Voice Notes */}
                <View style={{ marginTop: 16 }}>
                  <Text style={styles.inputLabel}>
                    Optional: Describe Symptoms (Hindi / Marathi / English)
                  </Text>
                  <TextInput
                    style={styles.textArea}
                    multiline
                    numberOfLines={3}
                    placeholder="e.g. 3 din se bukhar aur ulti ho rahi hai, sharir me dard hai..."
                    placeholderTextColor="#94A3B8"
                    value={symptomText}
                    onChangeText={setSymptomText}
                  />
                </View>

                {/* Analyze Button */}
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleAnalyzeDisease}
                  disabled={diseaseLoading}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#0F766E', '#14B8A6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.btnGradient}
                  >
                    {diseaseLoading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Ionicons name="pulse" size={18} color="#FFFFFF" />
                        <Text style={styles.btnText}>
                          {language === 'mr'
                            ? 'रोग निदान तपासा (Analyze Disease)'
                            : language === 'hi'
                            ? 'रोग का AI विश्लेषण करें'
                            : 'Analyze Symptoms with AI'}
                        </Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Disease Prediction Results */}
              {diseaseResult && (
                <View
                  style={[
                    styles.resultCard,
                    diseaseResult.severity === 'CRITICAL'
                      ? styles.resCritical
                      : diseaseResult.severity === 'HIGH'
                      ? styles.resHigh
                      : diseaseResult.severity === 'MODERATE'
                      ? styles.resMod
                      : styles.resLow,
                  ]}
                >
                  <View style={styles.resultHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.resultSubLabel}>PREDICTED CLINICAL CONDITION</Text>
                      <Text style={styles.resultMainTitle}>
                        {diseaseResult.predicted_disease}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.scoreBadge,
                        diseaseResult.severity === 'CRITICAL'
                          ? { backgroundColor: '#FEE2E2' }
                          : diseaseResult.severity === 'HIGH'
                          ? { backgroundColor: '#FFE4E6' }
                          : { backgroundColor: '#FEF3C7' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.scoreBadgeText,
                          diseaseResult.severity === 'CRITICAL'
                            ? { color: '#991B1B' }
                            : diseaseResult.severity === 'HIGH'
                            ? { color: '#BE123C' }
                            : { color: '#B45309' },
                        ]}
                      >
                        {diseaseResult.severity}
                      </Text>
                    </View>
                  </View>

                  {/* Confidence Bar */}
                  <View style={{ marginTop: 12 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        marginBottom: 4,
                      }}
                    >
                      <Text style={{ fontSize: 12, color: '#475569', fontWeight: '600' }}>
                        Model Confidence
                      </Text>
                      <Text style={{ fontSize: 12, color: '#0F766E', fontWeight: '800' }}>
                        {Math.round(diseaseResult.confidence * 100)}%
                      </Text>
                    </View>
                    <View style={styles.confTrack}>
                      <View
                        style={[
                          styles.confFill,
                          { width: `${Math.min(100, Math.max(10, Math.round(diseaseResult.confidence * 100)))}%` },
                        ]}
                      />
                    </View>
                  </View>

                  {/* Differential Diagnoses */}
                  {diseaseResult.differential_diagnoses &&
                    diseaseResult.differential_diagnoses.length > 1 && (
                      <View style={{ marginTop: 14 }}>
                        <Text style={styles.driversTitle}>Differential Diagnoses (Alternatives):</Text>
                        {diseaseResult.differential_diagnoses.slice(0, 3).map((item, idx) => (
                          <View key={idx} style={styles.diffRow}>
                            <Text style={styles.diffName}>{item.disease}</Text>
                            <Text style={styles.diffProb}>
                              {Math.round(item.probability * 100)}%
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}

                  {/* Protocol */}
                  <View style={styles.protocolBox}>
                    <Text style={styles.protocolTitle}>Recommended Health Action:</Text>
                    <Text style={styles.protocolText}>{diseaseResult.action_protocol}</Text>
                  </View>

                  {/* Action CTAs */}
                  <View style={styles.ctaRow}>
                    {diseaseResult.emergency_108 && (
                      <TouchableOpacity
                        style={styles.emergencyBtn}
                        onPress={() => Linking.openURL('tel:108')}
                      >
                        <Ionicons name="call" size={16} color="#FFFFFF" />
                        <Text style={styles.emergencyBtnText}>Call 108 Emergency</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.bookCtaBtn}
                      onPress={() =>
                        router.push(
                          `/book-service?service=General Vitals Screening&familyMemberId=${
                            selectedMember?.id || ''
                          }` as any
                        )
                      }
                    >
                      <Ionicons name="calendar" size={16} color="#FFFFFF" />
                      <Text style={styles.bookCtaText}>Book ASHA Visit for Treatment</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...shadow.floating,
    zIndex: 10,
    elevation: 8,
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
  cloudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#34D399',
  },
  cloudBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6EE7B7',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 14,
    padding: 4,
    marginTop: 18,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 11,
  },
  tabItemActive: {
    backgroundColor: '#FFFFFF',
    ...shadow.card,
  },
  tabItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CCFBF1',
  },
  tabItemTextActive: {
    color: '#0F766E',
    fontWeight: '800',
  },
  body: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  memberPickerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  fieldSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  memberChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  memberChipSelected: {
    backgroundColor: '#CCFBF1',
    borderColor: '#0F766E',
  },
  memberChipText: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '600',
  },
  memberChipTextSelected: {
    color: '#0F766E',
    fontWeight: '800',
  },
  presetsCard: {
    backgroundColor: '#F0FDFA',
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  presetTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F766E',
    marginBottom: 8,
  },
  presetButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  presetBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#047857',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardHeaderSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 16,
    lineHeight: 17,
  },
  inputGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 5,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '600',
  },
  inputWarning: {
    borderColor: '#F43F5E',
    backgroundColor: '#FFF1F2',
  },
  textArea: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.md,
    padding: 12,
    fontSize: 13,
    color: '#0F172A',
    textAlignVertical: 'top',
    minHeight: 68,
  },
  primaryBtn: {
    marginTop: 18,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  btnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  resultCard: {
    borderRadius: radius.lg,
    padding: 18,
    marginBottom: 20,
    borderWidth: 1.5,
    ...shadow.card,
  },
  resLow: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  resMod: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  resHigh: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  resCritical: {
    backgroundColor: '#FEF2F2',
    borderColor: '#F87171',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  resultSubLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  resultMainTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  scoreBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  scoreBadgeText: {
    fontSize: 12,
    fontWeight: '900',
  },
  driversBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.06)',
  },
  driversTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#334155',
    marginBottom: 6,
  },
  driverItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  driverText: {
    fontSize: 12.5,
    color: '#991B1B',
    fontWeight: '700',
    flex: 1,
  },
  confTrack: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
  },
  confFill: {
    height: '100%',
    backgroundColor: '#0F766E',
    borderRadius: 999,
  },
  diffRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
  },
  diffName: {
    fontSize: 12.5,
    color: '#334155',
    fontWeight: '600',
  },
  diffProb: {
    fontSize: 12.5,
    color: '#0F766E',
    fontWeight: '700',
  },
  protocolBox: {
    marginTop: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: radius.md,
    padding: 12,
  },
  protocolTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  protocolText: {
    fontSize: 12.5,
    color: '#334155',
    lineHeight: 18,
    fontWeight: '500',
  },
  ctaRow: {
    marginTop: 16,
    gap: 10,
  },
  emergencyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    borderRadius: radius.md,
    ...shadow.card,
  },
  emergencyBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  bookCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F766E',
    paddingVertical: 12,
    borderRadius: radius.md,
    ...shadow.card,
  },
  bookCtaText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  popularTagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  symptomTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  symptomTagSelected: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  symptomTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  symptomTagTextSelected: {
    color: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  searchResultsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginTop: 6,
    overflow: 'hidden',
    ...shadow.card,
  },
  searchResultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  searchResultText: {
    fontSize: 13,
    color: '#334155',
  },
  selectedTray: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  selectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  selectedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F766E',
  },
  maternalNoticeCard: {
    backgroundColor: '#ECFDF5',
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  maternalNoticeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  maternalNoticeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  maternalNoticeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  maternalNoticeSub: {
    fontSize: 11.5,
    color: '#047857',
    marginTop: 2,
    lineHeight: 16,
  },
  dangerSignsContainer: {
    gap: 10,
  },
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  dangerCardSelected: {
    backgroundColor: '#FFF1F2',
    borderColor: '#F43F5E',
  },
  dangerIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  dangerIconBoxNormal: {
    backgroundColor: '#F0FDFA',
  },
  dangerIconBoxCritical: {
    backgroundColor: '#FEF2F2',
  },
  dangerIconBoxSelected: {
    backgroundColor: '#E11D48',
  },
  dangerCardBody: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 6,
  },
  dangerCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 18,
  },
  dangerCardTitleSelected: {
    color: '#9F1239',
    fontWeight: '800',
  },
  dangerCardSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 15,
  },
  dangerCardSubSelected: {
    color: '#9F1239',
    opacity: 0.85,
  },
  dangerCardMeta: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 6,
    marginLeft: 4,
  },
  urgentBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  urgentBadgeSelected: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FECDD3',
  },
  urgentBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#BE123C',
    letterSpacing: 0.2,
  },
  urgentBadgeTextSelected: {
    color: '#E11D48',
  },
  slipAccordionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#CCFBF1',
    marginBottom: 14,
    overflow: 'hidden',
    ...shadow.card,
  },
  slipAccordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: '#F0FDFA',
  },
  slipIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slipAccordionTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F766E',
  },
  slipAccordionSub: {
    fontSize: 11,
    color: '#14B8A6',
    marginTop: 2,
  },
  slipContentBox: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  routineCareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#10B981',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
  },
  routineCareBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#047857',
  },
  maternalResultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 1.5,
    ...shadow.card,
  },
  cardBorderCritical: {
    borderColor: '#DC2626',
  },
  cardBorderHigh: {
    borderColor: '#F43F5E',
  },
  cardBorderMod: {
    borderColor: '#F59E0B',
  },
  cardBorderLow: {
    borderColor: '#10B981',
  },
  resultBanner: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  resultShieldBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultBannerSub: {
    fontSize: 10.5,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  resultBannerTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 1,
  },
  resultScoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  resultScoreNumber: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  resultScoreMax: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  resultContentBody: {
    padding: 16,
  },
  riskGaugeContainer: {
    marginBottom: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  gaugeTrackWrapper: {
    position: 'relative',
    height: 20,
    justifyContent: 'center',
  },
  gaugeTrack: {
    height: 8,
    borderRadius: 999,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  gaugeSegment: {
    height: '100%',
  },
  gaugePointer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    marginLeft: -8,
  },
  gaugePointerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
  },
  gaugeLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  gaugeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
  },
  driverSectionBox: {
    marginBottom: 16,
  },
  driverSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  driverSectionTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#334155',
  },
  driverPillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  driverPillIconBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverPillTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9F1239',
  },
  driverPillNote: {
    fontSize: 11,
    color: '#BE123C',
    marginTop: 2,
  },
  protocolCard: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    marginBottom: 16,
  },
  protocolCardDanger: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  protocolCardWarning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  protocolCardSafe: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  protocolCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  protocolCardHeaderTitle: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  protocolCardBodyText: {
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  resultActionsRow: {
    gap: 10,
  },
  ambulanceBtn: {
    borderRadius: radius.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  ambulanceBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 13,
  },
  ambulanceIconBubble: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ambulanceBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  ashaBookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#F0FDFA',
    borderWidth: 1.5,
    borderColor: '#0F766E',
    paddingVertical: 12,
    borderRadius: radius.md,
  },
  ashaIconBubble: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ashaBookBtnText: {
    color: '#0F766E',
    fontSize: 13.5,
    fontWeight: '800',
  },
  recheckAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    marginTop: 2,
  },
  recheckActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  resetBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
});
