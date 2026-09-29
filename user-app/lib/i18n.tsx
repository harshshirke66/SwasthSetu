import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'en' | 'hi' | 'mr';

export type Translations = {
  // Navigation
  tabHome: string;
  tabVisits: string;
  tabFamily: string;
  tabVaccines: string;
  tabAssistant: string;

  // Header & Profile
  namaste: string;
  publicHealthDept: string;
  signOut: string;
  languageSelect: string;
  activeLanguage: string;

  // Home Screen
  bookDoorstepVisit: string;
  bookVisitSub: string;
  familyRoster: string;
  familyRosterSub: string;
  vaccineTracker: string;
  vaccineTrackerSub: string;
  aiAssistant: string;
  aiAssistantSub: string;
  activeVisitAlert: string;
  noActiveVisits: string;
  emergencyHelpline: string;
  emergencyDesc: string;
  viewAllVisits: string;
  addMember: string;

  // Appointments / Visits
  visitsTitle: string;
  visitsSubtitle: string;
  activeTab: string;
  allTab: string;
  completedTab: string;
  cancelRequest: string;
  cancelConfirmTitle: string;
  cancelConfirmMsg: string;
  confirmYes: string;
  confirmNo: string;
  workerCardTitle: string;
  verifiedWorker: string;
  callWorker: string;
  noVisitsFound: string;
  requestCancelled: string;

  // Assistant
  assistantTitle: string;
  assistantSubtitle: string;
  askAnything: string;
  send: string;
  emergencyNotice: string;
  realAiBadge: string;
  verifiedGuide: string;
  emergencyCall: string;
  suggestedTopics: string;
  clearChat: string;
};

const translations: Record<Language, Translations> = {
  en: {
    tabHome: 'Home',
    tabVisits: 'Visits',
    tabFamily: 'Family',
    tabVaccines: 'Vaccines',
    tabAssistant: 'AI Assistant',

    namaste: 'Namaste',
    publicHealthDept: 'District Public Health Service',
    signOut: 'Sign Out',
    languageSelect: 'Change Language',
    activeLanguage: 'English',

    bookDoorstepVisit: 'Book Doorstep Visit',
    bookVisitSub: 'Schedule ASHA health worker home visit',
    familyRoster: 'Family Health Roster',
    familyRosterSub: 'Track immunization & health profiles',
    vaccineTracker: 'Immunization Tracker',
    vaccineTrackerSub: 'Govt & optional vaccines schedule',
    aiAssistant: 'AI Health Assistant',
    aiAssistantSub: 'Ask health & maternal care questions',
    activeVisitAlert: 'Active Healthcare Visit',
    noActiveVisits: 'No pending doorstep visits. All scheduled checkups are up to date.',
    emergencyHelpline: '24/7 Medical Emergency Helpline',
    emergencyDesc: 'National Ambulance (108) • Health Info (104) • Mother & Child (102)',
    viewAllVisits: 'View All Visits',
    addMember: '+ Add Member',

    visitsTitle: 'Doorstep Healthcare Visits',
    visitsSubtitle: 'Track your scheduled household checkups and assigned ASHA workers',
    activeTab: 'Active Requests',
    allTab: 'All',
    completedTab: 'Past Completed',
    cancelRequest: 'Cancel Request',
    cancelConfirmTitle: 'Cancel Visit Request?',
    cancelConfirmMsg: 'Are you sure you want to cancel this doorstep healthcare request? You can book a new request anytime.',
    confirmYes: 'Yes, Cancel',
    confirmNo: 'Keep Request',
    workerCardTitle: 'Official Assigned Health Worker',
    verifiedWorker: 'Verified Worker',
    callWorker: 'Call Health Worker',
    noVisitsFound: 'No visit records found in this category.',
    requestCancelled: 'Healthcare request has been cancelled successfully.',

    assistantTitle: 'SwasthyaSetu AI Assistant',
    assistantSubtitle: 'Ask in English, हिन्दी, or मराठी for maternal & family health guidance',
    askAnything: 'Type your health question here...',
    send: 'Send',
    emergencyNotice: 'Emergency Notice: For acute symptoms or trauma, please dial 108 immediately.',
    realAiBadge: 'Groq Cloud AI',
    verifiedGuide: '24/7 Verified Guide',
    emergencyCall: 'Dial 108',
    suggestedTopics: 'Recommended Topics',
    clearChat: 'Reset Chat',
  },
  hi: {
    tabHome: 'मुख्य पृष्ठ',
    tabVisits: 'भेंट / सेवा',
    tabFamily: 'परिवार',
    tabVaccines: 'टीकाकरण',
    tabAssistant: 'AI सहायक',

    namaste: 'नमस्ते',
    publicHealthDept: 'जिला लोक स्वास्थ्य सेवा',
    signOut: 'लॉग आउट',
    languageSelect: 'भाषा बदलें',
    activeLanguage: 'हिन्दी',

    bookDoorstepVisit: 'घर पर सेवा बुक करें',
    bookVisitSub: 'आशा स्वास्थ्य कार्यकर्ता की घरेलू भेंट शेड्यूल करें',
    familyRoster: 'परिवार स्वास्थ्य रिकॉर्ड',
    familyRosterSub: 'टीकाकरण और स्वास्थ्य स्थिति देखें',
    vaccineTracker: 'टीकाकरण सारणी',
    vaccineTrackerSub: 'सरकारी व वैकल्पिक टीकों की जानकारी',
    aiAssistant: 'AI स्वास्थ्य सहायक',
    aiAssistantSub: 'मातृत्व व स्वास्थ्य संबंधित सवाल पूछें',
    activeVisitAlert: 'सक्रिय स्वास्थ्य सेवा भेंट',
    noActiveVisits: 'कोई लंबित भेंट नहीं है। सभी जांच समय पर पूरी हैं।',
    emergencyHelpline: '24/7 आपातकालीन मेडिकल हेल्पलाइन',
    emergencyDesc: 'एम्बुलेंस (108) • स्वास्थ्य सलाह (104) • जच्चा-बच्चा (102)',
    viewAllVisits: 'सभी भेंटें देखें',
    addMember: '+ सदस्य जोड़ें',

    visitsTitle: 'घरेलू स्वास्थ्य भेंटें',
    visitsSubtitle: 'अपनी निर्धारित जांच और नियुक्त आशा कार्यकर्ताओं की जानकारी देखें',
    activeTab: 'सक्रिय अनुरोध',
    allTab: 'सभी',
    completedTab: 'पिछली संपन्न भेंटें',
    cancelRequest: 'अनुरोध रद्द करें',
    cancelConfirmTitle: 'क्या आप भेंट रद्द करना चाहते हैं?',
    cancelConfirmMsg: 'क्या आप वाकई इस स्वास्थ्य सेवा अनुरोध को रद्द करना चाहते हैं? आप कभी भी नया अनुरोध दर्ज कर सकते हैं।',
    confirmYes: 'हाँ, रद्द करें',
    confirmNo: 'नहीं, रहने दें',
    workerCardTitle: 'अधिकृत नियुक्त स्वास्थ्य कार्यकर्ता',
    verifiedWorker: 'सत्यापित कार्यकर्ता',
    callWorker: 'कार्यकर्ता को कॉल करें',
    noVisitsFound: 'इस श्रेणी में कोई रिकॉर्ड नहीं मिला।',
    requestCancelled: 'स्वास्थ्य सेवा अनुरोध सफलतापूर्वक रद्द कर दिया गया है।',

    assistantTitle: 'स्वास्थ्यसेतु AI सहायक',
    assistantSubtitle: 'मातृत्व व पारिवारिक स्वास्थ्य संबंधी सवाल हिन्दी या मराठी में पूछें',
    askAnything: 'अपना स्वास्थ्य संबंधी प्रश्न यहाँ लिखें...',
    send: 'भेजें',
    emergencyNotice: 'आपातकालीन सूचना: गंभीर स्थिति में तुरंत 108 नंबर पर कॉल करें।',
    realAiBadge: 'ग्रॉक AI (Groq)',
    verifiedGuide: '24/7 अधिकृत गाइड',
    emergencyCall: '108 डायल करें',
    suggestedTopics: 'सुझावित विषय',
    clearChat: 'नई बातचीत',
  },
  mr: {
    tabHome: 'मुख्यपृष्ठ',
    tabVisits: 'भेटी / सेवा',
    tabFamily: 'कुटुंब',
    tabVaccines: 'लसीकरण',
    tabAssistant: 'AI सहाय्यक',

    namaste: 'नमस्कार',
    publicHealthDept: 'जिल्हा सार्वजनिक आरोग्य सेवा',
    signOut: 'लॉग आऊट',
    languageSelect: 'भाषा बदला',
    activeLanguage: 'मराठी',

    bookDoorstepVisit: 'घरी भेट बुक करा',
    bookVisitSub: 'आशा आरोग्य सेविकेची घरपोच भेट नियोजित करा',
    familyRoster: 'कुटुंब आरोग्य नोंद',
    familyRosterSub: 'लसीकरण व आरोग्य प्रोफाइल तपासा',
    vaccineTracker: 'लसीकरण वेळापत्रक',
    vaccineTrackerSub: 'शासकीय व पर्यायी लसींची माहिती',
    aiAssistant: 'AI आरोग्य सहाय्यक',
    aiAssistantSub: 'आरोग्य व मातृत्व विषयक प्रश्न विचारा',
    activeVisitAlert: 'सक्रिय आरोग्य भेट',
    noActiveVisits: 'सध्या कोणतीही प्रलंबित भेट नाही. सर्व तपासण्या अद्ययावत आहेत.',
    emergencyHelpline: '24/7 वैद्यकीय आपत्कालीन हेल्पलाइन',
    emergencyDesc: 'रुग्णवाहिका (108) • आरोग्य सल्ला (104) • माता-बाल (102)',
    viewAllVisits: 'सर्व भेटी पहा',
    addMember: '+ सदस्य जोडा',

    visitsTitle: 'घरोघरी आरोग्य भेटी',
    visitsSubtitle: 'आपल्या नियोजित तपासण्या व नियुक्त आशा सेविकांची माहिती',
    activeTab: 'सक्रिय विनंत्या',
    allTab: 'सर्व',
    completedTab: 'पूर्ण झालेल्या भेटी',
    cancelRequest: 'विनंती रद्द करा',
    cancelConfirmTitle: 'भेट विनंती रद्द करायची आहे का?',
    cancelConfirmMsg: 'आपण खरोखर ही आरोग्य भेट विनंती रद्द करू इच्छिता? आपण कधीही नवीन विनंती करू शकता.',
    confirmYes: 'होय, रद्द करा',
    confirmNo: 'नाही, ठेवा',
    workerCardTitle: 'अधिकृत नियुक्त आरोग्य सेविका',
    verifiedWorker: 'प्रमाणित सेविका',
    callWorker: 'सेविकेला कॉल करा',
    noVisitsFound: 'या वर्गात कोणतीही नोंद आढळली नाही.',
    requestCancelled: 'आरोग्य भेट विनंती यशस्वीपणे रद्द करण्यात आली आहे.',

    assistantTitle: 'स्वास्थ्यसेतू AI सहाय्यक',
    assistantSubtitle: 'मातृ व बाल आरोग्याविषयी प्रश्न मराठी किंवा हिंदीमध्ये विचारा',
    askAnything: 'आपला आरोग्य प्रश्न येथे टाईप करा...',
    send: 'पाठवा',
    emergencyNotice: 'आपत्कालीन सूचना: गंभीर परिस्थितीत कृपया त्वरित 108 वर संपर्क साधा.',
    realAiBadge: 'ग्रॉक AI (Groq)',
    verifiedGuide: '24/7 अधिकृत मार्गदर्शक',
    emergencyCall: '108 कॉल करा',
    suggestedTopics: 'सुचवलेले विषय',
    clearChat: 'नवीन संवाद',
  },
};

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: Translations;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: async () => {},
  t: translations.en,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    AsyncStorage.getItem('app_language').then((saved) => {
      if (saved === 'en' || saved === 'hi' || saved === 'mr') {
        setLanguageState(saved);
      }
    });
  }, []);

  const setLanguage = async (newLang: Language) => {
    setLanguageState(newLang);
    await AsyncStorage.setItem('app_language', newLang);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
