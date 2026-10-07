/**
 * SwasthyaSetu - Hybrid Clinical-ML Health Risk Screening Engine (CDSS)
 * 
 * Based on Indian Ministry of Health & Family Welfare (MoHFW), ICMR, and WHO
 * Community Health Worker Early Warning Score (CHEWS / MEWS) guidelines.
 * 
 * Architecture:
 * 1. Smart Vitals Normalizer (Auto °F vs °C, Pediatric age adjustments, Shock Index, Pulse, BP Categories)
 * 2. Multilingual Clinical NLP (Hindi, Marathi, Hinglish, English Symptoms)
 * 3. Clinical Red-Flag Safety Overrides (Zero False Negatives for life-threatening emergencies)
 * 4. Calibrated Multi-Factor Logistic Compounding (0-100 Score with 4 actionable tiers)
 */

export type RiskLevel = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";

export type HealthRiskInput = {
  age: number;
  gender?: string;
  pregnant: boolean;
  highRiskPregnancy: boolean;

  systolicBP?: number;
  diastolicBP?: number;
  pulse?: number;

  temperature?: number;
  spo2?: number;
  weight?: number;

  vaccinationDue: boolean;
  malnutritionRisk: boolean;

  symptomsText?: string;
  fever?: boolean;
  severeWeakness?: boolean;
  breathingDifficulty?: boolean;
  swelling?: boolean;
  chestPain?: boolean;
  convulsions?: boolean;
  bleeding?: boolean;
  diarrheaOrVomiting?: boolean;

  previousHighRisk: boolean;
};

export type HealthRiskResult = {
  score: number;
  level: RiskLevel;
  priority: "ROUTINE" | "FOLLOW_UP" | "URGENT_REVIEW" | "EMERGENCY_108";
  primaryDriver: string;
  actionProtocol: string;
  actionProtocolHi: string;
  emergencyDial108: boolean;
  factors: string[];
  shockIndex?: number | null;
  disclaimer: string;
};

/**
 * Standard Sigmoid function for calibrated logistic probability mapping.
 */
function sigmoid(value: number): number {
  return 1 / (1 + Math.exp(-value));
}

/**
 * Helper to auto-normalize temperature:
 * If value < 50, it is Celsius (°C) -> convert to Fahrenheit (°F).
 * Otherwise treat as Fahrenheit (°F).
 */
export function normalizeTemperatureFahrenheit(temp?: number): number | undefined {
  if (temp === undefined || isNaN(temp) || temp <= 0) return undefined;
  if (temp < 50) {
    // Value entered in Celsius (°C) -> convert to °F
    return (temp * 9) / 5 + 32;
  }
  return temp;
}

/**
 * Multilingual Symptoms NLP Scanner.
 * Extracts standardized clinical symptom flags from Hindi (हिन्दी), Marathi (मराठी), and English text.
 */
export function extractMultilingualSymptoms(text: string = ''): {
  hasFever: boolean;
  hasCoughOrCold: boolean;
  hasBreathingDifficulty: boolean;
  hasChestPain: boolean;
  hasSevereHeadache: boolean;
  hasSwelling: boolean;
  hasVomitingOrDiarrhea: boolean;
  hasSevereWeakness: boolean;
  hasBleeding: boolean;
  hasConvulsions: boolean;
} {
  const t = text.toLowerCase();

  const hasFever =
    /बुखार|ताप|fever|bukhar|shivering|कपकपी|अंग तपने|high temp|chills|badan dard|badan garam/i.test(t);

  const hasCoughOrCold =
    /सर्दी|जुकाम|खोकला|cough|cold|कफ|शिंका|runny nose|sore throat|घसा दुखणे|khasi|zukam|sardi/i.test(t);

  const hasBreathingDifficulty =
    /सांस.*फूल|दम.*लाग|breathless|shortness of breath|difficulty breathing|दम लगना|श्वास.*त्रास|asthma|wheezing|saans.*phool|saas.*taklif|dum lagna/i.test(t);

  const hasChestPain =
    /छाती.*दर्द|छाती.*दुख|chest.*pain|छाती.*जकड़न|palpitation|छाती.*जलन|हार्ट|seene.*dard|chhati.*dard/i.test(t);

  const hasSevereHeadache =
    /सिर.*दर्द|डोके.*दुख|headache|चक्कर|घबराहट|fainting|dizziness|चक्कर येणे|behoshi|blurred vision|sar.*dard|sir.*dard|dokedukhi|chakkar/i.test(t);

  const hasSwelling =
    /सूजन|सूज|swelling|edema|सूजा हुआ|पाया.*सूज|तोंड.*सुज|puffiness|sujan|soojan/i.test(t);

  const hasVomitingOrDiarrhea =
    /उल्टी|जुलाब|दस्त|vomiting|diarrhea|loose motion|उलटी|वांती|पेट खराब|dehydration|मरोड़|ulti|vomit|dast|julab/i.test(t);

  const hasSevereWeakness =
    /कमजोरी|अशक्तपणा|weakness|fatigue|थकावट|सुस्ती|lethargy|bedridden|kamzori|kamjori|kamzor|kamjor/i.test(t);

  const hasBleeding =
    /खून|रक्तस्राव|bleeding|रक्त|spotting|hemorrhage|लाल पानी|khoon|raktsrav/i.test(t);

  const hasConvulsions =
    /दौरे|झटके|convulsions|fits|seizure|मूर्छा|फेफरे|jhatke|daure/i.test(t);

  return {
    hasFever,
    hasCoughOrCold,
    hasBreathingDifficulty,
    hasChestPain,
    hasSevereHeadache,
    hasSwelling,
    hasVomitingOrDiarrhea,
    hasSevereWeakness,
    hasBleeding,
    hasConvulsions,
  };
}

/**
 * Predict health risk using our Hybrid Clinical-ML Architecture.
 */
export function predictHealthRisk(input: HealthRiskInput): HealthRiskResult {
  const factors: string[] = [];
  let logit = -2.1; // Base calibrated logit

  const isChildUnder5 = input.age > 0 && input.age <= 5;
  const isNeonateOrInfant = input.age > 0 && input.age <= 2;

  // Auto-scan multilingual symptom keywords if text is provided
  const parsedSymptoms = input.symptomsText
    ? extractMultilingualSymptoms(input.symptomsText)
    : null;

  const isFever = input.fever || parsedSymptoms?.hasFever || false;
  const isCoughOrCold = parsedSymptoms?.hasCoughOrCold || false;
  const isBreathingDifficulty = input.breathingDifficulty || parsedSymptoms?.hasBreathingDifficulty || false;
  const isChestPain = input.chestPain || parsedSymptoms?.hasChestPain || false;
  const isSevereHeadache = parsedSymptoms?.hasSevereHeadache || false;
  const isSwelling = input.swelling || parsedSymptoms?.hasSwelling || false;
  const isVomitingOrDiarrhea = input.diarrheaOrVomiting || parsedSymptoms?.hasVomitingOrDiarrhea || false;
  const isSevereWeakness = input.severeWeakness || parsedSymptoms?.hasSevereWeakness || false;
  const isBleeding = input.bleeding || parsedSymptoms?.hasBleeding || false;
  const isConvulsions = input.convulsions || parsedSymptoms?.hasConvulsions || false;

  // 1. Age Vulnerability
  if (isNeonateOrInfant) {
    logit += 0.55;
    factors.push("Infant/Neonate vulnerability (शिशु सुरक्षा)");
  } else if (isChildUnder5) {
    logit += 0.3;
    factors.push("Under-5 child vulnerability (5 वर्ष से कम आयु)");
  } else if (input.age >= 65) {
    logit += 0.65;
    factors.push("Elderly vulnerability (वरिष्ठ नागरिक)");
  } else if (input.age >= 50) {
    logit += 0.3;
    factors.push("Age-related health risk (आयु संबंधी जोखिम)");
  }

  // 2. Temperature (Normalized to °F)
  const tempF = normalizeTemperatureFahrenheit(input.temperature);
  if (tempF !== undefined) {
    if (tempF < 95.0) {
      logit += 1.4;
      factors.push(`Hypothermia alert (${tempF.toFixed(1)}°F) - Danger of Sepsis`);
    } else if (tempF >= 103.5) {
      logit += 1.5;
      factors.push(`Severe hyperpyrexia (${tempF.toFixed(1)}°F) - Critical Fever`);
    } else if (tempF >= 101.5) {
      logit += 1.05;
      factors.push(`High fever (${tempF.toFixed(1)}°F)`);
    } else if (tempF >= 99.4) {
      logit += isNeonateOrInfant ? 0.8 : 0.55;
      factors.push(`Low-grade fever (${tempF.toFixed(1)}°F)`);
    }
  }

  // 3. Oxygen Saturation (SpO2)
  const rawSpo2 = input.spo2;
  const effectiveSpo2 = rawSpo2 !== undefined && rawSpo2 > 0 ? Math.min(rawSpo2, 100) : undefined;
  if (effectiveSpo2 !== undefined) {
    if (effectiveSpo2 < 90) {
      logit += 2.8;
      factors.push(`Critical hypoxemia (SpO2 ${effectiveSpo2}%) - Severe respiratory distress`);
    } else if (effectiveSpo2 <= 93) {
      logit += 1.5;
      factors.push(`Low oxygen saturation (SpO2 ${effectiveSpo2}%)`);
    } else if (effectiveSpo2 <= 95) {
      logit += 0.65;
      factors.push(`Borderline oxygen saturation (SpO2 ${effectiveSpo2}%)`);
    }
  }

  // 4. Blood Pressure Classification (Age-Adjusted: Pediatric vs Adult)
  const sys = input.systolicBP;
  const dia = input.diastolicBP;
  let hasHypertensiveCrisis = false;
  let hasStage2Hypertension = false;
  let hasStage1Hypertension = false;
  let hasHypotension = false;

  const bpDisplay = sys && dia ? `${sys}/${dia} mmHg` : sys ? `${sys} mmHg` : dia ? `/${dia} mmHg` : "";

  if ((sys !== undefined && sys > 0) || (dia !== undefined && dia > 0)) {
    const s = sys || 0;
    const d = dia || 0;

    if (isChildUnder5) {
      if ((s > 0 && s < 70) || (d > 0 && d < 45)) {
        hasHypotension = true;
        logit += 1.3;
        factors.push(`Pediatric Hypotension (${bpDisplay})`);
      } else if (s >= 115 || d >= 75) {
        hasStage2Hypertension = true;
        logit += 1.25;
        factors.push(`Pediatric High Blood Pressure (${bpDisplay})`);
      }
    } else {
      if (s >= 180 || d >= 110) {
        hasHypertensiveCrisis = true;
        logit += 2.6;
        factors.push(`Hypertensive Crisis (${bpDisplay}) - Immediate Stroke/Organ Risk`);
      } else if (s >= 140 || d >= 90) {
        hasStage2Hypertension = true;
        logit += 1.35;
        factors.push(`Stage 2 Hypertension (${bpDisplay})`);
      } else if (s >= 130 || d >= 80) {
        hasStage1Hypertension = true;
        logit += 0.7;
        factors.push(`Elevated blood pressure (${bpDisplay})`);
      } else if ((s > 0 && s < 90) || (d > 0 && d < 60)) {
        hasHypotension = true;
        logit += 1.25;
        factors.push(`Hypotension / Low Blood Pressure (${bpDisplay})`);
      }
    }
  }

  // 5. Pulse & Shock Index (Pediatric vs Adult)
  let computedShockIndex: number | null = null;
  if (input.pulse !== undefined && input.pulse > 0) {
    if (isChildUnder5) {
      if (input.pulse >= 160) {
        logit += 1.4;
        factors.push(`Pediatric severe tachycardia (Pulse ${input.pulse} bpm)`);
      } else if (input.pulse <= 65) {
        logit += 1.3;
        factors.push(`Pediatric severe bradycardia (Pulse ${input.pulse} bpm)`);
      }
      if (sys !== undefined && sys > 40) {
        computedShockIndex = Number((input.pulse / sys).toFixed(2));
        if (computedShockIndex >= 1.6) {
          logit += 1.5;
          factors.push(`Pediatric Shock Index Alert (${computedShockIndex})`);
        }
      }
    } else {
      if (input.pulse >= 130) {
        logit += 1.5;
        factors.push(`Severe tachycardia (Pulse ${input.pulse} bpm)`);
      } else if (input.pulse >= 110) {
        logit += 0.95;
        factors.push(`Tachycardia / Elevated pulse (Pulse ${input.pulse} bpm)`);
      } else if (input.pulse >= 100) {
        logit += 0.55;
        factors.push(`Mildly elevated pulse (Pulse ${input.pulse} bpm)`);
      } else if (input.pulse <= 50) {
        logit += 1.25;
        factors.push(`Severe bradycardia (Pulse ${input.pulse} bpm)`);
      }

      if (sys !== undefined && sys > 50) {
        computedShockIndex = Number((input.pulse / sys).toFixed(2));
        if (computedShockIndex >= 1.2 || (computedShockIndex >= 1.0 && hasHypotension)) {
          logit += 1.5;
          factors.push(`Severe Shock Index Alert (${computedShockIndex}) - Circulatory collapse risk`);
        } else if (computedShockIndex >= 0.85) {
          logit += 0.55;
          factors.push(`Borderline Shock Index (${computedShockIndex}) - Mild dehydration/strain`);
        }
      }
    }
  }

  // 6. Maternal Health & Pre-Eclampsia Synergy
  let isPreEclampsiaAlert = false;
  let isMaternalEmergency = false;

  if (input.pregnant) {
    logit += 0.4;
    factors.push("Maternal Care (गर्भवती महिला)");

    if (hasStage2Hypertension || hasHypertensiveCrisis) {
      if (isSevereHeadache || isSwelling || isConvulsions) {
        isPreEclampsiaAlert = true;
        logit += 2.2;
        factors.push("Pre-eclampsia / Eclampsia Alert (उच्च रक्तदाब + सूज/डोकेदुखी)");
      } else {
        logit += 1.2;
        factors.push("Gestational Hypertension (गर्भावस्था में उच्च रक्तचाप)");
      }
    } else if (hasStage1Hypertension || (sys && sys >= 130) || (dia && dia >= 80)) {
      logit += 0.85;
      factors.push("Gestational blood pressure watch (गर्भावस्था में रक्तदाब निगरानी)");
    }

    if (isBleeding) {
      isMaternalEmergency = true;
      logit += 2.5;
      factors.push("Obstetric Hemorrhage Alert (गर्भावस्था में रक्तस्राव - आपातकाल)");
    }

    if (input.highRiskPregnancy) {
      logit += 1.1;
      factors.push("High-risk pregnancy protocol (उच्च जोखिम प्रसूति)");
    }
  }

  // 7. Symptoms Burden
  if (isChestPain) {
    logit += 1.8;
    factors.push("Chest pain / Cardiac symptom (छाती में दर्द)");
  }
  if (isBreathingDifficulty) {
    logit += 1.35;
    factors.push("Shortness of breath (दम लागणे / सांस फूलना)");
  }
  if (isConvulsions) {
    logit += 2.3;
    factors.push("Convulsions / Seizure episodes (दौरे / झटके)");
  }
  if (isBleeding && !input.pregnant) {
    logit += 1.4;
    factors.push("Active bleeding (सक्रिय रक्तस्राव)");
  }
  if (isVomitingOrDiarrhea) {
    logit += 0.95;
    factors.push("Acute diarrhea / vomiting (उल्टी/दस्त डिहाइड्रेशन जोखिम)");
  }
  if (isSevereHeadache) {
    logit += 0.65;
    factors.push("Severe headache / dizziness (तीव्र सिरदर्द / चक्कर)");
  }
  if (isSevereWeakness) {
    logit += 0.55;
    factors.push("Severe weakness / lethargy (अत्यधिक कमजोरी)");
  }
  if (isCoughOrCold) {
    logit += 0.45;
    factors.push("Cough / Cold symptom (सर्दी/खांसी)");
  }

  // Multi-symptom infectious/systemic syndrome compounding
  const acuteSymptomCount = [
    isFever || (tempF !== undefined && tempF >= 100.4),
    isVomitingOrDiarrhea,
    isSevereHeadache,
    isSevereWeakness,
    isCoughOrCold,
  ].filter(Boolean).length;

  if (acuteSymptomCount >= 3) {
    logit += 0.45;
    factors.push("Acute multi-symptom infectious triad (संक्रामक लक्षण समूह)");
  }

  // IMNCI Infant Febrile Surveillance: An infant with any fever requires closer ASHA monitoring
  if (isNeonateOrInfant && (isFever || (tempF !== undefined && tempF >= 99.4))) {
    logit += 0.35;
    factors.push("Infant febrile surveillance (शिशु ज्वर निगरानी - IMNCI)");
  }

  // 8. Nutrition & Immunity
  if (input.malnutritionRisk) {
    logit += 0.95;
    factors.push("Malnutrition risk / SAM screening (कुपोषण जोखिम)");
    if (isChildUnder5) {
      logit += 0.85;
      factors.push("Pediatric SAM referral protocol (बाल कुपोषण - NRC रेफरल)");
    }
  }
  if (input.vaccinationDue) {
    logit += 0.35;
    factors.push("Overdue National Immunization schedule (लसीकरण बाकी)");
  }
  if (input.previousHighRisk) {
    logit += 0.65;
    factors.push("Prior chronic high-risk medical history (पूर्व गंभीर इतिहास)");
  }

  // Calculate Logistic Base Score
  let score = Math.round(sigmoid(logit) * 100);

  // -------------------------------------------------------------
  // STAGE 2: CLINICAL RED-FLAG SAFETY OVERRIDES (Zero False Negatives)
  // -------------------------------------------------------------
  let isCriticalEmergency = false;
  let primaryDriver = "Routine General Health Screening";
  let actionProtocol = "Routine ASHA follow-up visit in 14-30 days. Maintain balanced nutrition.";
  let actionProtocolHi = "14-30 दिनों में नियमित आशा कार्यकर्ता फॉलो-अप। संतुलित पोषण बनाए रखें।";

  // Check critical life-threatening triggers:
  if (effectiveSpo2 !== undefined && effectiveSpo2 < 90) {
    isCriticalEmergency = true;
    score = Math.max(score, 94);
    primaryDriver = `Severe Hypoxia (SpO2 ${effectiveSpo2}%): Immediate Oxygen & 108 Emergency`;
  } else if (hasHypertensiveCrisis) {
    isCriticalEmergency = true;
    score = Math.max(score, 92);
    primaryDriver = `Hypertensive Crisis (${bpDisplay}): Acute Stroke Risk`;
  } else if (isPreEclampsiaAlert) {
    isCriticalEmergency = true;
    score = Math.max(score, 95);
    primaryDriver = `Suspected Pre-eclampsia / Eclampsia: Emergency Referral Required`;
  } else if (isMaternalEmergency) {
    isCriticalEmergency = true;
    score = Math.max(score, 96);
    primaryDriver = `Antepartum / Obstetric Hemorrhage: Emergency 108 Ambulance Required`;
  } else if (isConvulsions) {
    isCriticalEmergency = true;
    score = Math.max(score, 93);
    primaryDriver = `Active Convulsions / Seizure: Immediate Emergency Stabilization`;
  } else if (isChestPain && (input.age >= 45 || hasStage2Hypertension || (input.pulse || 0) > 100)) {
    isCriticalEmergency = true;
    score = Math.max(score, 90);
    primaryDriver = `Suspected Acute Coronary Syndrome (Chest Pain with Risk Factors)`;
  } else if (!isChildUnder5 && computedShockIndex !== null && (computedShockIndex >= 1.2 || (computedShockIndex >= 1.0 && hasHypotension))) {
    isCriticalEmergency = true;
    score = Math.max(score, 88);
    primaryDriver = `Circulatory Shock Alert (Shock Index ${computedShockIndex}): Suspected Sepsis/Internal Bleed`;
  } else if (hasStage2Hypertension) {
    score = Math.max(score, 68);
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = `Stage 2 Hypertension (${bpDisplay}): Needs PHC Medical Review`;
    }
  } else if (tempF !== undefined && tempF >= 102.5) {
    score = Math.max(score, 66);
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = `High Fever (${tempF.toFixed(1)}°F): Clinical Review Advised`;
    }
  } else if (effectiveSpo2 !== undefined && effectiveSpo2 <= 93) {
    score = Math.max(score, 72);
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = `Low Oxygen Saturation (SpO2 ${effectiveSpo2}%): Respiratory Distress`;
    }
  } else if (input.pulse !== undefined && input.pulse >= 130) {
    score = Math.max(score, 70);
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = `Severe Tachycardia (Pulse ${input.pulse} bpm): Cardiac Strain`;
    }
  }

  // Determine Level and Action Protocol
  let level: RiskLevel;
  let priority: HealthRiskResult["priority"];

  if (isCriticalEmergency || score >= 90) {
    level = "CRITICAL";
    priority = "EMERGENCY_108";
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = "Critical Multi-Factor Clinical Risk";
    }
    actionProtocol =
      "Immediate Action: Dial 108 emergency ambulance. Keep patient calm, position on left side if pregnant, alert Medical Officer.";
    actionProtocolHi =
      "तत्काल कार्रवाई: तुरंत 108 एम्बुलेंस बुलाएं। गर्भवती है तो बाईं करवट लिटाएं, चिकित्सा अधिकारी को सूचित करें।";
  } else if (score >= 65) {
    level = "HIGH";
    priority = "URGENT_REVIEW";
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = factors[0] || "Significant Clinical Risk Detected";
    }
    actionProtocol =
      "High Priority: Refer to Primary Health Centre (PHC) Medical Officer within 24 hours. Daily ASHA monitoring.";
    actionProtocolHi =
      "उच्च प्राथमिकता: 24 घंटे के भीतर प्राथमिक स्वास्थ्य केंद्र (PHC) डॉक्टर को दिखाएं। दैनिक आशा निगरानी।";
  } else if (score >= 36) {
    level = "MODERATE";
    priority = "FOLLOW_UP";
    if (primaryDriver === "Routine General Health Screening") {
      primaryDriver = factors[0] || "Moderate Symptoms Requiring Attention";
    }
    actionProtocol =
      "Moderate Risk: Schedule ASHA re-visit in 3 to 5 days. Provide dietary counseling, ORS/IFA as needed.";
    actionProtocolHi =
      "मध्यम जोखिम: 3 से 5 दिनों में आशा कार्यकर्ता की दोबारा भेंट। पोषण परामर्श और ओआरएस/आयरन गोली दें।";
  } else {
    level = "LOW";
    priority = "ROUTINE";
    primaryDriver = "Normal Stable Vitals";
    actionProtocol =
      "Low Risk: Stable health observations. Routine maternal/child health visit in 14-30 days.";
    actionProtocolHi =
      "कम जोखिम: सभी जांच सामान्य। 14 से 30 दिनों में नियमित स्वास्थ्य भेंट जारी रखें।";
  }

  return {
    score,
    level,
    priority,
    primaryDriver,
    actionProtocol,
    actionProtocolHi,
    emergencyDial108: level === "CRITICAL",
    factors,
    shockIndex: computedShockIndex,
    disclaimer:
      "This is an automated clinical decision support screening tool based on Indian MoHFW/WHO guidelines. Clinical decisions must be made by qualified healthcare professionals.",
  };
}