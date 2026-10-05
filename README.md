# 🩺 SwasthyaSetu — Central Healthcare & Field Worker Platform

A unified, offline-first digital healthcare ecosystem connecting **District Health Administration** with **ASHA & ANM Field Health Workers**.

---

## 📁 Repository Structure

This repository contains the complete three-tier healthcare platform:

```
SwastyaSetu/
├── user-app/           # 📱 Citizen & Family Mobile App (React Native / Expo)
│   ├── app/            # File-based routes (Home, Family Roster, Visits, Vaccines, AI Chat)
│   ├── constants/      # Design system & theme tokens
│   └── lib/            # REST API client & local session storage
│
├── SwastyaSetu/        # 🩺 Field Health Worker App (React Native / Expo)
│   ├── app/            # File-based routes (Dashboard, Cases, Quick Capture, Earnings)
│   ├── database/       # Offline-first SQLite database & automatic cloud sync
│   ├── constants/      # Theme tokens, colors, typography
│   └── lib/            # REST API client & offline token management
│
├── admin-portal/       # 💻 District Health Admin Portal & API Engine (Next.js 16)
│   ├── src/app/        # App Router pages & REST microservices (/api/user/..., /api/mobile/...)
│   ├── src/components/ # Glassmorphic UI components & Allocation Engine
│   ├── src/lib/        # Neon PostgreSQL data service & automated Gmail SMTP emails
│   └── prisma/         # Prisma ORM schema & migrations
│
└── ml-service/         # 🤖 Community Health ML Microservice (FastAPI - Render Free Tier)
    ├── models/         # Pre-trained Maternal Risk & 41-Disease Symptom Models (< 1MB)
    ├── main.py         # REST inference endpoints (/predict/disease, /predict/maternal-risk)
    └── render.yaml     # Render Blueprint for automated deployment
```

---

## 🚀 Quick Start

### 1. Central Admin Portal & API Engine (`admin-portal`)
```bash
cd admin-portal
npm install
npm run dev
```
- Open [http://localhost:3000](http://localhost:3000) for the District Admin Command Center.
- Open [http://localhost:3000/api](http://localhost:3000/api) for the Central API Gateway Hub.

### 2. Citizen & Household Mobile App (`user-app`)
```bash
cd user-app
npm install
npx expo start -c
```
- Doorstep healthcare booking with preferred time availability slots.
- Family health roster with pregnancy & immunization tracking.
- Verified Health Worker Security Card (`SS-W-XXXX`).

### 3. Field Health Worker Mobile App (`SwastyaSetu`)
```bash
cd SwastyaSetu
npm install
npx expo start -c
```
- Scan QR code using Expo Go on Android or iOS.
- Supports full offline data capture with automatic synchronization.

### 4. ML Clinical Inference Microservice (`ml-service`)
```bash
cd ml-service
python -m pip install -r requirements.txt
python main.py
```
- Interactive Swagger API docs: [http://localhost:8000/docs](http://localhost:8000/docs)
- Ready for 1-click deployment on Render free tier via `render.yaml`.

---

## 🛡️ Key Features
- **Mandatory Profile Verification**: Base64 photo upload with administrative approval workflow.
- **Automated Worker ID & Credentials Dispatch**: Generates official `SS-W-XXXX` IDs with automated onboarding emails.
- **GPS-Geofenced Household Visits**: Proof-of-presence verification for maternal and child health visits.
- **Incentives & Earnings Ledger**: Real-time performance tracking for field health workers.
