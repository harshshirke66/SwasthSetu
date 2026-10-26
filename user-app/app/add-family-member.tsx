import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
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
import {
  addFamilyMember,
  fetchFamilyMembers,
  getStoredUser,
  UserProfile,
} from '../lib/api';
import { formatAbhaAsYouType, normalizeAbhaForSave } from '../lib/abha';
import { useLanguage, translateRelationship, translateGender } from '../lib/i18n';
import StatusModal from '../components/StatusModal';
import DobPicker from '../components/DobPicker';

function surnameFrom(name?: string | null) {
  if (!name?.trim()) return '';
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
}

function isTempBabyName(name: string) {
  return /^baby\b/i.test(name.trim()) || /^infant\b/i.test(name.trim());
}

/** Client-side age label from YYYY-MM-DD so API always receives an age string. */
function ageLabelFromDobClient(dob: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return '0 mo (newborn)';
  const d = new Date(dob + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return '0 mo (newborn)';
  const now = new Date();
  let months = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
  if (now.getDate() < d.getDate()) months -= 1;
  months = Math.max(0, months);
  if (months < 1) return '0 mo (newborn)';
  if (months < 24) return `${months} mo`;
  const years = Math.floor(months / 12);
  const rem = months % 12;
  return rem ? `${years}y ${rem}mo` : `${years}y`;
}

const RELATIONSHIPS = ['Child', 'Newborn', 'Spouse', 'Mother', 'Father', 'Grandmother', 'Grandfather', 'Sibling', 'Other'];
const BLOOD_GROUPS = ['A+', 'B+', 'AB+', 'O+', 'A-', 'B-', 'AB-', 'O-', 'Unknown'];
const FEEDING_TYPES = [
  { id: 'exclusive_breastfeeding', label: 'Exclusive breastfeeding' },
  { id: 'mixed', label: 'Mixed feeding' },
  { id: 'formula', label: 'Formula' },
  { id: 'complementary', label: 'Complementary foods' },
];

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
  const [isNewborn, setIsNewborn] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [birthWeight, setBirthWeight] = useState('');
  const [feedingType, setFeedingType] = useState('exclusive_breastfeeding');
  const [registeredMemberId, setRegisteredMemberId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [householdUser, setHouseholdUser] = useState<UserProfile | null>(null);
  const [parentAbhaId, setParentAbhaId] = useState('');
  const [nameLockedTemp, setNameLockedTemp] = useState(false);

  // Custom Success Modal
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');

  const isChildLike =
    isNewborn ||
    ['child', 'newborn', 'infant', 'son', 'daughter'].includes(relationship.toLowerCase());

  useEffect(() => {
    (async () => {
      const u = await getStoredUser();
      if (!u) return;
      setHouseholdUser(u);
      try {
        const members = await fetchFamilyMembers(u.id);
        const self = members.find((m) => m.relationship.toLowerCase() === 'self');
        const abha = self?.healthId?.trim() || '';
        if (abha) {
          const formatted = formatAbhaAsYouType(abha);
          setParentAbhaId(formatted);
        }
      } catch {
        // ignore — parent ABHA stays empty until typed
      }
    })();
  }, []);

  // When parent ABHA loads and this is a child/newborn with empty field — prefill
  useEffect(() => {
    if (!parentAbhaId || healthId.trim()) return;
    if (isNewborn || ['child', 'newborn', 'infant', 'son', 'daughter'].includes(relationship.toLowerCase())) {
      setHealthId(formatAbhaAsYouType(parentAbhaId));
    }
  }, [parentAbhaId, isNewborn, relationship]);

  const tempNameSuggestions = useMemo(() => {
    const s1 = surnameFrom(guardianName) || surnameFrom(householdUser?.fullName);
    const s2 = surnameFrom(householdUser?.fullName);
    const list = [
      s1 ? `Baby ${s1}` : 'Baby',
      s2 && s2 !== s1 ? `Baby ${s2}` : null,
      s1 ? `Infant ${s1}` : null,
    ].filter(Boolean) as string[];
    return Array.from(new Set(list));
  }, [guardianName, householdUser?.fullName]);

  const applyNewbornDefaults = (enabled: boolean) => {
    setIsNewborn(enabled);
    if (!enabled) return;
    setRelationship('Newborn');
    setPregnant(false);
    if (!guardianName.trim() && householdUser?.fullName) {
      setGuardianName(householdUser.fullName);
    }
    if (!guardianPhone.trim() && householdUser?.phone) {
      setGuardianPhone(householdUser.phone.replace(/\D/g, '').slice(-10));
    }
    // Child uses parent ABHA — never invent a fake child ABHA
    if (!healthId.trim() && parentAbhaId) {
      setHealthId(formatAbhaAsYouType(parentAbhaId));
    }
    if (!dateOfBirth) {
      const t = new Date();
      const ymd = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
      setDateOfBirth(ymd);
    }
    if (!fullName.trim() || isTempBabyName(fullName)) {
      const s = surnameFrom(householdUser?.fullName) || 'Sharma';
      setFullName(`Baby ${s}`);
      setNameLockedTemp(true);
    }
  };

  const onAbhaChange = (val: string) => {
    setHealthId(formatAbhaAsYouType(val));
  };

  const useParentAbha = () => {
    if (parentAbhaId) {
      setHealthId(formatAbhaAsYouType(parentAbhaId));
    } else {
      Alert.alert(
        'Parent ABHA not found',
        'Add your ABHA on your own (Self) family profile first, or type the parent ABHA number here.'
      );
    }
  };

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      Alert.alert(
        'Required Fields',
        isNewborn
          ? 'Enter the baby’s name (or pick a temporary name like “Baby Sharma”).'
          : 'Please provide the family member’s full name and age.'
      );
      return;
    }

    if (isNewborn) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth.trim())) {
        Alert.alert('Date of Birth', 'Please select the baby’s date of birth.');
        return;
      }
      if (!guardianName.trim()) {
        Alert.alert('Guardian Required', 'Enter the primary guardian / parent name.');
        return;
      }
    } else if (!age.trim()) {
      Alert.alert('Required Fields', 'Please provide the family member’s full name and age.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await getStoredUser();
      if (!user?.id) {
        Alert.alert('Session Expired', 'Please log in again.');
        router.replace('/login');
        return;
      }

      if (user.fullName && fullName.trim().toLowerCase() === user.fullName.trim().toLowerCase() && !isNewborn) {
        Alert.alert(
          'Already Registered',
          `You (${user.fullName}) are already registered as the primary household member. Please enter the name of the relative you wish to add (e.g., Child, Spouse, Parent).`
        );
        setSubmitting(false);
        return;
      }

      // Always send age as a string (JSON drops `undefined` — older APIs then fail with "age required")
      const resolvedAge = isNewborn
        ? ageLabelFromDobClient(dateOfBirth.trim()) || '0 mo (newborn)'
        : age.trim();
      const resolvedRelationship = isNewborn ? 'Newborn' : relationship.trim();
      const resolvedGuardian =
        (isNewborn ? guardianName.trim() : '') ||
        (isChildLike ? householdUser?.fullName || user.fullName || '' : '');

      const res = await addFamilyMember({
        userId: user.id,
        fullName: fullName.trim(),
        age: resolvedAge,
        gender: gender.trim() || 'Female',
        relationship: resolvedRelationship || (isNewborn ? 'Newborn' : 'Child'),
        bloodGroup: bloodGroup !== 'Unknown' ? bloodGroup : undefined,
        phone: phone.trim() || guardianPhone.trim() || user.phone || undefined,
        pregnant: isNewborn ? false : pregnant,
        highRisk,
        // Official ABHA only if provided — for child/newborn this should be parent ABHA (never invent)
        healthId: normalizeAbhaForSave(healthId),
        notes: notes.trim() || undefined,
        isNewborn: Boolean(isNewborn),
        dateOfBirth: isNewborn ? dateOfBirth.trim() : undefined,
        guardianName: isNewborn || isChildLike ? resolvedGuardian || undefined : undefined,
        guardianPhone:
          isNewborn || isChildLike
            ? guardianPhone.trim() || user.phone || undefined
            : undefined,
        birthWeight: isNewborn && birthWeight.trim() ? birthWeight.trim() : undefined,
        feedingType: isNewborn ? feedingType : undefined,
        memberCategory: isNewborn ? 'NEWBORN' : isChildLike ? 'CHILD' : undefined,
      });

      if (res.success) {
        setRegisteredMemberId(res.member?.id || null);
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

        {/* Newborn mode */}
        <View style={[styles.card, { borderColor: isNewborn ? '#99F6E4' : colors.borderSoft, borderWidth: 1 }]}>
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Newborn / Infant registration</Text>
              <Text style={styles.toggleDesc}>
                Issues a SwasthSetu child health card and schedules first doorstep check-up. Does not create a fake ABHA ID.
              </Text>
            </View>
            <Switch
              value={isNewborn}
              onValueChange={applyNewbornDefaults}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Basic Demographics */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.demographics}</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              {isNewborn ? 'Baby name (or temporary name)' : t.fullNameLabel}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={isNewborn ? 'e.g. Baby Sharma / Aarav' : language === 'mr' ? 'उदा. आरव कुमार' : language === 'hi' ? 'उदा. आरव कुमार' : 'e.g. Aarav Kumar'}
              placeholderTextColor={colors.inkFaint}
              value={fullName}
              onChangeText={(v) => {
                setFullName(v);
                setNameLockedTemp(false);
              }}
            />
            {isNewborn ? (
              <>
                <Text style={styles.hintText}>
                  {nameLockedTemp || isTempBabyName(fullName)
                    ? 'Temporary name applied — rename anytime when a formal name is chosen.'
                    : 'You can rename later from the family roster.'}
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
                  {tempNameSuggestions.map((sug) => (
                    <TouchableOpacity
                      key={sug}
                      onPress={() => {
                        setFullName(sug);
                        setNameLockedTemp(true);
                      }}
                      style={[styles.chip, fullName === sug && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, fullName === sug && styles.chipTextActive]}>
                        {sug}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </>
            ) : null}
          </View>

          {isNewborn ? (
            <>
              <View style={styles.inputGroup}>
                <DobPicker value={dateOfBirth} onChange={setDateOfBirth} label="Date of birth" />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Birth weight (kg)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 2.8"
                  placeholderTextColor={colors.inkFaint}
                  keyboardType="decimal-pad"
                  value={birthWeight}
                  onChangeText={setBirthWeight}
                />
              </View>
            </>
          ) : null}

          <View style={styles.row}>
            {!isNewborn ? (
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
            ) : null}

            <View style={[styles.inputGroup, { flex: 1, marginLeft: isNewborn ? 0 : 8 }]}>
              <Text style={styles.inputLabel}>{t.genderLabel}</Text>
              <View style={styles.genderRow}>
                {['Female', 'Male'].map((g) => (
                  <TouchableOpacity
                    key={g}
                    onPress={() => setGender(g)}
                    style={[styles.chip, gender === g && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>
                      {translateGender(g, language)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {!isNewborn ? (
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t.relationshipLabel}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
                {RELATIONSHIPS.filter((r) => r !== 'Newborn').map((rel) => (
                  <TouchableOpacity
                    key={rel}
                    onPress={() => setRelationship(rel)}
                    style={[styles.chip, relationship === rel && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, relationship === rel && styles.chipTextActive]}>
                      {translateRelationship(rel, language)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {isNewborn ? (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Guardian / parent name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Primary caregiver full name"
                  placeholderTextColor={colors.inkFaint}
                  value={guardianName}
                  onChangeText={setGuardianName}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Guardian phone</Text>
                <TextInput
                  style={styles.input}
                  placeholder="10-digit mobile"
                  placeholderTextColor={colors.inkFaint}
                  keyboardType="number-pad"
                  maxLength={10}
                  value={guardianPhone}
                  onChangeText={(val) => setGuardianPhone(val.replace(/\D/g, '').slice(0, 10))}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Feeding type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
                  {FEEDING_TYPES.map((ft) => (
                    <TouchableOpacity
                      key={ft.id}
                      onPress={() => setFeedingType(ft.id)}
                      style={[styles.chip, feedingType === ft.id && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, feedingType === ft.id && styles.chipTextActive]}>
                        {ft.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </>
          ) : null}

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
            {isNewborn
              ? 'Clinical indicators'
              : language === 'mr'
                ? 'मातृ काळजी व विशेष वैद्यकीय नोंदी'
                : language === 'hi'
                  ? 'मातृ देखभाल व चिकित्सीय संकेतक'
                  : 'Maternal & Clinical Indicators'}
          </Text>

          {!isNewborn ? (
            <View style={styles.toggleRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.toggleTitle}>{t.isPregnant}</Text>
                <Text style={styles.toggleDesc}>
                  Enables maternal checkup scheduling, TT vaccinations, and trimester tracking.
                </Text>
              </View>
              <Switch
                value={pregnant}
                onValueChange={setPregnant}
                trackColor={{ false: colors.border, true: '#EC4899' }}
                thumbColor="#FFFFFF"
              />
            </View>
          ) : null}

          <View
            style={[
              styles.toggleRow,
              !isNewborn
                ? { borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingTop: 12, marginTop: 12 }
                : null,
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>{t.highRiskProfile}</Text>
              <Text style={styles.toggleDesc}>
                {isNewborn
                  ? 'Flag low birth weight, premature birth, or other clinical concerns.'
                  : t.isHighRisk}
              </Text>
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
            {isChildLike
              ? 'Parent ABHA & medical history'
              : language === 'mr'
                ? 'आभा ओळखपत्र व वैद्यकीय इतिहास'
                : language === 'hi'
                  ? 'आभा स्वास्थ्य पहचान पत्र व मेडिकल इतिहास'
                  : 'ABHA Health ID & Medical History'}
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              {isChildLike
                ? 'Parent / guardian ABHA (optional)'
                : language === 'mr'
                  ? 'आभा क्रमांक / आभा पत्ता (ऐच्छिक)'
                  : language === 'hi'
                    ? 'आभा नंबर / आभा पता (वैकल्पिक)'
                    : 'ABHA Number / ABHA Address (Optional)'}
            </Text>
            {isChildLike ? (
              <Text style={styles.hintText}>
                For newborns/children, enter the parent’s real ABHA — we never generate a fake child ABHA. Auto-formats as you type (e.g. 12-3456-7890-1234).
              </Text>
            ) : null}
            <TextInput
              style={styles.input}
              placeholder={
                isChildLike
                  ? 'Parent ABHA e.g. 12-3456-7890-1234 or name@abdm'
                  : 'e.g. 12-3456-7890-1234 or name@abdm'
              }
              placeholderTextColor={colors.inkFaint}
              value={healthId}
              onChangeText={onAbhaChange}
              autoCapitalize="none"
              keyboardType="default"
            />
            {isChildLike ? (
              <TouchableOpacity style={styles.useParentAbhaBtn} onPress={useParentAbha} activeOpacity={0.85}>
                <Ionicons name="person-circle-outline" size={16} color={colors.primary} />
                <Text style={styles.useParentAbhaText}>
                  {parentAbhaId
                    ? `Use parent ABHA (${parentAbhaId})`
                    : 'Use parent ABHA from Self profile'}
                </Text>
              </TouchableOpacity>
            ) : null}
            {healthId.replace(/\D/g, '').length > 0 &&
            healthId.replace(/\D/g, '').length < 14 &&
            !healthId.includes('@') ? (
              <Text style={styles.abhaProgressHint}>
                {healthId.replace(/\D/g, '').length}/14 digits — keep typing for full ABHA format
              </Text>
            ) : null}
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
        badgeTag={isNewborn ? 'NEWBORN REGISTERED' : 'FAMILY ROSTER UPDATED'}
        title={isNewborn ? 'Newborn registered!' : 'Member Registered!'}
        message={
          isNewborn
            ? `${fullName} is on your family roster. Use the universal ABHA card (parent ABHA linked when provided) and book the first check-up.`
            : `${fullName} has been successfully added to your household health roster.`
        }
        bulletPoints={
          isNewborn
            ? [
                `DOB: ${dateOfBirth}`,
                `Guardian: ${guardianName}`,
                healthId.trim()
                  ? `Parent ABHA linked: ${healthId.trim()}`
                  : 'Add parent ABHA anytime on the member profile',
                'Eligible for first newborn doorstep check-up',
              ]
            : [
                `Relationship: ${translateRelationship(relationship, language)} (${age} yrs)`,
                pregnant ? 'Maternal & Antenatal care tracking active' : 'Added to household roster',
                'Eligible for verified doorstep ASHA visits',
              ]
        }
        primaryButtonText={isNewborn ? 'Book first check-up' : 'Done'}
        onPrimaryPress={() => {
          setSuccessModalVisible(false);
          if (isNewborn && registeredMemberId) {
            router.replace({
              pathname: '/book-service',
              params: {
                memberId: registeredMemberId,
                familyMemberId: registeredMemberId,
                prefillServices: 'Newborn Check-up,Growth Monitoring,Nutrition Counselling',
                priority: 'HIGH',
              },
            } as any);
          } else if (isNewborn) {
            router.replace('/book-service' as any);
          } else {
            router.back();
          }
        }}
        secondaryButtonText={isNewborn && registeredMemberId ? 'View ABHA card' : undefined}
        onSecondaryPress={
          isNewborn && registeredMemberId
            ? () => {
                setSuccessModalVisible(false);
                router.replace({
                  pathname: '/health-card',
                  params: { memberId: registeredMemberId },
                } as any);
              }
            : undefined
        }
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
  hintText: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 6,
    marginBottom: 8,
    lineHeight: 15,
  },
  useParentAbhaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  useParentAbhaText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  abhaProgressHint: {
    marginTop: 6,
    fontSize: 11,
    color: colors.inkFaint,
    fontWeight: '600',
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
