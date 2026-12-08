<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:042f2e,50:0a4f45,100:10b981&height=210&section=header&text=SwasthSetu&fontSize=68&fontColor=ffffff&fontAlignY=36&desc=Offline-First%20%E2%80%A2%20Voice-Assisted%20%E2%80%A2%20Digital%20Healthcare&descSize=18&descAlignY=58&animation=fadeIn" width="100%" alt="SwasthSetu banner" />

# 🩺 SwasthSetu — Offline-First, Voice-Assisted Digital Healthcare Ecosystem

### Connecting Rural Citizens, Frontline ASHA Workers, and District Health Administration in One Closed-Loop Platform

[![Live Showcase](https://img.shields.io/badge/Live_Website-swasthsetuweb.vercel.app-0d9488?style=for-the-badge&logo=vercel&logoColor=white)](https://swasthsetuweb.vercel.app)
[![Admin Portal](https://img.shields.io/badge/Admin_Portal-swasthsetuportal.vercel.app-0a4f45?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://swasthsetuportal.vercel.app)
<br/>
[![DOI](https://img.shields.io/badge/Zenodo_DOI-10.5281%2Fzenodo.24755121-10b981?style=for-the-badge&logo=zenodo&logoColor=white)](https://doi.org/10.5281/zenodo.24755121)
[![Author](https://img.shields.io/badge/Author-Harsh_Shirke-042f2e?style=for-the-badge)](https://harshshirke.vercel.app)

![React Native](https://img.shields.io/badge/React_Native-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo_SDK_52-000020?style=flat-square&logo=expo&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python_3.11-3776AB?style=flat-square&logo=python&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![scikit-learn](https://img.shields.io/badge/Scikit--Learn-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)

<br/>

**[🎬 Demo](#demo)** &nbsp;•&nbsp;
**[📖 Overview](#overview)** &nbsp;•&nbsp;
**[📁 Structure](#structure)** &nbsp;•&nbsp;
**[🛡️ Innovations](#innovations)** &nbsp;•&nbsp;
**[📄 Research](#research)** &nbsp;•&nbsp;
**[⚖️ IP Rights](#ip-rights)**

</div>

---

<a id="demo"></a>

## 🎬 Platform Walkthrough & Demo Video

> Click the preview below to watch the complete walkthrough of the **Citizen App**, **ASHA Worker App**, and **District Admin Command Portal**:

<div align="center">

<a href="https://www.youtube.com/watch?v=IYfCmdQMl14">
  <img src="https://img.youtube.com/vi/IYfCmdQMl14/maxresdefault.jpg" width="85%" alt="Watch SwasthSetu Platform Walkthrough on YouTube" />
</a>

<br/><br/>

<a href="https://www.youtube.com/watch?v=IYfCmdQMl14">
  <img src="https://img.shields.io/badge/▶_Watch_Demo-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="Watch demo on YouTube" />
</a>

<br/>

**[🌐 Explore Info Website](https://swasthsetuweb.vercel.app)** · **[📄 Read IEEE Paper (Web)](https://swasthsetuweb.vercel.app/paper)** · **[🎓 Zenodo Publication (DOI)](https://doi.org/10.5281/zenodo.24755121)**

</div>

---

<a id="overview"></a>

## 📖 Overview

**SwasthSetu** is a production-ready, offline-first digital healthcare ecosystem engineered to eliminate manual paper registers, zero-connectivity failures, and delayed incentive payouts for frontline **ASHA (Accredited Social Health Activist)** workers while empowering rural families with direct healthcare access.

### 🧩 The Ecosystem Consists of Three Integrated Platforms + ML Service

```text
┌───────────────────────┐      ┌───────────────────────┐
│ Citizen & Family App  │      │    ASHA Worker App    │
│       user-app        │      │      SwastyaSetu      │
└───────────┬───────────┘      └───────────┬───────────┘
            │                              │
            │                      [ Offline SQLite ]
            │                              │  auto cloud sync
            ▼                              ▼
┌──────────────────────────────────────────────────────┐
│     District Admin Portal & API  (admin-portal)      │
└───────────┬──────────────────────────────┬───────────┘
            │                              ┆
            ▼                              ▼
   [ Neon PostgreSQL ]          [ ML Service: ml-service ]
```

<table>
<tr>
<td width="28%" align="center">

### 📱
**1. Citizen & Family Mobile App**
<br/>`user-app`

</td>
<td>

- Family roster
- Digital Child Health Card (`SS-CH-xxxx`)
- ABHA Health Card linking
- Universal Immunization Programme (UIP) tracker
- AI Symptom Tracker
- Real LLM multilingual Health Assistant (English, Hindi, Marathi)
- Gemini Vision Prescription OCR
- 1-tap doorstep visit booking

</td>
</tr>
<tr>
<td align="center">

### 🩺
**2. ASHA Field Worker Mobile App**
<br/>`SwastyaSetu`

</td>
<td>

- 100% offline-first SQLite engine (`withDb`) with automatic cloud sync
- Vernacular Voice AI (Hindi, Marathi, English) with physiological boundary guardrails
- GPS Haversine geofencing (≤ 100 m) for fraud-proof visits
- Real-time digital earnings passbook (`₹40` per verified visit)

</td>
</tr>
<tr>
<td align="center">

### 💻
**3. Centralized District Admin Command Portal**
<br/>`admin-portal`

</td>
<td>

- Worker onboarding & automated SMTP credentialing
- Smart Geolocation Allocation Engine
- Child Nutrition Risk Hub (`/nutrition`)
- Closed-loop NRC/PHC referral queue
- Live GIS Surveillance Heatmap (`/surveillance`)

</td>
</tr>
<tr>
<td align="center">

### 🤖
**4. Clinical ML Microservice**
<br/>`ml-service`

</td>
<td>

- Ultra-lightweight FastAPI service (< 60 MB RAM)
- Runs pre-trained Scikit-Learn maternal risk and multi-symptom disease prediction models

</td>
</tr>
</table>

---

<a id="structure"></a>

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
└── ml-service/         # 🤖 Clinical ML Microservice (FastAPI - Python 3.11)
    ├── models/         # Pre-trained Maternal Risk & 41-Disease Symptom Models (<60MB RAM)
    ├── main.py         # REST inference endpoints (/predict/disease, /predict/maternal-risk)
    └── render.yaml     # Render Blueprint for automated deployment
```

---

<a id="innovations"></a>

## 🛡️ Key Innovations & Technical Highlights

| Innovation | What it does |
|:---|:---|
| 📴 **100% Offline-First SQLite Engine** (`withDb`) | Serialized local transactions ensure zero UI blocking and zero data loss in remote, zero-signal villages, with idempotent batch sync upon reconnection. |
| 🎙️ **Vernacular Voice AI** (`voiceParser.ts`) | Converts spoken Hindi, Marathi, and English (including Devanagari digits and regional number words) into structured clinical vitals with physiological range guardrails (`95–106°F` temp, `40–200 bpm` pulse, `50–100%` SpO₂). |
| 📍 **Haversine GPS Geofencing** | Validates worker presence within ≤ 100 m of registered household coordinates before marking visits `verified` and crediting `₹40` to the worker's live passbook. |
| 🧠 **Multilingual LLM Triage & Prescription OCR** | Powered by Groq (`llama-3.3-70b-versatile` with `llama-3.1-8b-instant` fallback) and Google Gemini Vision API for converting physical prescriptions into medicine reminders. |
| 🔐 **Privacy by Design** (DPDP Act 2023) | Aligned with Section 9 child data privacy, role-based API isolation, private S3 storage, and non-fabrication of national ABHA IDs. |

---

<a id="research"></a>

## 📄 Published Research Paper & Citation

This platform's architecture, algorithms, and specifications are officially published and archived on **Zenodo (CERN)** & indexed in **OpenAIRE**:

| 📌 Resource | 🔗 Link |
|:---|:---|
| **Official DOI** | [`10.5281/zenodo.24755121`](https://doi.org/10.5281/zenodo.24755121) |
| **Zenodo Record** | [`zenodo.org/records/24755121`](https://zenodo.org/records/24755121) |
| **Read Online (Web Viewer)** | [swasthsetuweb.vercel.app/paper](https://swasthsetuweb.vercel.app/paper) |
| **Direct PDF Download** | [`SwasthSetu.pdf`](https://zenodo.org/records/24755121/files/SwasthSetu.pdf?download=1) |

**Citation (APA):**
> Shirke, H. (2026). *SwasthSetu: An Offline-First, Voice-Assisted Three-Tier Digital Healthcare Ecosystem for Frontline ASHA Workers and Rural Communities* (Version 1.0.0). Harsh Shirke. https://doi.org/10.5281/zenodo.24755121

---

<a id="ip-rights"></a>

## ⚖️ Authorship, Copyright & Strict Intellectual Property Rights

**© 2026 [Harsh Shirke](https://harshshirke.vercel.app). All Rights Reserved.**

> [!CAUTION]
> **Strict Anti-Theft & Non-Distribution Notice:** No individual, team, organization, or third party is permitted to copy, clone, steal, rebrand, redistribute, or submit this platform, its source code, UI/UX, architecture, or documentation in any hackathon, competition, academic evaluation, or commercial product without explicit prior written permission from **Harsh Shirke**.

* **Sole Creator & Owner:** **SwasthSetu** is conceived, designed, engineered, tested, and deployed end-to-end by **[Harsh Shirke](https://harshshirke.vercel.app)** (`shirkeharsh6@gmail.com`).
* **Verifiable Proof of Creation:** Original authorship is cryptographically and publicly established via the published Zenodo record ([`DOI: 10.5281/zenodo.24755121`](https://doi.org/10.5281/zenodo.24755121)), repository commit history, and the official [Privacy Policy & IP Notice](https://swasthsetuweb.vercel.app/privacy-policy).

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:10b981,50:0a4f45,100:042f2e&height=120&section=footer" width="100%" alt="" />

</div>
