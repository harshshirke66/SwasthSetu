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

  // Common / Roster Tags & Metadata
  yearsOld: string;
  tagExpecting: string;
  tagHighRisk: string;
  tagVerified: string;
  tagVerifiedActive: string;

  // Home Stats & Emergency
  statFamilyMembers: string;
  statDoorstepVisits: string;
  statMaternalCare: string;
  emergencyTitle: string;
  emergencySub: string;
  call108: string;
  tollFreeBadge: string;
  emergencyResponseTitle: string;
  directDispatchNotice: string;

  // Quick Actions & Features
  quickActions: string;
  quickActionsSub: string;
  bookNow: string;
  addMemberBtn: string;
  childSeniorRecords: string;
  schedule: string;
  askAi: string;
  scanDoctorPrescription: string;
  scanPrescriptionSub: string;
  viewAll: string;
  noFamilyEnrolled: string;
  noFamilyEnrolledSub: string;

  // Active Visit
  healthWorkerAssigned: string;
  requestUnderAllocation: string;
  viewWorkerBadge: string;
  matchingWorker: string;
  timeWindow: string;

  // Profile / ABHA Modal
  householdHealthId: string;
  digitalHealthId: string;
  regMobile: string;
  doorstepAddress: string;
  healthcareWard: string;
  notSpecified: string;
  cancel: string;
  confirmSignOut: string;
  confirmSignOutSub: string;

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

  // Family Tab
  searchFamily: string;
  viewHealthCard: string;
  bookVisitAction: string;

  // Vaccines Tab
  vaccinesTitle: string;
  vaccinesSub: string;
  govtTab: string;
  pvtTab: string;
  recommendedAge: string;
  doses: string;
  diseasePrevented: string;

  // Services
  serviceChildVaccine: string;
  serviceChildVaccineSub: string;
  serviceMaternalAnc: string;
  serviceMaternalAncSub: string;
  serviceGeneralVitals: string;
  serviceGeneralVitalsSub: string;
  serviceElderly: string;
  serviceElderlySub: string;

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

    yearsOld: 'yrs',
    tagExpecting: 'Expecting',
    tagHighRisk: 'High Risk',
    tagVerified: 'Verified',
    tagVerifiedActive: '● Verified Active',

    statFamilyMembers: 'Family Members',
    statDoorstepVisits: 'Doorstep Visits',
    statMaternalCare: 'Maternal Care',
    emergencyTitle: '24/7 Medical Emergency',
    emergencySub: 'Free Ambulance 108 · Child 102',
    call108: 'Call 108',
    tollFreeBadge: '24/7 TOLL-FREE HELPLINE',
    emergencyResponseTitle: 'Emergency Medical Response',
    directDispatchNotice: 'Direct dispatch connection to district emergency command centre',

    quickActions: 'Healthcare Quick Actions',
    quickActionsSub: 'Doorstep healthcare & digital records',
    bookNow: 'Book Now',
    addMemberBtn: 'Add Member',
    childSeniorRecords: 'Child, parent, senior records',
    schedule: 'Schedule',
    askAi: 'Ask AI',
    scanDoctorPrescription: 'Scan Doctor Prescription',
    scanPrescriptionSub: "Upload doctor's parchi → Auto-detect medicines & set daily alarms",
    viewAll: 'View All',
    noFamilyEnrolled: 'No Family Members Enrolled',
    noFamilyEnrolledSub: 'Register your children, parents, and spouse to schedule free doorstep checkups and track immunizations.',

    healthWorkerAssigned: 'Health Worker Assigned',
    requestUnderAllocation: 'Request Under Allocation',
    viewWorkerBadge: 'View Worker Badge',
    matchingWorker: 'The District Allocation Engine is currently matching the best available ASHA worker for your locality.',
    timeWindow: 'Window',

    householdHealthId: 'Household Health ID',
    digitalHealthId: 'SWASTHYA SETU DIGITAL HEALTH ID',
    regMobile: 'Registered Mobile Number:',
    doorstepAddress: 'Doorstep Residence Address:',
    healthcareWard: 'Healthcare Ward / Village:',
    notSpecified: 'Not specified',
    cancel: 'Cancel',
    confirmSignOut: 'Sign Out of SwasthyaSetu?',
    confirmSignOutSub: 'You will need your phone number and OTP to log back in.',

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

    searchFamily: 'Search by member name, relation...',
    viewHealthCard: 'View Health Card',
    bookVisitAction: 'Book Home Visit',

    vaccinesTitle: 'Immunization & Vaccines',
    vaccinesSub: 'Universal Immunization Schedule & Private Vaccines',
    govtTab: 'Government (Free)',
    pvtTab: 'Private / Optional',
    recommendedAge: 'Recommended Age',
    doses: 'Doses',
    diseasePrevented: 'Prevents',

    serviceChildVaccine: 'Child Vaccination',
    serviceChildVaccineSub: 'Govt UIP immunization doses & growth check',
    serviceMaternalAnc: 'Maternal ANC',
    serviceMaternalAncSub: 'Antenatal checkup, BP & IFA supplements',
    serviceGeneralVitals: 'General Vitals',
    serviceGeneralVitalsSub: 'Doorstep BP, SpO2 & sugar test',
    serviceElderly: 'Elderly Geriatric',
    serviceElderlySub: 'Senior wellness & mobility assessment',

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

    yearsOld: 'वर्ष',
    tagExpecting: 'गर्भवती',
    tagHighRisk: 'उच्च जोखिम',
    tagVerified: 'सत्यापित',
    tagVerifiedActive: '● सत्यापित सक्रिय',

    statFamilyMembers: 'परिवार सदस्य',
    statDoorstepVisits: 'घरेलू भेंटें',
    statMaternalCare: 'मातृ स्वास्थ्य',
    emergencyTitle: '24/7 मेडिकल इमरजेंसी',
    emergencySub: 'निःशुल्क एम्बुलेंस 108 · शिशु 102',
    call108: '108 कॉल करें',
    tollFreeBadge: '24/7 टोल-फ्री हेल्पलाइन',
    emergencyResponseTitle: 'आपातकालीन चिकित्सा सहायता',
    directDispatchNotice: 'जिला आपातकालीन नियंत्रण कक्ष से सीधा संपर्क',

    quickActions: 'त्वरित स्वास्थ्य सेवाएं',
    quickActionsSub: 'घरेलू स्वास्थ्य सेवाएं व डिजिटल रिकॉर्ड',
    bookNow: 'अभी बुक करें',
    addMemberBtn: 'सदस्य जोड़ें',
    childSeniorRecords: 'बच्चे, माता-पिता, बुजुर्गों के रिकॉर्ड',
    schedule: 'समय सारणी',
    askAi: 'AI से पूछें',
    scanDoctorPrescription: 'डॉक्टर का पर्चा स्कैन करें',
    scanPrescriptionSub: 'डॉक्टर का पर्चा अपलोड करें → दवाइयां पहचानें और अलार्म लगाएं',
    viewAll: 'सभी देखें',
    noFamilyEnrolled: 'कोई परिवार सदस्य पंजीकृत नहीं है',
    noFamilyEnrolledSub: 'निःशुल्क घरेलू जांच और टीकाकरण की निगरानी के लिए अपने बच्चों, जीवनसाथी और माता-पिता को जोड़ें।',

    healthWorkerAssigned: 'स्वास्थ्य कार्यकर्ता नियुक्त',
    requestUnderAllocation: 'आवंटन प्रक्रिया जारी',
    viewWorkerBadge: 'कार्यकर्ता आईडी देखें',
    matchingWorker: 'जिला आवंटन प्रणाली आपके क्षेत्र के लिए निकटतम उपलब्ध आशा कार्यकर्ता का चयन कर रही है।',
    timeWindow: 'समय',

    householdHealthId: 'पारिवारिक स्वास्थ्य आईडी',
    digitalHealthId: 'स्वास्थ्य सेतु डिजिटल स्वास्थ्य कार्ड',
    regMobile: 'पंजीकृत मोबाइल नंबर:',
    doorstepAddress: 'निवास स्थान का पता:',
    healthcareWard: 'स्वास्थ्य वार्ड / गाँव:',
    notSpecified: 'उपलब्ध नहीं',
    cancel: 'रद्द करें',
    confirmSignOut: 'क्या आप लॉग आउट करना चाहते हैं?',
    confirmSignOutSub: 'दोबारा लॉग इन करने के लिए मोबाइल नंबर और ओटीपी की आवश्यकता होगी।',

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

    searchFamily: 'नाम या रिश्ते से खोजें...',
    viewHealthCard: 'स्वास्थ्य कार्ड देखें',
    bookVisitAction: 'घरेलू भेंट बुक करें',

    vaccinesTitle: 'टीकाकरण एवं टीके',
    vaccinesSub: 'सार्वभौमिक टीकाकरण सारणी एवं प्राइवेट टीके',
    govtTab: 'सरकारी (निःशुल्क)',
    pvtTab: 'प्राइवेट / ऐच्छिक',
    recommendedAge: 'अनुशंसित उम्र',
    doses: 'खुराकें',
    diseasePrevented: 'बचाव',

    serviceChildVaccine: 'शिशु टीकाकरण',
    serviceChildVaccineSub: 'सरकारी यूआईपी टीके और वृद्धि जांच',
    serviceMaternalAnc: 'मातृ जांच (ANC)',
    serviceMaternalAncSub: 'गर्भावस्था जांच, बीपी और आयरन पूरक',
    serviceGeneralVitals: 'सामान्य स्वास्थ्य जांच',
    serviceGeneralVitalsSub: 'घर पर बीपी, ऑक्सीजन व शुगर जांच',
    serviceElderly: 'बुजुर्ग स्वास्थ्य देखभाल',
    serviceElderlySub: 'वरिष्ठ नागरिक स्वास्थ्य व गतिशीलता जांच',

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

    yearsOld: 'वर्षे',
    tagExpecting: 'गरोदर',
    tagHighRisk: 'उच्च जोखीम',
    tagVerified: 'प्रमाणित',
    tagVerifiedActive: '● प्रमाणित सक्रिय',

    statFamilyMembers: 'कुटुंब सदस्य',
    statDoorstepVisits: 'घरपोच भेटी',
    statMaternalCare: 'मातृ काळजी',
    emergencyTitle: '24/7 वैद्यकीय आणीबाणी',
    emergencySub: 'मोफत रुग्णवाहिका 108 · बाल 102',
    call108: '108 कॉल करा',
    tollFreeBadge: '24/7 टोल-फ्री हेल्पलाइन',
    emergencyResponseTitle: 'आपत्कालीन वैद्यकीय प्रतिसाद',
    directDispatchNotice: 'जिल्हा आपत्कालीन नियंत्रण कक्षाशी थेट संपर्क',

    quickActions: 'आरोग्य जलद कृती',
    quickActionsSub: 'घरपोच आरोग्य व डिजिटल नोंदी',
    bookNow: 'आता बुक करा',
    addMemberBtn: 'सदस्य जोडा',
    childSeniorRecords: 'मुले, पालक, ज्येष्ठ नागरिक नोंदी',
    schedule: 'वेळापत्रक',
    askAi: 'AI ला विचारा',
    scanDoctorPrescription: 'डॉक्टरांची चिठ्ठी स्कॅन करा',
    scanPrescriptionSub: 'डॉक्टरांची चिठ्ठी अपलोड करा → औषधे ओळखा व अलार्म लावा',
    viewAll: 'सर्व पहा',
    noFamilyEnrolled: 'कुटुंबातील कोणतीही नोंद नाही',
    noFamilyEnrolledSub: 'मोफत घरपोच तपासणी व लसीकरणासाठी मुले, जोडीदार आणि पालकांची नोंद करा.',

    healthWorkerAssigned: 'आरोग्य सेविका नियुक्त',
    requestUnderAllocation: 'वाटप प्रक्रिया सुरू',
    viewWorkerBadge: 'सेविका ओळखपत्र पहा',
    matchingWorker: 'जिल्हा वाटप प्रणाली आपल्या भागासाठी उपलब्ध आशा सेविकेची निवड करत आहे.',
    timeWindow: 'वेळ',

    householdHealthId: 'कुटुंब आरोग्य ओळखपत्र',
    digitalHealthId: 'स्वास्थ्य सेतू डिजिटल आरोग्य ओळखपत्र',
    regMobile: 'नोंदणीकृत मोबाइल क्रमांक:',
    doorstepAddress: 'राहत्या घराचा पत्ता:',
    healthcareWard: 'आरोग्य प्रभाग / गाव:',
    notSpecified: 'नमूद नाही',
    cancel: 'रद्द करा',
    confirmSignOut: 'आपण स्वास्थ्यसेतू मधून लॉग आऊट करू इच्छिता?',
    confirmSignOutSub: 'पुन्हा लॉग इन करण्यासाठी मोबाइल क्रमांक आणि ओटीपी आवश्यक असेल.',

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

    searchFamily: 'नाव किंवा नात्याने शोधा...',
    viewHealthCard: 'आरोग्य कार्ड पहा',
    bookVisitAction: 'घरपोच भेट बुक करा',

    vaccinesTitle: 'लसीकरण व लस',
    vaccinesSub: 'सार्वत्रिक लसीकरण वेळापत्रक व खाजगी लस',
    govtTab: 'शासकीय (मोफत)',
    pvtTab: 'खाजगी / पर्यायी',
    recommendedAge: 'शिफारस केलेले वय',
    doses: 'मात्रा',
    diseasePrevented: 'प्रतिबंध',

    serviceChildVaccine: 'बाल लसीकरण',
    serviceChildVaccineSub: 'शासकीय युआयपी लस मात्रा आणि वाढ तपासणी',
    serviceMaternalAnc: 'मातृ तपासणी (ANC)',
    serviceMaternalAncSub: 'गर्भधारणा तपासणी, बीपी व लोह पूरक गोळ्या',
    serviceGeneralVitals: 'सर्वसाधारण आरोग्य तपासणी',
    serviceGeneralVitalsSub: 'घरपोच बीपी, ऑक्सिजन व साखर तपासणी',
    serviceElderly: 'ज्येष्ठ नागरिक तपासणी',
    serviceElderlySub: 'ज्येष्ठ आरोग्य व हालचाल मूल्यमापन',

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

export function translateRelationship(
  rel?: string | null,
  lang: Language = 'en'
): { label: string; bg: string; color: string } {
  const r = (rel || '').trim().toLowerCase();
  if (r === 'self' || r === 'head' || r === 'स्वयं' || r === 'मुखिया' || r === 'स्वतः') {
    return {
      label: lang === 'mr' ? 'स्वतः / प्रमुख' : lang === 'hi' ? 'स्वयं / मुखिया' : 'Head / Self',
      bg: '#CCFBF1',
      color: '#0F766E',
    };
  }
  if (
    r === 'spouse' ||
    r === 'wife' ||
    r === 'husband' ||
    r === 'पत्नी' ||
    r === 'पति' ||
    r === 'पती' ||
    r === 'जीवनसाथी'
  ) {
    return {
      label: lang === 'mr' ? 'पती / पत्नी' : lang === 'hi' ? 'जीवनसाथी' : 'Spouse',
      bg: '#FEF3C7',
      color: '#B45309',
    };
  }
  if (
    r === 'son' ||
    r === 'daughter' ||
    r === 'child' ||
    r === 'बेटा' ||
    r === 'बेटी' ||
    r === 'बच्चा' ||
    r === 'मुलगा' ||
    r === 'मुलगी' ||
    r === 'मूल'
  ) {
    return {
      label: lang === 'mr' ? 'मूल' : lang === 'hi' ? 'बच्चा' : 'Child',
      bg: '#EEF2FF',
      color: '#4338CA',
    };
  }
  if (
    r === 'mother' ||
    r === 'father' ||
    r === 'parent' ||
    r === 'elder' ||
    r === 'माता' ||
    r === 'पिता' ||
    r === 'आई' ||
    r === 'वडील' ||
    r === 'बुजुर्ग' ||
    r === 'ज्येष्ठ'
  ) {
    return {
      label: lang === 'mr' ? 'ज्येष्ठ' : lang === 'hi' ? 'बुजुर्ग' : 'Elder',
      bg: '#FCE7F3',
      color: '#BE185D',
    };
  }
  return {
    label: lang === 'mr' ? 'कुटुंब सदस्य' : lang === 'hi' ? 'पारिवारिक सदस्य' : rel || 'Family',
    bg: '#F1F5F9',
    color: '#475569',
  };
}

export function translateGender(gender?: string | null, lang: Language = 'en'): string {
  if (!gender) return '';
  const g = gender.trim().toLowerCase();
  if (g === 'male' || g === 'm' || g === 'पुरुष') {
    return lang === 'mr' ? 'पुरुष' : lang === 'hi' ? 'पुरुष' : 'Male';
  }
  if (g === 'female' || g === 'f' || g === 'महिला' || g === 'स्त्री') {
    return lang === 'mr' ? 'स्त्री' : lang === 'hi' ? 'महिला' : 'Female';
  }
  return lang === 'mr' ? 'इतर' : lang === 'hi' ? 'अन्य' : gender;
}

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
