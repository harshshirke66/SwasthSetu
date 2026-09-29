import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import React, { useEffect, useRef, useState } from 'react';
import {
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
import { Language } from '../lib/i18n';

interface UserVoiceModalProps {
  visible: boolean;
  onClose: () => void;
  onSendVoiceQuery: (query: string, language: Language) => void;
  initialLanguage?: Language;
}

const VOICE_PRESETS: Record<
  Language,
  { label: string; query: string; icon: keyof typeof Ionicons.glyphMap }[]
> = {
  hi: [
    { label: 'शिशु टीकाकरण सारणी', query: 'शिशु का अगला टीका कब लगवाना है?', icon: 'bandage-outline' },
    { label: 'गर्भावस्था पोषण व आहार', query: 'गर्भावस्था में हीमोग्लोबिन कैसे बढ़ाएं?', icon: 'nutrition-outline' },
    { label: 'टीके के बाद हल्का बुखार', query: 'टीके के बाद बच्चे को हल्का बुखार है, क्या करें?', icon: 'thermometer-outline' },
    { label: 'आशा कार्यकर्ता संपर्क', query: 'आशा कार्यकर्ता से कैसे संपर्क करें?', icon: 'people-outline' },
    { label: '108 आपातकालीन सेवा', query: '108 एम्बुलेंस कब बुलानी चाहिए?', icon: 'alert-circle-outline' },
    { label: 'स्तनपान और शिशु वजन', query: 'नवजात शिशु के वजन में कमी के लक्षण और उपाय?', icon: 'heart-outline' },
  ],
  mr: [
    { label: 'बाल लसीकरण वेळापत्रक', query: 'बाळाची पुढची लस कधी द्यावी?', icon: 'bandage-outline' },
    { label: 'गरोदरपणातील पोषक आहार', query: 'गरोदरपणात हिमोग्लोबिन वाढवण्यासाठी काय खावे?', icon: 'nutrition-outline' },
    { label: 'लसीनंतर बाळाला ताप', query: 'लस दिल्यानंतर बाळाला ताप आला, काय करावे?', icon: 'thermometer-outline' },
    { label: 'आशा सेविका भेट', query: 'आशा सेविकेची भेट कशी निश्चित करावी?', icon: 'people-outline' },
    { label: '१०८ रुग्णवाहिका मदत', query: '१०८ रुग्णवाहिका कधी बोलवावी?', icon: 'alert-circle-outline' },
    { label: 'बाळाचे वजन आणि आहार', query: 'बाळाचे वजन कमी असल्यास काय करावे?', icon: 'heart-outline' },
  ],
  en: [
    { label: 'Infant Vaccine Schedule', query: 'When is the next infant vaccine due?', icon: 'bandage-outline' },
    { label: 'Maternal Nutrition Diet', query: 'What diet boosts hemoglobin in pregnancy?', icon: 'nutrition-outline' },
    { label: 'Post-Vaccine Fever Care', query: 'Baby has mild fever after injection, what to do?', icon: 'thermometer-outline' },
    { label: 'ASHA Worker Visit', query: 'How to prepare for an ASHA home visit?', icon: 'people-outline' },
    { label: '108 Emergency Ambulance', query: 'When should I dial 108 emergency ambulance?', icon: 'alert-circle-outline' },
    { label: 'Infant Weight & Feeding', query: 'What are normal infant growth and feeding signs?', icon: 'heart-outline' },
  ],
};

const LANG_CONFIG: Record<
  Language,
  { name: string; flag: string; code: string; listeningText: string; idleText: string; sendBtnText: string }
> = {
  hi: {
    name: 'हिन्दी',
    flag: '🇮🇳',
    code: 'hi-IN',
    listeningText: 'सुन रहे हैं... अपना प्रश्न बोलिए',
    idleText: 'माइक दबाकर बोलें या नीचे से प्रश्न चुनें',
    sendBtnText: 'प्रश्न पूछें',
  },
  mr: {
    name: 'मराठी',
    flag: '🚩',
    code: 'mr-IN',
    listeningText: 'ऐकत आहे... आपला प्रश्न बोला',
    idleText: 'माइक दाबा आणि बोला किंवा खालील पर्याय निवडा',
    sendBtnText: 'प्रश्न विचारा',
  },
  en: {
    name: 'English',
    flag: '🇬🇧',
    code: 'en-IN',
    listeningText: 'Listening... speak your question now',
    idleText: 'Tap microphone and speak, or pick a topic below',
    sendBtnText: 'Ask Question',
  },
};

export const UserVoiceModal: React.FC<UserVoiceModalProps> = ({
  visible,
  onClose,
  onSendVoiceQuery,
  initialLanguage = 'hi',
}) => {
  const [selectedLang, setSelectedLang] = useState<Language>(initialLanguage);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  // Animation for recording pulse
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setSelectedLang(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    if (isListening) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.25,
            duration: 650,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 650,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isListening, pulseAnim]);

  // Cleanup speech & recognition when modal hides
  useEffect(() => {
    if (!visible) {
      stopListening();
      Speech.stop();
      setTranscript('');
      setRecognitionError(null);
    }
  }, [visible]);

  const currentLangConfig = LANG_CONFIG[selectedLang] || LANG_CONFIG.hi;

  const startListening = () => {
    setRecognitionError(null);
    Speech.stop();

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = false;
          recognition.interimResults = true;
          recognition.lang = currentLangConfig.code;

          recognition.onstart = () => {
            setIsListening(true);
          };

          recognition.onresult = (event: any) => {
            let current = '';
            for (let i = 0; i < event.results.length; i++) {
              current += event.results[i][0].transcript;
            }
            if (current.trim()) {
              setTranscript(current.trim());
            }
          };

          recognition.onerror = (event: any) => {
            console.warn('Speech recognition error:', event.error);
            if (event.error !== 'no-speech') {
              setRecognitionError(
                selectedLang === 'mr'
                  ? 'मायक्रोफोन परवानगी तपासा किंवा खालील प्रश्नांमधून निवडा.'
                  : selectedLang === 'hi'
                  ? 'माइक अनुमति जांचें या नीचे दिए गए प्रश्नों में से चुनें।'
                  : 'Check microphone permissions or select a sample question below.'
              );
            }
            setIsListening(false);
          };

          recognition.onend = () => {
            setIsListening(false);
          };

          recognitionRef.current = recognition;
          recognition.start();
          return;
        } catch (e) {
          console.warn('Web speech recognition start error:', e);
        }
      }
    }

    // Fallback or native placeholder state
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
    }, 4000);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // no-op
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSelectPreset = (query: string) => {
    setTranscript(query);
    setRecognitionError(null);
    // Give gentle audio feedback of selected topic
    Speech.stop();
    Speech.speak(query, {
      language: currentLangConfig.code,
      rate: 0.95,
    });
  };

  const handleSend = () => {
    if (!transcript.trim()) return;
    Speech.stop();
    stopListening();
    onSendVoiceQuery(transcript.trim(), selectedLang);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Grab Handle */}
          <View style={styles.grabHandle} />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleGroup}>
              <View style={styles.headerIconCircle}>
                <Ionicons name="mic" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.title}>
                  {selectedLang === 'mr'
                    ? 'आरोग्य व्हॉइस सहाय्यक'
                    : selectedLang === 'hi'
                    ? 'स्वास्थ्य वॉइस असिस्टेंट'
                    : 'Voice Health Assistant'}
                </Text>
                <Text style={styles.subtitle}>
                  {selectedLang === 'mr'
                    ? 'बोलून प्रश्न विचारा (टायपिंगची गरज नाही)'
                    : selectedLang === 'hi'
                    ? 'बोलकर प्रश्न पूछें (टाइप करने की आवश्यकता नहीं)'
                    : 'Speak your question (no typing required)'}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Ionicons name="close" size={20} color={colors.inkSoft} />
            </TouchableOpacity>
          </View>

          {/* Language Selector Chips */}
          <View style={styles.langSelectorRow}>
            {(['hi', 'mr', 'en'] as Language[]).map((lang) => {
              const cfg = LANG_CONFIG[lang];
              const isSelected = selectedLang === lang;
              return (
                <TouchableOpacity
                  key={lang}
                  style={[styles.langChip, isSelected && styles.langChipActive]}
                  onPress={() => {
                    setSelectedLang(lang);
                    Speech.stop();
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.langFlag}>{cfg.flag}</Text>
                  <Text style={[styles.langName, isSelected && styles.langNameActive]}>
                    {cfg.name}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" style={{ marginLeft: 4 }} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Microphone Central Interaction */}
          <View style={styles.micSection}>
            <Animated.View
              style={[
                styles.pulseRing,
                isListening && {
                  transform: [{ scale: pulseAnim }],
                  backgroundColor: 'rgba(239, 68, 68, 0.18)',
                },
              ]}
            >
              <TouchableOpacity
                style={[styles.micButton, isListening && styles.micButtonListening]}
                onPress={handleToggleMic}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={isListening ? 'radio' : 'mic'}
                  size={36}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </Animated.View>

            <Text style={[styles.micStatusText, isListening && styles.micStatusListening]}>
              {isListening ? currentLangConfig.listeningText : currentLangConfig.idleText}
            </Text>
          </View>

          {/* Real-time Transcription Box */}
          <View style={styles.transcriptBox}>
            <View style={styles.transcriptHeader}>
              <View style={styles.transcriptIndicator}>
                <Ionicons
                  name={transcript ? 'chatbubble-ellipses' : 'mic-outline'}
                  size={14}
                  color={transcript ? colors.primary : colors.inkFaint}
                />
                <Text style={styles.transcriptLabel}>
                  {selectedLang === 'mr'
                    ? 'आपला बोललेला प्रश्न:'
                    : selectedLang === 'hi'
                    ? 'आपका बोला गया प्रश्न:'
                    : 'Transcribed Question:'}
                </Text>
              </View>
              {transcript ? (
                <TouchableOpacity
                  onPress={() => setTranscript('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.clearBtnText}>
                    {selectedLang === 'mr' ? 'साफ करा' : selectedLang === 'hi' ? 'हटाएं' : 'Clear'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <Text
              style={[
                styles.transcriptContent,
                !transcript && styles.transcriptPlaceholder,
              ]}
            >
              {transcript ||
                (selectedLang === 'mr'
                  ? 'येथे आपण बोललेले शब्द दिसतील...'
                  : selectedLang === 'hi'
                  ? 'यहाँ आपके बोले गए शब्द दिखाई देंगे...'
                  : 'Your spoken words will appear here...')}
            </Text>
          </View>

          {recognitionError && (
            <View style={styles.errorBanner}>
              <Ionicons name="information-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{recognitionError}</Text>
            </View>
          )}

          {/* Quick 1-Tap Spoken Voice Presets */}
          <View style={styles.presetsSection}>
            <View style={styles.presetsHeader}>
              <Ionicons name="sparkles" size={13} color={colors.primary} />
              <Text style={styles.presetsTitle}>
                {selectedLang === 'mr'
                  ? 'महत्त्वाचे आरोग्य प्रश्न (एका स्पर्शात विचारा):'
                  : selectedLang === 'hi'
                  ? 'सामान्य स्वास्थ्य प्रश्न (1-टैप में पूछें):'
                  : 'Common Health Topics (1-Tap Speak):'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetsScroll}
            >
              {VOICE_PRESETS[selectedLang].map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.presetChip,
                    transcript === item.query && styles.presetChipSelected,
                  ]}
                  onPress={() => handleSelectPreset(item.query)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={item.icon}
                    size={14}
                    color={transcript === item.query ? colors.primary : colors.inkSoft}
                  />
                  <Text
                    style={[
                      styles.presetChipText,
                      transcript === item.query && styles.presetChipTextSelected,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Bottom Action Footer */}
          <View style={styles.footerRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>
                {selectedLang === 'mr' ? 'बंद करा' : selectedLang === 'hi' ? 'रद्द करें' : 'Close'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.sendBtn,
                !transcript.trim() && styles.sendBtnDisabled,
              ]}
              onPress={handleSend}
              disabled={!transcript.trim()}
              activeOpacity={0.8}
            >
              <Ionicons
                name="send"
                size={16}
                color={transcript.trim() ? '#FFFFFF' : colors.inkFaint}
              />
              <Text
                style={[
                  styles.sendBtnText,
                  !transcript.trim() && styles.sendBtnTextDisabled,
                ]}
              >
                {currentLangConfig.sendBtnText}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxHeight: '90%',
    ...shadow.floating,
  },
  grabHandle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.ink,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.inkSoft,
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  langSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  langChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 10,
    gap: 4,
  },
  langChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  langFlag: {
    fontSize: 13,
  },
  langName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  langNameActive: {
    color: '#FFFFFF',
  },
  micSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  pulseRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 118, 110, 0.08)',
  },
  micButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  micButtonListening: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
  },
  micStatusText: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
    color: colors.inkSoft,
    textAlign: 'center',
  },
  micStatusListening: {
    color: '#DC2626',
    fontWeight: '700',
  },
  transcriptBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginTop: 10,
    minHeight: 76,
  },
  transcriptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  transcriptIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  transcriptLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  transcriptContent: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    lineHeight: 20,
  },
  transcriptPlaceholder: {
    color: colors.inkFaint,
    fontWeight: '400',
    fontStyle: 'italic',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: radius.sm,
    padding: 8,
    marginTop: 8,
    gap: 6,
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    flex: 1,
    fontWeight: '500',
  },
  presetsSection: {
    marginTop: 14,
  },
  presetsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },
  presetsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  presetsScroll: {
    gap: 8,
    paddingRight: 10,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: radius.pill,
    paddingVertical: 7,
    paddingHorizontal: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  presetChipSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.ink,
  },
  presetChipTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 18,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.inkSoft,
  },
  sendBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingVertical: 12,
    gap: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  sendBtnDisabled: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  sendBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sendBtnTextDisabled: {
    color: colors.inkFaint,
  },
});
