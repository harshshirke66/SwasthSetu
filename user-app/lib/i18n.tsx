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

  // Empty state & card extras for Appointments
  noVisitRequests: string;
  noActiveVisitsTitle: string;
  noPastVisitsTitle: string;
  noVisitRequestsSub: string;
  noActiveVisitsSub: string;
  noPastVisitsSub: string;
  atDoorstep: string;
  verifiedAsha: string;
  free100Percent: string;
  scheduleHealthcareVisit: string;
  availableDoorstepServices: string;
  tapServiceToAutoselect: string;
  assignedHealthWorker: string;
  workerIdLabel: string;
  dispatchedNotice: string;
  matchingAsha: string;

  // Family Tab
  searchFamily: string;
  viewHealthCard: string;
  bookVisitAction: string;
  deleteMember: string;
  deleteMemberConfirmTitle: string;
  deleteMemberConfirmMsg: string;
  deleteMemberSuccess: string;
  cannotDeleteSelf: string;

  // Vaccines Tab
  vaccinesTitle: string;
  vaccinesSub: string;
  govtTab: string;
  pvtTab: string;
  recommendedAge: string;
  doses: string;
  diseasePrevented: string;
  govtNotice: string;
  pvtNotice: string;
  requestDose: string;
  freeBadge: string;

  // Services
  serviceChildVaccine: string;
  serviceChildVaccineSub: string;
  serviceMaternalAnc: string;
  serviceMaternalAncSub: string;
  serviceGeneralVitals: string;
  serviceGeneralVitalsSub: string;
  serviceElderly: string;
  serviceElderlySub: string;
  serviceNutrition: string;
  serviceNutritionSub: string;
  serviceFollowup: string;
  serviceFollowupSub: string;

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

  // Book Service Screen
  bookServiceTitle: string;
  bookServiceSub: string;
  stepService: string;
  stepMember: string;
  stepSlot: string;
  stepConfirm: string;
  selectServicePrompt: string;
  selectMemberPrompt: string;
  selectSlotPrompt: string;
  confirmBookingBtn: string;
  bookingSuccessTitle: string;
  bookingSuccessMsg: string;

  // Add Family Member Screen
  addMemberTitle: string;
  addMemberSubtitle: string;
  demographics: string;
  fullNameLabel: string;
  ageYearsLabel: string;
  genderLabel: string;
  relationshipLabel: string;
  bloodGroupLabel: string;
  maternalCheck: string;
  isPregnant: string;
  highRiskProfile: string;
  isHighRisk: string;
  chronicConditions: string;
  btnAddToRoster: string;

  // Family Member Details Screen
  healthDossier: string;
  blood: string;
  pregnant: string;
  highRisk: string;
  clinicalNotes: string;
  fieldWorkerVisits: string;
  noVisitsRecorded: string;
  noVisitsRecordedSub: string;
  bookVisitFor: string;

  // ABHA Digital Card Component
  nationalHealthMission: string;
  abhaNumber: string;
  gender: string;
  age: string;
  scanToVerify: string;
  secureHealthId: string;
  headOfHousehold: string;
  registeredAddress: string;
  copied: string;

  // Prescription Scanner Screen
  prescriptionScannerTitle: string;
  scanInstructions: string;
  takePhoto: string;
  uploadGallery: string;
  activeReminders: string;
  scanNew: string;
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

    noVisitRequests: 'No Visit Requests',
    noActiveVisitsTitle: 'No Active Visits',
    noPastVisitsTitle: 'No Past Visits',
    noVisitRequestsSub: 'Schedule a certified ASHA worker to your doorstep for child immunization, maternal antenatal checkups, or general health screening.',
    noActiveVisitsSub: 'You have no visits currently pending or in-progress.',
    noPastVisitsSub: 'No completed visit records found in your household history.',
    atDoorstep: '🏠 At Doorstep',
    verifiedAsha: '🛡️ Verified ASHA',
    free100Percent: '✨ 100% Free',
    scheduleHealthcareVisit: 'Schedule Healthcare Visit',
    availableDoorstepServices: 'Available Doorstep Services',
    tapServiceToAutoselect: 'Tap any service to autoselect in booking',
    assignedHealthWorker: 'ASSIGNED HEALTH WORKER',
    workerIdLabel: 'Worker ID:',
    dispatchedNotice: 'Dispatched by Public Health Administration. Please verify Worker ID upon arrival.',
    matchingAsha: 'Matching ASHA Health Worker...',

    searchFamily: 'Search by member name, relation...',
    viewHealthCard: 'View Health Card',
    bookVisitAction: 'Book Home Visit',
    deleteMember: 'Remove Member',
    deleteMemberConfirmTitle: 'Remove Family Member?',
    deleteMemberConfirmMsg: 'Are you sure you want to remove this family member from your household? All associated health records will be permanently removed.',
    deleteMemberSuccess: 'Family member removed successfully.',
    cannotDeleteSelf: 'The primary household member (Self) cannot be removed.',

    vaccinesTitle: 'Immunization & Vaccines',
    vaccinesSub: 'Universal Immunization Schedule & Private Vaccines',
    govtTab: 'Government (Free)',
    pvtTab: 'Private / Optional',
    recommendedAge: 'Recommended Age',
    doses: 'Doses',
    diseasePrevented: 'Prevents',
    govtNotice: 'Government vaccinations are 100% FREE. Administered by certified ASHA/ANM health workers at your doorstep or primary health centre.',
    pvtNotice: 'Private optional vaccines are indicative estimates and vary by private hospital or clinic charges.',
    requestDose: 'Request Dose',
    freeBadge: 'FREE',

    serviceChildVaccine: 'Child Vaccination',
    serviceChildVaccineSub: 'Govt UIP immunization doses & growth check',
    serviceMaternalAnc: 'Maternal ANC',
    serviceMaternalAncSub: 'Antenatal checkup, BP & IFA supplements',
    serviceGeneralVitals: 'General Vitals',
    serviceGeneralVitalsSub: 'Doorstep BP, SpO2 & sugar test',
    serviceElderly: 'Elderly Geriatric',
    serviceElderlySub: 'Senior wellness & mobility assessment',
    serviceNutrition: 'Nutrition & Diet Guidance',
    serviceNutritionSub: 'Infant weaning advice, IFA supplements',
    serviceFollowup: 'Follow-up / Medication Review',
    serviceFollowupSub: 'Routine recovery check after treatment',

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

    bookServiceTitle: 'Book Doorstep Healthcare',
    bookServiceSub: 'Schedule a certified ASHA worker home visit',
    stepService: '1. Select Service',
    stepMember: '2. Family Recipient',
    stepSlot: '3. Preferred Window',
    stepConfirm: '4. Confirm Booking',
    selectServicePrompt: 'Choose the primary healthcare care service required:',
    selectMemberPrompt: 'Who is this doorstep checkup for?',
    selectSlotPrompt: 'Choose preferred date and arrival window:',
    confirmBookingBtn: 'Confirm Doorstep Healthcare Visit',
    bookingSuccessTitle: 'Visit Booked Successfully!',
    bookingSuccessMsg: 'Your request has been dispatched to the nearest available ASHA worker.',

    addMemberTitle: 'Add Family Member',
    addMemberSubtitle: 'Register an infant, child, expecting mother, or elderly relative to schedule preventive ASHA visits and track immunization.',
    demographics: 'Demographics',
    fullNameLabel: 'Full Name *',
    ageYearsLabel: 'Age (Years) *',
    genderLabel: 'Gender *',
    relationshipLabel: 'Relationship to Household Head *',
    bloodGroupLabel: 'Blood Group',
    maternalCheck: 'Maternal Care Check',
    isPregnant: 'Currently Pregnant (Expecting Mother)',
    highRiskProfile: 'High-Risk Health Profile',
    isHighRisk: 'Requires prioritized clinical monitoring',
    chronicConditions: 'Chronic Conditions (Select all that apply)',
    btnAddToRoster: 'Add to Family Health Roster',

    healthDossier: 'Health Dossier',
    blood: 'Blood',
    pregnant: 'Pregnant',
    highRisk: 'High Clinical Risk',
    clinicalNotes: 'Clinical Notes / Medical History',
    fieldWorkerVisits: 'Field Worker Visit Records',
    noVisitsRecorded: 'No Visits Recorded Yet',
    noVisitsRecordedSub: 'When an assigned ASHA worker completes a physical checkup, verified vitals (BP, SpO2, Weight) will appear here.',
    bookVisitFor: 'Book Healthcare Visit for',

    nationalHealthMission: 'NATIONAL DIGITAL HEALTH MISSION',
    abhaNumber: 'ABHA NUMBER',
    gender: 'GENDER',
    age: 'AGE',
    scanToVerify: 'Scan or Tap to Verify ↗',
    secureHealthId: 'SECURE HEALTH ID • GOI-NDHM-VERIFIED',
    headOfHousehold: 'HEAD OF HOUSEHOLD',
    registeredAddress: 'REGISTERED ADDRESS',
    copied: 'Copied',

    prescriptionScannerTitle: 'Doctor Prescription Scanner',
    scanInstructions: "Upload or take a photo of doctor's handwritten or printed prescription to auto-detect medicines and set daily alarms.",
    takePhoto: 'Take Photo with Camera',
    uploadGallery: 'Upload from Gallery',
    activeReminders: 'Active Medicine Reminders',
    scanNew: 'Scan Prescription',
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

    noVisitRequests: 'कोई भेंट अनुरोध नहीं',
    noActiveVisitsTitle: 'कोई सक्रिय भेंट नहीं',
    noPastVisitsTitle: 'कोई पिछली भेंट नहीं',
    noVisitRequestsSub: 'बच्चों के टीकाकरण, गर्भावस्था जांच या सामान्य स्वास्थ्य परीक्षण के लिए प्रमाणित आशा कार्यकर्ता की घर पर भेंट बुक करें।',
    noActiveVisitsSub: 'आपके पास वर्तमान में कोई लंबित या प्रगति पर भेंट नहीं है।',
    noPastVisitsSub: 'आपके परिवार के इतिहास में कोई पूर्व संपन्न भेंट नहीं मिली।',
    atDoorstep: '🏠 घर पर सेवा',
    verifiedAsha: '🛡️ सत्यापित आशा',
    free100Percent: '✨ 100% निःशुल्क',
    scheduleHealthcareVisit: 'स्वास्थ्य भेंट बुक करें',
    availableDoorstepServices: 'उपलब्ध घरेलू स्वास्थ्य सेवाएं',
    tapServiceToAutoselect: 'बुकिंग के लिए किसी भी सेवा पर टैप करें',
    assignedHealthWorker: 'नियुक्त स्वास्थ्य कार्यकर्ता',
    workerIdLabel: 'कार्यकर्ता आईडी:',
    dispatchedNotice: 'लोक स्वास्थ्य प्रशासन द्वारा अधिकृत। कृपया आगमन पर कार्यकर्ता आईडी अवश्य सत्यापित करें।',
    matchingAsha: 'आशा कार्यकर्ता का चयन किया जा रहा है...',

    searchFamily: 'नाम या रिश्ते से खोजें...',
    viewHealthCard: 'स्वास्थ्य कार्ड देखें',
    bookVisitAction: 'घरेलू भेंट बुक करें',
    deleteMember: 'सदस्य हटाएं',
    deleteMemberConfirmTitle: 'परिवार सदस्य हटाएं?',
    deleteMemberConfirmMsg: 'क्या आप वाकई इस सदस्य को अपने परिवार रिकॉर्ड से हटाना चाहते हैं? इनसे जुड़े सभी स्वास्थ्य रिकॉर्ड हटा दिए जाएंगे।',
    deleteMemberSuccess: 'परिवार सदस्य को सफलतापूर्वक हटा दिया गया।',
    cannotDeleteSelf: 'मुख्य परिवार धारक (स्वयं) को हटाया नहीं जा सकता।',

    vaccinesTitle: 'टीकाकरण एवं टीके',
    vaccinesSub: 'सार्वभौमिक टीकाकरण सारणी एवं प्राइवेट टीके',
    govtTab: 'सरकारी (निःशुल्क)',
    pvtTab: 'प्राइवेट / ऐच्छिक',
    recommendedAge: 'अनुशंसित उम्र',
    doses: 'खुराकें',
    diseasePrevented: 'बचाव',
    govtNotice: 'सरकारी टीके 100% निःशुल्क हैं। प्रमाणित आशा/एएनएम कार्यकर्ता द्वारा घर पर या प्राथमिक स्वास्थ्य केंद्र में लगाए जाते हैं।',
    pvtNotice: 'प्राइवेट टीके ऐच्छिक हैं और इनका शुल्क अस्पताल या क्लीनिक के अनुसार भिन्न हो सकता है।',
    requestDose: 'टीका अनुरोध',
    freeBadge: 'निःशुल्क',

    serviceChildVaccine: 'शिशु टीकाकरण',
    serviceChildVaccineSub: 'सरकारी यूआईपी टीके और वृद्धि जांच',
    serviceMaternalAnc: 'मातृ जांच (ANC)',
    serviceMaternalAncSub: 'गर्भावस्था जांच, बीपी और आयरन पूरक',
    serviceGeneralVitals: 'सामान्य स्वास्थ्य जांच',
    serviceGeneralVitalsSub: 'घर पर बीपी, ऑक्सीजन व शुगर जांच',
    serviceElderly: 'बुजुर्ग स्वास्थ्य देखभाल',
    serviceElderlySub: 'वरिष्ठ नागरिक स्वास्थ्य व गतिशीलता जांच',
    serviceNutrition: 'पोषण व आहार सलाह',
    serviceNutritionSub: 'शिशु आहार सलाह, आयरन व फोलिक एसिड पूरक',
    serviceFollowup: 'पुनरावलोकन व दवा जांच',
    serviceFollowupSub: 'उपचार के बाद नियमित स्वास्थ्य सुधार जांच',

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

    bookServiceTitle: 'घरेलू स्वास्थ्य सेवा बुक करें',
    bookServiceSub: 'प्रमाणित आशा कार्यकर्ता की घर पर भेंट नियोजित करें',
    stepService: '1. स्वास्थ्य सेवा चुनें',
    stepMember: '2. परिवार सदस्य चुनें',
    stepSlot: '3. समय व स्लॉट चुनें',
    stepConfirm: '4. पुष्टि करें',
    selectServicePrompt: 'कृपया आवश्यक प्राथमिक स्वास्थ्य सेवा चुनें:',
    selectMemberPrompt: 'यह स्वास्थ्य जांच किसके लिए है?',
    selectSlotPrompt: 'अपनी सुविधानुसार दिनांक और समय चुनें:',
    confirmBookingBtn: 'घरेलू भेंट की पुष्टि करें',
    bookingSuccessTitle: 'भेंट सफलतापूर्वक बुक हो गई!',
    bookingSuccessMsg: 'आपका अनुरोध निकटतम उपलब्ध आशा कार्यकर्ता को भेज दिया गया है।',

    addMemberTitle: 'परिवार सदस्य जोड़ें',
    addMemberSubtitle: 'शिशु, बच्चा, गर्भवती महिला या बुजुर्ग परिजन को पंजीकृत करें ताकि आशा कार्यकर्ता की घरेलू भेंट और टीकाकरण ट्रैक हो सके।',
    demographics: 'व्यक्तिगत विवरण',
    fullNameLabel: 'पूरा नाम *',
    ageYearsLabel: 'आयु (वर्ष) *',
    genderLabel: 'लिंग *',
    relationshipLabel: 'मुखिया से संबंध *',
    bloodGroupLabel: 'रक्त समूह',
    maternalCheck: 'मातृ स्वास्थ्य जांच',
    isPregnant: 'वर्तमान में गर्भवती (अपेक्षित मां)',
    highRiskProfile: 'उच्च-जोखिम स्वास्थ्य प्रोफाइल',
    isHighRisk: 'प्राथमिकता के साथ नियमित निगरानी आवश्यक',
    chronicConditions: 'दीर्घकालिक बीमारियां (जो लागू हों चुनें)',
    btnAddToRoster: 'परिवार स्वास्थ्य रजिस्टर में जोड़ें',

    healthDossier: 'स्वास्थ्य विवरण',
    blood: 'रक्त',
    pregnant: 'गर्भवती',
    highRisk: 'उच्च जोखिम',
    clinicalNotes: 'चिकित्सा इतिहास व टिप्पणियां',
    fieldWorkerVisits: 'स्वास्थ्य कार्यकर्ता भेंट रिकॉर्ड',
    noVisitsRecorded: 'अभी कोई भेंट दर्ज नहीं है',
    noVisitsRecordedSub: 'जब नियुक्त आशा कार्यकर्ता जांच पूरी करेंगी, तो बीपी, ऑक्सीजन, वजन आदि रिकॉर्ड यहां दिखाई देंगे।',
    bookVisitFor: 'घरेलू स्वास्थ्य भेंट बुक करें -',

    nationalHealthMission: 'राष्ट्रीय डिजिटल स्वास्थ्य मिशन',
    abhaNumber: 'आभा संख्या (ABHA)',
    gender: 'लिंग',
    age: 'आयु',
    scanToVerify: 'सत्यापन हेतु स्कैन या टैप करें ↗',
    secureHealthId: 'सुरक्षित स्वास्थ्य आईडी • भारत सरकार द्वारा प्रमाणित',
    headOfHousehold: 'परिवार के मुखिया',
    registeredAddress: 'पंजीकृत पता',
    copied: 'कॉपी किया गया',

    prescriptionScannerTitle: 'डॉक्टर पर्चा स्कैनर',
    scanInstructions: 'डॉक्टर के पर्चे की फोटो खींचें या अपलोड करें ताकि दवाइयां पहचानकर दैनिक अलार्म सेट किए जा सकें।',
    takePhoto: 'कैमरे से फोटो खींचें',
    uploadGallery: 'गैलरी से फोटो चुनें',
    activeReminders: 'सक्रिय दैनिक दवा अलार्म',
    scanNew: 'पर्चा स्कैन करें',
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
    scanPrescriptionSub: 'डॉक्टरांची चिठ्ठी अपलोड करा → औषधे ओळखा आणि अलार्म लावा',
    viewAll: 'सर्व पहा',
    noFamilyEnrolled: 'कुटुंबातील सदस्य नोंदवलेले नाहीत',
    noFamilyEnrolledSub: 'मोफत घरपोच तपासणी आणि लसीकरणाच्या देखरेखीसाठी आपली मुले, पती/पत्नी आणि पालकांची नोंदणी करा.',

    healthWorkerAssigned: 'आरोग्य सेविका नियुक्त',
    requestUnderAllocation: 'वाटप प्रक्रिया सुरू',
    viewWorkerBadge: 'सेविका ओळखपत्र पहा',
    matchingWorker: 'जिल्हा वाटप प्रणाली आपल्या भागासाठी जवळच्या उपलब्ध आशा सेविकेची निवड करत आहे.',
    timeWindow: 'वेळ',

    householdHealthId: 'कौटुंबिक आरोग्य आयडी',
    digitalHealthId: 'स्वास्थ्य सेतु डिजिटल आरोग्य कार्ड',
    regMobile: 'नोंदणीकृत मोबाईल क्रमांक:',
    doorstepAddress: 'राहण्याचा पत्ता:',
    healthcareWard: 'आरोग्य प्रभाग / गाव:',
    notSpecified: 'उपलब्ध नाही',
    cancel: 'रद्द करा',
    confirmSignOut: 'लॉग आऊट करायचे आहे का?',
    confirmSignOutSub: 'पुन्हा लॉगिन करण्यासाठी मोबाईल नंबर आणि ओटीपी आवश्यक असेल.',

    visitsTitle: 'घरपोच आरोग्य भेटी',
    visitsSubtitle: 'नियोजित आरोग्य तपासणी आणि नियुक्त आशा सेविकांची माहिती पहा',
    activeTab: 'सक्रिय विनंत्या',
    allTab: 'सर्व',
    completedTab: 'मागील पूर्ण भेटी',
    cancelRequest: 'विनंती रद्द करा',
    cancelConfirmTitle: 'आरोग्य भेट रद्द करायची का?',
    cancelConfirmMsg: 'आपण खरोखरच ही घरपोच आरोग्य सेवा विनंती रद्द करू इच्छिता? आपण कधीही नवीन विनंती नोंदवू शकता.',
    confirmYes: 'होय, रद्द करा',
    confirmNo: 'नाही, ठेवा',
    workerCardTitle: 'अधिकृत नियुक्त आरोग्य सेविका',
    verifiedWorker: 'प्रमाणित सेविका',
    callWorker: 'सेविकेला कॉल करा',
    noVisitsFound: 'या वर्गात कोणतीही नोंद आढळली नाही.',
    requestCancelled: 'आरोग्य सेवा विनंती यशस्वीरित्या रद्द करण्यात आली आहे.',

    noVisitRequests: 'कोणतीही भेट विनंती नाही',
    noActiveVisitsTitle: 'सध्या कोणतीही सक्रिय भेट नाही',
    noPastVisitsTitle: 'मागील पूर्ण भेटी नाहीत',
    noVisitRequestsSub: 'मुलांचे लसीकरण, गरोदरपण तपासणी किंवा सामान्य आरोग्य चाचणीसाठी प्रमाणित आशा सेविकेची भेट बुक करा.',
    noActiveVisitsSub: 'आपल्याकडे सध्या कोणतीही प्रलंबित किंवा सुरू असलेली भेट नाही.',
    noPastVisitsSub: 'आपल्या कौटुंबिक इतिहासामध्ये कोणतीही पूर्ण झालेली भेट आढळली नाही.',
    atDoorstep: '🏠 घरपोच सेवा',
    verifiedAsha: '🛡️ प्रमाणित आशा',
    free100Percent: '✨ १००% मोफत',
    scheduleHealthcareVisit: 'आरोग्य भेट बुक करा',
    availableDoorstepServices: 'उपलब्ध घरपोच आरोग्य सेवा',
    tapServiceToAutoselect: 'बुकिंगसाठी कोणत्याही सेवेवर टॅप करा',
    assignedHealthWorker: 'नियुक्त आरोग्य सेविका',
    workerIdLabel: 'सेविका आयडी:',
    dispatchedNotice: 'सार्वजनिक आरोग्य प्रशासनाद्वारे अधिकृत. कृपया आगमनावर सेविका आयडी तपासा.',
    matchingAsha: 'आशा सेविकेची निवड केली जात आहे...',

    searchFamily: 'नाव किंवा नात्याने शोधा...',
    viewHealthCard: 'आरोग्य कार्ड पहा',
    bookVisitAction: 'घरपोच भेट बुक करा',
    deleteMember: 'सदस्य काढा',
    deleteMemberConfirmTitle: 'कुटुंब सदस्य काढायचे का?',
    deleteMemberConfirmMsg: 'आपण खरोखर या सदस्याला कुटुंब नोंदीतून काढू इच्छिता? त्यांच्याशी संबंधित सर्व आरोग्य नोंदी कायमस्वरूपी काढून टाकल्या जातील.',
    deleteMemberSuccess: 'कुटुंब सदस्य यशस्वीरित्या काढण्यात आला.',
    cannotDeleteSelf: 'मुख्य कुटुंब प्रमुख (स्वतः) काढता येत नाही.',

    vaccinesTitle: 'लसीकरण व लस',
    vaccinesSub: 'सार्वत्रिक लसीकरण वेळापत्रक व खाजगी लस',
    govtTab: 'शासकीय (मोफत)',
    pvtTab: 'खाजगी / पर्यायी',
    recommendedAge: 'शिफारस केलेले वय',
    doses: 'मात्रा',
    diseasePrevented: 'प्रतिबंध',
    govtNotice: 'शासकीय लसीकरण १००% मोफत आहे. प्रमाणित आशा/एएनएम सेविकेद्वारे घरपोच किंवा प्राथमिक आरोग्य केंद्रात दिले जाते.',
    pvtNotice: 'खाजगी लसी पर्यायी असून त्यांचे शुल्क रुग्णालय किंवा दवाखान्यानुसार बदलू शकते.',
    requestDose: 'लस विनंती',
    freeBadge: 'मोफत',

    serviceChildVaccine: 'बाल लसीकरण',
    serviceChildVaccineSub: 'शासकीय युआयपी लस मात्रा आणि वाढ तपासणी',
    serviceMaternalAnc: 'मातृ तपासणी (ANC)',
    serviceMaternalAncSub: 'गर्भधारणा तपासणी, बीपी व लोह पूरक गोळ्या',
    serviceGeneralVitals: 'सर्वसाधारण आरोग्य तपासणी',
    serviceGeneralVitalsSub: 'घरपोच बीपी, ऑक्सिजन व साखर तपासणी',
    serviceElderly: 'ज्येष्ठ नागरिक तपासणी',
    serviceElderlySub: 'ज्येष्ठ आरोग्य व हालचाल मूल्यमापन',
    serviceNutrition: 'पोषण व आहार सल्ला',
    serviceNutritionSub: 'बाळाचा आहार सल्ला, लोह व फॉलिक अ‍ॅसिड गोळ्या',
    serviceFollowup: 'पुनर्तपासणी व औषध पुनरावलोकन',
    serviceFollowupSub: 'उपचारानंतर नियमित आरोग्य सुधारणा तपासणी',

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

    bookServiceTitle: 'घरपोच आरोग्य सेवा बुक करा',
    bookServiceSub: 'प्रमाणित आशा आरोग्य सेविकेची भेट नियोजित करा',
    stepService: '१. आरोग्य सेवा निवडा',
    stepMember: '२. कुटुंब सदस्य निवडा',
    stepSlot: '३. वेळ व स्लॉट निवडा',
    stepConfirm: '४. खात्री करा',
    selectServicePrompt: 'कृपया आवश्यक प्राथमिक आरोग्य सेवा निवडा:',
    selectMemberPrompt: 'ही तपासणी कुटुंबातील कोणासाठी आहे?',
    selectSlotPrompt: 'आपल्या सोयीनुसार दिनांक आणि वेळ निवडा:',
    confirmBookingBtn: 'घरपोच आरोग्य भेट निश्चित करा',
    bookingSuccessTitle: 'भेट यशस्वीरित्या बुक झाली!',
    bookingSuccessMsg: 'आपली विनंती जवळच्या उपलब्ध आशा सेविकेकडे पाठवण्यात आली आहे.',

    addMemberTitle: 'कुटुंब सदस्य जोडा',
    addMemberSubtitle: 'बाळ, मूल, गरोदर महिला किंवा ज्येष्ठ नातेवाईक नोंदवा जेणेकरून आशा सेविकेची घरपोच भेट आणि लसीकरण ट्रॅक करता येईल.',
    demographics: 'वैयक्तिक माहिती',
    fullNameLabel: 'पूर्ण नाव *',
    ageYearsLabel: 'वय (वर्षे) *',
    genderLabel: 'लिंग *',
    relationshipLabel: 'कुटुंब प्रमुखाशी नाते *',
    bloodGroupLabel: 'रक्तगट',
    maternalCheck: 'मातृ काळजी तपासणी',
    isPregnant: 'सध्या गरोदर (माता)',
    highRiskProfile: 'उच्च-जोखीम आरोग्य प्रोफाइल',
    isHighRisk: 'प्राधान्याने नियमित देखरेख आवश्यक',
    chronicConditions: 'दीर्घकालीन आजार (लागू असलेले निवडा)',
    btnAddToRoster: 'कुटुंब आरोग्य नोंदवहीत जोडा',

    healthDossier: 'आरोग्य तपशील',
    blood: 'रक्तगट',
    pregnant: 'गरोदर',
    highRisk: 'उच्च जोखीम',
    clinicalNotes: 'वैद्यकीय इतिहास व नोंदी',
    fieldWorkerVisits: 'आरोग्य सेविका भेट नोंदी',
    noVisitsRecorded: 'अद्याप कोणतीही भेट नोंदवलेली नाही',
    noVisitsRecordedSub: 'जेव्हा नियुक्त आशा सेविका तपासणी पूर्ण करतील, तेव्हा बीपी, ऑक्सिजन, वजन येथे दिसतील.',
    bookVisitFor: 'घरपोच आरोग्य भेट बुक करा -',

    nationalHealthMission: 'राष्ट्रीय डिजिटल आरोग्य अभियान',
    abhaNumber: 'आभा क्रमांक (ABHA)',
    gender: 'लिंग',
    age: 'वय',
    scanToVerify: 'पडताळणीसाठी स्कॅन किंवा टॅप करा ↗',
    secureHealthId: 'सुरक्षित आरोग्य आयडी • भारत सरकार प्रमाणित',
    headOfHousehold: 'कुटुंब प्रमुख',
    registeredAddress: 'नोंदणीकृत पत्ता',
    copied: 'कॉपी केले',

    prescriptionScannerTitle: 'डॉक्टरांची औषध चिठ्ठी स्कॅनर',
    scanInstructions: 'डॉक्टरांच्या चिठ्ठीचा फोटो काढा किंवा अपलोड करा जेणेकरून औषधे ओळखून दैनंदिन अलार्म सेट करता येतील.',
    takePhoto: 'कॅमेऱ्याने फोटो काढा',
    uploadGallery: 'गॅलरीमधून निवडा',
    activeReminders: 'सक्रिय दैनंदिन औषध अलार्म',
    scanNew: 'चिठ्ठी स्कॅन करा',
  },
};

// ==========================================
// TRANSLITERATION & LOCALIZATION ENGINE
// ==========================================

const INDIAN_NAMES_DICT: Record<string, string> = {
  // First names
  shruti: 'श्रुति', pooja: 'पूजा', rahul: 'राहुल', aarav: 'आरव', priya: 'प्रिया',
  ramesh: 'रमेश', sunita: 'सुनीता', anil: 'अनिल', vikas: 'विकास', kavita: 'कविता',
  sachin: 'सचिन', amit: 'अमित', neha: 'नेहा', sneha: 'स्नेहा', rajesh: 'राजेश',
  deepak: 'दीपक', rohit: 'रोहित', meena: 'मीना', anita: 'अनिता', ajay: 'अजय',
  vijay: 'विजय', sanjay: 'संजय', manoj: 'मनोज', mahesh: 'महेश', ganesh: 'गणेश',
  karan: 'करण', arjun: 'अर्जुन', mohan: 'मोहन', sohan: 'सोहन', gita: 'गीता',
  geeta: 'गीता', seema: 'सीमा', rekha: 'रेखा', ritu: 'रितु', ananya: 'अनन्या',
  ishaan: 'ईशान', aditya: 'आदित्य', rohan: 'रोहन', rhea: 'रिया', shreya: 'श्रेया',
  tanvi: 'तन्वी', sakshi: 'साक्षी', varun: 'वरुण', gaurav: 'गौरव', nikhil: 'निखिल',
  kunal: 'कुणाल', mayur: 'मयूर', nilesh: 'निलेश', swapnil: 'स्वप्निल', prashant: 'प्रशांत',
  sandeep: 'संदीप', pradeep: 'प्रदीप', santosh: 'संतोष', ashok: 'अशोक', dilip: 'दिलीप',
  kishore: 'किशोर', satish: 'सतीश', dinesh: 'दिनेश', mukesh: 'मुकेश', chetan: 'चेतन',
  pankaj: 'पंकज', manish: 'मनीष', naveen: 'नवीन', praveen: 'प्रवीण', vivek: 'विवेक',
  alok: 'आलोक', anand: 'आनंद', abhishek: 'अभिषेक', akash: 'आकाश', ashish: 'आशीष',
  ayush: 'आयुष', dhruv: 'ध्रुव', harsh: 'हर्ष', kartik: 'कार्तिक', lakshay: 'लक्ष्य',
  madhav: 'माधव', naman: 'नमन', parth: 'पार्थ', pranav: 'प्रणव', rishi: 'ऋषि',
  rudra: 'रुद्र', samar: 'समर', shaurya: 'शौर्य', shivam: 'शिवम', siddharth: 'सिद्धार्थ',
  tejas: 'तेजस', utkarsh: 'उत्कर्ष', vedant: 'वेदांत', yash: 'यश', yuvraj: 'युवराज',
  anushka: 'अनुष्का', avani: 'अवनी', diya: 'दिया', isha: 'ईशा', khushi: 'खुशी',
  kriti: 'कृति', meera: 'मीरा', navya: 'नव्या', palak: 'पलक', prisha: 'प्रिशा',
  riya: 'रिया', saanvi: 'सान्वी', siya: 'सिया', tara: 'तारा', vanya: 'वान्या',
  zara: 'ज़ारा', shanti: 'शांति', radha: 'राधा', lakshmi: 'लक्ष्मी', laxmi: 'लक्ष्मी',
  sarita: 'सरिता', renu: 'रेणु', usha: 'उषा', shobha: 'शोभा', pushpa: 'पुष्पा',
  vandana: 'वंदना', rashmi: 'रश्मि', swati: 'स्वाति', pallavi: 'पल्लवी', deepa: 'दीपा',
  arti: 'आरती', aarti: 'आरती', mamta: 'ममता', poonam: 'पूनम', vidya: 'विद्या',
  jyoti: 'ज्योति', sapna: 'सपना', chhaya: 'छाया', kalpana: 'कल्पना', sushma: 'सुषमा',
  babita: 'बबीता', sonam: 'सोनम', payal: 'पायल', komal: 'कोमल', sheetal: 'शीतल',
  kajal: 'काजल', nisha: 'निशा', rani: 'रानी', manju: 'मंजू', parvati: 'पार्वती',
  sita: 'सीता', savitri: 'सावित्री', anjali: 'अंजलि', deepika: 'दीपिका',

  // Surnames
  todkar: 'तोडकर', sharma: 'शर्मा', patil: 'पाटील', kumar: 'कुमार', singh: 'सिंह',
  verma: 'वर्मा', gupta: 'गुप्ता', yadav: 'यादव', joshi: 'जोशी', kulkarni: 'कुलकर्णी',
  deshmukh: 'देशमुख', shinde: 'शिंदे', pawar: 'पवार', more: 'मोरे', gaikwad: 'गायकवाड',
  jadhav: 'जाधव', chavan: 'चव्हाण', bhosale: 'भोसले', sawant: 'सावंत', kale: 'काळे',
  rathod: 'राठोड', thakur: 'ठाकुर', choudhary: 'चौधरी', mishra: 'मिश्रा', pandey: 'पांडे',
  tiwari: 'तिवारी', dubey: 'दुबे', shukla: 'शुक्ला', tripathi: 'त्रिपाठी', pathak: 'पाठक',
  bhatt: 'भट्ट', sinha: 'सिन्हा', reddy: 'रेड्डी', rao: 'राव', nair: 'नायर',
  menon: 'मेनन', pillai: 'पिल्लई', iyer: 'अय्यर', iyengar: 'अय्यंगार', banerjee: 'बनर्जी',
  chatterjee: 'चैटर्जी', mukherjee: 'मुखर्जी', bose: 'बोस', ghosh: 'घोष', das: 'दास',
  dutta: 'दत्ता', roy: 'रॉय', sen: 'सेन', shah: 'शाह', mehta: 'मेहता',
  patel: 'पटेल', desai: 'देसाई', gandhi: 'गांधी', parikh: 'परीख', modi: 'मोदी',
  bhatia: 'भाटिया', malhotra: 'मल्होत्रा', kapoor: 'कपूर', khanna: 'खन्ना', chopra: 'चोपड़ा',
  arora: 'अरोड़ा', kohli: 'कोहली', sethi: 'सेठी', soni: 'सोनी', aggarwal: 'अग्रवाल',
  agrawal: 'अग्रवाल', goyal: 'गोयल', mittal: 'मित्तल', bansal: 'बंसल', jain: 'जैन',
  singhal: 'सिंघल', garg: 'गर्ग', maheshwari: 'माहेश्वरी', birla: 'बिड़ला', bajaj: 'बजाज',
  godrej: 'गोदरेज', tata: 'टाटा', ambani: 'अंबानी', padukone: 'पदुकोने',

  // Household & Role labels
  household: 'परिवार', self: 'स्वयं', citizen: 'नागरिक', patient: 'मरीज',
  user: 'नागरिक', worker: 'आशा कार्यकर्ता', doctor: 'डॉक्टर',
};

function transliterateToken(token: string): string {
  const low = token.toLowerCase();
  if (INDIAN_NAMES_DICT[low]) return INDIAN_NAMES_DICT[low];
  if (/[\u0900-\u097F]/.test(token)) return token;

  const CONSONANTS: Record<string, string> = {
    ksh: 'क्ष', chh: 'छ', shr: 'श्र', gya: 'ज्ञ', gy: 'ज्ञ', tra: 'त्र', tr: 'त्र',
    kh: 'ख', gh: 'घ', ch: 'च', jh: 'झ', th: 'थ', dh: 'ध',
    ph: 'फ', bh: 'भ', sh: 'श',
    k: 'क', g: 'ग', c: 'क', j: 'ज', t: 'त', d: 'द',
    n: 'न', p: 'प', b: 'ब', m: 'म', y: 'य', r: 'र',
    l: 'ल', v: 'व', w: 'व', s: 'स', h: 'ह', z: 'ज़', f: 'फ़', q: 'क', x: 'क्स',
  };

  const VOWELS: Record<string, { init: string; matra: string }> = {
    aa: { init: 'आ', matra: 'ा' },
    ee: { init: 'ई', matra: 'ी' },
    oo: { init: 'ऊ', matra: 'ू' },
    ai: { init: 'ऐ', matra: 'ै' },
    au: { init: 'औ', matra: 'ौ' },
    a: { init: 'अ', matra: '' },
    i: { init: 'इ', matra: 'ि' },
    u: { init: 'उ', matra: 'ु' },
    e: { init: 'ए', matra: 'े' },
    o: { init: 'ओ', matra: 'ो' },
  };

  let res = '';
  let i = 0;
  let lastWasConsonant = false;

  const consonantKeys = Object.keys(CONSONANTS).sort((a, b) => b.length - a.length);
  const vowelKeys = Object.keys(VOWELS).sort((a, b) => b.length - a.length);

  while (i < low.length) {
    let matchedConsonant = '';
    for (const c of consonantKeys) {
      if (low.startsWith(c, i)) {
        matchedConsonant = c;
        break;
      }
    }

    if (matchedConsonant) {
      res += CONSONANTS[matchedConsonant];
      i += matchedConsonant.length;
      lastWasConsonant = true;
      continue;
    }

    let matchedVowel = '';
    for (const v of vowelKeys) {
      if (low.startsWith(v, i)) {
        matchedVowel = v;
        break;
      }
    }

    if (matchedVowel) {
      const vObj = VOWELS[matchedVowel];
      if (lastWasConsonant) {
        if (matchedVowel === 'a' && i + 1 === low.length) {
          res += 'ा';
        } else {
          res += vObj.matra;
        }
      } else {
        res += vObj.init;
      }
      i += matchedVowel.length;
      lastWasConsonant = false;
      continue;
    }

    res += low[i];
    i++;
    lastWasConsonant = false;
  }
  return res;
}

export function translateName(name?: string | null, lang: Language = 'en'): string {
  if (!name || !name.trim()) return '';
  if (lang === 'en') return name;

  if (name.toLowerCase() === 'household') {
    return lang === 'mr' ? 'कुटुंब' : 'परिवार';
  }
  if (name.toLowerCase() === 'self') {
    return lang === 'mr' ? 'स्वतः' : 'स्वयं';
  }

  return name
    .split(/(\s+)/)
    .map((token) => (/^\s+$/.test(token) ? token : transliterateToken(token)))
    .join('');
}

export function translateLocation(location?: string | null, lang: Language = 'en'): string {
  if (!location) return '';
  if (lang === 'en') return location;

  let loc = location;
  if (lang === 'mr') {
    loc = loc.replace(/\bward\b/gi, 'प्रभाग');
    loc = loc.replace(/\bvillage\b/gi, 'गाव');
    loc = loc.replace(/\bdistrict\b/gi, 'जिल्हा');
    loc = loc.replace(/\bcity\b/gi, 'शहर');
    loc = loc.replace(/\bnagar\b/gi, 'नगर');
    loc = loc.replace(/\bpune\b/gi, 'पुणे');
    loc = loc.replace(/\bmumbai\b/gi, 'मुंबई');
    loc = loc.replace(/\bthane\b/gi, 'ठाणे');
    loc = loc.replace(/\bnashik\b/gi, 'नाशिक');
    loc = loc.replace(/\bnagpur\b/gi, 'नागपूर');
  } else {
    loc = loc.replace(/\bward\b/gi, 'वार्ड');
    loc = loc.replace(/\bvillage\b/gi, 'गाँव');
    loc = loc.replace(/\bdistrict\b/gi, 'जिला');
    loc = loc.replace(/\bcity\b/gi, 'शहर');
    loc = loc.replace(/\bnagar\b/gi, 'नगर');
    loc = loc.replace(/\bpune\b/gi, 'पुणे');
    loc = loc.replace(/\bmumbai\b/gi, 'मुंबई');
    loc = loc.replace(/\bdelhi\b/gi, 'दिल्ली');
  }
  return loc;
}

export function translateService(serviceName?: string | null, lang: Language = 'en'): string {
  if (!serviceName) return '';
  if (lang === 'en') return serviceName;

  const s = serviceName.trim().toLowerCase();
  if (s.includes('vaccin') || s.includes('child')) {
    return lang === 'mr' ? 'बाल लसीकरण' : 'शिशु टीकाकरण';
  }
  if (s.includes('antenatal') || s.includes('pregnan') || s.includes('maternal') || s.includes('anc')) {
    return lang === 'mr' ? 'मातृ तपासणी (ANC)' : 'मातृ जांच (ANC)';
  }
  if (s.includes('vital') || s.includes('screen') || s.includes('bp')) {
    return lang === 'mr' ? 'सर्वसाधारण आरोग्य तपासणी' : 'सामान्य स्वास्थ्य जांच';
  }
  if (s.includes('elder') || s.includes('geriatric') || s.includes('senior')) {
    return lang === 'mr' ? 'ज्येष्ठ नागरिक तपासणी' : 'बुजुर्ग स्वास्थ्य देखभाल';
  }
  if (s.includes('nutrit') || s.includes('diet')) {
    return lang === 'mr' ? 'पोषण व आहार सल्ला' : 'पोषण व आहार सलाह';
  }
  if (s.includes('follow') || s.includes('medic')) {
    return lang === 'mr' ? 'पुनर्तपासणी व औषध पुनरावलोकन' : 'पुनरावलोकन व दवा जांच';
  }
  return serviceName;
}

export function translateStatus(status?: string | null, lang: Language = 'en'): string {
  if (!status) return '';
  const s = status.trim().toUpperCase();
  if (s === 'ASSIGNED') {
    return lang === 'mr' ? 'आशा सेविका नियुक्त' : lang === 'hi' ? 'आशा कार्यकर्ता नियुक्त' : 'ASHA Assigned';
  }
  if (s === 'WORKER_CONFIRMED') {
    return lang === 'mr' ? 'निश्चित' : lang === 'hi' ? 'पुष्ट' : 'Confirmed';
  }
  if (s === 'REQUESTED' || s === 'PENDING') {
    return lang === 'mr' ? 'प्रतीक्षेत' : lang === 'hi' ? 'प्रतीक्षारत' : 'Pending';
  }
  if (s === 'COMPLETED') {
    return lang === 'mr' ? 'पूर्ण' : lang === 'hi' ? 'सम्पन्न' : 'Completed';
  }
  if (s === 'CANCELLED') {
    return lang === 'mr' ? 'रद्द' : lang === 'hi' ? 'रद्द' : 'Cancelled';
  }
  return status;
}

export function translateRelationshipBadge(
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

export const getRelationshipBadge = translateRelationshipBadge;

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

export function translateRelationship(rel?: string | null, lang: Language = 'en'): string {
  if (!rel) return '';
  const r = rel.trim().toLowerCase();
  if (r === 'self' || r === 'स्वतः' || r === 'स्वयं') {
    return lang === 'mr' ? 'स्वतः' : lang === 'hi' ? 'स्वयं' : 'Self';
  }
  if (r === 'child' || r === 'son' || r === 'daughter' || r === 'बच्चा' || r === 'मुलगा' || r === 'मुलगी' || r === 'मूल') {
    return lang === 'mr' ? 'मूल' : lang === 'hi' ? 'बच्चा' : 'Child';
  }
  if (r === 'spouse' || r === 'wife' || r === 'husband' || r === 'पती' || r === 'पत्नी' || r === 'पति') {
    return lang === 'mr' ? 'जोडीदार/पत्नी' : lang === 'hi' ? 'जीवनसाथी' : 'Spouse';
  }
  if (r === 'mother' || r === 'माता' || r === 'आई') {
    return lang === 'mr' ? 'आई' : lang === 'hi' ? 'माता' : 'Mother';
  }
  if (r === 'father' || r === 'पिता' || r === 'वडील') {
    return lang === 'mr' ? 'वडील' : lang === 'hi' ? 'पिता' : 'Father';
  }
  if (r === 'grandmother' || r === 'दादी' || r === 'नानी' || r === 'आजी') {
    return lang === 'mr' ? 'आजी' : lang === 'hi' ? 'दादी/नानी' : 'Grandmother';
  }
  if (r === 'grandfather' || r === 'दादा' || r === 'नाना' || r === 'आजोबा') {
    return lang === 'mr' ? 'आजोबा' : lang === 'hi' ? 'दादा/नाना' : 'Grandfather';
  }
  if (r === 'sibling' || r === 'brother' || r === 'sister' || r === 'भाई' || r === 'बहन' || r === 'भाऊ' || r === 'बहीण') {
    return lang === 'mr' ? 'भावंड' : lang === 'hi' ? 'भाई/बहन' : 'Sibling';
  }
  if (r === 'other' || r === 'इतर' || r === 'अन्य') {
    return lang === 'mr' ? 'इतर' : lang === 'hi' ? 'अन्य' : 'Other';
  }
  return rel;
}

type LanguageContextType = {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  t: Translations;
  tName: (name?: string | null) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: async () => {},
  t: translations.en,
  tName: (name) => name || '',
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

  const tName = (name?: string | null) => translateName(name, language);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language], tName }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
