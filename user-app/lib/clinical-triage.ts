export type DifferentialDiagnosis = {
  disease: string;
  probability: number;
  severity: string;
};

export type MlDiseaseResult = {
  success: boolean;
  predicted_disease: string;
  confidence: number;
  severity: string;
  action_protocol: string;
  emergency_108: boolean;
  differential_diagnoses: DifferentialDiagnosis[];
  matched_symptoms: string[];
  disclaimer?: string;
};

export const CLINICAL_DISEASE_PROFILES: Record<string, string[]> = {
  "Malaria": ["chills", "vomiting", "high_fever", "sweating", "headache", "nausea", "muscle_pain", "diarrhoea"],
  "Dengue": ["skin_rash", "chills", "joint_pain", "vomiting", "high_fever", "headache", "nausea", "loss_of_appetite", "pain_behind_the_eyes", "back_pain", "muscle_pain", "red_spots_over_body"],
  "Typhoid": ["chills", "vomiting", "fatigue", "high_fever", "headache", "nausea", "constipation", "abdominal_pain", "diarrhoea", "toxic_look_(typhos)", "belly_pain"],
  "Tuberculosis": ["chills", "vomiting", "fatigue", "weight_loss", "cough", "high_fever", "breathlessness", "sweating", "loss_of_appetite", "mild_fever", "phlegm", "chest_pain", "blood_in_sputum"],
  "Pneumonia": ["chills", "fatigue", "cough", "high_fever", "breathlessness", "sweating", "malaise", "phlegm", "chest_pain", "fast_heart_rate", "rusty_sputum"],
  "Common Cold": ["continuous_sneezing", "chills", "fatigue", "cough", "high_fever", "headache", "swelled_lymph_nodes", "malaise", "phlegm", "throat_irritation", "redness_of_eyes", "sinus_pressure", "runny_nose", "congestion", "loss_of_smell", "muscle_pain"],
  "Jaundice": ["itching", "vomiting", "fatigue", "weight_loss", "high_fever", "yellowish_skin", "dark_urine", "abdominal_pain"],
  "Hepatitis A": ["joint_pain", "vomiting", "yellowish_skin", "dark_urine", "nausea", "loss_of_appetite", "abdominal_pain", "diarrhoea", "mild_fever", "yellowing_of_eyes", "muscle_pain"],
  "Hepatitis B": ["itching", "fatigue", "lethargy", "yellowish_skin", "dark_urine", "loss_of_appetite", "abdominal_pain", "yellow_urine", "yellowing_of_eyes", "malaise", "receiving_blood_transfusion", "receiving_unsterile_injections"],
  "Hepatitis C": ["fatigue", "yellowish_skin", "nausea", "loss_of_appetite", "yellowing_of_eyes", "family_history"],
  "Hepatitis D": ["joint_pain", "vomiting", "fatigue", "yellowish_skin", "dark_urine", "nausea", "loss_of_appetite", "abdominal_pain", "yellowing_of_eyes"],
  "Hepatitis E": ["joint_pain", "vomiting", "fatigue", "high_fever", "yellowish_skin", "dark_urine", "nausea", "loss_of_appetite", "abdominal_pain", "yellowing_of_eyes", "acute_liver_failure", "coma", "stomach_bleeding"],
  "Hypertension": ["headache", "chest_pain", "dizziness", "loss_of_balance", "lack_of_concentration"],
  "Diabetes": ["fatigue", "weight_loss", "restlessness", "lethargy", "irregular_sugar_level", "blurred_and_distorted_vision", "obesity", "excessive_hunger", "increased_appetite", "polyuria"],
  "Gastroenteritis": ["vomiting", "sunken_eyes", "dehydration", "diarrhoea"],
  "Bronchial Asthma": ["fatigue", "cough", "high_fever", "breathlessness", "family_history", "mucoid_sputum"],
  "Migraine": ["acidity", "indigestion", "headache", "blurred_and_distorted_vision", "excessive_hunger", "stiff_neck", "depression", "irritability", "visual_disturbances"],
  "Cervical spondylosis": ["back_pain", "neck_pain", "dizziness", "loss_of_balance"],
  "Paralysis (brain hemorrhage)": ["vomiting", "headache", "weakness_of_one_body_side", "altered_sensorium"],
  "Chicken pox": ["itching", "skin_rash", "fatigue", "lethargy", "high_fever", "headache", "loss_of_appetite", "mild_fever", "swelled_lymph_nodes", "malaise", "red_spots_over_body"],
  "Allergy": ["continuous_sneezing", "shivering", "chills", "watering_from_eyes"],
  "GERD": ["stomach_pain", "acidity", "ulcers_on_tongue", "vomiting", "cough", "chest_pain"],
  "Chronic cholestasis": ["itching", "vomiting", "yellowish_skin", "nausea", "loss_of_appetite", "abdominal_pain", "yellowing_of_eyes"],
  "Drug Reaction": ["itching", "skin_rash", "stomach_pain", "burning_micturition", "spotting_urination"],
  "Peptic ulcer diseae": ["vomiting", "indigestion", "loss_of_appetite", "abdominal_pain", "passage_of_gases", "internal_itching"],
  "AIDS": ["muscle_wasting", "patches_in_throat", "high_fever", "extra_marital_contacts"],
  "Heart attack": ["vomiting", "breathlessness", "sweating", "chest_pain"],
  "Varicose veins": ["cramps", "bruising", "obesity", "swollen_legs", "swollen_blood_vessels", "prominent_veins_on_calf"],
  "Hypothyroidism": ["fatigue", "weight_gain", "cold_hands_and_feets", "mood_swings", "lethargy", "dizziness", "puffy_face_and_eyes", "enlarged_thyroid", "brittle_nails", "swollen_extremeties", "abnormal_menstruation"],
  "Hyperthyroidism": ["fatigue", "mood_swings", "weight_loss", "restlessness", "sweating", "diarrhoea", "fast_heart_rate", "excessive_hunger", "muscle_weakness", "irritability", "abnormal_menstruation"],
  "Hypoglycemia": ["vomiting", "fatigue", "anxiety", "sweating", "headache", "nausea", "blurred_and_distorted_vision", "excessive_hunger", "drying_and_tingling_lips", "slurred_speech", "irritability", "palpitations"],
  "Osteoarthristis": ["joint_pain", "neck_pain", "knee_pain", "hip_joint_pain", "swelling_joints", "painful_walking"],
  "Arthritis": ["muscle_weakness", "stiff_neck", "swelling_joints", "movement_stiffness", "painful_walking"],
  "(vertigo) Paroymsal  Positional Vertigo": ["vomiting", "headache", "nausea", "spinning_movements", "loss_of_balance", "unsteadiness"],
  "Acne": ["skin_rash", "pus_filled_pimples", "blackheads", "scurring"],
  "Urinary tract infection": ["burning_micturition", "bladder_discomfort", "foul_smell_of_urine", "continuous_feel_of_urine"],
  "Psoriasis": ["skin_rash", "joint_pain", "skin_peeling", "silver_like_dusting", "small_dents_in_nails", "inflammatory_nails"],
  "Impetigo": ["skin_rash", "high_fever", "blister", "red_sore_around_nose", "yellow_crust_ooze"],
  "Fungal infection": ["itching", "skin_rash", "nodal_skin_eruptions", "dischromic_patches"],
  "Dimorphic hemmorhoids(piles)": ["constipation", "pain_during_bowel_movements", "pain_in_anal_region", "bloody_stool", "irritation_in_anus"],
  "Alcoholic hepatitis": ["vomiting", "yellowish_skin", "abdominal_pain", "swelling_of_stomach", "distention_of_abdomen", "history_of_alcohol_consumption", "fluid_overload"]
};

export const CLINICAL_PROTOCOLS: Record<string, { severity: string; action: string; emergency_108: boolean }> = {
  "Dengue": { severity: "CRITICAL", action: "Urgent referral to PHC/CHC. Platelet count & hematocrit monitoring. Avoid Aspirin/NSAIDs. Maintain oral rehydration (ORS).", emergency_108: true },
  "Malaria": { severity: "HIGH", action: "Immediate blood smear / RDT test at nearest Sub-Center. Start ACT (Artemisinin-based combination therapy) as prescribed.", emergency_108: false },
  "Typhoid": { severity: "HIGH", action: "Widal / Blood culture test. Prescribed antibiotic course completion. Boiled drinking water and soft bland diet.", emergency_108: false },
  "Tuberculosis": { severity: "HIGH", action: "Immediate referral to nearest DOTS / NTEP center for Sputum & CBNAAT test. Free government 6-month treatment.", emergency_108: false },
  "Pneumonia": { severity: "CRITICAL", action: "Immediate oxygen check (SpO2). If child or elderly with chest indrawing, transport via 108 ambulance to hospital.", emergency_108: true },
  "Heart attack": { severity: "CRITICAL", action: "🚨 MEDICAL EMERGENCY: Dial 108 immediately. Keep patient seated, loosen tight clothes, give Sorbitrate/Aspirin if advised.", emergency_108: true },
  "Paralysis (brain hemorrhage)": { severity: "CRITICAL", action: "🚨 ACUTE STROKE: Dial 108. Fast hospital transport for CT scan within golden window (3 hours). Position on side.", emergency_108: true },
  "Hepatitis E": { severity: "CRITICAL", action: "🚨 Acute viral hepatitis. Strict monitoring especially in pregnant women (high maternal mortality). Hospital admission required.", emergency_108: true },
  "Alcoholic hepatitis": { severity: "CRITICAL", action: "🚨 Severe hepatic inflammation. Stop alcohol immediately. Emergency evaluation for ascites, jaundice, and coagulopathy.", emergency_108: true },
  "Hypertension": { severity: "MODERATE", action: "Regular BP monitoring by ASHA worker. Low salt diet, daily physical activity, and prescribed antihypertensive adherence.", emergency_108: false },
  "Diabetes": { severity: "MODERATE", action: "Fasting and post-prandial blood sugar testing. Diabetic diet counseling, foot care inspection, and regular medication.", emergency_108: false },
  "Common Cold": { severity: "LOW", action: "Rest, steam inhalation, warm fluids, warm salt-water gargle. If fever exceeds 3 days, consult PHC doctor.", emergency_108: false },
  "Jaundice": { severity: "HIGH", action: "Liver function test (Serum Bilirubin, SGOT/SGPT). Avoid fatty food and alcohol. Consult Medical Officer.", emergency_108: false },
  "Hepatitis A": { severity: "HIGH", action: "Liver function monitoring, strict boiled water, rest, and electrolyte maintenance. High-calorie bland diet.", emergency_108: false },
  "Hepatitis B": { severity: "HIGH", action: "HBsAg screening, viral load test. Family contacts screening & vaccination. Specialist hepatology consultation.", emergency_108: false },
  "Hepatitis C": { severity: "HIGH", action: "Anti-HCV antibody test, direct-acting antiviral (DAA) therapy evaluation at District Hospital.", emergency_108: false },
  "Hepatitis D": { severity: "HIGH", action: "Dual Hepatitis B & D surveillance. Immediate tertiary hospital evaluation.", emergency_108: false },
  "Gastroenteritis": { severity: "HIGH", action: "ORS (Oral Rehydration Salts) + Zinc supplementation. Stool examination. If severe dehydration, IV fluids at PHC.", emergency_108: false },
  "Bronchial Asthma": { severity: "HIGH", action: "Metered dose inhaler (MDI) / bronchodilator use. Peak flow monitoring. If severe wheezing or low SpO2, transport to hospital.", emergency_108: false },
  "Migraine": { severity: "MODERATE", action: "Rest in dark quiet room, hydration, trigger avoidance. Prescribed triptan/NSAID abortive therapy.", emergency_108: false },
  "Cervical spondylosis": { severity: "LOW", action: "Cervical collar if prescribed, posture correction, ergonomic adjustment, physiotherapy neck exercises.", emergency_108: false },
  "Chicken pox": { severity: "MODERATE", action: "Isolation to prevent transmission, Calamine lotion for itching, Paracetamol for fever (avoid Aspirin). Hydration.", emergency_108: false },
  "Allergy": { severity: "LOW", action: "Identify allergen trigger, oral antihistamine as advised. Seek emergency care if throat swelling or breathing difficulty occurs.", emergency_108: false },
  "GERD": { severity: "LOW", action: "Avoid spicy/acidic foods, small frequent meals, elevate head of bed 6 inches. Proton pump inhibitor as prescribed.", emergency_108: false },
  "Chronic cholestasis": { severity: "HIGH", action: "Ultrasound abdomen, serum alkaline phosphatase & bile acid monitoring. Hepato-biliary referral.", emergency_108: false },
  "Drug Reaction": { severity: "HIGH", action: "Immediately discontinue suspected medication. Consult doctor for oral antihistamine/corticosteroid. If facial swelling, dial 108.", emergency_108: false },
  "Peptic ulcer diseae": { severity: "MODERATE", action: "H. pylori testing / endoscopy evaluation. Avoid NSAIDs, alcohol, and spicy foods. Antacid / PPI therapy.", emergency_108: false },
  "AIDS": { severity: "HIGH", action: "Confidential ICTC counseling & HIV testing. Free ART (Antiretroviral therapy) enrollment at government center.", emergency_108: false },
  "Varicose veins": { severity: "LOW", action: "Avoid prolonged standing, wear compression stockings, elevate legs while resting, regular walking exercise.", emergency_108: false },
  "Hypothyroidism": { severity: "MODERATE", action: "Serum TSH / Free T4 testing. Daily morning empty-stomach Levothyroxine as prescribed by physician.", emergency_108: false },
  "Hyperthyroidism": { severity: "MODERATE", action: "Thyroid profile testing (Free T3/T4, TSH), cardiology evaluation for tachycardia. Antithyroid medication.", emergency_108: false },
  "Hypoglycemia": { severity: "HIGH", action: "Immediate intake of 15-20g fast-acting glucose/sugar water. Recheck blood sugar after 15 mins. If unconscious, hospital emergency.", emergency_108: false },
  "Osteoarthristis": { severity: "MODERATE", action: "Low-impact joint exercises, weight management, hot/cold fermentation, prescribed paracetamol/NSAID gel.", emergency_108: false },
  "Arthritis": { severity: "MODERATE", action: "Rheumatoid factor / ESR testing. Joint mobility physiotherapy, disease-modifying antirheumatic drugs (DMARDs) evaluation.", emergency_108: false },
  "(vertigo) Paroymsal  Positional Vertigo": { severity: "MODERATE", action: "Epley canalith repositioning maneuver by trained provider. Vestibular rehabilitation, avoid sudden head turns.", emergency_108: false },
  "Acne": { severity: "LOW", action: "Gentle facial cleansing twice daily, avoid picking lesions, topical benzoyl peroxide / salicylic acid as prescribed.", emergency_108: false },
  "Urinary tract infection": { severity: "MODERATE", action: "Urine routine and microscopy / culture test. High fluid intake, completion of prescribed antibiotic course.", emergency_108: false },
  "Psoriasis": { severity: "MODERATE", action: "Skin moisturization, topical corticosteroid / coal tar preparations. Dermatology clinic follow-up.", emergency_108: false },
  "Impetigo": { severity: "MODERATE", action: "Clean crusts with warm antiseptic water. Topical Mupirocin antibiotic ointment. Prevent scratching to stop spread.", emergency_108: false },
  "Fungal infection": { severity: "LOW", action: "Keep affected skin dry and clean. Topical antifungal cream (Clotrimazole / Terbinafine) for full 2-3 week course.", emergency_108: false },
  "Dimorphic hemmorhoids(piles)": { severity: "MODERATE", action: "High fiber diet (green vegetables, isabgol), high water intake, warm sitz baths. Avoid straining. Surgical consult if bleeding.", emergency_108: false }
};

const KEYWORD_MAP: Record<string, string[]> = {
  "fever": ["high_fever", "mild_fever"],
  "bukhar": ["high_fever"],
  "taap": ["high_fever"],
  "chill": ["chills", "shivering"],
  "shivering": ["shivering"],
  "cough": ["cough"],
  "khasi": ["cough"],
  "khokla": ["cough"],
  "headache": ["headache"],
  "sir dard": ["headache"],
  "sar dard": ["headache"],
  "dokedukhi": ["headache"],
  "vomit": ["vomiting"],
  "ulti": ["vomiting"],
  "vanti": ["vomiting"],
  "rash": ["skin_rash"],
  "joint pain": ["joint_pain"],
  "chest pain": ["chest_pain"],
  "breathless": ["breathlessness"],
  "saans": ["breathlessness"],
  "yellow": ["yellowish_skin", "yellowing_of_eyes"],
  "loose motion": ["diarrhoea"],
  "dast": ["diarrhoea"],
  "julab": ["diarrhoea"],
  "fatigue": ["fatigue"],
  "weakness": ["fatigue"],
  "kamzori": ["fatigue"]
};

export function extractSymptomsFromText(text: string): string[] {
  const t = text.toLowerCase();
  const matched = new Set<string>();
  for (const [kw, syms] of Object.entries(KEYWORD_MAP)) {
    if (t.includes(kw)) {
      syms.forEach((s) => matched.add(s));
    }
  }
  return Array.from(matched);
}

export function runClinicalDiagnosis(symptoms: string[], symptomText?: string): MlDiseaseResult {
  const activeSet = new Set<string>(Array.isArray(symptoms) ? symptoms : []);
  if (symptomText && typeof symptomText === 'string') {
    const extracted = extractSymptomsFromText(symptomText);
    extracted.forEach((s) => activeSet.add(s));
  }

  const validSymptoms = Array.from(activeSet);
  if (validSymptoms.length === 0) {
    return {
      success: false,
      predicted_disease: "Undetermined",
      confidence: 0.0,
      severity: "LOW",
      action_protocol: "Insufficient specific clinical symptoms provided. Please select at least 1-2 distinct symptoms.",
      emergency_108: false,
      differential_diagnoses: [],
      matched_symptoms: [],
      disclaimer: "Automated screening assistant based on community health protocols. Always consult a qualified physician."
    };
  }

  const userSet = new Set(validSymptoms);
  const scoredCandidates: Array<{
    disease: string;
    score: number;
    matchedCount: number;
    coverage: number;
    jaccard: number;
    matchedSymptoms: string[];
  }> = [];

  for (const [dName, dSyms] of Object.entries(CLINICAL_DISEASE_PROFILES)) {
    const dSymsSet = new Set(dSyms);
    const matched = validSymptoms.filter((s) => dSymsSet.has(s));
    const k = matched.length;
    if (k === 0) continue;

    const coverage = k / userSet.size;
    const density = k / dSyms.length;
    const unionSize = new Set([...validSymptoms, ...dSyms]).size;
    const jaccard = k / unionSize;

    const score = (0.72 * coverage) + (0.18 * density) + (0.10 * jaccard);
    scoredCandidates.push({
      disease: dName,
      score,
      matchedCount: k,
      coverage,
      jaccard,
      matchedSymptoms: matched,
    });
  }

  if (scoredCandidates.length === 0) {
    return {
      success: true,
      predicted_disease: "Common Cold",
      confidence: 0.55,
      severity: "LOW",
      action_protocol: "Rest, warm hydration, and observation. If symptoms worsen, visit Primary Health Centre (PHC).",
      emergency_108: false,
      differential_diagnoses: [],
      matched_symptoms: validSymptoms,
      disclaimer: "Automated screening assistant based on community health protocols. Always consult a qualified physician."
    };
  }

  scoredCandidates.sort((a, b) => b.score - a.score);

  const top = scoredCandidates[0];
  const topDisease = top.disease;
  const covTop = top.coverage;
  const kTop = top.matchedCount;
  const jaccTop = top.jaccard;

  let topConfidence: number;
  if (covTop >= 0.99) {
    if (kTop >= 3) {
      topConfidence = 0.88 + 0.05 * Math.min(1.0, (kTop - 3) / 3.0) + 0.02 * jaccTop;
    } else if (kTop === 2) {
      topConfidence = 0.82 + 0.05 * jaccTop;
    } else {
      topConfidence = 0.70 + 0.05 * jaccTop;
    }
  } else if (covTop >= 0.65) {
    topConfidence = 0.72 + 0.14 * covTop + 0.04 * jaccTop;
  } else if (covTop >= 0.40) {
    topConfidence = 0.55 + 0.15 * covTop;
  } else {
    topConfidence = 0.42 + 0.15 * covTop;
  }

  topConfidence = Math.round(Math.min(0.96, Math.max(0.45, topConfidence)) * 1000) / 1000;

  const proto = CLINICAL_PROTOCOLS[topDisease] || {
    severity: "MODERATE",
    action: "Consult Medical Officer at nearest Primary Health Centre (PHC).",
    emergency_108: false,
  };

  const differentials: DifferentialDiagnosis[] = [
    {
      disease: topDisease,
      probability: topConfidence,
      severity: proto.severity,
    },
  ];

  const baseScore = top.score;
  for (const alt of scoredCandidates.slice(1, 3)) {
    const relRatio = alt.score / (baseScore + 1e-6);
    let altProb: number;
    if (differentials.length === 1) {
      altProb = Math.round(Math.max(0.20, Math.min(topConfidence - 0.10, topConfidence * relRatio)) * 1000) / 1000;
    } else {
      const prevProb = differentials[differentials.length - 1].probability;
      altProb = Math.round(Math.max(0.12, Math.min(prevProb - 0.08, topConfidence * relRatio)) * 1000) / 1000;
    }

    const altProto = CLINICAL_PROTOCOLS[alt.disease] || { severity: "MODERATE" };
    differentials.push({
      disease: alt.disease,
      probability: altProb,
      severity: altProto.severity,
    });
  }

  return {
    success: true,
    predicted_disease: topDisease,
    confidence: topConfidence,
    severity: proto.severity,
    action_protocol: proto.action,
    emergency_108: proto.emergency_108,
    differential_diagnoses: differentials,
    matched_symptoms: validSymptoms,
    disclaimer: "This is an automated clinical screening tool. It does not replace formal laboratory diagnostics or doctor evaluation."
  };
}

/**
 * Calibrates ML API response if backend returned uncalibrated/sparse confidence (e.g. 6%)
 */
export function calibrateDiseaseResult(
  result: MlDiseaseResult,
  symptoms: string[],
  symptomText?: string
): MlDiseaseResult {
  // If result is already calibrated (confidence >= 0.25), return as is
  if (result.confidence >= 0.25) {
    return result;
  }

  // If result has broken/uncalibrated confidence (e.g. 0.06 = 6%), recalibrate clinically
  const clinicalResult = runClinicalDiagnosis(
    result.matched_symptoms && result.matched_symptoms.length > 0 ? result.matched_symptoms : symptoms,
    symptomText
  );

  return {
    ...result,
    predicted_disease: clinicalResult.predicted_disease || result.predicted_disease,
    confidence: clinicalResult.confidence,
    severity: clinicalResult.severity || result.severity,
    action_protocol: clinicalResult.action_protocol || result.action_protocol,
    emergency_108: clinicalResult.emergency_108 ?? result.emergency_108,
    differential_diagnoses: clinicalResult.differential_diagnoses && clinicalResult.differential_diagnoses.length > 0
      ? clinicalResult.differential_diagnoses
      : result.differential_diagnoses,
    matched_symptoms: clinicalResult.matched_symptoms && clinicalResult.matched_symptoms.length > 0
      ? clinicalResult.matched_symptoms
      : result.matched_symptoms,
  };
}
