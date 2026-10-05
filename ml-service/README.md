# 🩺 SwasthyaSetu ML Inference Service

A high-performance, lightweight machine learning microservice for **Maternal Health Risk Assessment** and **Multi-Disease Symptom Screening**, optimized specifically for **Render's Free Tier** (Memory footprint < 60 MB RAM).

---

## 🚀 Quick Local Run

```bash
cd ml-service
python -m pip install -r requirements.txt
python main.py
```

The service will be live at:
- **Web UI & Status:** [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Alternative ReDoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## 🧪 Run Automated Tests

```bash
python test_api.py
```

---

## ☁️ Deploying to Render (Free Tier Step-by-Step)

### Option A: Via Render Dashboard (Web UI)
1. Go to [render.com](https://render.com) and log in.
2. Click **New +** $\rightarrow$ **Web Service**.
3. Connect your GitHub repository: `SwastyaSetu`.
4. Configure the service settings:
   - **Name:** `swasthyasetu-ml`
   - **Region:** Any (e.g. `Oregon (US West)` or `Singapore`)
   - **Branch:** `main` (or your active branch)
   - **Root Directory:** `ml-service`  *(Very Important!)*
   - **Runtime:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free` (512 MB RAM, 0.1 CPU)
5. Click **Create Web Service**.
6. Render will build and deploy in **1–2 minutes**. You will receive a free public URL like:
   ```
   https://swasthyasetu-ml.onrender.com
   ```

---

## 📡 API Reference & Curl Examples

### 1. Maternal Health Risk Assessment
```bash
curl -X POST "https://swasthyasetu-ml.onrender.com/predict/maternal-risk" \
  -H "Content-Type: application/json" \
  -d '{
    "age": 28,
    "systolic_bp": 145,
    "diastolic_bp": 95,
    "blood_sugar": 7.8,
    "body_temp": 99.2,
    "heart_rate": 84
  }'
```

**Response:**
```json
{
  "success": true,
  "risk_level": "HIGH",
  "risk_score": 88,
  "primary_drivers": [
    "Gestational Hypertension (145/95 mmHg)"
  ],
  "action_protocol": "🔴 HIGH RISK: Priority referral to Primary Health Centre (PHC) Medical Officer within 24 hours. Daily ASHA monitoring.",
  "action_protocol_hi": "🔴 उच्च जोखिम: 24 घंटे के भीतर प्राथमिक स्वास्थ्य केंद्र (PHC) डॉक्टर को दिखाएं। दैनिक आशा निगरानी।",
  "action_protocol_mr": "🔴 उच्च धोका: २४ तासांच्या आत प्राथमिक आरोग्य केंद्र (PHC) डॉक्टरांकडे पाठवा. दैनंदिन आशा देखरेख.",
  "emergency_108": false
}
```

---

### 2. Multi-Disease Symptom Classifier
```bash
curl -X POST "https://swasthyasetu-ml.onrender.com/predict/disease" \
  -H "Content-Type: application/json" \
  -d '{
    "symptoms": ["high_fever", "chills", "vomiting", "joint_pain", "headache", "skin_rash"]
  }'
```

**Response:**
```json
{
  "success": true,
  "predicted_disease": "Dengue",
  "confidence": 0.84,
  "severity": "CRITICAL",
  "action_protocol": "Urgent referral to PHC/CHC. Platelet count & hematocrit monitoring. Avoid Aspirin/NSAIDs. Maintain oral rehydration (ORS).",
  "emergency_108": true,
  "differential_diagnoses": [
    { "disease": "Dengue", "probability": 0.84, "severity": "CRITICAL" },
    { "disease": "Malaria", "probability": 0.10, "severity": "HIGH" },
    { "disease": "Typhoid", "probability": 0.04, "severity": "HIGH" }
  ]
}
```

---

### 3. Symptoms Catalog
```bash
curl -X GET "https://swasthyasetu-ml.onrender.com/symptoms"
```
Returns 130 recognized symptoms with human-readable labels.
