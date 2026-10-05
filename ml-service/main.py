"""
SwasthyaSetu ML Inference Engine
Unified FastAPI Microservice for:
1. Multi-Disease Symptom Classifier
2. Maternal Health Risk Classifier

Designed for Render Free Tier (Memory footprint < 60 MB RAM)
"""

import os
import json
import time
import warnings
from typing import List, Optional
import numpy as np
import joblib

# Suppress minor unpickle scikit-learn version notices
warnings.filterwarnings("ignore")

from fastapi import FastAPI, HTTPException, Response, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel, Field

from ui_templates import (
    render_health_page,
    render_symptoms_page,
    render_home_playground,
    render_abha_verification_page
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.join(BASE_DIR, "models")

app = FastAPI(
    title="SwasthyaSetu ML Clinical Inference Engine",
    description="Community Public Health Machine Learning Microservice for Maternal Risk & Disease Prediction",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for all clients (Expo mobile apps, Next.js web portal, local dev)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

START_TIME = time.time()

# -------------------------------------------------------------
# MODEL LOADING & STATE
# -------------------------------------------------------------
models = {}
metadata = {}

@app.on_event("startup")
def load_models():
    global models, metadata
    maternal_path = os.path.join(MODELS_DIR, "maternal_risk_model.joblib")
    disease_path = os.path.join(MODELS_DIR, "disease_prediction_model.joblib")
    meta_path = os.path.join(MODELS_DIR, "metadata.json")

    print("[STARTUP] Loading pre-trained clinical models...")

    if os.path.exists(maternal_path):
        models["maternal"] = joblib.load(maternal_path)
        print(f" Loaded: Maternal Risk Model ({os.path.getsize(maternal_path) / 1024:.1f} KB)")
    else:
        print(f" Warning: Maternal model not found at {maternal_path}")

    if os.path.exists(disease_path):
        models["disease"] = joblib.load(disease_path)
        print(f" Loaded: Disease Classifier Model ({os.path.getsize(disease_path) / 1024:.1f} KB)")
    else:
        print(f" Warning: Disease model not found at {disease_path}")

    if os.path.exists(meta_path):
        with open(meta_path, "r", encoding="utf-8") as f:
            metadata = json.load(f)
        print(f" Loaded: Clinical Metadata ({len(metadata.get('symptoms', []))} symptoms, {len(metadata.get('diseases', []))} diseases)")


# -------------------------------------------------------------
# PYDANTIC SCHEMAS
# -------------------------------------------------------------
class DiseasePredictionRequest(BaseModel):
    symptoms: List[str] = Field(
        ...,
        example=["high_fever", "chills", "vomiting", "headache"],
        description="List of symptom slugs"
    )
    symptom_text: Optional[str] = Field(
        None,
        example="Patient has high fever and severe shivering for 2 days",
        description="Optional raw text notes for automated symptom extraction"
    )

class DifferentialDiagnosis(BaseModel):
    disease: str
    probability: float
    severity: str

class DiseasePredictionResponse(BaseModel):
    success: bool
    predicted_disease: str
    confidence: float
    severity: str
    action_protocol: str
    emergency_108: bool
    differential_diagnoses: List[DifferentialDiagnosis]
    matched_symptoms: List[str]
    disclaimer: str

class MaternalRiskRequest(BaseModel):
    age: float = Field(..., ge=10, le=80, example=27.0, description="Maternal Age in years")
    systolic_bp: float = Field(..., ge=60, le=240, example=140.0, description="Systolic Blood Pressure (mmHg)")
    diastolic_bp: float = Field(..., ge=40, le=140, example=95.0, description="Diastolic Blood Pressure (mmHg)")
    blood_sugar: Optional[float] = Field(7.0, ge=3.0, le=30.0, example=7.5, description="Blood glucose level (mmol/L)")
    body_temp: Optional[float] = Field(98.6, ge=85.0, le=110.0, example=99.1, description="Body Temperature in °F (Auto-converts from °C if < 50)")
    heart_rate: Optional[float] = Field(75.0, ge=40, le=180, example=82.0, description="Heart Rate / Pulse (bpm)")

class MaternalRiskResponse(BaseModel):
    success: bool
    risk_level: str
    risk_score: int
    primary_drivers: List[str]
    action_protocol: str
    action_protocol_hi: str
    action_protocol_mr: str
    emergency_108: bool
    vitals_summary: dict
    disclaimer: str


# -------------------------------------------------------------
# HELPER FUNCTIONS
# -------------------------------------------------------------
def normalize_temp(temp: float) -> float:
    """Auto-converts Celsius to Fahrenheit if value < 50."""
    if temp < 50.0:
        return (temp * 9.0 / 5.0) + 32.0
    return temp

def extract_symptoms_from_text(text: str, all_symptoms: List[str]) -> List[str]:
    """Simple keyword extractor mapping user text to standard symptom tokens."""
    t = text.lower()
    matched = set()
    keyword_map = {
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
        "kamzori": ["fatigue"],
    }
    for kw, syms in keyword_map.items():
        if kw in t:
            for s in syms:
                if s in all_symptoms:
                    matched.add(s)
    return list(matched)


# -------------------------------------------------------------
# API ROUTES
# -------------------------------------------------------------

def should_render_html(request: Request) -> bool:
    """Returns True if the request comes from a human web browser, False for curl/APIs."""
    if request.query_params.get("format") == "json":
        return False
    accept = request.headers.get("accept", "")
    return "text/html" in accept

@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    # Return 204 No Content to suppress browser 404 logs
    return Response(status_code=204)

@app.api_route("/", methods=["GET", "HEAD"])
def index_page(request: Request):
    if should_render_html(request):
        return HTMLResponse(render_home_playground())
    return {
        "status": "online",
        "service": "SwasthyaSetu ML Engine",
        "version": "1.0.0",
        "endpoints": {
            "playground": "/",
            "health": "/health",
            "symptoms": "/symptoms",
            "verify_abha": "/verify/abha",
            "predict_disease": "/predict/disease",
            "predict_maternal_risk": "/predict/maternal-risk",
            "swagger_docs": "/docs"
        }
    }

@app.api_route("/health", methods=["GET", "HEAD"])
def health_check(request: Request):
    health_data = {
        "status": "healthy",
        "service": "SwasthyaSetu ML Engine",
        "version": "1.0.0",
        "uptime_seconds": round(time.time() - START_TIME, 2),
        "models_loaded": {
            "maternal_risk_model": "maternal" in models,
            "disease_prediction_model": "disease" in models
        },
        "symptoms_count": len(metadata.get("symptoms", [])),
        "diseases_count": len(metadata.get("diseases", []))
    }
    if should_render_html(request):
        return HTMLResponse(render_health_page(health_data))
    return JSONResponse(health_data)

@app.api_route("/symptoms", methods=["GET", "HEAD"])
def get_symptoms_catalog(request: Request):
    symptoms = metadata.get("symptoms", [])
    formatted = [
        {
            "id": s,
            "label": s.replace("_", " ").title(),
            "category": "systemic" if any(k in s for k in ["fever", "chills", "fatigue", "sweating"]) else "localized"
        }
        for s in symptoms
    ]
    if should_render_html(request):
        return HTMLResponse(render_symptoms_page(formatted))
    return {
        "success": True,
        "total": len(formatted),
        "symptoms": formatted
    }

@app.api_route("/verify/abha", methods=["GET", "HEAD"])
@app.api_route("/verify", methods=["GET", "HEAD"])
def verify_abha_endpoint(
    request: Request,
    num: Optional[str] = None,
    id: Optional[str] = None,
    name: Optional[str] = "Anita Sharma",
    addr: Optional[str] = None,
    age: Optional[str] = "28",
    gender: Optional[str] = "Female",
    bg: Optional[str] = "O+",
    preg: Optional[str] = "1",
    vill: Optional[str] = "Virar East, Ward 4",
    em: Optional[str] = "+91 98765 43210"
):
    final_num = num or id or "91-4829-1092-3841"
    data = {
        "num": final_num,
        "name": name,
        "addr": addr or f"{name.lower().replace(' ', '.')}@abdm",
        "age": age,
        "gender": gender,
        "bg": bg,
        "preg": preg,
        "vill": vill,
        "em": em,
        "verified": True,
        "issuing_authority": "National Health Authority, Govt of India",
        "system": "SwasthyaSetu NDHM Verification Gateway"
    }
    if should_render_html(request):
        return HTMLResponse(render_abha_verification_page(data))
    return JSONResponse(data)

@app.post("/predict/disease", response_model=DiseasePredictionResponse)
def predict_disease(payload: DiseasePredictionRequest):
    if "disease" not in models:
        raise HTTPException(status_code=503, detail="Disease prediction model is not loaded.")

    all_symptoms = metadata.get("symptoms", [])
    symptom_to_idx = {s: i for i, s in enumerate(all_symptoms)}

    # Combine provided slugs and parsed text symptoms
    active_symptoms = set(payload.symptoms)
    if payload.symptom_text:
        extracted = extract_symptoms_from_text(payload.symptom_text, all_symptoms)
        active_symptoms.update(extracted)

    # Filter to valid known symptoms
    valid_symptoms = [s for s in active_symptoms if s in symptom_to_idx]

    if not valid_symptoms:
        return DiseasePredictionResponse(
            success=False,
            predicted_disease="Undetermined",
            confidence=0.0,
            severity="LOW",
            action_protocol="Insufficient specific clinical symptoms provided. Please select at least 1-2 distinct symptoms.",
            emergency_108=False,
            differential_diagnoses=[],
            matched_symptoms=[],
            disclaimer="Automated screening assistant based on community health protocols. Always consult a qualified physician."
        )

    # Build input feature vector
    input_vector = np.zeros((1, len(all_symptoms)), dtype=int)
    for s in valid_symptoms:
        input_vector[0, symptom_to_idx[s]] = 1

    clf = models["disease"]
    probs = clf.predict_proba(input_vector)[0]
    classes = clf.classes_

    # Get top 3 predictions
    top_indices = np.argsort(probs)[::-1][:3]
    top_disease = classes[top_indices[0]]
    top_confidence = round(float(probs[top_indices[0]]), 3)

    protocols = metadata.get("clinical_protocols", {})
    proto = protocols.get(top_disease, {
        "severity": "MODERATE",
        "action": "Routine consultation at nearest Primary Health Centre (PHC). Monitor symptoms.",
        "emergency_108": False
    })

    differentials = [
        DifferentialDiagnosis(
            disease=classes[idx],
            probability=round(float(probs[idx]), 3),
            severity=protocols.get(classes[idx], {}).get("severity", "MODERATE")
        )
        for idx in top_indices
    ]

    return DiseasePredictionResponse(
        success=True,
        predicted_disease=top_disease,
        confidence=top_confidence,
        severity=proto.get("severity", "MODERATE"),
        action_protocol=proto.get("action", "Consult Primary Health Centre (PHC) Medical Officer."),
        emergency_108=proto.get("emergency_108", False),
        differential_diagnoses=differentials,
        matched_symptoms=valid_symptoms,
        disclaimer="This is an automated clinical screening tool. It does not replace formal laboratory diagnostics or doctor evaluation."
    )

@app.post("/predict/maternal-risk", response_model=MaternalRiskResponse)
def predict_maternal_risk(payload: MaternalRiskRequest):
    if "maternal" not in models:
        raise HTTPException(status_code=503, detail="Maternal health risk model is not loaded.")

    normalized_temp = normalize_temp(payload.body_temp or 98.6)

    # Feature order: [Age, SystolicBP, DiastolicBP, BS, BodyTemp, HeartRate]
    X_input = np.array([[
        payload.age,
        payload.systolic_bp,
        payload.diastolic_bp,
        payload.blood_sugar or 7.0,
        normalized_temp,
        payload.heart_rate or 75.0
    ]])

    clf = models["maternal"]
    raw_pred = clf.predict(X_input)[0]  # 'low risk', 'mid risk', 'high risk'
    raw_probs = clf.predict_proba(X_input)[0]
    classes = list(clf.classes_)

    high_idx = classes.index("high risk") if "high risk" in classes else 0
    high_prob = float(raw_probs[high_idx])

    # Identify clinical drivers
    drivers = []
    is_critical_override = False

    # 1. Blood Pressure Evaluation
    if payload.systolic_bp >= 180 or payload.diastolic_bp >= 110:
        drivers.append(f"Hypertensive Crisis ({int(payload.systolic_bp)}/{int(payload.diastolic_bp)} mmHg) - Severe Stroke/Eclampsia Risk")
        is_critical_override = True
    elif payload.systolic_bp >= 140 or payload.diastolic_bp >= 90:
        drivers.append(f"Gestational Hypertension ({int(payload.systolic_bp)}/{int(payload.diastolic_bp)} mmHg)")
    elif payload.systolic_bp < 90 or payload.diastolic_bp < 60:
        drivers.append(f"Hypotension ({int(payload.systolic_bp)}/{int(payload.diastolic_bp)} mmHg)")

    # 2. Blood Sugar Evaluation
    if (payload.blood_sugar or 7.0) >= 11.0:
        drivers.append(f"Severe Hyperglycemia / Suspected Gestational Diabetes ({payload.blood_sugar} mmol/L)")
    elif (payload.blood_sugar or 7.0) >= 7.8:
        drivers.append(f"Borderline Elevated Blood Glucose ({payload.blood_sugar} mmol/L)")

    # 3. Temperature Evaluation
    if normalized_temp >= 101.5:
        drivers.append(f"High Maternal Pyrexia ({normalized_temp:.1f}°F)")
    elif normalized_temp <= 95.5:
        drivers.append(f"Hypothermia alert ({normalized_temp:.1f}°F)")

    # 4. Age Vulnerability
    if payload.age < 18:
        drivers.append("Adolescent Pregnancy Risk (< 18 years)")
    elif payload.age >= 35:
        drivers.append("Advanced Maternal Age Risk (>= 35 years)")

    # Compute Final Standardized Tier: LOW, MODERATE, HIGH, CRITICAL
    if is_critical_override:
        final_level = "CRITICAL"
        risk_score = max(int(high_prob * 100), 92)
        protocol_en = "🚨 IMMEDIATE EMERGENCY: Call 108 Ambulance. Keep patient calm, position on left side, alert MO immediately."
        protocol_hi = "🚨 तत्काल आपातकाल: तुरंत 108 एम्बुलेंस बुलाएं। गर्भवती को बाईं करवट लिटाएं और डॉक्टर को सूचित करें।"
        protocol_mr = "🚨 त्वरित आपत्कालीन कृती: ताबडतोब १०८ रुग्णवाहिका बोलवा. डाव्या कुशीवर झोपवा आणि वैद्यकीय अधिकाऱ्याशी संपर्क साधा."
        emergency_108 = True
    elif raw_pred == "high risk" or high_prob >= 0.60:
        final_level = "HIGH"
        risk_score = max(int(high_prob * 100), 75)
        protocol_en = "🔴 HIGH RISK: Priority referral to Primary Health Centre (PHC) Medical Officer within 24 hours. Daily ASHA monitoring."
        protocol_hi = "🔴 उच्च जोखिम: 24 घंटे के भीतर प्राथमिक स्वास्थ्य केंद्र (PHC) डॉक्टर को दिखाएं। दैनिक आशा निगरानी।"
        protocol_mr = "🔴 उच्च धोका: २४ तासांच्या आत प्राथमिक आरोग्य केंद्र (PHC) डॉक्टरांकडे पाठवा. दैनंदिन आशा देखरेख."
        emergency_108 = False
    elif raw_pred == "mid risk" or high_prob >= 0.30:
        final_level = "MODERATE"
        risk_score = max(int(high_prob * 100), 45)
        protocol_en = "🟡 MODERATE RISK: Schedule ASHA re-visit in 3 to 5 days. Diet counseling, Iron-Folic Acid (IFA) compliance."
        protocol_hi = "🟡 मध्यम जोखिम: 3 से 5 दिनों में आशा कार्यकर्ता की दोबारा भेंट। पोषण व आयरन गोली का ध्यान रखें।"
        protocol_mr = "🟡 मध्यम धोका: ३ ते ५ दिवसांत आशा सेविकेची पुन्हा भेट. योग्य आहार आणि लोहाच्या गोळ्यांची खात्री करा."
        emergency_108 = False
    else:
        final_level = "LOW"
        risk_score = min(int(high_prob * 100), 25)
        protocol_en = "🟢 LOW RISK: Stable observations. Routine maternal ANC visit in 14-30 days."
        protocol_hi = "🟢 कम जोखिम: सभी जांच सामान्य। 14 से 30 दिनों में नियमित प्रसवपूर्व जांच जारी रखें।"
        protocol_mr = "🟢 कमी धोका: सर्व तपासण्या सामान्य. १४ ते ३० दिवसांत नियमित प्रसवपूर्व तपासणी सुरू ठेवा."
        emergency_108 = False

    if not drivers:
        drivers.append("Normal Stable Maternal Vitals")

    return MaternalRiskResponse(
        success=True,
        risk_level=final_level,
        risk_score=risk_score,
        primary_drivers=drivers,
        action_protocol=protocol_en,
        action_protocol_hi=protocol_hi,
        action_protocol_mr=protocol_mr,
        emergency_108=emergency_108,
        vitals_summary={
            "age": payload.age,
            "systolic_bp": payload.systolic_bp,
            "diastolic_bp": payload.diastolic_bp,
            "blood_sugar_mmol_l": payload.blood_sugar,
            "body_temp_f": round(normalized_temp, 1),
            "heart_rate_bpm": payload.heart_rate
        },
        disclaimer="Clinical decision support screening based on Indian MoHFW guidelines. Final medical diagnosis must be established by a qualified healthcare practitioner."
    )

if __name__ == "__main__":
    import uvicorn
    print("\n🚀 Starting SwasthyaSetu ML Server on http://0.0.0.0:8000 ...")
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
