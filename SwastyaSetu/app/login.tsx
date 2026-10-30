import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  Modal,
} from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { colors, radius } from "../constants/theme";
import { loginWithBackend } from "../lib/api";

export default function LoginScreen() {
  const [workerId, setWorkerId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [focusedField, setFocusedField] = useState<"workerId" | "password" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Review / Status Modal States
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewData, setReviewData] = useState<{
    fullName?: string;
    workerId?: string;
    serviceArea?: string;
    status?: string;
  } | null>(null);
  const [rechecking, setRechecking] = useState(false);
  const [recheckMessage, setRecheckMessage] = useState<string | null>(null);

  // Rejection Modal State
  const [showRejectedModal, setShowRejectedModal] = useState(false);

  const handleLogin = async () => {
    setErrorMessage(null);
    const trimmedWorkerId = workerId.trim();
    const trimmedPassword = password.trim();

    if (!trimmedWorkerId) {
      setErrorMessage("Please enter your Worker ID or registered email.");
      return;
    }

    if (!trimmedPassword) {
      setErrorMessage("Please enter your account password.");
      return;
    }

    try {
      setLoggingIn(true);

      const backendRes = await loginWithBackend(trimmedWorkerId, trimmedPassword);

      if (backendRes.success) {
        router.replace("/(tabs)");
        return;
      }

      // Check if user is pending official review
      if (
        backendRes.workerStatus === "PENDING" ||
        (backendRes.error && backendRes.error.includes("PENDING"))
      ) {
        setReviewData({
          fullName:
            backendRes.fullName ||
            (trimmedWorkerId.includes("@") ? trimmedWorkerId.split("@")[0] : trimmedWorkerId),
          workerId: backendRes.workerId || trimmedWorkerId,
          serviceArea: backendRes.serviceArea || "Assigned Ward",
          status: "PENDING",
        });
        setRecheckMessage(null);
        setShowReviewModal(true);
        return;
      }

      // Check if user was rejected
      if (
        backendRes.workerStatus === "REJECTED" ||
        (backendRes.error && backendRes.error.includes("REJECTED"))
      ) {
        setShowRejectedModal(true);
        return;
      }

      setErrorMessage(
        backendRes.error || "Invalid credentials. Please verify your details and try again."
      );
    } catch (error: any) {
      console.error("Login error:", error);
      setErrorMessage("Unable to connect to Central Health Network. Please check network connection.");
    } finally {
      setLoggingIn(false);
    }
  };

  // Re-check approval status directly from modal
  const handleRecheckStatus = async () => {
    if (!workerId.trim() || !password.trim()) return;
    try {
      setRechecking(true);
      setRecheckMessage(null);

      const res = await loginWithBackend(workerId.trim(), password.trim());

      if (res.success) {
        setShowReviewModal(false);
        router.replace("/(tabs)");
        return;
      }

      if (
        res.workerStatus === "PENDING" ||
        (res.error && res.error.includes("PENDING"))
      ) {
        setRecheckMessage("Checked just now: Under District Health Authority review.");
      } else if (res.workerStatus === "REJECTED") {
        setShowReviewModal(false);
        setShowRejectedModal(true);
      } else {
        setRecheckMessage(res.error || "Verification in progress.");
      }
    } catch (err) {
      setRecheckMessage("Network check failed. Ensure health server is reachable.");
    } finally {
      setRechecking(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Header Section */}
          <LinearGradient
            colors={[colors.primaryDark, colors.primary, "#0D5E58"]}
            style={styles.heroBackground}
          >
            <View style={styles.circleTop} />
            <View style={styles.circleBottom} />

            {/* Brand Header */}
            <View style={styles.brandSection}>
              <View style={[styles.logoOuter, { backgroundColor: "#FFFFFF", padding: 4, elevation: 6, shadowColor: "#0F766E", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10 }]}>
                <Image
                  source={require("../assets/images/icon.png")}
                  style={{ width: 60, height: 60, borderRadius: 16 }}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.brandTitle}>SwasthSetu</Text>
              <Text style={styles.brandSubtitle}>Healthcare Worker Portal</Text>
            </View>
          </LinearGradient>

          {/* Main Interactive Form Card */}
          <View style={styles.cardContainer}>
            <View style={styles.mainCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Welcome Back</Text>
                <Text style={styles.cardSubtitle}>
                  Sign in to manage field cases, household visits, and patient vitals.
                </Text>
              </View>

              {/* Inline Error Message */}
              {errorMessage && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color="#EF4444" />
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </View>
              )}

              {/* Worker ID / Email Field */}
              <View style={styles.fieldGroup}>
                <Text style={styles.inputLabel}>Worker ID or Email</Text>
                <View
                  style={[
                    styles.inputBox,
                    focusedField === "workerId" && styles.inputBoxFocused,
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={19}
                    color={focusedField === "workerId" ? colors.primary : "#64748B"}
                    style={styles.fieldIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. SS-W-1024 or email"
                    placeholderTextColor="#94A3B8"
                    value={workerId}
                    onChangeText={(text) => {
                      setWorkerId(text);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loggingIn}
                    onFocus={() => setFocusedField("workerId")}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
              </View>

              {/* Password Field */}
              <View style={[styles.fieldGroup, { marginTop: 16 }]}>
                <Text style={styles.inputLabel}>Password</Text>
                <View
                  style={[
                    styles.inputBox,
                    focusedField === "password" && styles.inputBoxFocused,
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={19}
                    color={focusedField === "password" ? colors.primary : "#64748B"}
                    style={styles.fieldIcon}
                  />
                  <TextInput
                    style={[styles.textInput, { flex: 1 }]}
                    placeholder="Enter your password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={(text) => {
                      setPassword(text);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loggingIn}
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

              {/* Action Button */}
              <TouchableOpacity
                style={[styles.primaryButton, loggingIn && styles.buttonDisabled]}
                onPress={handleLogin}
                activeOpacity={0.88}
                disabled={loggingIn}
              >
                <LinearGradient
                  colors={["#0F766E", "#09534E"]}
                  style={styles.buttonGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  {loggingIn ? (
                    <>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.buttonText}>Signing in...</Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.buttonText}>Sign In to Field App</Text>
                      <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <View style={styles.dividerLine} />

              {/* Professional Community Health Worker Onboarding Card */}
              <TouchableOpacity
                style={styles.onboardingCard}
                onPress={() => router.push("/register")}
                activeOpacity={0.85}
              >
                <View style={styles.onboardingCardLeft}>
                  <View style={styles.onboardingIconBadge}>
                    <Ionicons name="id-card-outline" size={20} color="#0F766E" />
                  </View>
                  <View style={styles.onboardingTextCol}>
                    <View style={styles.onboardingTitleRow}>
                      <Text style={styles.onboardingTitle}>New Health Worker?</Text>
                      <View style={styles.applyPillBadge}>
                        <Text style={styles.applyPillText}>APPLY</Text>
                      </View>
                    </View>
                    <Text style={styles.onboardingSub}>
                      Register for official field credentials & Worker ID
                    </Text>
                  </View>
                </View>
                <View style={styles.onboardingArrowWrap}>
                  <Ionicons name="chevron-forward" size={16} color="#0F766E" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CUSTOM PREMIUM APPLICATION UNDER REVIEW MODAL */}
      <Modal
        visible={showReviewModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowReviewModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.reviewModalCard}>
            {/* Illuminated Amber Badge */}
            <View style={styles.amberBadgeOuter}>
              <LinearGradient
                colors={["#F59E0B", "#D97706"]}
                style={styles.amberBadgeGradient}
              >
                <Ionicons name="time-outline" size={32} color="#FFFFFF" />
              </LinearGradient>
            </View>

            <Text style={styles.reviewModalTitle}>Application Under Review</Text>
            <Text style={styles.reviewModalSub}>
              Your healthcare worker onboarding profile has been submitted and is currently awaiting verification by the District Health Administration.
            </Text>

            {/* Application Detail Card */}
            {reviewData && (
              <View style={styles.detailBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Applicant Name</Text>
                  <Text style={styles.detailValueBold}>{reviewData.fullName}</Text>
                </View>

                <View style={styles.detailDivider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Application Ref</Text>
                  <View style={styles.refPill}>
                    <Text style={styles.refPillText}>{reviewData.workerId}</Text>
                  </View>
                </View>

                <View style={styles.detailDivider} />

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Current Status</Text>
                  <View style={styles.statusPill}>
                    <View style={styles.statusPulseDot} />
                    <Text style={styles.statusPillText}>Under Official Review</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Visual 3-Step Verification Tracker */}
            <View style={styles.stepperContainer}>
              <View style={styles.stepperItem}>
                <View style={[styles.stepIconWrap, styles.stepCompleted]}>
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                </View>
                <Text style={styles.stepTitle}>Application Submitted</Text>
              </View>

              <View style={styles.stepLineActive} />

              <View style={styles.stepperItem}>
                <View style={[styles.stepIconWrap, styles.stepActive]}>
                  <Ionicons name="shield-outline" size={14} color="#FFFFFF" />
                </View>
                <Text style={[styles.stepTitle, { color: "#D97706", fontWeight: "700" }]}>
                  District Review
                </Text>
              </View>

              <View style={styles.stepLineInactive} />

              <View style={styles.stepperItem}>
                <View style={[styles.stepIconWrap, styles.stepInactive]}>
                  <Ionicons name="lock-closed-outline" size={13} color="#94A3B8" />
                </View>
                <Text style={styles.stepTitle}>Worker ID & Access</Text>
              </View>
            </View>

            {/* Notice Callout */}
            <View style={styles.noticeCallout}>
              <Ionicons name="information-circle" size={18} color="#0F766E" />
              <Text style={styles.noticeCalloutText}>
                Once the District Health Authority verifies your credentials, your official Worker ID will be activated and you can sign in directly.
              </Text>
            </View>

            {/* Recheck Feedback Message */}
            {recheckMessage && (
              <View style={styles.recheckMessageBox}>
                <Ionicons name="sync-outline" size={14} color="#D97706" />
                <Text style={styles.recheckMessageText}>{recheckMessage}</Text>
              </View>
            )}

            {/* Action Buttons */}
            <View style={styles.modalActionButtons}>
              <TouchableOpacity
                style={styles.recheckButton}
                onPress={handleRecheckStatus}
                activeOpacity={0.88}
                disabled={rechecking}
              >
                <LinearGradient
                  colors={["#0F766E", "#09534E"]}
                  style={styles.recheckGradient}
                >
                  {rechecking ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="refresh" size={16} color="#FFFFFF" />
                      <Text style={styles.recheckButtonText}>Re-check Status</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dismissButton}
                onPress={() => setShowReviewModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.dismissButtonText}>Got It</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CUSTOM REJECTED / ARCHIVED MODAL */}
      <Modal
        visible={showRejectedModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRejectedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.reviewModalCard}>
            <View style={[styles.amberBadgeOuter, { backgroundColor: "#FEE2E2" }]}>
              <LinearGradient
                colors={["#EF4444", "#DC2626"]}
                style={styles.amberBadgeGradient}
              >
                <Ionicons name="close" size={32} color="#FFFFFF" />
              </LinearGradient>
            </View>

            <Text style={styles.reviewModalTitle}>Application Not Approved</Text>
            <Text style={styles.reviewModalSub}>
              Your registration could not be verified by the District Health Authority. Please verify your credentials or submit a new application.
            </Text>

            <TouchableOpacity
              style={[styles.recheckButton, { marginTop: 20 }]}
              onPress={() => {
                setShowRejectedModal(false);
                router.push("/register");
              }}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={["#0F766E", "#09534E"]}
                style={styles.recheckGradient}
              >
                <Ionicons name="create-outline" size={16} color="#FFFFFF" />
                <Text style={styles.recheckButtonText}>Apply Again</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dismissButton}
              onPress={() => setShowRejectedModal(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.dismissButtonText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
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
    paddingHorizontal: 24,
    position: "relative",
    overflow: "hidden",
  },
  circleTop: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    top: -90,
    right: -70,
  },
  circleBottom: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    bottom: -60,
    left: -50,
  },
  brandSection: {
    alignItems: "center",
    marginTop: 6,
  },
  logoOuter: {
    width: 68,
    height: 68,
    borderRadius: 24,
    padding: 3,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginBottom: 12,
  },
  logoGradient: {
    flex: 1,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: "#CCFBF1",
    marginTop: 4,
    fontWeight: "500",
    letterSpacing: 0.2,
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
  cardHeader: {
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 5,
    lineHeight: 18,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    color: "#DC2626",
    fontWeight: "600",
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
  primaryButton: {
    marginTop: 22,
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
    marginVertical: 18,
  },
  onboardingCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F0FDFA",
    borderWidth: 1.2,
    borderColor: "#CCFBF1",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#0F766E",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  onboardingCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  onboardingIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#CCFBF1",
    justifyContent: "center",
    alignItems: "center",
  },
  onboardingTextCol: {
    flex: 1,
  },
  onboardingTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  onboardingTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F766E",
  },
  applyPillBadge: {
    backgroundColor: "#0F766E",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  applyPillText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  onboardingSub: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 15,
  },
  onboardingArrowWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#E6FFFA",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  reviewModalCard: {
    width: "100%",
    maxWidth: 390,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  amberBadgeOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FEF3C7",
    padding: 6,
    marginBottom: 16,
  },
  amberBadgeGradient: {
    flex: 1,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewModalTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  reviewModalSub: {
    fontSize: 12.5,
    color: "#64748B",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  detailBox: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 14,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  detailValueBold: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  detailDivider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 10,
  },
  refPill: {
    backgroundColor: "#EDF9F7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  refPillText: {
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    gap: 6,
  },
  statusPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#D97706",
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#B45309",
  },

  // Stepper Styles
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 18,
    paddingHorizontal: 6,
  },
  stepperItem: {
    alignItems: "center",
    width: 82,
  },
  stepIconWrap: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  stepCompleted: {
    backgroundColor: "#10B981",
  },
  stepActive: {
    backgroundColor: "#F59E0B",
  },
  stepInactive: {
    backgroundColor: "#E2E8F0",
  },
  stepTitle: {
    fontSize: 9.5,
    color: "#64748B",
    textAlign: "center",
    fontWeight: "600",
    lineHeight: 12,
  },
  stepLineActive: {
    flex: 1,
    height: 2,
    backgroundColor: "#10B981",
    marginBottom: 16,
  },
  stepLineInactive: {
    flex: 1,
    height: 2,
    backgroundColor: "#E2E8F0",
    marginBottom: 16,
  },

  noticeCallout: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#F0FDFA",
    borderRadius: 12,
    padding: 12,
    marginTop: 18,
    gap: 8,
    borderWidth: 1,
    borderColor: "#CCFBF1",
  },
  noticeCalloutText: {
    flex: 1,
    fontSize: 11.5,
    color: "#0F766E",
    lineHeight: 16,
    fontWeight: "500",
  },
  recheckMessageBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFBEB",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 12,
  },
  recheckMessageText: {
    fontSize: 11.5,
    color: "#B45309",
    fontWeight: "600",
  },
  modalActionButtons: {
    width: "100%",
    marginTop: 20,
    gap: 10,
  },
  recheckButton: {
    borderRadius: 14,
    overflow: "hidden",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  recheckGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 13,
    gap: 8,
  },
  recheckButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  dismissButton: {
    paddingVertical: 10,
    alignItems: "center",
  },
  dismissButtonText: {
    color: "#64748B",
    fontSize: 13.5,
    fontWeight: "700",
  },
});