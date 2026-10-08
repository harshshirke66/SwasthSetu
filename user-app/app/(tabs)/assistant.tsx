import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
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
import { UserVoiceModal } from '../../components/UserVoiceModal';
import { colors, radius, shadow, spacing } from '../../constants/theme';
import { sendChatMessage } from '../../lib/api';
import { Language, useLanguage } from '../../lib/i18n';

type Message = {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  isRealAi?: boolean;
};

type Suggestion = {
  text: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const SUGGESTIONS_MAP: Record<Language, Suggestion[]> = {
  en: [
    { text: 'When is the next infant vaccine due?', icon: 'bandage-outline' },
    { text: 'What diet boosts hemoglobin in pregnancy?', icon: 'nutrition-outline' },
    { text: 'How to prepare for an ASHA home visit?', icon: 'calendar-outline' },
    { text: 'Baby has mild fever after injection, what to do?', icon: 'thermometer-outline' },
  ],
  hi: [
    { text: 'शिशु का अगला टीका कब लगवाना है?', icon: 'bandage-outline' },
    { text: 'गर्भावस्था में हीमोग्लोबिन कैसे बढ़ाएं?', icon: 'nutrition-outline' },
    { text: 'आशा कार्यकर्ता की भेंट के लिए क्या तैयारी करें?', icon: 'calendar-outline' },
    { text: 'टीके के बाद बच्चे को हल्का बुखार है, क्या करें?', icon: 'thermometer-outline' },
  ],
  mr: [
    { text: 'बाळाची पुढची लस कधी द्यावी?', icon: 'bandage-outline' },
    { text: 'गरोदरपणात हिमोग्लोबिन वाढवण्यासाठी काय खावे?', icon: 'nutrition-outline' },
    { text: 'आशा सेविकेच्या भेटीची पूर्वतयारी कशी करावी?', icon: 'calendar-outline' },
    { text: 'लस दिल्यानंतर बाळाला ताप आला, काय करावे?', icon: 'thermometer-outline' },
  ],
};

export default function AssistantScreen() {
  const insets = useSafeAreaInsets();
  const { language, setLanguage, t } = useLanguage();
  const suggestions = SUGGESTIONS_MAP[language] || SUGGESTIONS_MAP.en;

  const getGreeting = (lang: Language) => {
    if (lang === 'mr') {
      return 'नमस्कार! मी आपला स्वास्थ्यसेतू आरोग्य सहाय्यक आहे. राष्ट्रीय लसीकरण, मातृ पोषण आणि आशा सेविकेच्या भेटीविषयी प्रश्न विचारू शकता.';
    }
    if (lang === 'hi') {
      return 'नमस्ते! मैं आपका स्वास्थ्यसेतु स्वास्थ्य सहायक हूँ। आप मुझसे टीकाकरण सारणी, मातृ पोषण और आशा कार्यकर्ता की भेंट से जुड़े प्रश्न पूछ सकते हैं।';
    }
    return 'Namaste! I am your SwasthyaSetu Health Assistant. Ask me questions regarding immunization schedules, maternal diet, and ASHA home visits.';
  };

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome-1',
      sender: 'bot',
      text: getGreeting(language),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isRealAi: true,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [typing, setTyping] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Dynamically update initial greeting message when language changes
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length <= 1 && prev[0]?.id.startsWith('welcome')) {
        return [
          {
            id: 'welcome-1',
            sender: 'bot',
            text: getGreeting(language),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isRealAi: true,
          },
        ];
      }
      return prev;
    });
  }, [language]);

  // Monitor keyboard visibility for optimal chat height and smooth UX
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setIsKeyboardVisible(true);
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 80);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setIsKeyboardVisible(false);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Stop audio speech when screen unmounts
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const handleToggleSpeak = async (msgId: string, text: string) => {
    if (speakingMsgId === msgId) {
      await Speech.stop();
      setSpeakingMsgId(null);
      return;
    }

    await Speech.stop();
    setSpeakingMsgId(msgId);

    // Intelligently detect message script to select proper TTS accent
    const isMarathi = /[ळ]|(आहे|नाही|कधी|द्यावी|करावे|होईल|द्यावे|पाहा)/.test(text);
    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    const speechLang = isMarathi
      ? 'mr-IN'
      : hasDevanagari
      ? 'hi-IN'
      : language === 'mr'
      ? 'mr-IN'
      : language === 'hi'
      ? 'hi-IN'
      : 'en-IN';

    Speech.speak(cleanText(text), {
      language: speechLang,
      pitch: 1.0,
      rate: 0.92,
      onDone: () => setSpeakingMsgId(null),
      onStopped: () => setSpeakingMsgId(null),
      onError: () => setSpeakingMsgId(null),
    });
  };

  const handleVoiceQuery = (query: string, voiceLang: Language) => {
    // Preserve global app language intact - user chooses app language from homescreen
    // Pass voiceLang directly so the AI replies and speaks in that specific language
    handleSend(query, true, voiceLang);
  };

  const handleSend = async (
    textToSend?: string,
    speakBotResponse: boolean = false,
    preferredLang?: Language
  ) => {
    const content = (textToSend || inputText).trim();
    if (!content) return;

    // Detect if content is in Devanagari script or use preferredLang / homescreen language
    const isMarathi = /[ळ]|(आहे|नाही|कधी|द्यावी|करावे|होईल|द्यावे|पाहा)/.test(content);
    const hasDevanagari = /[\u0900-\u097F]/.test(content);
    const queryLang: Language = preferredLang || (isMarathi ? 'mr' : hasDevanagari ? 'hi' : language);

    // Stop previous audio playback on new interaction
    Speech.stop();
    setSpeakingMsgId(null);

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setTyping(true);

    // Prepare history for LLM
    const history = messages.map((m) => ({
      role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
      content: m.text,
    }));

    try {
      const response = await sendChatMessage(content, history, queryLang);

      const botMsg: Message = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isRealAi: response.isRealAi,
      };

      setMessages((prev) => [...prev, botMsg]);

      // If requested via voice query, automatically speak the AI answer in the matching language
      if (speakBotResponse) {
        setSpeakingMsgId(botMsg.id);
        const ttsLang = queryLang === 'mr' ? 'mr-IN' : queryLang === 'hi' ? 'hi-IN' : 'en-IN';
        Speech.speak(cleanText(botMsg.text), {
          language: ttsLang,
          pitch: 1.0,
          rate: 0.92,
          onDone: () => setSpeakingMsgId(null),
          onStopped: () => setSpeakingMsgId(null),
          onError: () => setSpeakingMsgId(null),
        });
      }
    } catch {
      const botErrorMsg: Message = {
        id: `bot-err-${Date.now()}`,
        sender: 'bot',
        text:
          queryLang === 'mr'
            ? 'माफ करा, संपर्क साधताना अडचण आली. आपत्कालीन मदतीसाठी कृपया १०८ डायल करा.'
            : queryLang === 'hi'
            ? 'क्षमा करें, संपर्क में समस्या आई। आपातकालीन सहायता के लिए कृपया 108 डायल करें।'
            : 'Sorry, I had trouble connecting. For urgent care, please call 108.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botErrorMsg]);
    } finally {
      setTyping(false);
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }
  };

  const handleConfirmReset = () => {
    Speech.stop();
    setSpeakingMsgId(null);
    setShowResetModal(false);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'bot',
        text: getGreeting(language),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isRealAi: true,
      },
    ]);
  };

  const cleanText = (txt: string) => {
    if (!txt) return '';
    return txt
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/\*/g, '')
      .replace(/#{1,6}\s?/g, '')
      .replace(/^\|.*\|$/gm, '')
      .replace(/\|\s*[-:]+\s*\|/g, '')
      .replace(/\|/g, ' ')
      .trim();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
      style={styles.container}
    >
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Top Navigation Header */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top + 8, Platform.OS === 'ios' ? 52 : 44) }]}>
        {/* Medical Cross Avatar with Live Online Dot */}
        <View style={styles.avatarContainer}>
          <View style={styles.headerIconCircle}>
            <Ionicons name="medical" size={20} color="#FFFFFF" />
          </View>
          <View style={styles.onlineBadge} />
        </View>

        {/* Title & Verified Healthcare Badge */}
        <View style={styles.headerTextGroup}>
          <View style={styles.titleRow}>
            <Text style={styles.headerTitle}>{t.assistantTitle}</Text>
            <View style={styles.verifiedBadge}>
              <Ionicons name="shield-checkmark" size={10} color={colors.primary} />
              <Text style={styles.verifiedBadgeText}>{t.verifiedGuide}</Text>
            </View>
          </View>
          <Text style={styles.headerSub} numberOfLines={1}>
            {t.assistantSubtitle}
          </Text>
        </View>

        {/* Actions: Voice AI & Reset Chat */}
        <View style={styles.headerActionsGroup}>
          <TouchableOpacity
            style={styles.headerVoicePill}
            onPress={() => setShowVoiceModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="mic" size={14} color={colors.primary} />
            <Text style={styles.headerVoicePillText}>
              {language === 'mr' ? 'बोलून विचारा' : language === 'hi' ? 'बोलकर पूछें' : 'Voice AI'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerActionBtn}
            onPress={() => setShowResetModal(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh-outline" size={19} color={colors.inkSoft} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Emergency 108 Action Ribbon */}
      <View style={styles.emergencyBanner}>
        <View style={styles.emergencyLeft}>
          <Ionicons name="alert-circle" size={16} color="#DC2626" />
          <Text style={styles.emergencyText} numberOfLines={1}>
            {t.emergencyNotice}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.emergencyCallBtn}
          onPress={() => Linking.openURL('tel:108')}
          activeOpacity={0.8}
        >
          <Ionicons name="call" size={11} color="#FFFFFF" />
          <Text style={styles.emergencyCallText}>{t.emergencyCall}</Text>
        </TouchableOpacity>
      </View>

      {/* Chat Messages */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.messagesList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {/* Date Divider */}
        <View style={styles.dateDivider}>
          <Text style={styles.dateDividerText}>TODAY</Text>
        </View>

        {messages.map((m) =>
          m.sender === 'user' ? (
            /* User Message Bubble */
            <View key={m.id} style={styles.userMsgContainer}>
              <View style={styles.userBubble}>
                <Text style={styles.userText}>{cleanText(m.text)}</Text>
                <View style={styles.userMetaRow}>
                  <Text style={styles.userTime}>{m.timestamp}</Text>
                  <Ionicons name="checkmark-done" size={13} color="rgba(255, 255, 255, 0.75)" />
                </View>
              </View>
            </View>
          ) : (
            /* Bot Message with Avatar */
            <View key={m.id} style={styles.botMsgContainer}>
              <View style={styles.botAvatar}>
                <Ionicons name="medical" size={12} color={colors.primary} />
              </View>
              <View style={styles.botBubble}>
                <View style={styles.botMetaRow}>
                  <Ionicons name="shield-checkmark" size={11} color={colors.primary} />
                  <Text style={styles.botSenderName}>SwasthyaSetu Guide</Text>
                </View>
                <Text style={styles.botText}>{cleanText(m.text)}</Text>
                <View style={styles.botFooterRow}>
                  <View style={styles.botTimeGroup}>
                    <Ionicons name="time-outline" size={10} color={colors.inkFaint} />
                    <Text style={styles.botTime}>{m.timestamp}</Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.speakBtn,
                      speakingMsgId === m.id && styles.speakBtnActive,
                    ]}
                    onPress={() => handleToggleSpeak(m.id, cleanText(m.text))}
                    activeOpacity={0.7}
                  >
                    <Ionicons
                      name={speakingMsgId === m.id ? 'stop-circle' : 'volume-medium'}
                      size={13}
                      color={speakingMsgId === m.id ? '#DC2626' : colors.primary}
                    />
                    <Text
                      style={[
                        styles.speakBtnText,
                        speakingMsgId === m.id && styles.speakBtnTextActive,
                      ]}
                    >
                      {speakingMsgId === m.id
                        ? (language === 'mr' ? 'थांबवा' : language === 'hi' ? 'रोकें' : 'Stop')
                        : (language === 'mr' ? 'ऐका' : language === 'hi' ? 'सुनें' : 'Listen')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )
        )}

        {/* Typing Indicator */}
        {typing && (
          <View style={styles.botMsgContainer}>
            <View style={styles.botAvatar}>
              <Ionicons name="medical" size={12} color={colors.primary} />
            </View>
            <View style={[styles.botBubble, styles.typingBubble]}>
              <Ionicons name="pulse" size={16} color={colors.primary} />
              <Text style={styles.typingText}>
                {language === 'mr'
                  ? 'आरोग्य माहिती तपासत आहे...'
                  : language === 'hi'
                  ? 'स्वास्थ्य जानकारी तैयार की जा रही है...'
                  : 'Consulting health guidelines...'}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* ML Clinical Triage Quick Shortcuts (hidden when typing) */}
      {!isKeyboardVisible && (
        <View style={styles.mlToolsStrip}>
          <TouchableOpacity
            style={styles.mlToolPill}
            activeOpacity={0.8}
            onPress={() => router.push('/ai-triage' as any)}
          >
            <Ionicons name="heart-circle" size={16} color="#0F766E" />
            <Text style={styles.mlToolText}>Maternal Risk AI</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mlToolPill}
            activeOpacity={0.8}
            onPress={() => router.push('/ai-triage' as any)}
          >
            <Ionicons name="fitness" size={16} color="#0F766E" />
            <Text style={styles.mlToolText}>41-Disease Checker</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Suggested Quick Prompts (hidden when typing) */}
      {!isKeyboardVisible && (
        <View style={styles.suggestionsWrapper}>
          <View style={styles.suggestionsHeader}>
            <Ionicons name="bulb-outline" size={12} color={colors.primary} />
            <Text style={styles.suggestionsTitle}>{t.suggestedTopics}</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionChips}
          >
            {suggestions.map((s, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.suggestionChip}
                onPress={() => handleSend(s.text)}
                activeOpacity={0.7}
              >
                <Ionicons name={s.icon} size={13} color={colors.primary} />
                <Text style={styles.suggestionChipText}>{s.text}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Input Box */}
      <View
        style={[
          styles.inputContainer,
          isKeyboardVisible && Platform.OS === 'android' && { paddingBottom: 10 },
        ]}
      >
        <TouchableOpacity
          style={styles.voiceTriggerBtn}
          onPress={() => setShowVoiceModal(true)}
          activeOpacity={0.8}
          accessibilityLabel="Voice Assistant"
        >
          <Ionicons name="mic" size={20} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.inputFieldBox}>
          <Ionicons
            name="chatbox-ellipses-outline"
            size={18}
            color={colors.inkFaint}
            style={styles.inputIcon}
          />
          <TextInput
            style={styles.textInput}
            multiline={true}
            blurOnSubmit={false}
            placeholder={
              language === 'mr'
                ? 'प्रश्न विचारा किंवा माइक दाबा...'
                : language === 'hi'
                ? 'प्रश्न पूछें या माइक दबाएं...'
                : t.askAnything
            }
            placeholderTextColor={colors.inkFaint}
            value={inputText}
            onChangeText={setInputText}
          />
        </View>
        <TouchableOpacity
          style={[
            styles.sendButton,
            inputText.trim() ? styles.sendButtonActive : styles.sendButtonDisabled,
          ]}
          onPress={() => handleSend()}
          disabled={!inputText.trim()}
          activeOpacity={0.8}
        >
          <Ionicons
            name="send"
            size={16}
            color={inputText.trim() ? '#FFFFFF' : colors.inkFaint}
            style={{ marginLeft: 2 }}
          />
        </TouchableOpacity>
      </View>

      {/* Voice Assistant Modal */}
      <UserVoiceModal
        visible={showVoiceModal}
        onClose={() => setShowVoiceModal(false)}
        onSendVoiceQuery={handleVoiceQuery}
        initialLanguage={language}
      />

      {/* Custom Designed Reset Conversation Modal */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {/* Top Emblem Ring */}
            <View style={styles.modalIconRing}>
              <View style={styles.modalIconInner}>
                <Ionicons name="refresh" size={24} color={colors.primary} />
              </View>
            </View>

            {/* Badge */}
            <View style={styles.modalBadge}>
              <Text style={styles.modalBadgeText}>
                {language === 'mr' ? 'नवीन संवाद' : language === 'hi' ? 'नई बातचीत' : 'New Session'}
              </Text>
            </View>

            {/* Title */}
            <Text style={styles.modalTitle}>
              {language === 'mr'
                ? 'संभाषण रीसेट करायचे का?'
                : language === 'hi'
                ? 'क्या आप चैट रीसेट करना चाहते हैं?'
                : 'Reset Conversation?'}
            </Text>

            {/* Subtitle */}
            <Text style={styles.modalSubtitle}>
              {language === 'mr'
                ? 'सध्याचा चॅट इतिहास हटवून आपल्या स्वास्थ्यसेतू सहाय्यकासोबत नवीन संवाद सुरू केला जाईल.'
                : language === 'hi'
                ? 'वर्तमान बातचीत का इतिहास साफ़ करके आपके स्वास्थ्यसेतु सहायक के साथ नई शुरुआत होगी।'
                : 'This will clear your current chat history and start a fresh session with your health guide.'}
            </Text>

            {/* Action Buttons */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setShowResetModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelBtnText}>
                  {language === 'mr' ? 'रद्द करा' : language === 'hi' ? 'रहने दें' : 'Cancel'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmReset}
                activeOpacity={0.8}
              >
                <Ionicons name="refresh" size={15} color="#FFFFFF" />
                <Text style={styles.modalConfirmBtnText}>
                  {language === 'mr' ? 'रीसेट करा' : language === 'hi' ? 'रीसेट करें' : 'Reset Chat'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
    ...shadow.card,
  },
  avatarContainer: {
    position: 'relative',
  },
  headerIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  onlineBadge: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headerTextGroup: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  headerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: colors.ink,
    letterSpacing: -0.2,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    gap: 3,
  },
  verifiedBadgeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  headerSub: {
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emergencyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#FEE2E2',
    gap: 8,
  },
  emergencyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emergencyText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: '#991B1B',
  },
  emergencyCallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 12,
    gap: 4,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  emergencyCallText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  messagesList: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    gap: 12,
    paddingBottom: 20,
  },
  dateDivider: {
    alignSelf: 'center',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginVertical: 4,
  },
  dateDividerText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: colors.inkSoft,
    letterSpacing: 0.5,
  },
  userMsgContainer: {
    alignSelf: 'flex-end',
    maxWidth: '82%',
  },
  userBubble: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderBottomRightRadius: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 2,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    lineHeight: 20,
    fontWeight: '500',
  },
  userMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  userTime: {
    fontSize: 9.5,
    color: 'rgba(255, 255, 255, 0.75)',
  },
  botMsgContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    maxWidth: '88%',
    alignSelf: 'flex-start',
  },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  botBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow.card,
  },
  botMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  botSenderName: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.2,
  },
  botText: {
    fontSize: 13.5,
    lineHeight: 21,
    color: '#1E293B',
    fontWeight: '400',
  },
  headerActionsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerVoicePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: radius.pill,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  headerVoicePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  botFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 0.5,
    borderTopColor: '#F1F5F9',
  },
  botTimeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  speakBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCFBF1',
    borderRadius: radius.pill,
    paddingVertical: 3,
    paddingHorizontal: 8,
  },
  speakBtnActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  speakBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.primary,
  },
  speakBtnTextActive: {
    color: '#DC2626',
  },
  botTime: {
    fontSize: 9.5,
    color: colors.inkFaint,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  typingText: {
    fontSize: 12.5,
    color: colors.primary,
    fontWeight: '500',
  },
  suggestionsWrapper: {
    backgroundColor: '#FFFFFF',
    paddingTop: 8,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    marginBottom: 6,
  },
  suggestionsTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  suggestionChips: {
    paddingHorizontal: spacing.md,
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    gap: 6,
  },
  suggestionChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: colors.ink,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  voiceTriggerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  inputFieldBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F8FAFC',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    minHeight: 44,
    maxHeight: 120,
    gap: 8,
  },
  inputIcon: {
    alignSelf: 'flex-end',
    marginBottom: Platform.OS === 'ios' ? 12 : 11,
  },
  textInput: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
    minHeight: 36,
    maxHeight: 110,
    paddingTop: Platform.OS === 'ios' ? 8 : 7,
    paddingBottom: Platform.OS === 'ios' ? 8 : 7,
    textAlignVertical: 'center',
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  sendButtonDisabled: {
    backgroundColor: '#F1F5F9',
  },

  /* Custom Reset Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
  },
  modalIconRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#F0FDFA',
    borderWidth: 2,
    borderColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalIconInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
    marginBottom: 8,
  },
  modalBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.inkSoft,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.ink,
    marginBottom: 6,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.inkSoft,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.inkSoft,
  },
  modalConfirmBtn: {
    flex: 1.2,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  modalConfirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  mlToolsStrip: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: '#FFFFFF',
  },
  mlToolPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  mlToolText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F766E',
  },
});
