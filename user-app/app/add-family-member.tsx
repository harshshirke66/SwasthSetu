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
import StatusModal from '../components/StatusModal';

const RELATIONSHIPS = ['Child', 'Spouse', 'Mother', 'Father', 'Grandmother', 'Grandfather', 'Sibling', 'Other'];
const BLOOD_GROUPS = ['A+', 'B+', 'AB+', 'O+', 'A-', 'B-', 'AB-', 'O-', 'Unknown'];

export default function AddFamilyMemberScreen() {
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
      Alert.alert('Required Fields', 'Please provide the family member’s full name and age.');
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
          <Text style={styles.navTitle}>Add Family Member</Text>
          <View style={{ width: 40 }} />
        </View>

        <Text style={styles.headerSubtitle}>
          Register an infant, child, expecting mother, or elderly relative to schedule preventive ASHA visits and track immunization.
        </Text>

        {/* Basic Demographics */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Demographics</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Aarav Kumar"
              placeholderTextColor={colors.inkFaint}
              value={fullName}
              onChangeText={setFullName}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>Age (Years) *</Text>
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
              <Text style={styles.inputLabel}>Gender *</Text>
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
                      {g}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {/* Relationship Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Relationship to Household Head *</Text>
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
                    {rel}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Blood Group */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Blood Group</Text>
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
            <Text style={styles.inputLabel}>Personal Phone Number (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 9876543210 (Leave blank if child)"
              placeholderTextColor={colors.inkFaint}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
          </View>
        </View>

        {/* Clinical Flags */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Maternal & Clinical Indicators</Text>

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Pregnant / Antenatal Care</Text>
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

          <View style={[styles.toggleRow, { borderTopWidth: 1, borderTopColor: colors.borderSoft, paddingTop: 12, marginTop: 12 }]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>High-Risk Medical Watch</Text>
              <Text style={styles.toggleDesc}>
                Prioritizes this person in field health worker allocation (e.g. severe hypertension, diabetes, pre-term baby).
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
          <Text style={styles.sectionTitle}>ABHA Health ID & Medical History</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>ABHA Number / ABHA Address (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 14-digit Ayushman Bharat ID"
              placeholderTextColor={colors.inkFaint}
              value={healthId}
              onChangeText={setHealthId}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Known Allergies or Medical Conditions</Text>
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
                <Text style={styles.submitBtnText}>Save Family Member</Text>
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
        badgeTag="FAMILY ROSTER UPDATED"
        title="Member Registered! 🎉"
        message={`${fullName} has been successfully added to your household health roster.`}
        bulletPoints={[
          `Relationship: ${relationship} (${age} yrs)`,
          pregnant ? '🤰 Maternal & Antenatal care tracking active' : '📋 ABHA profile linked',
          'Eligible for verified doorstep ASHA visits',
        ]}
        primaryButtonText="Done"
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
