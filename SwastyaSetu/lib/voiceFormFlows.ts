export type VoiceLanguage = 'hi' | 'mr' | 'en';

export type VoiceFormKind = 'visit' | 'patient';

export type VisitStepId =
  | 'temperature'
  | 'pulse'
  | 'bp'
  | 'spo2'
  | 'weight'
  | 'pregnant'
  | 'vaccinationDue'
  | 'malnutritionRisk'
  | 'highRisk'
  | 'symptoms'
  | 'notes'
  | 'followUp';

export type PatientStepId =
  | 'fullName'
  | 'age'
  | 'gender'
  | 'phone'
  | 'village'
  | 'address'
  | 'pregnant'
  | 'highRisk'
  | 'notes';

export type AnyStepId = VisitStepId | PatientStepId;

export type StepDef = {
  id: AnyStepId;
  title: Record<VoiceLanguage, string>;
  ask: Record<VoiceLanguage, string>;
  example: Record<VoiceLanguage, string>;
  confirm: (label: string, lang: VoiceLanguage) => string;
};

const confirmSaved = (v: string, lang: VoiceLanguage) =>
  lang === 'en' ? `${v} saved. Next.` : lang === 'mr' ? `${v} नोंदले. पुढे.` : `${v} भर दिया. अगला.`;

/** Visit form — same order as visit-form vitals + clinical toggles */
export const VISIT_STEPS: StepDef[] = [
  {
    id: 'temperature',
    title: { hi: 'तापमान', mr: 'तापमान', en: 'Temperature' },
    ask: {
      hi: 'तापमान कितना है? जैसे अट्ठानवे पॉइंट छह बोलो।',
      mr: 'तापमान किती आहे? उदाहरणार्थ अठ्ठ्याण्णव पॉइंट सहा बोला.',
      en: 'What is the temperature? Say ninety eight point six.',
    },
    example: { hi: '९८.६ या ९९.४', mr: '९८.६ किंवा ९९.२', en: '98.6 or 99.4' },
    confirm: confirmSaved,
  },
  {
    id: 'pulse',
    title: { hi: 'पल्स', mr: 'पल्स', en: 'Pulse' },
    ask: {
      hi: 'पल्स कितना है? सिर्फ नंबर बोलो जैसे छिहत्तर।',
      mr: 'पल्स किती आहे? फक्त नंबर बोला जसे शहाहत्तर.',
      en: 'What is the pulse? Just say the number, like seventy six.',
    },
    example: { hi: '७२ या ७६', mr: '७२ किंवा ७६', en: '72 or 76' },
    confirm: confirmSaved,
  },
  {
    id: 'bp',
    title: { hi: 'बीपी', mr: 'बीपी', en: 'Blood Pressure' },
    ask: {
      hi: 'बीपी कितना है? ऊपर और नीचे दोनों बोलो — जैसे एक सौ बीस बाई अस्सी।',
      mr: 'बीपी किती आहे? वर आणि खाली दोन्ही बोला — जसे एकशे वीस आणि ऐंशी.',
      en: 'What is BP? Say both numbers — like one twenty over eighty.',
    },
    example: { hi: '120 बाई 80', mr: '120 आणि 80', en: '120 over 80' },
    confirm: confirmSaved,
  },
  {
    id: 'spo2',
    title: { hi: 'SpO₂ ऑक्सीजन', mr: 'SpO₂ ऑक्सिजन', en: 'SpO₂ Oxygen' },
    ask: {
      hi: 'ऑक्सीजन यानी SpO2 कितना परसेंट है? जैसे अट्ठानवे।',
      mr: 'ऑक्सिजन म्हणजे SpO2 किती टक्के आहे? जसे अठ्ठ्याण्णव.',
      en: 'What is SpO2 oxygen percent? Say ninety eight.',
    },
    example: { hi: '९८ या ९७', mr: '९८ किंवा ९७', en: '98 or 97' },
    confirm: confirmSaved,
  },
  {
    id: 'weight',
    title: { hi: 'वजन', mr: 'वजन', en: 'Weight' },
    ask: {
      hi: 'वजन कितना किलो है? नहीं पता तो छोड़ें दबाओ।',
      mr: 'वजन किती किलो आहे? माहित नसेल तर वगळा दाबा.',
      en: 'Weight in kg? Skip if unknown.',
    },
    example: { hi: '५४ किलो', mr: '५४ किलो', en: '54 kg' },
    confirm: confirmSaved,
  },
  {
    id: 'pregnant',
    title: { hi: 'गर्भवती?', mr: 'गरोदर?', en: 'Pregnant?' },
    ask: {
      hi: 'क्या महिला गर्भवती है? हाँ या नहीं।',
      mr: 'स्त्री गरोदर आहे का? होय किंवा नाही.',
      en: 'Is she pregnant? Yes or no.',
    },
    example: { hi: 'हाँ / नहीं', mr: 'होय / नाही', en: 'Yes / No' },
    confirm: confirmSaved,
  },
  {
    id: 'vaccinationDue',
    title: { hi: 'टीका बाकी?', mr: 'लस बाकी?', en: 'Vaccine due?' },
    ask: {
      hi: 'क्या कोई टीका या लस बाकी है? हाँ या नहीं।',
      mr: 'काही लस बाकी आहे का? होय किंवा नाही.',
      en: 'Is any vaccine due? Yes or no.',
    },
    example: { hi: 'हाँ / नहीं', mr: 'होय / नाही', en: 'Yes / No' },
    confirm: confirmSaved,
  },
  {
    id: 'malnutritionRisk',
    title: { hi: 'कुपोषण?', mr: 'कुपोषण?', en: 'Malnutrition?' },
    ask: {
      hi: 'क्या कुपोषण या कम वजन का खतरा है? हाँ या नहीं।',
      mr: 'कुपोषण किंवा कमी वजन धोका आहे का? होय किंवा नाही.',
      en: 'Any malnutrition or underweight risk? Yes or no.',
    },
    example: { hi: 'हाँ / नहीं', mr: 'होय / नाही', en: 'Yes / No' },
    confirm: confirmSaved,
  },
  {
    id: 'highRisk',
    title: { hi: 'हाई रिस्क?', mr: 'हाय रिस्क?', en: 'High risk?' },
    ask: {
      hi: 'क्या यह हाई रिस्क केस है? हाँ या नहीं।',
      mr: 'हाय रिस्क केस आहे का? होय किंवा नाही.',
      en: 'Is this a high risk case? Yes or no.',
    },
    example: { hi: 'हाँ / नहीं', mr: 'होय / नाही', en: 'Yes / No' },
    confirm: confirmSaved,
  },
  {
    id: 'symptoms',
    title: { hi: 'लक्षण', mr: 'लक्षणे', en: 'Symptoms' },
    ask: {
      hi: 'क्या लक्षण हैं? जैसे बुखार, खांसी, सिरदर्द।',
      mr: 'काय लक्षणे आहेत? जसे ताप, खोकला, डोकेदुखी.',
      en: 'What symptoms? Fever, cough, headache…',
    },
    example: { hi: 'बुखार और सिरदर्द', mr: 'ताप आणि खोकला', en: 'fever and headache' },
    confirm: (_v, lang) =>
      lang === 'en' ? 'Symptoms saved.' : lang === 'mr' ? 'लक्षणे नोंदली.' : 'लक्षण भर दिए.',
  },
  {
    id: 'notes',
    title: { hi: 'नोट्स', mr: 'नोट्स', en: 'Notes' },
    ask: {
      hi: 'कोई और नोट? दवा या सलाह बोलो। नहीं तो छोड़ें।',
      mr: 'इतर नोट? औषध किंवा सल्ला बोला. नसेल तर वगळा.',
      en: 'Any visit notes or medicine advice? Skip if none.',
    },
    example: { hi: 'आराम और पानी', mr: 'विश्रांती आणि पाणी', en: 'rest and fluids' },
    confirm: confirmSaved,
  },
  {
    id: 'followUp',
    title: { hi: 'फॉलो-अप', mr: 'पुन्हा भेट', en: 'Follow-up' },
    ask: {
      hi: 'कितने दिन बाद फॉलो-अप? तीन, सात, या नहीं।',
      mr: 'किती दिवसांनी पुन्हा भेट? तीन, सात, किंवा नाही.',
      en: 'Follow-up in how many days? Three, seven, or none.',
    },
    example: { hi: '७ दिन', mr: '७ दिवस', en: '7 days' },
    confirm: confirmSaved,
  },
];

/** Add Patient form — registration questions only (different from visit) */
export const PATIENT_STEPS: StepDef[] = [
  {
    id: 'fullName',
    title: { hi: 'नाम', mr: 'नाव', en: 'Name' },
    ask: {
      hi: 'मरीज़ का पूरा नाम क्या है?',
      mr: 'रुग्णाचे पूर्ण नाव काय आहे?',
      en: 'What is the patient full name?',
    },
    example: { hi: 'सीता देवी', mr: 'सीता देवी', en: 'Sita Devi' },
    confirm: confirmSaved,
  },
  {
    id: 'age',
    title: { hi: 'उम्र', mr: 'वय', en: 'Age' },
    ask: {
      hi: 'उम्र कितनी है? साल में बोलो।',
      mr: 'वय किती आहे? वर्षात बोला.',
      en: 'What is the age in years?',
    },
    example: { hi: '३२ साल', mr: '३२ वर्ष', en: '32 years' },
    confirm: confirmSaved,
  },
  {
    id: 'gender',
    title: { hi: 'लिंग', mr: 'लिंग', en: 'Gender' },
    ask: {
      hi: 'महिला हैं, पुरुष, या अन्य? बोलो।',
      mr: 'स्त्री, पुरुष, किंवा इतर? बोला.',
      en: 'Female, male, or other?',
    },
    example: { hi: 'महिला', mr: 'स्त्री', en: 'Female' },
    confirm: confirmSaved,
  },
  {
    id: 'phone',
    title: { hi: 'फ़ोन', mr: 'फोन', en: 'Phone' },
    ask: {
      hi: 'मोबाइल नंबर क्या है? नहीं है तो स्किप।',
      mr: 'मोबाईल नंबर काय आहे? नसेल तर स्किप.',
      en: 'What is the mobile number? Skip if none.',
    },
    example: { hi: '९८७६५४३२१०', mr: '९८७६५४३२१०', en: '9876543210' },
    confirm: confirmSaved,
  },
  {
    id: 'village',
    title: { hi: 'गाँव', mr: 'गाव', en: 'Village' },
    ask: {
      hi: 'गाँव या बस्ती का नाम क्या है?',
      mr: 'गाव किंवा वस्तीचे नाव काय आहे?',
      en: 'What is the village name?',
    },
    example: { hi: 'रामपुर', mr: 'रामपुर', en: 'Rampur' },
    confirm: confirmSaved,
  },
  {
    id: 'address',
    title: { hi: 'पता', mr: 'पत्ता', en: 'Address' },
    ask: {
      hi: 'घर का पता बोलो। नहीं पता तो स्किप।',
      mr: 'घराचा पत्ता बोला. माहित नसेल तर स्किप.',
      en: 'Say the house address. Skip if unknown.',
    },
    example: { hi: 'वार्ड नंबर ३', mr: 'वॉर्ड नंबर ३', en: 'Ward number 3' },
    confirm: confirmSaved,
  },
  {
    id: 'pregnant',
    title: { hi: 'गर्भवती?', mr: 'गरोदर?', en: 'Pregnant?' },
    ask: {
      hi: 'क्या महिला गर्भवती है? हाँ या नहीं।',
      mr: 'स्त्री गरोदर आहे का? होय किंवा नाही.',
      en: 'Is she pregnant? Yes or no.',
    },
    example: { hi: 'हाँ / नहीं', mr: 'होय / नाही', en: 'Yes / No' },
    confirm: confirmSaved,
  },
  {
    id: 'highRisk',
    title: { hi: 'हाई रिस्क?', mr: 'हाय रिस्क?', en: 'High risk?' },
    ask: {
      hi: 'क्या यह हाई रिस्क केस है? हाँ या नहीं।',
      mr: 'हाय रिस्क केस आहे का? होय किंवा नाही.',
      en: 'Is this a high risk case? Yes or no.',
    },
    example: { hi: 'हाँ / नहीं', mr: 'होय / नाही', en: 'Yes / No' },
    confirm: confirmSaved,
  },
  {
    id: 'notes',
    title: { hi: 'नोट्स', mr: 'नोट्स', en: 'Notes' },
    ask: {
      hi: 'कोई और जानकारी या नोट बोलो। नहीं तो स्किप।',
      mr: 'इतर माहिती किंवा नोट बोला. नसेल तर स्किप.',
      en: 'Any other notes? Skip if none.',
    },
    example: { hi: 'पहली विज़िट', mr: 'पहिली भेट', en: 'First visit' },
    confirm: confirmSaved,
  },
];

export function getStepsForForm(kind: VoiceFormKind): StepDef[] {
  return kind === 'patient' ? PATIENT_STEPS : VISIT_STEPS;
}

export function flowSummary(kind: VoiceFormKind, lang: VoiceLanguage): string {
  if (kind === 'patient') {
    return lang === 'en'
      ? 'Name → Age → Gender → Phone → Village → Address → Pregnant → High risk → Notes'
      : lang === 'mr'
        ? 'नाव → वय → लिंग → फोन → गाव → पत्ता → गरोदर → हाय रिस्क → नोट्स'
        : 'नाम → उम्र → लिंग → फ़ोन → गाँव → पता → गर्भवती → हाई रिस्क → नोट्स';
  }
  return lang === 'en'
    ? 'Temp → Pulse → BP → SpO2 → Weight → Pregnant → Vaccine → Malnutrition → High risk → Symptoms → Notes → Follow-up'
    : lang === 'mr'
      ? 'तापमान → पल्स → बीपी → SpO2 → वजन → गरोदर → लस → कुपोषण → हाय रिस्क → लक्षणे → नोट्स → भेट'
      : 'तापमान → पल्स → बीपी → SpO2 → वजन → गर्भवती → टीका → कुपोषण → हाई रिस्क → लक्षण → नोट्स → फॉलो-अप';
}
