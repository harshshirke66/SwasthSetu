import { Ionicons } from '@expo/vector-icons';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import { LinearGradient } from 'expo-linear-gradient';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing } from '../constants/theme';
import { getApiBaseUrl } from '../lib/api';
import {
  AnyStepId,
  flowSummary,
  getStepsForForm,
  VoiceFormKind,
  VoiceLanguage,
} from '../lib/voiceFormFlows';
import {
  applyPatientStepAnswer,
  applyStepAnswer,
  emptyPatientVoiceData,
  emptyVoiceData,
  ParsedClinicalVoiceData,
  ParsedPatientVoiceData,
  VoiceFormStepId,
} from '../lib/voiceParser';

export type { VoiceLanguage, VoiceFormKind, AnyStepId };

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Which form's questions to ask — each form has its own sequence */
  formKind?: VoiceFormKind;
  initialStepId?: AnyStepId;
  patientName?: string;
  onApplyVisit?: (data: ParsedClinicalVoiceData) => void;
  onApplyPatient?: (data: ParsedPatientVoiceData) => void;
  /** @deprecated use onApplyVisit — kept for visit-form compatibility */
  onApply?: (data: ParsedClinicalVoiceData) => void;
};

const UI = {
  hi: {
    titleVisit: 'विज़िट फॉर्म — बोलकर भरें',
    titlePatient: 'नया मरीज़ — बोलकर भरें',
    start: 'शुरू करें',
    mic: 'जवाब बोलने के लिए माइक दबाओ',
    listening: 'सुन रहा हूँ… जवाब बोलो',
    working: 'समझ रहा हूँ…',
    stop: 'बोलना खत्म — स्टॉप दबाओ',
    skip: 'छोड़ें',
    next: 'अगला',
    done: 'फॉर्म में भरें',
    close: 'बंद',
    review: 'भरे हुए जवाब',
    filled: 'भर गया',
    retry: 'फिर से बोलो',
    finishAsk: 'सब भर गया। फॉर्म में भेजें?',
    askOneByOne: 'मैं इस फॉर्म के सवाल एक-एक करके पूछूँगा',
  },
  mr: {
    titleVisit: 'भेट फॉर्म — बोलून भरा',
    titlePatient: 'नवीन रुग्ण — बोलून भरा',
    start: 'सुरू करा',
    mic: 'उत्तर बोलायला माइक दाबा',
    listening: 'ऐकत आहे… उत्तर बोला',
    working: 'समजत आहे…',
    stop: 'बोलणे संपले — स्टॉप दाबा',
    skip: 'वगळा',
    next: 'पुढे',
    done: 'फॉर्ममध्ये भरा',
    close: 'बंद',
    review: 'भरलेली उत्तरे',
    filled: 'भरले',
    retry: 'पुन्हा बोला',
    finishAsk: 'सर्व भरले. फॉर्ममध्ये पाठवायचे?',
    askOneByOne: 'मी या फॉर्मचे प्रश्न एक एक करून विचारेन',
  },
  en: {
    titleVisit: 'Visit form — speak to fill',
    titlePatient: 'New patient — speak to fill',
    start: 'Start',
    mic: 'Tap mic and answer',
    listening: 'Listening… answer now',
    working: 'Understanding…',
    stop: 'Done speaking — tap stop',
    skip: 'Skip',
    next: 'Next',
    done: 'Fill form',
    close: 'Close',
    review: 'Answers so far',
    filled: 'Saved',
    retry: 'Say again',
    finishAsk: 'All done. Apply to form?',
    askOneByOne: 'I will ask this form one question at a time',
  },
} as const;

function speechCode(lang: VoiceLanguage) {
  return lang === 'mr' ? 'mr-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
}

function localizeExtractedItem(item: string, lang: VoiceLanguage): string {
  if (lang === 'en') return item;
  const colonIdx = item.indexOf(':');
  if (colonIdx === -1) return item;
  const key = item.slice(0, colonIdx).trim().toLowerCase();
  const val = item.slice(colonIdx + 1).trim();

  const labelsHi: Record<string, string> = {
    name: 'नाम',
    age: 'उम्र',
    gender: 'लिंग',
    phone: 'फ़ोन',
    village: 'गाँव',
    address: 'पता',
    pregnant: 'गर्भवती',
    'high risk': 'हाई रिस्क',
    notes: 'नोट्स',
    temp: 'तापमान',
    pulse: 'पल्स',
    bp: 'बीपी',
    spo2: 'ऑक्सीजन (SpO2)',
    weight: 'वजन',
    vaccine: 'टीका',
    malnutrition: 'कुपोषण',
    symptoms: 'लक्षण',
    'follow-up': 'फॉलो-अप',
  };

  const labelsMr: Record<string, string> = {
    name: 'नाव',
    age: 'वय',
    gender: 'लिंग',
    phone: 'फोन',
    village: 'गाव',
    address: 'पत्ता',
    pregnant: 'गरोदर',
    'high risk': 'हाय रिस्क',
    notes: 'नोट्स',
    temp: 'तापमान',
    pulse: 'पल्स',
    bp: 'बीपी',
    spo2: 'ऑक्सिजन (SpO2)',
    weight: 'वजन',
    vaccine: 'लस',
    malnutrition: 'कुपोषण',
    symptoms: 'लक्षणे',
    'follow-up': 'पुन्हा भेट',
  };

  const map = lang === 'mr' ? labelsMr : labelsHi;
  const localizedKey = map[key] || key;

  let localizedVal = val;
  if (/^yes$/i.test(val)) localizedVal = lang === 'mr' ? 'होय' : 'हाँ';
  else if (/^no$/i.test(val)) localizedVal = lang === 'mr' ? 'नाही' : 'नहीं';
  else if (/^male$/i.test(val)) localizedVal = 'पुरुष';
  else if (/^female$/i.test(val)) localizedVal = lang === 'mr' ? 'स्त्री' : 'महिला';
  else if (val.includes('days')) {
    localizedVal = val.replace('days', lang === 'mr' ? 'दिवस' : 'दिन');
  }

  return `${localizedKey}: ${localizedVal}`;
}

function guessMime(uri: string) {
  const name = uri.split('?')[0].toLowerCase();
  if (name.endsWith('.webm')) return { mimeType: 'audio/webm', filename: 'recording.webm' };
  if (name.endsWith('.wav')) return { mimeType: 'audio/wav', filename: 'recording.wav' };
  return { mimeType: 'audio/mp4', filename: 'recording.m4a' };
}

async function transcribeAudio(audioUri: string, lang: VoiceLanguage): Promise<string> {
  const baseUrl = getApiBaseUrl();
  const { mimeType, filename } = guessMime(audioUri);
  const audioBase64 = await readAsStringAsync(audioUri, { encoding: EncodingType.Base64 });
  if (!audioBase64 || audioBase64.length < 100) {
    throw new Error('Recording empty — thoda zyada der bolo');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(`${baseUrl}/api/mobile/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioBase64, language: lang, mimeType, filename }),
      signal: controller.signal,
    });
    const raw = await res.text();
    let json: any = {};
    try {
      json = JSON.parse(raw);
    } catch {
      throw new Error(`Server ${res.status}`);
    }
    if (!res.ok) throw new Error(String(json?.error || json?.details || `Server ${res.status}`));
    const text = String(json?.text || '').trim();
    if (!json?.success || !text) throw new Error('empty');
    return text;
  } catch (e: any) {
    if (e?.name === 'AbortError') throw new Error('Timeout — internet slow');
    throw e;
  } finally {
    clearTimeout(timeout);
  }
}

export default function VoiceAssistantModal({
  visible,
  onClose,
  formKind = 'visit',
  initialStepId,
  patientName = 'Patient',
  onApplyVisit,
  onApplyPatient,
  onApply,
}: Props) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const steps = useMemo(() => getStepsForForm(formKind), [formKind]);

  const [lang, setLang] = useState<VoiceLanguage>('hi');
  const [stepIndex, setStepIndex] = useState(0);
  const [started, setStarted] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [lastHeard, setLastHeard] = useState('');
  const [visitData, setVisitData] = useState<ParsedClinicalVoiceData>(emptyVoiceData());
  const [patientData, setPatientData] = useState<ParsedPatientVoiceData>(emptyPatientVoiceData());
  const [stepDone, setStepDone] = useState(false);

  const pulse = useRef(new Animated.Value(1)).current;
  const usingNativeRef = useRef(false);
  const webRecoRef = useRef<any>(null);

  const ui = UI[lang];
  const step = steps[stepIndex];
  const isLast = stepIndex >= steps.length - 1;
  const filledItems =
    formKind === 'patient' ? patientData.extractedItems : visitData.extractedItems;
  const filledCount = filledItems.length;
  const title = formKind === 'patient' ? ui.titlePatient : ui.titleVisit;

  const speak = useCallback(
    (message: string) => {
      try {
        Speech.stop();
        Speech.speak(message, { language: speechCode(lang), rate: 0.92 });
      } catch {
        // optional
      }
    },
    [lang]
  );

  const askCurrent = useCallback(
    (index: number) => {
      const s = steps[index];
      if (!s) return;
      speak(s.ask[lang]);
    },
    [lang, speak, steps]
  );

  const hardStopAudio = async () => {
    if (webRecoRef.current) {
      try {
        webRecoRef.current.stop();
      } catch {
        // no-op
      }
      webRecoRef.current = null;
    }
    try {
      if (recorder.isRecording) await recorder.stop();
    } catch {
      // no-op
    }
    usingNativeRef.current = false;
    setListening(false);
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      // no-op
    }
  };

  useEffect(() => {
    if (!visible) {
      void hardStopAudio();
      Speech.stop();
      setStarted(false);
      setStepIndex(0);
      setVisitData(emptyVoiceData());
      setPatientData(emptyPatientVoiceData());
      setStatusMsg(null);
      setLastHeard('');
      setStepDone(false);
      setBusy(false);
    } else {
      if (initialStepId) {
        const targetIdx = steps.findIndex((s) => s.id === initialStepId);
        if (targetIdx >= 0) {
          setStepIndex(targetIdx);
          setStarted(true);
          setStepDone(false);
          setStatusMsg(null);
          setLastHeard('');
          setTimeout(() => {
            askCurrent(targetIdx);
          }, 350);
          return;
        }
      }
      setStepIndex(0);
      setStarted(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialStepId]);

  useEffect(() => {
    if (!listening) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.25, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [listening, pulse]);

  const goNext = (fromIndex: number) => {
    const next = fromIndex + 1;
    if (next >= steps.length) {
      setStepDone(true);
      speak(ui.finishAsk);
      return;
    }
    setStepIndex(next);
    setStepDone(false);
    setLastHeard('');
    setStatusMsg(null);
    setTimeout(() => askCurrent(next), 400);
  };

  const handleStart = () => {
    const startIdx = initialStepId ? Math.max(0, steps.findIndex((s) => s.id === initialStepId)) : 0;
    setStarted(true);
    setStepIndex(startIdx);
    setVisitData(emptyVoiceData());
    setPatientData(emptyPatientVoiceData());
    setStepDone(false);
    setLastHeard('');
    setStatusMsg(null);
    askCurrent(startIdx);
  };

  const jumpToStep = (targetIdx: number) => {
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    void hardStopAudio();
    Speech.stop();
    setStepIndex(targetIdx);
    setStepDone(false);
    setLastHeard('');
    setStatusMsg(null);
    setTimeout(() => askCurrent(targetIdx), 300);
  };

  const startWebSpeech = (): boolean => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return false;
    try {
      const reco = new SR();
      reco.continuous = false;
      reco.interimResults = true;
      reco.lang = speechCode(lang);
      reco.onresult = (event: any) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        if (current.trim()) setLastHeard(current.trim());
      };
      reco.onerror = () => setListening(false);
      reco.onend = () => setListening(false);
      webRecoRef.current = reco;
      reco.start();
      setListening(true);
      return true;
    } catch {
      return false;
    }
  };

  const startNativeRecord = async () => {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Microphone', 'Mic permission chahiye');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    usingNativeRef.current = true;
    setListening(true);
    setStatusMsg(null);
  };

  const processAnswer = (transcript: string) => {
    const stepId = step.id as VoiceFormStepId;
    setLastHeard(transcript);

    if (formKind === 'patient') {
      const result = applyPatientStepAnswer(stepId, transcript, patientData);
      if (!result.ok || !result.filledLabel) {
        setStatusMsg(ui.retry);
        speak(
          lang === 'en'
            ? 'Could not understand. Please say again.'
            : lang === 'mr'
              ? 'समजले नाही. पुन्हा बोला.'
              : 'समझ नहीं आया। फिर से बोलो।'
        );
        return;
      }
      setPatientData(result.data);
      setStatusMsg(`${ui.filled}: ${result.filledLabel}`);
      speak(step.confirm(result.filledLabel, lang));
      setTimeout(() => goNext(stepIndex), 900);
      return;
    }

    const result = applyStepAnswer(stepId as any, transcript, visitData);
    if (!result.ok || !result.filledLabel) {
      setStatusMsg(ui.retry);
      speak(
        lang === 'en'
          ? 'Could not understand. Please say again.'
          : lang === 'mr'
            ? 'समजले नाही. पुन्हा बोला.'
            : 'समझ नहीं आया। फिर से बोलो।'
      );
      return;
    }
    setVisitData(result.data);
    setStatusMsg(`${ui.filled}: ${result.filledLabel}`);
    speak(step.confirm(result.filledLabel, lang));
    setTimeout(() => goNext(stepIndex), 900);
  };

  const stopAndProcess = async () => {
    Speech.stop();

    if (webRecoRef.current) {
      try {
        webRecoRef.current.stop();
      } catch {
        // no-op
      }
      webRecoRef.current = null;
      setListening(false);
      if (lastHeard.trim()) processAnswer(lastHeard.trim());
      else setStatusMsg(ui.retry);
      return;
    }

    setListening(false);
    if (!usingNativeRef.current) {
      setStatusMsg(ui.retry);
      return;
    }
    usingNativeRef.current = false;
    setBusy(true);

    try {
      await recorder.stop();
      await new Promise((r) => setTimeout(r, 200));
      const uri = recorder.uri;
      try {
        await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      } catch {
        // no-op
      }
      if (!uri) {
        setStatusMsg(ui.retry);
        return;
      }
      const transcript = await transcribeAudio(uri, lang);
      processAnswer(transcript);
    } catch (e: any) {
      const msg = String(e?.message || e);
      setStatusMsg(msg.slice(0, 120));
      Alert.alert('Voice fail', msg.slice(0, 300));
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = async () => {
    if (busy || !started || stepDone) return;
    if (listening) {
      await stopAndProcess();
      return;
    }
    Speech.stop();
    setStatusMsg(null);
    try {
      if (Platform.OS === 'web') {
        if (!startWebSpeech()) setStatusMsg('Chrome mein try karo');
        return;
      }
      await startNativeRecord();
    } catch (e: any) {
      Alert.alert('Mic error', String(e?.message || e));
    }
  };

  const handleSkip = () => {
    if (busy || listening) return;
    Speech.stop();
    goNext(stepIndex);
  };

  const handleApply = () => {
    if (filledCount === 0) {
      Alert.alert('Empty', lang === 'en' ? 'No answers yet' : 'अभी कुछ भरा नहीं');
      return;
    }
    speak(lang === 'en' ? 'Form filled.' : lang === 'mr' ? 'फॉर्म भरला.' : 'फॉर्म भर दिया.');
    if (formKind === 'patient') {
      onApplyPatient?.(patientData);
    } else {
      (onApplyVisit || onApply)?.(visitData);
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <LinearGradient colors={[colors.primaryDark, colors.primary]} style={styles.header}>
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.sub} numberOfLines={1}>
                  {patientName}
                </Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.langRow}>
              {(['hi', 'mr', 'en'] as VoiceLanguage[]).map((code) => (
                <TouchableOpacity
                  key={code}
                  disabled={listening || busy}
                  onPress={() => setLang(code)}
                  style={[styles.langChip, lang === code && styles.langChipOn]}
                >
                  <Text style={[styles.langText, lang === code && styles.langTextOn]}>
                    {code === 'hi' ? 'हिन्दी' : code === 'mr' ? 'मराठी' : 'English'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {started ? (
              <View style={styles.progressRow}>
                {steps.map((s, i) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => jumpToStep(i)}
                    hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                    style={[
                      styles.progressDot,
                      i < stepIndex && styles.progressDone,
                      i === stepIndex && !stepDone && styles.progressActive,
                      stepDone && i === steps.length - 1 && styles.progressDone,
                    ]}
                  />
                ))}
              </View>
            ) : null}
          </LinearGradient>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {!started ? (
              <View style={styles.intro}>
                <Ionicons name="chatbubbles" size={42} color={colors.primary} />
                <Text style={styles.introTitle}>{ui.askOneByOne}</Text>
                <Text style={styles.introText}>{flowSummary(formKind, lang)}</Text>
                <TouchableOpacity onPress={handleStart} style={styles.startBtn} activeOpacity={0.85}>
                  <LinearGradient
                    colors={[colors.primaryDark, colors.primary]}
                    style={styles.startGrad}
                  >
                    <Ionicons name="play" size={20} color="#fff" />
                    <Text style={styles.startText}>{ui.start}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.stepCard}>
                  <Text style={styles.stepCount}>
                    {stepDone ? steps.length : stepIndex + 1} / {steps.length}
                  </Text>
                  <Text style={styles.stepTitle}>
                    {stepDone
                      ? lang === 'en'
                        ? 'Review'
                        : lang === 'mr'
                          ? 'तपासणी'
                          : 'जाँच'
                      : step.title[lang]}
                  </Text>
                  <Text style={styles.stepAsk}>
                    {stepDone ? ui.finishAsk : step.ask[lang]}
                  </Text>
                  {!stepDone ? (
                    <Text style={styles.stepExample}>
                      {lang === 'en' ? 'Example: ' : 'उदा: '}
                      {step.example[lang]}
                    </Text>
                  ) : null}
                </View>

                {!stepDone ? (
                  <View style={styles.hero}>
                    <View style={styles.micWrap}>
                      {listening ? (
                        <Animated.View
                          style={[
                            styles.pulse,
                            {
                              transform: [{ scale: pulse }],
                              opacity: pulse.interpolate({
                                inputRange: [1, 1.25],
                                outputRange: [0.45, 0],
                              }),
                            },
                          ]}
                        />
                      ) : null}
                      <TouchableOpacity
                        onPress={toggleMic}
                        disabled={busy}
                        style={[
                          styles.micBtn,
                          listening && styles.micBtnHot,
                          busy && styles.micBtnBusy,
                        ]}
                      >
                        {busy ? (
                          <ActivityIndicator color="#fff" size="large" />
                        ) : (
                          <Ionicons name={listening ? 'stop' : 'mic'} size={40} color="#fff" />
                        )}
                      </TouchableOpacity>
                    </View>
                    <Text
                      style={[
                        styles.status,
                        listening && { color: '#DC2626' },
                        busy && { color: colors.primary },
                      ]}
                    >
                      {busy ? ui.working : listening ? ui.listening : ui.mic}
                    </Text>
                    <Text style={styles.hint}>{listening ? ui.stop : step.example[lang]}</Text>
                  </View>
                ) : null}

                {statusMsg ? (
                  <View style={styles.msgBox}>
                    <Text style={styles.msgText}>{statusMsg}</Text>
                  </View>
                ) : null}

                {lastHeard ? (
                  <View style={styles.heardBox}>
                    <Text style={styles.heardLabel}>
                      {lang === 'hi' ? 'सुना गया विवरण' : lang === 'mr' ? 'ऐकलेला तपशील' : 'Transcript'}
                    </Text>
                    <Text style={styles.heardText}>{lastHeard}</Text>
                  </View>
                ) : null}

                {filledCount > 0 ? (
                  <View style={styles.review}>
                    <Text style={styles.reviewTitle}>
                      {ui.review} ({filledCount})
                    </Text>
                    <View style={styles.badges}>
                      {filledItems.map((item) => (
                        <View key={item} style={styles.badge}>
                          <Text style={styles.badgeText}>{localizeExtractedItem(item, lang)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>

          {started ? (
            <View style={styles.footer}>
              {!stepDone ? (
                <>
                  <TouchableOpacity
                    onPress={handleSkip}
                    disabled={listening || busy}
                    style={styles.skipBtn}
                  >
                    <Text style={styles.skipText}>{ui.skip}</Text>
                  </TouchableOpacity>

                  {filledCount > 0 ? (
                    <TouchableOpacity
                      onPress={handleApply}
                      disabled={listening || busy}
                      style={[styles.skipBtn, { backgroundColor: '#F0FDFA', borderColor: '#0D9488' }]}
                    >
                      <Ionicons name="checkmark-circle" size={15} color="#0D9488" />
                      <Text style={[styles.skipText, { color: '#0F766E', fontWeight: '700', marginLeft: 4 }]}>
                        {ui.done}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              ) : (
                <TouchableOpacity onPress={onClose} style={styles.skipBtn}>
                  <Text style={styles.skipText}>{ui.close}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={
                  stepDone
                    ? handleApply
                    : () => {
                        if (!listening && !busy) goNext(stepIndex);
                      }
                }
                disabled={listening || busy || (stepDone && filledCount === 0)}
                style={[styles.apply, stepDone && filledCount === 0 && { opacity: 0.5 }]}
              >
                <LinearGradient
                  colors={[colors.primaryDark, colors.primary]}
                  style={styles.applyGrad}
                >
                  <Ionicons
                    name={stepDone ? 'checkmark-done' : 'arrow-forward'}
                    size={18}
                    color="#fff"
                  />
                  <Text style={styles.applyText}>
                    {stepDone ? `${ui.done} (${filledCount})` : isLast ? ui.done : ui.next}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.65)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '94%',
    overflow: 'hidden',
    ...shadow.floating,
  },
  header: { paddingHorizontal: spacing.md, paddingTop: 16, paddingBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800', color: '#fff' },
  sub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2, fontWeight: '600' },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  langChipOn: { backgroundColor: '#fff' },
  langText: { color: '#CCFBF1', fontWeight: '700', fontSize: 12 },
  langTextOn: { color: colors.primaryDark },
  progressRow: { flexDirection: 'row', gap: 6 },
  progressDot: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  progressActive: { backgroundColor: '#FDE68A' },
  progressDone: { backgroundColor: '#FFFFFF' },
  body: { padding: spacing.md, paddingBottom: 20 },
  intro: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  introTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.ink,
    textAlign: 'center',
    marginTop: 8,
  },
  introText: {
    fontSize: 13,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 8,
  },
  startBtn: {
    marginTop: 16,
    width: '100%',
    height: 52,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  startGrad: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  stepCard: {
    backgroundColor: '#F0FDFA',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#99F6E4',
    padding: 14,
    marginBottom: 14,
  },
  stepCount: { fontSize: 11, fontWeight: '700', color: colors.primary, marginBottom: 4 },
  stepTitle: { fontSize: 20, fontWeight: '800', color: colors.ink, marginBottom: 6 },
  stepAsk: { fontSize: 15, color: colors.ink, lineHeight: 22, fontWeight: '600' },
  stepExample: { fontSize: 12, color: colors.inkSoft, marginTop: 8 },
  hero: { alignItems: 'center', marginBottom: 12 },
  micWrap: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pulse: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#DC2626',
  },
  micBtn: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.floating,
  },
  micBtnHot: { backgroundColor: '#DC2626' },
  micBtnBusy: { backgroundColor: colors.primaryDark },
  status: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 4,
    textAlign: 'center',
  },
  hint: { fontSize: 12, color: colors.inkSoft, textAlign: 'center' },
  msgBox: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 10,
  },
  msgText: { color: '#065F46', fontWeight: '700', fontSize: 13 },
  heardBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 10,
  },
  heardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.inkSoft,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heardText: { fontSize: 14, color: colors.ink, lineHeight: 20 },
  review: { marginTop: 4 },
  reviewTitle: { fontSize: 13, fontWeight: '800', color: colors.ink, marginBottom: 8 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: { color: '#15803D', fontWeight: '800', fontSize: 12 },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  skipBtn: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  skipText: { fontWeight: '700', color: colors.inkSoft },
  apply: { flex: 2, height: 48, borderRadius: radius.md, overflow: 'hidden' },
  applyGrad: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  applyText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
