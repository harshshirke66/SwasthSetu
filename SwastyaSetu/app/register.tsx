import React, { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  StatusBar,
  Modal,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { submitWorkerApplication } from "../lib/api";
import { colors, radius } from "../constants/theme";

const SERVICE_AREAS = [
  "Andheri",
  "Bandra",
  "Borivali",
  "Dahisar",
  "Goregaon",
  "Jogeshwari",
  "Kandivali",
  "Malad",
  "Mira Road",
  "Thane",
  "Kaman",
  "Bhiwandi",
  "Vasai",
  "Virar",
];

export default function RegisterScreen() {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [selectedArea, setSelectedArea] = useState("");
  const [showAreas, setShowAreas] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [registeredWorkerId, setRegisteredWorkerId] = useState<string | null>(null);

  const [registering, setRegistering] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const takePhoto = async () => {
    setShowPhotoModal(false);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Camera Permission Required",
          "Please allow camera access in settings to capture a profile photo."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.2,
        base64: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.base64) {
          const mime = asset.mimeType || "image/jpeg";
          const dataUrl = `data:${mime};base64,${asset.base64}`;
          // Keep payload under ~700KB so mobile 4G can finish before timeout
          if (dataUrl.length > 700_000) {
            Alert.alert(
              "Photo Too Large",
              "Please retake a closer passport-style selfie. Large photos fail to upload on mobile data."
            );
            return;
          }
          setProfilePhoto(dataUrl);
        } else {
          Alert.alert("Photo Error", "Could not process camera image. Please try again.");
        }
      }
    } catch (error) {
      console.error("Camera error:", error);
    }
  };

  const choosePhoto = async () => {
    setShowPhotoModal(false);
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          "Gallery Permission Required",
          "Please allow photo library access in settings to choose a profile photo."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.2,
        base64: true,
      });

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.base64) {
          const mime = asset.mimeType || "image/jpeg";
          const dataUrl = `data:${mime};base64,${asset.base64}`;
          if (dataUrl.length > 700_000) {
            Alert.alert(
              "Photo Too Large",
              "Please pick a smaller / cropped selfie. Large gallery photos fail to upload on mobile data."
            );
            return;
          }
          setProfilePhoto(dataUrl);
        } else {
          Alert.alert("Photo Error", "Could not process gallery image. Please try again.");
        }
      }
    } catch (error) {
      console.error("Gallery error:", error);
    }
  };

  const handleRegister = async () => {
    if (!profilePhoto) {
      Alert.alert(
        "Profile Photo Required",
        "Please attach or capture a profile photo. A photo is mandatory for official field identity badge verification."
      );
      return;
    }

    if (!name.trim()) {
      Alert.alert("Missing Full Name", "Please enter your full official name.");
      return;
    }

    if (!mobile.trim() || mobile.trim().length < 10) {
      Alert.alert("Invalid Mobile Number", "Please enter a valid 10-digit phone number.");
      return;
    }

    if (!email.trim() || !email.includes("@")) {
      Alert.alert("Invalid Email Address", "Please enter a valid email address.");
      return;
    }

    if (!password || password.length < 6) {
      Alert.alert("Password Too Short", "Password must be at least 6 characters long.");
      return;
    }

    if (!selectedArea) {
      Alert.alert("Service Ward Required", "Please select your primary operational service ward.");
      return;
    }

    try {
      setRegistering(true);

      if (profilePhoto.startsWith("file:") || profilePhoto.startsWith("content:")) {
        Alert.alert(
          "Photo Not Ready",
          "Please capture or choose the profile photo again before submitting."
        );
        return;
      }

      const result = await submitWorkerApplication({
        name: name.trim(),
        phone: mobile.trim(),
        email: email.trim().toLowerCase(),
        serviceArea: selectedArea,
        password,
        profilePhoto,
      });

      if (result.success) {
        // Show custom celebration modal with application reference (NOT premature worker ID)
        setRegisteredWorkerId(result.applicationRef || result.workerId || "APP-PENDING");
        return;
      }

      Alert.alert("Registration Notice", result.error || "Unable to submit application.");
    } catch (error: any) {
      console.error("Registration error:", error);
      Alert.alert(
        "Network Notice",
        error?.message ||
          "Could not reach the Central Health Network. If your photo is large, retake a smaller selfie and try again."
      );
    } finally {
      setRegistering(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#042625" />

      {/* Main Registration Scroll View */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero Header Section */}
          <LinearGradient
            colors={[colors.primaryDark, colors.primary, "#0D5E58"]}
            style={styles.heroBackground}
          >
            <View style={styles.circleTop} />
            <View style={styles.circleBottom} />

            <View style={styles.topBar}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.back()}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>

              <View style={styles.headerBadge}>
                <Ionicons name="person-add" size={18} color="#2DD4BF" />
              </View>
            </View>

            <Text style={styles.headerTitle}>Healthcare Worker Registration</Text>
            <Text style={styles.headerSubtitle}>
              Join SwasthSetu and help bring verified healthcare closer to community households.
            </Text>
          </LinearGradient>

          {/* Form Card Container */}
          <View style={styles.cardContainer}>
            <View style={styles.mainCard}>
              {/* Profile Avatar Picker */}
              <View style={styles.avatarSection}>
                <TouchableOpacity
                  onPress={() => setShowPhotoModal(true)}
                  activeOpacity={0.85}
                  style={styles.avatarWrap}
                >
                  {profilePhoto ? (
                    <Image source={{ uri: profilePhoto }} style={styles.avatarImage} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Ionicons name="person" size={40} color="#94A3B8" />
                    </View>
                  )}
                  <View style={styles.cameraBadge}>
                    <Ionicons
                      name={profilePhoto ? "checkmark" : "camera"}
                      size={15}
                      color="#FFFFFF"
                    />
                  </View>
                </TouchableOpacity>
                <Text style={styles.avatarLabel}>
                  {profilePhoto ? "Photo Attached (Tap to change)" : "Upload Profile Photo (Mandatory *)"}
                </Text>
                <Text style={styles.avatarSubtext}>
                  Required for official field badge & district authority verification
                </Text>
              </View>

            {/* Section: Personal Details */}
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="person" size={16} color={colors.primary} />
              <Text style={styles.sectionHeader}>Personal Information</Text>
            </View>

            {/* Full Name */}
            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <View
                style={[
                  styles.inputBox,
                  focusedField === "name" && styles.inputBoxFocused,
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focusedField === "name" ? colors.primary : "#64748B"}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Kavita Sharma"
                  placeholderTextColor="#94A3B8"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  editable={!registering}
                  onFocus={() => setFocusedField("name")}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            {/* Mobile Phone */}
            <View style={[styles.fieldGroup, { marginTop: 14 }]}>
              <Text style={styles.inputLabel}>Mobile Phone Number</Text>
              <View
                style={[
                  styles.inputBox,
                  focusedField === "mobile" && styles.inputBoxFocused,
                ]}
              >
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={focusedField === "mobile" ? colors.primary : "#64748B"}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="10-digit mobile number"
                  placeholderTextColor="#94A3B8"
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="phone-pad"
                  maxLength={10}
                  editable={!registering}
                  onFocus={() => setFocusedField("mobile")}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            {/* Email Address */}
            <View style={[styles.fieldGroup, { marginTop: 14 }]}>
              <Text style={styles.inputLabel}>Email Address</Text>
              <View
                style={[
                  styles.inputBox,
                  focusedField === "email" && styles.inputBoxFocused,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField === "email" ? colors.primary : "#64748B"}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder="name@example.com"
                  placeholderTextColor="#94A3B8"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!registering}
                  onFocus={() => setFocusedField("email")}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
            </View>

            {/* Section: Operational Ward & Security */}
            <View style={[styles.sectionHeaderRow, { marginTop: 24 }]}>
              <Ionicons name="location" size={16} color={colors.primary} />
              <Text style={styles.sectionHeader}>Service Ward & Credentials</Text>
            </View>

            {/* Service Ward Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.inputLabel}>Operational Service Area</Text>
              <TouchableOpacity
                style={[
                  styles.inputBox,
                  showAreas && styles.inputBoxFocused,
                ]}
                onPress={() => setShowAreas(!showAreas)}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="location-outline"
                  size={18}
                  color={colors.primary}
                  style={styles.fieldIcon}
                />
                <Text
                  style={[
                    styles.selectorText,
                    !selectedArea && { color: "#94A3B8" },
                  ]}
                >
                  {selectedArea || "Select community service area"}
                </Text>
                <Ionicons
                  name={showAreas ? "chevron-up" : "chevron-down"}
                  size={18}
                  color="#64748B"
                />
              </TouchableOpacity>

              {/* Tag Pills for Area Selection */}
              {showAreas && (
                <View style={styles.tagsContainer}>
                  {SERVICE_AREAS.map((area) => {
                    const isSelected = selectedArea === area;
                    return (
                      <TouchableOpacity
                        key={area}
                        style={[
                          styles.areaPill,
                          isSelected && styles.areaPillSelected,
                        ]}
                        onPress={() => {
                          setSelectedArea(area);
                          setShowAreas(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={isSelected ? "checkmark-circle" : "location-outline"}
                          size={13}
                          color={isSelected ? "#FFFFFF" : colors.primary}
                        />
                        <Text
                          style={[
                            styles.areaPillText,
                            isSelected && styles.areaPillTextSelected,
                          ]}
                        >
                          {area}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Create Password */}
            <View style={[styles.fieldGroup, { marginTop: 14 }]}>
              <Text style={styles.inputLabel}>Create Password</Text>
              <View
                style={[
                  styles.inputBox,
                  focusedField === "password" && styles.inputBoxFocused,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={focusedField === "password" ? colors.primary : "#64748B"}
                  style={styles.fieldIcon}
                />
                <TextInput
                  style={[styles.textInput, { flex: 1 }]}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor="#94A3B8"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!registering}
                  onFocus={() => setFocusedField("password")}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color="#64748B"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Official Authority Verification Notice */}
            <View style={styles.verificationCard}>
              <View style={styles.verificationIconWrap}>
                <Ionicons name="shield-checkmark" size={20} color="#0F766E" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.verificationHeaderRow}>
                  <Text style={styles.verificationTitle}>Official Credentialing & Verification</Text>
                  <View style={styles.officialBadge}>
                    <Text style={styles.officialBadgeText}>DISTRICT PROTOCOL</Text>
                  </View>
                </View>
                <Text style={styles.verificationBody}>
                  All field healthcare registrations are reviewed by the District Health Authority. Upon credential verification, your official Worker ID (SS-W-XXXX) is activated for field operations.
                </Text>
              </View>
            </View>

            {/* Submit Application Button */}
            <TouchableOpacity
              style={[styles.primaryButton, registering && styles.buttonDisabled]}
              onPress={handleRegister}
              activeOpacity={0.88}
              disabled={registering}
            >
              <LinearGradient
                colors={["#0F766E", "#09534E"]}
                style={styles.buttonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {registering ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.buttonText}>Submitting Application...</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.buttonText}>Submit Application</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.dividerLine} />

            {/* Sign In Link */}
            <View style={styles.loginRow}>
              <Text style={styles.loginPrompt}>Already have an account?</Text>
              <TouchableOpacity
                onPress={() => router.replace("/login")}
                activeOpacity={0.75}
              >
                <Text style={styles.loginLink}>Sign In Here</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>

      {/* CUSTOM SUCCESS CELEBRATION MODAL */}
      <Modal
        visible={!!registeredWorkerId}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.successModalCard}>
            {/* Glowing Success Badge */}
            <View style={styles.successIconOuter}>
              <LinearGradient
                colors={["#10B981", "#059669"]}
                style={styles.successIconGradient}
              >
                <Ionicons name="checkmark" size={36} color="#FFFFFF" />
              </LinearGradient>
            </View>

            <Text style={styles.successModalTitle}>Application Submitted!</Text>
            <Text style={styles.successModalSub}>
              Your healthcare worker application has been submitted to the district administration for review.
            </Text>

            {/* Application Reference Card */}
            <View style={styles.workerIdCard}>
              <Text style={styles.workerIdLabel}>Application Reference</Text>
              <Text style={styles.workerIdValue}>{registeredWorkerId}</Text>
              <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusPillText}>Under Official Review</Text>
              </View>
            </View>

            {/* Verification Steps */}
            <View style={styles.infoStepsContainer}>
              <View style={styles.infoStepItem}>
                <Ionicons name="id-card-outline" size={16} color={colors.primary} />
                <Text style={styles.infoStepText}>
                  Official Worker ID will be issued upon District Health Authority verification and credentialing.
                </Text>
              </View>
              <View style={styles.infoStepItem}>
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.primary} />
                <Text style={styles.infoStepText}>
                  Once verified by the Medical Officer, you can log in directly to begin field visits.
                </Text>
              </View>
            </View>

            {/* Proceed to Login Button */}
            <TouchableOpacity
              style={styles.proceedButton}
              onPress={() => {
                setRegisteredWorkerId(null);
                router.replace("/login");
              }}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={["#0F766E", "#09534E"]}
                style={styles.proceedGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.proceedButtonText}>Proceed to Sign In</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* CUSTOM PHOTO PICKER MODAL */}
      <Modal
        visible={showPhotoModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPhotoModal(false)}
      >
        <TouchableOpacity
          style={styles.photoModalOverlay}
          activeOpacity={1}
          onPress={() => setShowPhotoModal(false)}
        >
          <View style={styles.photoModalSheet}>
            <View style={styles.photoModalHandle} />
            <Text style={styles.photoModalTitle}>Profile Photo</Text>
            <Text style={styles.photoModalSub}>
              Select an option to add your field identity photo
            </Text>

            <TouchableOpacity
              style={styles.photoOptionBtn}
              onPress={takePhoto}
              activeOpacity={0.8}
            >
              <Ionicons name="camera-outline" size={22} color={colors.primary} />
              <Text style={styles.photoOptionText}>Take Photo with Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.photoOptionBtn}
              onPress={choosePhoto}
              activeOpacity={0.8}
            >
              <Ionicons name="images-outline" size={22} color={colors.primary} />
              <Text style={styles.photoOptionText}>Choose from Gallery</Text>
            </TouchableOpacity>

            {profilePhoto && (
              <TouchableOpacity
                style={[styles.photoOptionBtn, { borderColor: "#FEE2E2" }]}
                onPress={() => {
                  setProfilePhoto(null);
                  setShowPhotoModal(false);
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={22} color="#DC2626" />
                <Text style={[styles.photoOptionText, { color: "#DC2626" }]}>
                  Remove Current Photo
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.photoCancelBtn}
              onPress={() => setShowPhotoModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.photoCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroBackground: {
    paddingTop: Platform.OS === "ios" ? 54 : 44,
    paddingBottom: 48,
    paddingHorizontal: 22,
    position: "relative",
    overflow: "hidden",
  },
  circleTop: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    top: -80,
    right: -60,
  },
  circleBottom: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    bottom: -40,
    left: -40,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  headerBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(45, 212, 191, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(45, 212, 191, 0.3)",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#CCFBF1",
    marginTop: 5,
    lineHeight: 18,
    fontWeight: "500",
  },
  cardContainer: {
    paddingHorizontal: 20,
    marginTop: -24,
  },
  mainCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 28,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  avatarSection: {
    alignItems: "center",
    marginBottom: 20,
  },
  avatarWrap: {
    position: "relative",
    width: 86,
    height: 86,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2.5,
    borderColor: colors.primary,
  },
  avatarPlaceholder: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#F1F5F9",
    borderWidth: 2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    elevation: 3,
  },
  avatarLabel: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 10,
    textAlign: "center",
  },
  avatarSubtext: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 3,
    textAlign: "center",
    paddingHorizontal: 16,
    lineHeight: 16,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  fieldGroup: {
    marginBottom: 2,
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 7,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  inputBoxFocused: {
    borderColor: colors.primary,
    backgroundColor: "#F0FDFA",
  },
  fieldIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 14.5,
    color: "#0F172A",
    fontWeight: "500",
  },
  selectorText: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 14.5,
    color: "#0F172A",
    fontWeight: "500",
  },
  tagsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 10,
    padding: 12,
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  areaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  areaPillSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  areaPillText: {
    fontSize: 12,
    color: "#334155",
    fontWeight: "600",
  },
  areaPillTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  verificationCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#F0FDFA",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.2,
    borderColor: "#99F6E4",
    marginTop: 18,
    marginBottom: 20,
    shadowColor: "#0F766E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  verificationIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#CCFBF1",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 2,
  },
  verificationHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  verificationTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F766E",
  },
  officialBadge: {
    backgroundColor: "#E6FFFA",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 0.8,
    borderColor: "#99F6E4",
  },
  officialBadgeText: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#0F766E",
    letterSpacing: 0.5,
  },
  verificationBody: {
    fontSize: 11.5,
    color: "#134E4A",
    marginTop: 4,
    lineHeight: 16.5,
  },
  primaryButton: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  dividerLine: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 20,
  },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  loginPrompt: {
    fontSize: 13,
    color: "#64748B",
  },
  loginLink: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
    marginLeft: 6,
  },

  /* SUCCESS MODAL STYLES */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  successModalCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    padding: 26,
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 28,
    elevation: 10,
  },
  successIconOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#D1FAE5",
    padding: 6,
    marginBottom: 16,
  },
  successIconGradient: {
    flex: 1,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  successModalTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.4,
  },
  successModalSub: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  workerIdCard: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    marginTop: 18,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  workerIdLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  workerIdValue: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.primary,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    marginVertical: 4,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#D97706",
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#92400E",
  },
  infoStepsContainer: {
    width: "100%",
    marginTop: 16,
    gap: 8,
  },
  infoStepItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0FDFA",
    padding: 10,
    borderRadius: 12,
  },
  infoStepText: {
    flex: 1,
    fontSize: 12,
    color: "#134E4A",
    lineHeight: 16,
    fontWeight: "500",
  },
  proceedButton: {
    width: "100%",
    marginTop: 20,
    borderRadius: 14,
    overflow: "hidden",
  },
  proceedGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 8,
  },
  proceedButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },

  /* PHOTO MODAL SHEET STYLES */
  photoModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "flex-end",
  },
  photoModalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
  },
  photoModalHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginBottom: 16,
  },
  photoModalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  photoModalSub: {
    fontSize: 12.5,
    color: "#64748B",
    textAlign: "center",
    marginTop: 4,
    marginBottom: 20,
  },
  photoOptionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F8FAFC",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  photoOptionText: {
    fontSize: 14.5,
    fontWeight: "600",
    color: "#1E293B",
  },
  photoCancelBtn: {
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  photoCancelText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#64748B",
  },
});