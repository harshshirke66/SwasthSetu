import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
import { colors, radius, shadow, spacing } from '../constants/theme';
import { addFamilyMember, getStoredUser } from '../lib/api';
import { useLanguage, translateRelationship, translateGender } from '../lib/i18n';
import StatusModal from '../components/StatusModal';

const RELATIONSHIPS = ['Child', 'Spouse', 'Mother', 'Father', 'Grandmother', 'Grandfather', 'Sibling', 'Other'];
const BLOOD_GROUPS = ['A+', 'B+', 'AB+', 'O+', 'A-', 'B-', 'AB-', 'O-', 'Unknown'];

export default function AddFamilyMemberScreen() {
  const { t, tName, language } = useLanguage();
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Female');
  const [relationship, setRelationship] = useState('Child');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [phone, setPhone] = useState('');
  const [pregnant, setPregnant] = useState(false);
  const [highRisk, setHighRisk] = useState(false);
  const [healthId, setHealthId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Custom Success Modal
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');

  const handleSubmit = async () => {
    if (!fullName.trim() || !age.trim()) {
      Alert.alert(
        language === 'mr' ? 'आवश्यक माहिती' : language === 'hi' ? 'आवश्यक फ़ील्ड' : 'Required Fields',
        language === 'mr'
          ? 'कृपया कुटुंब सदस्याचे पूर्ण नाव आणि वय प्रविष्ट करा.'
          : language === 'hi'
          ? 'कृपया परिवार के सदस्य का पूरा नाम और उम्र दर्ज करें।'
          : 'Please provide the family member’s full name and age.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const user = await getStoredUser();
      if (!user) {
        Alert.alert('Session Expired', 'Please log in again.');
        router.replace('/login');
        return;
      }

      if (user.fullName && fullName.trim().toLowerCase() === user.fullName.trim().toLowerCase()) {
        Alert.alert(
          'Already Registered',
          `You (${user.fullName}) are already registered as the primary household member. Please enter the name of the relative you wish to add (e.g., Child, Spouse, Parent).`
        );
        return;
      }

      const res = await addFamilyMember({
        userId: user.id,
        fullName: fullName.trim(),
        age: age.trim(),
        gender,
        relationship,
        bloodGroup: bloodGroup !== 'Unknown' ? bloodGroup : undefined,
        phone: phone.trim() || undefined,
        pregnant,
        highRisk,
        healthId: healthId.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        setSuccessModalVisible(true);
      } else {
        setModalErrorMessage(res.error || 'Could not register family member.');
        setErrorModalVisible(true);
      }
    } catch (err: any) {
      setModalErrorMessage('Unable to reach backend server.');
      setErrorModalVisible(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Top Header */}
        <View style={styles.topNav}>
          <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
            <Ionicons name="close" size={22} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>{t.addMemberTitle}</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.headerSubtitle}>{t.addMemberSubtitle}</Text>

        {/* Basic Demographics */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.demographics}</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t.fullNameLabel}</Text>
            <TextInput
              style={styles.input}
              placeholder={language === 'mr' ? 'उदा. आरव कुमार' : language === 'hi' ? 'उदा. आरव कुमार' : 'e.g. Aarav Kumar'}
              placeholderTextColor={colors.inkFaint}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>{t.ageYearsLabel}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 2"
                placeholderTextColor={colors.inkFaint}
                keyboardType="numeric"
                value={age}
                onChangeText={setAge}
              />
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>{t.genderLabel}</Text>
              <View style={styles.genderRow}>
                {['Female', 'Male'].map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(g)}
                    style={[
                      styles.chip,
                      gender === g && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        gender === g && styles.chipTextActive,
                      ]}
                    >
                      {translateGender(g, language)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Relationship Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t.relationshipLabel}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
              {RELATIONSHIPS.map((rel) => (
                <TouchableOpacity
                  key={rel}
                  onPress={() => setRelationship(rel)}
                  style={[
                    styles.chip,
                    relationship === rel && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      relationship === rel && styles.chipTextActive,
                    ]}
                  >
                    {translateRelationship(rel, language)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Blood Group */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t.bloodGroupLabel}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
              {BLOOD_GROUPS.map((bg) => (
                <TouchableOpacity
                  key={bg}
                  onPress={() => setBloodGroup(bg)}
                  style={[
                    styles.chip,
                    bloodGroup === bg && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      bloodGroup === bg && styles.chipTextActive,
                    ]}
                  >
                    {bg}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              {language === 'mr' ? 'वैयक्तिक फोन नंबर (ऐच्छिक)' : language === 'hi' ? 'व्यक्तिगत फोन नंबर (वैकल्पिक)' : 'Personal Phone Number (Optional)'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 9876543210"
              placeholderTextColor={colors.inkFaint}
              keyboardType="number-pad"
              maxLength={10}
              value={phone}
              onChangeText={(val) => setPhone(val.replace(/\D/g, '').slice(0, 10))}
            />
          </View>
        </View>

        {/* Clinical Flags */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'mr' ? 'मातृ काळजी व विशेष वैद्यकीय नोंदी' : language === 'hi' ? 'मातृ देखभाल व चिकित्सीय संकेतक' : 'Maternal & Clinical Indicators'}
          </Text>

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>{t.isPregnant}</Text>
              <Text style={styles.toggleDesc}>
                {language === 'mr' ? 'मातृ तपासणी, टीटी लसीकरण आणि तिमाही ट्रॅकिंग सुरू करते.' : language === 'hi' ? 'मातृ स्वास्थ्य जांच, टीटी टीकाकरण और तिमाही ट्रैकिंग सक्षम करता है।' : 'Enables maternal checkup scheduling, TT vaccinations, and trimester tracking.'}
              </Text>
            </View>
            <Switch
              value={pregnant}
              onValueChange={setPregnant}
              trackColor={{ false: colors.border, true: '#EC4899' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.toggleRow, { borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingTop: 12, marginTop: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>{t.highRiskProfile}</Text>
              <Text style={styles.toggleDesc}>{t.isHighRisk}</Text>
            </View>
            <Switch
              value={highRisk}
              onValueChange={setHighRisk}
              trackColor={{ false: colors.border, true: colors.danger }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Health ID & Notes */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {language === 'mr' ? 'आभा ओळखपत्र व वैद्यकीय इतिहास' : language === 'hi' ? 'आभा स्वास्थ्य पहचान पत्र व मेडिकल इतिहास' : 'ABHA Health ID & Medical History'}
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              {language === 'mr' ? 'आभा क्रमांक / आभा पत्ता (ऐच्छिक)' : language === 'hi' ? 'आभा नंबर / आभा पता (वैकल्पिक)' : 'ABHA Number / ABHA Address (Optional)'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 14-digit Ayushman Bharat ID"
              placeholderTextColor={colors.inkFaint}
              value={healthId}
              onChangeText={setHealthId}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t.chronicConditions}</Text>
            <TextInput
              style={[styles.input, { height: 72, textAlignVertical: 'top', paddingTop: 8 }]}
              placeholder="e.g. Penicillin allergy, Asthma, Asthma history, Previous complications"
              placeholderTextColor={colors.inkFaint}
              multiline
              value={notes}
              onChangeText={setNotes}
            />
          </View>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={styles.submitBtn}
          activeOpacity={0.88}
          onPress={handleSubmit}
          disabled={submitting}
        >
          <LinearGradient
            colors={[colors.primary, colors.primaryDark]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.buttonGradient}
          >
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.submitBtnText}>{t.btnAddToRoster}</Text>
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Success Modal */}
      <StatusModal
        visible={successModalVisible}
        type="success"
        badgeTag={language === 'mr' ? 'कुटुंब यादी अद्यतनित' : language === 'hi' ? 'परिवार सूची अपडेट' : 'FAMILY ROSTER UPDATED'}
        title={language === 'mr' ? 'सदस्य नोंदवला! 🎉' : language === 'hi' ? 'सदस्य पंजीकृत! 🎉' : 'Member Registered!'}
        message={
          language === 'mr'
            ? `${tName(fullName)} कुटुंब आरोग्य नोंदवहीत यशस्वीरित्या जोडले गेले.`
            : language === 'hi'
            ? `${tName(fullName)} को आपके परिवार के स्वास्थ्य रोस्टर में सफलतापूर्वक जोड़ दिया गया है।`
            : `${fullName} has been successfully added to your household health roster.`
        }
        bulletPoints={[
          `${language === 'mr' ? 'नाते:' : language === 'hi' ? 'नाता:' : 'Relationship:'} ${translateRelationship(relationship, language)} (${age} ${language === 'mr' ? 'वर्षे' : language === 'hi' ? 'वर्ष' : 'yrs'})`,
          pregnant
            ? (language === 'mr' ? 'मातृ आणि प्रसूतीपूर्व काळजी ट्रॅकिंग सक्रिय' : language === 'hi' ? 'मातृ व प्रसवपूर्व देखभाल ट्रैकिंग सक्रिय' : 'Maternal & Antenatal care tracking active')
            : (language === 'mr' ? 'आभा प्रोफाइल जोडले' : language === 'hi' ? 'आभा प्रोफाइल संबद्ध' : 'ABHA profile linked'),
          language === 'mr' ? 'घरोघरी आशा भेटीसाठी पात्र' : language === 'hi' ? 'डोरस्टेप आशा भेंट के लिए पात्र' : 'Eligible for verified doorstep ASHA visits',
        ]}
        primaryButtonText={language === 'mr' ? 'पूर्ण' : language === 'hi' ? 'पूर्ण' : 'Done'}
        onPrimaryPress={() => {
          setSuccessModalVisible(false);
          router.back();
        }}
      />

      {/* Error Modal */}
      <StatusModal
        visible={errorModalVisible}
        type="error"
        badgeTag="REGISTRATION NOTICE"
        title="Could Not Add Member"
        message={modalErrorMessage || 'Please check the details and try again.'}
        primaryButtonText="Try Again"
        onPrimaryPress={() => setErrorModalVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
    paddingBottom: 50,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: spacing.md,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13,
    color: colors.ink,
  },
  row: {
    flexDirection: 'row',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 6,
  },
  horizontalChips: {
    gap: 6,
  },
  chip: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  chipTextActive: {
    color: colors.primaryDark,
    fontWeight: '800',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
  },
  toggleDesc: {
    fontSize: 11,
    color: colors.inkSoft,
    lineHeight: 16,
    marginTop: 2,
  },
  submitBtn: {
    borderRadius: radius.md,
    overflow: 'hidden',
    marginTop: spacing.sm,
    ...shadow.floating,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
