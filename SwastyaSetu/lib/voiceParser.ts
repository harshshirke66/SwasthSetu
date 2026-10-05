export type ParsedClinicalVoiceData = {
  temperature: string;
  bp: string;
  pulse: string;
  spo2: string;
  weight: string;
  pregnant: boolean;
  vaccinationDue: boolean;
  malnutritionRisk: boolean;
  highRisk: boolean;
  symptoms: string;
  notes: string;
  followUpNeeded: boolean;
  followUpDays: number;
  extractedItems: string[];
  spokenSummary: string;
};

export type VoiceFormStepId =
  | 'bp'
  | 'temperature'
  | 'pulse'
  | 'spo2'
  | 'weight'
  | 'symptoms'
  | 'pregnant'
  | 'vaccinationDue'
  | 'malnutritionRisk'
  | 'highRisk'
  | 'followUp'
  | 'fullName'
  | 'age'
  | 'gender'
  | 'phone'
  | 'village'
  | 'address'
  | 'notes';

export type ParsedPatientVoiceData = {
  fullName: string;
  age: string;
  gender: string;
  phone: string;
  village: string;
  address: string;
  pregnant: boolean;
  highRisk: boolean;
  notes: string;
  extractedItems: string[];
};

export function emptyPatientVoiceData(): ParsedPatientVoiceData {
  return {
    fullName: '',
    age: '',
    gender: '',
    phone: '',
    village: '',
    address: '',
    pregnant: false,
    highRisk: false,
    notes: '',
    extractedItems: [],
  };
}

function refreshPatientExtracted(data: ParsedPatientVoiceData): ParsedPatientVoiceData {
  const items: string[] = [];
  if (data.fullName) items.push(`Name: ${data.fullName}`);
  if (data.age) items.push(`Age: ${data.age}`);
  if (data.gender) items.push(`Gender: ${data.gender}`);
  if (data.phone) items.push(`Phone: ${data.phone}`);
  if (data.village) items.push(`Village: ${data.village}`);
  if (data.address) items.push(`Address: ${data.address}`);
  if (data.pregnant) items.push('Pregnant: Yes');
  if (data.highRisk) items.push('High Risk: Yes');
  if (data.notes) items.push(`Notes: ${data.notes}`);
  data.extractedItems = items;
  return data;
}

function parseYesNo(text: string): boolean | null {
  const no = /नहीं|नाही|nahi|no|not /i.test(text);
  const yes = /हाँ|हां|होय|yes|हाँजी|हो/i.test(text);
  if (no) return false;
  if (yes) return true;
  return null;
}

export function applyPatientStepAnswer(
  stepId: VoiceFormStepId,
  speechText: string,
  current: ParsedPatientVoiceData
): { data: ParsedPatientVoiceData; filledLabel: string | null; ok: boolean } {
  const text = speechText.trim();
  if (!text) return { data: current, filledLabel: null, ok: false };
  const next = { ...current };

  if (stepId === 'fullName') {
    const name = text
      .replace(/^(मेरा नाम|नाम है|नाव आहे|name is|patient name)\s*/i, '')
      .replace(/[।.]+$/g, '')
      .trim();
    if (name.length < 2) return { data: current, filledLabel: null, ok: false };
    next.fullName = name;
    return { data: refreshPatientExtracted(next), filledLabel: name, ok: true };
  }

  if (stepId === 'age') {
    const m = text.match(/([0-9]{1,3})/);
    if (!m) return { data: current, filledLabel: null, ok: false };
    const ageNum = parseInt(m[1], 10);
    if (ageNum < 0 || ageNum > 120) return { data: current, filledLabel: null, ok: false };
    next.age = String(ageNum);
    return { data: refreshPatientExtracted(next), filledLabel: `${ageNum}`, ok: true };
  }

  if (stepId === 'gender') {
    if (/female|महिला|स्त्री|बायको|aurat|woman|girl/i.test(text)) {
      next.gender = 'Female';
      return { data: refreshPatientExtracted(next), filledLabel: 'Female', ok: true };
    }
    if (/male|पुरुष|पुरुश|man|boy|aadmi/i.test(text)) {
      next.gender = 'Male';
      return { data: refreshPatientExtracted(next), filledLabel: 'Male', ok: true };
    }
    if (/other|अन्य|इतर/i.test(text)) {
      next.gender = 'Other';
      return { data: refreshPatientExtracted(next), filledLabel: 'Other', ok: true };
    }
    return { data: current, filledLabel: null, ok: false };
  }

  if (stepId === 'phone') {
    const digits = text.replace(/\D/g, '');
    const phone = digits.length >= 10 ? digits.slice(-10) : digits;
    if (phone.length < 10) return { data: current, filledLabel: null, ok: false };
    next.phone = phone;
    return { data: refreshPatientExtracted(next), filledLabel: phone, ok: true };
  }

  if (stepId === 'village') {
    const village = text
      .replace(/^(गाँव|गांव|गाव|village|बस्ती)\s*(का नाम|चे नाव|is|है|आहे)?\s*/i, '')
      .trim();
    if (village.length < 2) return { data: current, filledLabel: null, ok: false };
    next.village = village;
    return { data: refreshPatientExtracted(next), filledLabel: village, ok: true };
  }

  if (stepId === 'address') {
    next.address = text;
    return { data: refreshPatientExtracted(next), filledLabel: text.slice(0, 30), ok: true };
  }

  if (stepId === 'pregnant') {
    const yn = parseYesNo(text);
    if (yn === null && !/गर्भवती|गरोदर|pregnant/i.test(text)) {
      return { data: current, filledLabel: null, ok: false };
    }
    next.pregnant = yn === true || /गर्भवती|गरोदर|pregnant/i.test(text);
    return {
      data: refreshPatientExtracted(next),
      filledLabel: next.pregnant ? 'Pregnant: Yes' : 'Pregnant: No',
      ok: true,
    };
  }

  if (stepId === 'highRisk') {
    const yn = parseYesNo(text);
    if (yn === null && !/high risk|हाई रिस्क|जोखिम/i.test(text)) {
      return { data: current, filledLabel: null, ok: false };
    }
    next.highRisk = yn === true || /high risk|हाई रिस्क|जोखिम/i.test(text);
    return {
      data: refreshPatientExtracted(next),
      filledLabel: next.highRisk ? 'High Risk: Yes' : 'High Risk: No',
      ok: true,
    };
  }

  if (stepId === 'notes') {
    next.notes = text;
    return { data: refreshPatientExtracted(next), filledLabel: text.slice(0, 30), ok: true };
  }

  return { data: current, filledLabel: null, ok: false };
}

export function emptyVoiceData(): ParsedClinicalVoiceData {
  return {
    temperature: '',
    bp: '',
    pulse: '',
    spo2: '',
    weight: '',
    pregnant: false,
    vaccinationDue: false,
    malnutritionRisk: false,
    highRisk: false,
    symptoms: '',
    notes: '',
    followUpNeeded: false,
    followUpDays: 7,
    extractedItems: [],
    spokenSummary: '',
  };
}

function refreshExtracted(data: ParsedClinicalVoiceData): ParsedClinicalVoiceData {
  const items: string[] = [];
  if (data.temperature) items.push(`Temp: ${data.temperature}°F`);
  if (data.pulse) items.push(`Pulse: ${data.pulse} bpm`);
  if (data.bp) items.push(`BP: ${data.bp}`);
  if (data.spo2) items.push(`SpO2: ${data.spo2}%`);
  if (data.weight) items.push(`Weight: ${data.weight} kg`);
  if (data.pregnant) items.push('Pregnant: Yes');
  if (data.vaccinationDue) items.push('Vaccine: Due');
  if (data.malnutritionRisk) items.push('Malnutrition: Risk');
  if (data.highRisk) items.push('High Risk: Yes');
  if (data.symptoms) items.push(`Symptoms: ${data.symptoms}`);
  if (data.notes) items.push(`Notes: ${data.notes}`);
  if (data.followUpNeeded) items.push(`Follow-up: ${data.followUpDays} days`);
  data.extractedItems = items;
  return data;
}

/** Convert Hindi/Devanagari digits + common spoken number words → ASCII digits */
export function normalizeSpeechText(input: string): string {
  let t = input.trim();

  const digitMap: Record<string, string> = {
    '०': '0',
    '१': '1',
    '२': '2',
    '३': '3',
    '४': '4',
    '५': '5',
    '६': '6',
    '७': '7',
    '८': '8',
    '९': '9',
  };
  t = t.replace(/[०-९]/g, (d) => digitMap[d] || d);

  // Whisper often writes SpO2 weirdly
  t = t
    .replace(/s\s*p\s*o\s*[\s\-]?2/gi, 'spo2')
    .replace(/s\s*p\s*o\s*[\s\-]?3/gi, 'spo2')
    .replace(/एस\s*पी\s*ओ\s*टू/gi, 'spo2')
    .replace(/स्पो\s*टू/gi, 'spo2')
    .replace(/spo\s*two/gi, 'spo2')
    .replace(/spo\s*three/gi, 'spo2');

  // Common Hindi number words (vitals range)
  const words: [RegExp, string][] = [
    [/\bone\s*hundred\b/gi, '100'],
    [/\bninety[\s\-]?eight\b/gi, '98'],
    [/\bninety[\s\-]?nine\b/gi, '99'],
    [/\bninety[\s\-]?seven\b/gi, '97'],
    [/\bninety[\s\-]?six\b/gi, '96'],
    [/\bninety[\s\-]?five\b/gi, '95'],
    [/\beighty\b/gi, '80'],
    [/\bseventy[\s\-]?two\b/gi, '72'],
    [/\bseventy[\s\-]?six\b/gi, '76'],
    [/\bseventy[\s\-]?eight\b/gi, '78'],
    [/\bseventy\b/gi, '70'],
    [/\bsixty\b/gi, '60'],
    [/\bone\s*twenty\b/gi, '120'],
    [/\bone\s*thirty\b/gi, '130'],
    [/एक\s*सौ\s*बीस|एकशे\s*वीस/gi, '120'],
    [/एक\s*सौ\s*तीस/gi, '130'],
    [/अस्सी|ऐंशी/gi, '80'],
    [/पचास/gi, '50'],
    [/नब्बे/gi, '90'],
  ];
  for (const [re, val] of words) t = t.replace(re, val);

  // "point" / "decimal" → .
  t = t.replace(/\s*(point|decimal|पॉइंट|पॉईंट)\s*/gi, '.');

  return t.replace(/\s+/g, ' ').trim();
}

function extractNumber(text: string, min: number, max: number, allowDecimal = false): string | null {
  const re = allowDecimal ? /([0-9]{1,3}(?:\.[0-9]+)?)/g : /([0-9]{1,3})/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const n = parseFloat(m[1]);
    if (n >= min && n <= max) return allowDecimal ? String(n) : String(Math.round(n));
  }
  return null;
}

function parseYesNoLoose(text: string): boolean | null {
  const no =
    /नहीं|नाही|nahi|no\b|not\b|negative|बाकी नहीं|due नहीं|risk नहीं/i.test(text);
  const yes =
    /हाँ|हां|होय|yes\b|हाँजी|\bho\b|positive|बाकी|due|hai|आहे|है\b/i.test(text);
  if (no) return false;
  if (yes) return true;
  return null;
}

/** Parse one guided step answer and merge into accumulated form data. */
export function applyStepAnswer(
  stepId: VoiceFormStepId,
  speechText: string,
  current: ParsedClinicalVoiceData
): { data: ParsedClinicalVoiceData; filledLabel: string | null; ok: boolean } {
  const raw = speechText.trim();
  if (!raw) return { data: current, filledLabel: null, ok: false };

  const text = normalizeSpeechText(raw);
  const next = { ...current };
  const full = parseVoiceClinicalData(text);

  if (stepId === 'temperature') {
    let temp = full.temperature || extractNumber(text, 95, 110, true);
    if (!temp) return { data: current, filledLabel: null, ok: false };
    // keep one decimal if present
    const n = parseFloat(temp);
    temp = Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
    next.temperature = temp;
    return { data: refreshExtracted(next), filledLabel: `Temp ${temp}°F`, ok: true };
  }

  if (stepId === 'pulse') {
    // Prefer labeled pulse, else any bpm-range number in answer
    let pulse = full.pulse || extractNumber(text, 40, 200, false);
    if (!pulse) return { data: current, filledLabel: null, ok: false };
    next.pulse = pulse;
    return { data: refreshExtracted(next), filledLabel: `Pulse ${pulse}`, ok: true };
  }

  if (stepId === 'bp') {
    let bp = full.bp;
    if (!bp) {
      const m =
        text.match(/([0-9]{2,3})\s*(?:[\/]|बाई|by|over|आणि|and|,)\s*([0-9]{2,3})/i) ||
        text.match(/([0-9]{2,3})\s+([0-9]{2,3})/);
      if (m) {
        const sys = parseInt(m[1], 10);
        const dia = parseInt(m[2], 10);
        if (sys >= 60 && sys <= 250 && dia >= 40 && dia <= 150) bp = `${sys}/${dia}`;
      }
    }
    if (!bp) return { data: current, filledLabel: null, ok: false };
    next.bp = bp;
    return { data: refreshExtracted(next), filledLabel: `BP ${bp}`, ok: true };
  }

  if (stepId === 'spo2') {
    // SpO2 / oxygen — accept 70-100 even if Whisper says "spo3"
    let spo2 = full.spo2;
    if (!spo2) {
      const labeled = text.match(
        /(?:spo2|oxygen|ऑक्सीजन|ऑक्सिजन|saturat)\D{0,12}([7-9][0-9]|100)/i
      );
      spo2 = labeled?.[1] || extractNumber(text, 70, 100, false) || '';
    }
    if (!spo2) return { data: current, filledLabel: null, ok: false };
    next.spo2 = spo2;
    return { data: refreshExtracted(next), filledLabel: `SpO2 ${spo2}%`, ok: true };
  }

  if (stepId === 'weight') {
    let weight = full.weight || extractNumber(text, 2, 200, true);
    if (!weight) return { data: current, filledLabel: null, ok: false };
    next.weight = weight;
    return { data: refreshExtracted(next), filledLabel: `${weight} kg`, ok: true };
  }

  if (stepId === 'symptoms') {
    if (full.symptoms) {
      next.symptoms = next.symptoms ? `${next.symptoms}, ${full.symptoms}` : full.symptoms;
    } else {
      next.symptoms = next.symptoms ? `${next.symptoms}, ${raw}` : raw;
    }
    return {
      data: refreshExtracted(next),
      filledLabel: next.symptoms.slice(0, 40),
      ok: true,
    };
  }

  if (stepId === 'notes') {
    const note = full.notes || raw;
    next.notes = next.notes ? `${next.notes}. ${note}` : note;
    return { data: refreshExtracted(next), filledLabel: note.slice(0, 40), ok: true };
  }

  if (stepId === 'pregnant') {
    const yn = parseYesNoLoose(text);
    if (yn === null && !/गर्भवती|गरोदर|pregnant/i.test(text)) {
      return { data: current, filledLabel: null, ok: false };
    }
    next.pregnant = yn === true || (/गर्भवती|गरोदर|pregnant/i.test(text) && yn !== false);
    return {
      data: refreshExtracted(next),
      filledLabel: next.pregnant ? 'Pregnant: Yes' : 'Pregnant: No',
      ok: true,
    };
  }

  if (stepId === 'vaccinationDue') {
    const yn = parseYesNoLoose(text);
    if (yn === null && !/लस|टीका|vaccine|due|बाकी/i.test(text)) {
      return { data: current, filledLabel: null, ok: false };
    }
    next.vaccinationDue =
      yn === true || (/लस|टीका|vaccine/i.test(text) && /बाकी|due|pending/i.test(text));
    if (yn === false) next.vaccinationDue = false;
    return {
      data: refreshExtracted(next),
      filledLabel: next.vaccinationDue ? 'Vaccine: Due' : 'Vaccine: No',
      ok: true,
    };
  }

  if (stepId === 'malnutritionRisk') {
    const yn = parseYesNoLoose(text);
    if (yn === null && !/कुपोषण|malnutrition|underweight|कम वजन/i.test(text)) {
      return { data: current, filledLabel: null, ok: false };
    }
    next.malnutritionRisk =
      yn === true || /कुपोषण|malnutrition|underweight|कम वजन/i.test(text);
    if (yn === false) next.malnutritionRisk = false;
    return {
      data: refreshExtracted(next),
      filledLabel: next.malnutritionRisk ? 'Malnutrition: Yes' : 'Malnutrition: No',
      ok: true,
    };
  }

  if (stepId === 'highRisk') {
    const yn = parseYesNoLoose(text);
    if (yn === null && !/high risk|हाई रिस्क|जोखिम|गंभीर/i.test(text)) {
      return { data: current, filledLabel: null, ok: false };
    }
    next.highRisk = yn === true || /high risk|हाई रिस्क|जोखिम|गंभीर/i.test(text);
    if (yn === false) next.highRisk = false;
    return {
      data: refreshExtracted(next),
      filledLabel: next.highRisk ? 'High Risk: Yes' : 'High Risk: No',
      ok: true,
    };
  }

  if (stepId === 'followUp') {
    const noFollow = /नहीं|नाही|nahi|no\b|जरूरत नहीं|गरज नाही/i.test(text);
    if (noFollow && !/[0-9]/.test(text)) {
      next.followUpNeeded = false;
      return { data: refreshExtracted(next), filledLabel: 'No follow-up', ok: true };
    }
    if (full.followUpNeeded) {
      next.followUpNeeded = true;
      next.followUpDays = full.followUpDays;
    } else {
      const daysStr = extractNumber(text, 1, 90, false);
      next.followUpNeeded = true;
      if (daysStr) {
        const days = parseInt(daysStr, 10);
        if ([3, 7, 14, 30].includes(days)) next.followUpDays = days;
        else if (days <= 5) next.followUpDays = 3;
        else if (days <= 10) next.followUpDays = 7;
        else if (days <= 21) next.followUpDays = 14;
        else next.followUpDays = 30;
      } else {
        next.followUpDays = 7;
      }
    }
    return {
      data: refreshExtracted(next),
      filledLabel: `Follow-up ${next.followUpDays}d`,
      ok: true,
    };
  }

  return { data: current, filledLabel: null, ok: false };
}

/**
 * Intelligent multilingual clinical entity extractor for ASHA and ANM health workers.
 * Supports Hindi (हिन्दी), Marathi (मराठी), Hinglish, and English speech transcripts.
 */
export function parseVoiceClinicalData(speechText: string): ParsedClinicalVoiceData {
  const text = normalizeSpeechText(speechText);
  const result = emptyVoiceData();
  if (!text) return result;

  const bpMatch =
    text.match(/(?:बीपी|bp|blood\s*pressure)?\s*([0-9]{2,3})\s*(?:[\/]|बाई|by|over|आणि|and)\s*([0-9]{2,3})/i) ||
    text.match(/\b([0-9]{2,3})\s*[\/]\s*([0-9]{2,3})\b/);

  if (bpMatch) {
    const sys = parseInt(bpMatch[1], 10);
    const dia = parseInt(bpMatch[2], 10);
    if (sys >= 60 && sys <= 250 && dia >= 40 && dia <= 150) {
      result.bp = `${sys}/${dia}`;
      result.extractedItems.push(`BP: ${result.bp}`);
    }
  }

  const tempMatch =
    text.match(
      /(?:तापमान|temp(?:erature)?|बुखार\s*(?:है\s*)?(?:लगभग)?|fever)\s*(?:is|है|आहे|=|:)?\s*([9][5-9](?:\.[0-9])?|1[0-1][0-9](?:\.[0-9])?)/i
    ) ||
    text.match(
      /\b([9][5-9](?:\.[0-9])?|1[0-1][0-9](?:\.[0-9])?)\s*(?:डिग्री|degree|°\s*f|°f|fahrenheit)/i
    );
  if (tempMatch) {
    result.temperature = tempMatch[1];
    result.extractedItems.push(`Temp: ${result.temperature}°F`);
  }

  const pulseMatch = text.match(
    /(?:पल्स|नब्ज|pulse|heart\s*rate|हार्ट\s*रेट)\s*(?:is|है|आहे|=|:)?\s*([4-9][0-9]|1[0-9]{2})/i
  );
  if (pulseMatch) {
    result.pulse = pulseMatch[1];
    result.extractedItems.push(`Pulse: ${result.pulse} bpm`);
  }

  const spo2Match = text.match(
    /(?:spo2|oxygen|ऑक्सीजन|ऑक्सिजन)\s*(?:is|है|आहे|=|:)?\s*([7-9][0-9]|100)\s*(?:%|टक्के|प्रतिशत)?/i
  );
  if (spo2Match) {
    result.spo2 = spo2Match[1];
    result.extractedItems.push(`SpO2: ${result.spo2}%`);
  }

  const weightMatch =
    text.match(/(?:वजन|weight)?\s*([1-9][0-9](?:\.[0-9])?)\s*(?:किलो|kg|kilos)/i) ||
    text.match(/(?:वजन|weight)\s*(?:is|है|आहे|=|:)?\s*([1-9][0-9](?:\.[0-9])?)/i);
  if (weightMatch) {
    result.weight = weightMatch[1];
    result.extractedItems.push(`Weight: ${result.weight} kg`);
  }

  const isNegPregnant = /not pregnant|प्रेगनेंट नहीं|गरोदर नाही|गर्भवती नहीं|non[- ]pregnant/i.test(text);
  if (!isNegPregnant && /गर्भवती|गरोदर|pregnant|pregnancy|मातृ|anc|dhatri|pet se/i.test(text)) {
    result.pregnant = true;
    result.extractedItems.push('Pregnant: Yes');
  }

  if (
    /लस|टीका|vaccine|vaccination|लसीकरण|टीकाकरण|teeka/i.test(text) &&
    /बाकी|due|pending|देना है|द्यायची आहे|नियमित|देणे|baki/i.test(text)
  ) {
    result.vaccinationDue = true;
    result.extractedItems.push('Vaccine: Due');
  }

  if (/कुपोषण|malnutrition|अंडरवेट|कम वजन|underweight|malnourished|पोषण कमी|kamjor|kamzor/i.test(text)) {
    result.malnutritionRisk = true;
    result.extractedItems.push('Malnutrition: Risk');
  }

  if (/high risk|हाई रिस्क|गंभीर|धोकादायक|critical|जोखिम|धोका|khatra/i.test(text)) {
    result.highRisk = true;
    result.extractedItems.push('High Risk: Yes');
  }

  const detectedSymptoms: string[] = [];
  if (/बुखार|ताप|fever|high temp|bukhar|badan garam/i.test(text)) detectedSymptoms.push('Fever (ताप/बुखार)');
  if (/सिरदर्द|डोकेदुखी|headache|sar.*dard|sir.*dard|dokedukhi/i.test(text)) detectedSymptoms.push('Headache (सिरदर्द)');
  if (/चक्कर|chakkar|giddiness|dizziness/i.test(text)) detectedSymptoms.push('Dizziness (चक्कर)');
  if (/खांसी|खोकला|cough|khasi/i.test(text)) detectedSymptoms.push('Cough (खांसी)');
  if (/सर्दी|cold|chills|शिंका|zukam|sardi/i.test(text)) detectedSymptoms.push('Cold/Chills (सर्दी)');
  if (/कमजोरी|अशक्तपणा|weakness|fatigue|थकावट|kamzori|kamjori/i.test(text)) detectedSymptoms.push('Weakness (कमजोरी)');
  if (/उल्टी|मळमळ|vomiting|nausea|ulti|vomit/i.test(text)) detectedSymptoms.push('Vomiting/Nausea (उल्टी)');
  if (/बदन दर्द|अंगदुखी|body pain|bodyache|badan dard/i.test(text)) detectedSymptoms.push('Body Pain (बदन दर्द)');
  if (/सूजन|सूज|swelling|edema|sujan|soojan/i.test(text)) detectedSymptoms.push('Swelling (सूजन)');
  if (/दस्त|अतिसार|diarrhea|loose motion|dast|julab/i.test(text)) detectedSymptoms.push('Diarrhea (दस्त)');
  if (/सांस.*फूल|दम.*लाग|breathless|shortness of breath|saans.*phool|dum lagna/i.test(text))
    detectedSymptoms.push('Breathing Difficulty (सांस फूलना)');
  if (/छाती.*दर्द|छातीत दुखणे|chest.*pain|seene.*dard|chhati.*dard/i.test(text))
    detectedSymptoms.push('Chest Pain (छाती में दर्द)');
  if (/खून|रक्तस्राव|bleeding|khoon/i.test(text)) detectedSymptoms.push('Bleeding (रक्तस्राव)');
  if (/झटके|दौरे|convulsions|fits|seizure|jhatke/i.test(text)) detectedSymptoms.push('Convulsions (झटके/दौरे)');

  if (detectedSymptoms.length > 0) {
    result.symptoms = detectedSymptoms.join(', ');
    result.extractedItems.push(`Symptoms: ${result.symptoms}`);
  }

  const followUpMatch =
    text.match(/([0-9]+)\s*(?:दिन|दिवस|days?)\s*(?:बाद|नंतर|follow\s*up)/i) ||
    text.match(/follow\s*up\s*(?:in\s*)?([0-9]+)\s*(?:days?)/i);

  if (followUpMatch) {
    result.followUpNeeded = true;
    const days = parseInt(followUpMatch[1], 10);
    if ([3, 7, 14, 30].includes(days)) result.followUpDays = days;
    else if (days <= 5) result.followUpDays = 3;
    else if (days <= 10) result.followUpDays = 7;
    else if (days <= 21) result.followUpDays = 14;
    else result.followUpDays = 30;
    result.extractedItems.push(`Follow-up: ${result.followUpDays} days`);
  } else if (/follow up|फॉलोअप|पुन्हा भेट|पुढील तपासणी/i.test(text)) {
    result.followUpNeeded = true;
    result.followUpDays = 7;
    result.extractedItems.push('Follow-up: 7 days');
  }

  const notesList: string[] = [];
  if (/paracetamol|पैरासिटामोल|क्रोसिन|crocin/i.test(text)) notesList.push('Paracetamol prescribed');
  if (/ors|ओआरएस/i.test(text)) notesList.push('Advised ORS hydration');
  if (/iron|आयरन|फॉलिक|folic/i.test(text)) notesList.push('Iron & Folic acid tablets provided');
  if (/आराम|rest|विश्रांती/i.test(text)) notesList.push('Advised adequate bed rest');
  if (/डॉक्टर|hospital|referral|दाखल/i.test(text)) notesList.push('Referred to Primary Health Centre (PHC)');

  if (notesList.length > 0) {
    result.notes = notesList.join('. ');
    result.extractedItems.push(`Notes: ${result.notes}`);
  }

  const summaryParts: string[] = [];
  if (result.bp) summaryParts.push(`बीपी ${result.bp}`);
  if (result.temperature) summaryParts.push(`तापमान ${result.temperature}`);
  if (result.weight) summaryParts.push(`वजन ${result.weight} किलो`);
  if (result.pulse) summaryParts.push(`पल्स ${result.pulse}`);
  if (result.symptoms) summaryParts.push(`लक्षणे नोंदवली`);
  if (result.pregnant) summaryParts.push(`गरोदर माता`);

  result.spokenSummary =
    summaryParts.length > 0
      ? `${summaryParts.join(', ')} फॉर्ममध्ये भरले गेले आहे.`
      : 'माहिती फॉर्ममध्ये भरली गेली आहे.';

  return result;
}
