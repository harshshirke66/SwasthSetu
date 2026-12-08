<div align="center">

# 🩺 SwasthSetu — Offline-First, Voice-Assisted Digital Healthcare Ecosystem

**Connecting Rural Citizens, Frontline ASHA Workers, and District Health Administration in One Closed-Loop Platform**

[![Live Showcase](https://img.shields.io/badge/Live_Website-swasthsetuweb.vercel.app-0d9488?style=for-the-badge&logo=vercel&logoColor=white)](https://swasthsetuweb.vercel.app)
[![Admin Portal](https://img.shields.io/badge/Admin_Portal-swasthsetuportal.vercel.app-0a4f45?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://swasthsetuportal.vercel.app)
[![DOI](https://img.shields.io/badge/Zenodo_DOI-10.5281%2Fzenodo.24755121-10b981?style=for-the-badge&logo=zenodo&logoColor=white)](https://doi.org/10.5281/zenodo.24755121)
[![Author](https://img.shields.io/badge/Author-Harsh_Shirke-042f2e?style=for-the-badge)](https://harshshirke.vercel.app)

</div>

---

## 🎬 Platform Walkthrough & Demo Video

> Click the preview below to watch the complete walkthrough of the **Citizen App**, **ASHA Worker App**, **District Admin Command Portal**, and **SwasthSetu Web**:

<div align="center">

[![Watch SwasthSetu Platform Walkthrough on YouTube](https://img.youtube.com/vi/IYfCmdQMl14/maxresdefault.jpg)](https://www.youtube.com/watch?v=IYfCmdQMl14)

**[▶ Watch Full Demo on YouTube](https://www.youtube.com/watch?v=IYfCmdQMl14)** · **[🌐 Explore Info Website](https://swasthsetuweb.vercel.app)** · **[📄 Read IEEE Paper (Web)](https://swasthsetuweb.vercel.app/paper)** · **[🎓 Zenodo Publication (DOI)](https://doi.org/10.5281/zenodo.24755121)**

</div>

---

## 📖 Overview

**SwasthSetu** is a production-ready, offline-first digital healthcare ecosystem engineered to eliminate manual paper registers, zero-connectivity failures, and delayed incentive payouts for frontline **ASHA (Accredited Social Health Activist)** workers while empowering rural families with direct healthcare access.

### The Ecosystem Consists of Four Integrated Platforms + ML Service:
1. **Citizen & Family Mobile App (`user-app`):** Family roster, Digital Child Health Card (`SS-CH-xxxx`), ABHA Health Card linking, Universal Immunization Programme (UIP) tracker, AI Symptom Tracker, real LLM multilingual Health Assistant (English, Hindi, Marathi), Gemini Vision Prescription OCR, and 1-tap doorstep visit booking.
2. **ASHA Field Worker Mobile App (`SwastyaSetu`):** 100% offline-first SQLite engine (`withDb`) with automatic cloud sync, Vernacular Voice AI (Hindi, Marathi, English) with physiological boundary guardrails, GPS Haversine geofencing ($\le 100\,\text{m}$) for fraud-proof visits, and a real-time digital earnings passbook (`₹40` per verified visit).
3. **Centralized District Admin Command Portal (`admin-portal`):** Worker onboarding & automated SMTP credentialing, Smart Geolocation Allocation Engine, Child Nutrition Risk Hub (`/nutrition`), closed-loop NRC/PHC referral queue, and live GIS Surveillance Heatmap (`/surveillance`).
4. **Clinical ML Microservice (`ml-service`):** Ultra-lightweight FastAPI service ($<60\,\text{MB}$ RAM) running pre-trained Scikit-Learn maternal risk and multi-symptom disease prediction models.
5. **Official Showcase & Info Hub (`SwastyaSetu_Web`):** Live interactive phone previews, **"Try Mobile Apps"** early-build request modal (with Gmail SMTP delivery), Privacy Policy & IP Notice (`/privacy-policy`), and embedded IEEE Research Paper viewer (`/paper`).

---

## 📁 Repository Structure

```text
SwastyaSetu/
├── user-app/           # 📱 Citizen & Family Mobile App (React Native / Expo SDK 52)
│   ├── app/            # Routes: Home, Family Roster, Child Health Card, Vaccines, AI Triage, Chat, OCR
│   ├── constants/      # Design system & theme tokens
│   └── lib/            # REST API client & local session storage
│
├── SwastyaSetu/        # 🩺 ASHA Field Worker Mobile App (Offline-First React Native / Expo)
│   ├── app/            # Routes: Login, Official Credentialing, Dashboard, Cases, Visit Form, Earnings
│   ├── components/     # Vernacular Voice Assistant Modal & UI components
│   ├── database/       # Local SQLite database (withDb) & outbox cloud sync engine
│   └── lib/            # Multilingual voiceParser, voiceFormFlows, API & push notifications
│
├── admin-portal/       # 💻 District Health Admin Portal & API Engine (Next.js 16)
│   ├── src/app/        # App Router pages & REST APIs (/api/user/*, /api/mobile/*, /api/admin/*)
│   ├── src/components/ # Allocation Engine, Nutrition Hub, GIS Surveillance Map
│   ├── src/lib/        # Neon PostgreSQL data service & dual-port Nodemailer SMTP (465/587)
│   └── prisma/         # Prisma ORM schema & database models
│
├── ml-service/         # 🤖 Clinical ML Microservice (FastAPI - Python 3.11)
│   ├── models/         # Pre-trained Maternal Risk & 41-Disease Symptom Models (<60MB RAM)
│   ├── main.py         # REST inference endpoints (/predict/disease, /predict/maternal-risk)
│   └── render.yaml     # Render Blueprint for automated deployment
│
└── SwastyaSetu_Web/    # 🌐 Public Showcase Website, App Request Hub & Paper Viewer (Next.js 15)
    ├── app/            # Landing page (/), IEEE Paper viewer (/paper), Privacy & IP (/privacy-policy)
    ├── app/api/        # /api/request-app SMTP notification handler
    └── public/         # Published SwasthSetu.pdf & brand assets
```

---

## 🛡️ Key Innovations & Technical Highlights

* **100% Offline-First SQLite Engine (`withDb`):** Serialized local transactions ensure zero UI blocking and zero data loss in remote, zero-signal villages, with idempotent batch sync upon reconnection.
* **Vernacular Voice AI (`voiceParser.ts`):** Converts spoken Hindi, Marathi, and English (including Devanagari digits and regional number words) into structured clinical vitals with physiological range guardrails (`95–106°F` temp, `40–200 bpm` pulse, `50–100%` $\text{SpO}_2$).
* **Haversine GPS Geofencing:** Validates worker presence within $\le 100\,\text{m}$ of registered household coordinates before marking visits `verified` and crediting `₹40` to the worker's live passbook.
* **Multilingual LLM Triage & Prescription OCR:** Powered by Groq (`llama-3.3-70b-versatile` with `llama-3.1-8b-instant` fallback) and Google Gemini Vision API for converting physical prescriptions into medicine reminders.
* **Privacy by Design (DPDP Act 2023):** Aligned with Section 9 child data privacy, role-based API isolation, private S3 storage, and non-fabrication of national ABHA IDs.

---

## 📄 Published Research Paper & Citation

This platform's architecture, algorithms, and specifications are officially published and archived on **Zenodo (CERN)** & indexed in **OpenAIRE**:

* **Official DOI:** [`10.5281/zenodo.24755121`](https://doi.org/10.5281/zenodo.24755121)
* **Zenodo Record:** [`zenodo.org/records/24755121`](https://zenodo.org/records/24755121)
* **Read Online (Web Viewer):** [swasthsetuweb.vercel.app/paper](https://swasthsetuweb.vercel.app/paper)
* **Direct PDF Download:** [`SwasthSetu.pdf`](https://zenodo.org/records/24755121/files/SwasthSetu.pdf?download=1)

**Citation (APA):**
> Shirke, H. (2026). *SwasthSetu: An Offline-First, Voice-Assisted Three-Tier Digital Healthcare Ecosystem for Frontline ASHA Workers and Rural Communities* (Version 1.0.0). Harsh Shirke. https://doi.org/10.5281/zenodo.24755121

---

## 🚀 Quick Start

### 1. District Admin Portal & API Engine (`admin-portal`)
```bash
cd admin-portal
npm install
npm run dev
```

### 2. Citizen Mobile App (`user-app`)
```bash
cd user-app
npm install
npx expo start -c
```

### 3. ASHA Field Worker App (`SwastyaSetu`)
```bash
cd SwastyaSetu
npm install
npx expo start -c
```

### 4. Clinical ML Microservice (`ml-service`)
```bash
cd ml-service
python -m pip install -r requirements.txt
python main.py
```

### 5. Public Showcase Website (`SwastyaSetu_Web`)
```bash
cd SwastyaSetu_Web
npm install
npm run dev
```

---

## ⚖️ Authorship, Copyright & Strict Intellectual Property Rights

**© 2026 [Harsh Shirke](https://harshshirke.vercel.app). All Rights Reserved.**

* **Sole Creator & Owner:** **SwasthSetu** is conceived, designed, engineered, tested, and deployed end-to-end by **[Harsh Shirke](https://harshshirke.vercel.app)** (`shirkeharsh6@gmail.com`).
* **Strict Anti-Theft & Non-Distribution Notice:** No individual, team, organization, or third party is permitted to copy, clone, steal, rebrand, redistribute, or submit this platform, its source code, UI/UX, architecture, or documentation in any hackathon, competition, academic evaluation, or commercial product without explicit prior written permission from **Harsh Shirke**.
* **Verifiable Proof of Creation:** Original authorship is cryptographically and publicly established via the published Zenodo record ([`DOI: 10.5281/zenodo.24755121`](https://doi.org/10.5281/zenodo.24755121)), repository commit history, and the official [Privacy Policy & IP Notice](https://swasthsetuweb.vercel.app/privacy-policy).
