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
  const { language, t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'maternal' | 'disease'>('maternal');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  // Maternal Form State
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

  const handleMaternalPreset = (preset: 'normal' | 'hypertension' | 'diabetes') => {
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

  const handleAssessMaternalRisk = async () => {
    const a = parseFloat(age);
    const sbp = parseFloat(systolicBp);
    const dbp = parseFloat(diastolicBp);
    const bs = parseFloat(bloodSugar);
    const bt = parseFloat(bodyTemp);
    const hr = parseFloat(heartRate);

    if (isNaN(a) || isNaN(sbp) || isNaN(dbp)) {
      Alert.alert('Invalid Vitals', 'Please enter valid numbers for Age, Systolic BP, and Diastolic BP.');
      return;
    }

    setMaternalLoading(true);
    setMaternalResult(null);

    const res = await predictMaternalRiskFromMl({
      age: a,
      systolic_bp: sbp,
      diastolic_bp: dbp,
      blood_sugar: isNaN(bs) ? undefined : bs,
      body_temp: isNaN(bt) ? undefined : bt,
      heart_rate: isNaN(hr) ? undefined : hr,
    });

    setMaternalLoading(false);
    if (res && res.success) {
      setMaternalResult(res);
    } else {
      Alert.alert(
        'Offline Prediction',
        'Could not reach Render ML server. In case of maternal emergency, please dial 108 immediately.'
      );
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
                ? 'AI क्लिनिकल आरोग्य चाचणी'
                : language === 'hi'
                ? 'AI स्वास्थ्य व मातृ जांच'
                : 'AI Health & Maternal Triage'}
            </Text>
            <Text style={styles.headerSub}>
              {language === 'mr'
                ? 'स्वायत्त मशीन लर्निंग निदान सेवा'
                : language === 'hi'
                ? 'मशीन लर्निंग स्वचालित प्राथमिक स्क्रीनिंग'
                : 'Powered by SwasthyaSetu ML Engine'}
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
                        {m.fullName} {m.pregnant ? '(ANC)' : ''}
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
              {/* Presets */}
              <View style={styles.presetsCard}>
                <Text style={styles.presetTitle}>⚡ Quick Clinical Presets:</Text>
                <View style={styles.presetButtonsRow}>
                  <TouchableOpacity
                    style={styles.presetBtn}
                    onPress={() => handleMaternalPreset('normal')}
                  >
                    <Text style={styles.presetBtnText}>🟢 Normal Prenatal</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetBtn, { borderColor: '#F43F5E' }]}
                    onPress={() => handleMaternalPreset('hypertension')}
                  >
                    <Text style={[styles.presetBtnText, { color: '#E11D48' }]}>🔴 High BP Alert</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.presetBtn, { borderColor: '#D97706' }]}
                    onPress={() => handleMaternalPreset('diabetes')}
                  >
                    <Text style={[styles.presetBtnText, { color: '#B45309' }]}>🟠 Sugar Alert</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Vitals Form Inputs */}
              <View style={styles.card}>
                <Text style={styles.cardHeaderTitle}>🩺 Enter Prenatal Clinical Vitals</Text>
                <Text style={styles.cardHeaderSub}>
                  Values are analyzed against UCI Maternal Health Risk Machine Learning model.
                </Text>

                <View style={styles.inputGrid}>
                  {/* Age */}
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

                  {/* Heart Rate */}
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
                  {/* Systolic BP */}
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

                  {/* Diastolic BP */}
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
                  {/* Blood Glucose */}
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

                  {/* Body Temp */}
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

                {/* Calculate Button */}
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleAssessMaternalRisk}
                  disabled={maternalLoading}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={['#0F766E', '#14B8A6']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.btnGradient}
                  >
                    {maternalLoading ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                        <Text style={styles.btnText}>
                          {language === 'mr'
                            ? 'मातृ जोखीम मोजा (Calculate Risk)'
                            : language === 'hi'
                            ? 'मातृ जोखिम की गणना करें'
                            : 'Assess Maternal Health Risk'}
                        </Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              {/* Maternal Result Display */}
              {maternalResult && (
                <View
                  style={[
                    styles.resultCard,
                    maternalResult.risk_level === 'CRITICAL'
                      ? styles.resCritical
                      : maternalResult.risk_level === 'HIGH'
                      ? styles.resHigh
                      : maternalResult.risk_level === 'MODERATE'
                      ? styles.resMod
                      : styles.resLow,
                  ]}
                >
                  <View style={styles.resultHeader}>
                    <View>
                      <Text style={styles.resultSubLabel}>ASSESSMENT RESULT</Text>
                      <Text style={styles.resultMainTitle}>
                        {maternalResult.risk_level} RISK LEVEL
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.scoreBadge,
                        maternalResult.risk_level === 'CRITICAL'
                          ? { backgroundColor: '#FEE2E2' }
                          : maternalResult.risk_level === 'HIGH'
                          ? { backgroundColor: '#FFE4E6' }
                          : maternalResult.risk_level === 'MODERATE'
                          ? { backgroundColor: '#FEF3C7' }
                          : { backgroundColor: '#CCFBF1' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.scoreBadgeText,
                          maternalResult.risk_level === 'CRITICAL'
                            ? { color: '#991B1B' }
                            : maternalResult.risk_level === 'HIGH'
                            ? { color: '#BE123C' }
                            : maternalResult.risk_level === 'MODERATE'
                            ? { color: '#B45309' }
                            : { color: '#0F766E' },
                        ]}
                      >
                        SCORE: {maternalResult.risk_score}/100
                      </Text>
                    </View>
                  </View>

                  {/* Primary Drivers */}
                  {maternalResult.primary_drivers.length > 0 && (
                    <View style={styles.driversBox}>
                      <Text style={styles.driversTitle}>⚠️ Clinical Risk Drivers:</Text>
                      {maternalResult.primary_drivers.map((d, i) => (
                        <View key={i} style={styles.driverItem}>
                          <Ionicons name="alert-circle" size={15} color="#E11D48" />
                          <Text style={styles.driverText}>{d}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {/* Protocol */}
                  <View style={styles.protocolBox}>
                    <Text style={styles.protocolTitle}>📋 Recommended Clinical Protocol:</Text>
                    <Text style={styles.protocolText}>
                      {language === 'mr' && maternalResult.action_protocol_mr
                        ? maternalResult.action_protocol_mr
                        : language === 'hi' && maternalResult.action_protocol_hi
                        ? maternalResult.action_protocol_hi
                        : maternalResult.action_protocol}
                    </Text>
                  </View>

                  {/* Call to Actions */}
                  <View style={styles.ctaRow}>
                    {maternalResult.emergency_108 && (
                      <TouchableOpacity
                        style={styles.emergencyBtn}
                        onPress={() => Linking.openURL('tel:108')}
                      >
                        <Ionicons name="call" size={16} color="#FFFFFF" />
                        <Text style={styles.emergencyBtnText}>Call 108 Now</Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.bookCtaBtn}
                      onPress={() =>
                        router.push(
                          `/book-service?service=Antenatal / Pregnancy Care&familyMemberId=${
                            selectedMember?.id || ''
                          }` as any
                        )
                      }
                    >
                      <Ionicons name="calendar" size={16} color="#FFFFFF" />
                      <Text style={styles.bookCtaText}>Book ASHA Home Visit</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* TAB 2: MULTI-DISEASE SYMPTOM CHECKER */}
          {activeTab === 'disease' && (
            <View>
              {/* Quick Popular Symptoms Chips */}
              <View style={styles.card}>
                <Text style={styles.cardHeaderTitle}>🦠 Common Symptoms (Tap to Select)</Text>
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
                        <Ionicons name="sparkles" size={18} color="#FFFFFF" />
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
                        <Text style={styles.driversTitle}>🔬 Differential Diagnoses (Alternatives):</Text>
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
                    <Text style={styles.protocolTitle}>📋 Recommended Health Action:</Text>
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
});
