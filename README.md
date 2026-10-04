# 🚌🔴 LalPari Live (लालपरी लाईव्ह)
### *"Know where your bus is, and how full it is."*

[![AI-THON 2.0](https://img.shields.io/badge/AI--THON_2.0-Track_17:_Smart_Cities_%26_Urban_Mobility-E11D2A?style=for-the-badge)](https://lalpari-live.web.app)
[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-lalpari--live.web.app-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://lalpari-live.web.app)
[![Team](https://img.shields.io/badge/Team-Pinnacle_(TEAM--554)-0F172A?style=for-the-badge)](https://lalpari-live.web.app)
[![Next.js 14](https://img.shields.io/badge/Next.js_14-App_Router-black?style=flat&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-WebSockets-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![YOLOv8](https://img.shields.io/badge/YOLOv8n-ByteTrack-FF6F00?style=flat&logo=opencv&logoColor=white)](https://ultralytics.com)
[![Firebase](https://img.shields.io/badge/Firebase-Hosting_%26_RTDB-FFCA28?style=flat&logo=firebase&logoColor=black)](https://firebase.google.com/)

---

## 🌐 Live Production URL
**Explore the deployed prototype anywhere on desktop or mobile:**  
👉 **[https://lalpari-live.web.app](https://lalpari-live.web.app)**

> [!NOTE]
> **Student Prototype Notice**: LalPari Live is an academic prototype developed for AI-THON 2.0 (Track 17: Smart Cities & Urban Mobility) for the Sangamner ST Stand ⇄ AVCOE corridor. It is not an official MSRTC service. Real-world latency and cellular handoffs are to be formally measured during a physical depot pilot.

---

## 💡 The Core Problem & Our Innovation

In rural and semi-urban India, especially across Maharashtra's vast **MSRTC (Maharashtra State Road Transport Corporation)** network, commuters face three major daily struggles:
1. **Blind Waiting**: No real-time bus tracking; passengers wait at rural ST stops for hours without knowing if the bus has left the depot.
2. **Extreme Overcrowding**: Commuters (students, elderly, and women) fight to board already-packed buses while a semi-empty bus runs 10 minutes behind.
3. **Depot Blindspot**: Depot managers have zero live occupancy data and only learn about route overloads after stranded passengers complain.

**LalPari Live** solves this end-to-end using lightweight software and standard mobile devices:
* **Driver Smartphone GPS** streams location updates every 3 seconds.
* **Door-mounted Computer Vision (YOLOv8 + ByteTrack)** counts passengers boarding and deboarding across a virtual tripwire.
* An **ETA Engine** calculates smoothed Haversine ETAs using a 5-reading speed moving average with an 8 km/h floor, broadcasting crowd badges simultaneously to commuters and depot controllers.

---

## 🏗️ Architecture & Technology Stack

The production deployment runs serverless on Google Firebase, with an optional local Python backend for running the computer vision passenger counter:
* **Production Deployed Stack**: **Next.js 14 Static Export hosted on Firebase Hosting + Firebase Realtime Database (RTDB)**. All live synchronizations between commuters, drivers, and depot occur over real-time RTDB subscriptions.
* **Local Compute Engine (Optional)**: A **FastAPI Python backend** is included for local environments to interface directly with the OpenCV / YOLOv8 vision pipeline.

```mermaid
flowchart TD
    subgraph Edge["1. In-Bus Telemetry & Edge AI"]
        DriverPhone["📱 Driver Cockpit (/driver)<br/>Device GPS / Corridor Sim @ 3s"]
        DoorCam["📷 Door Camera (vision/count.py)<br/>YOLOv8 + ByteTrack Tripwire"]
    end

    subgraph CloudRelay["2. Firebase Cloud Real-Time Mesh"]
        RTDB["🔥 Firebase Realtime Database<br/>/transit_state<br/>Live Telemetry &amp; Alerts"]
    end

    subgraph LocalEngine["3. Local Compute Engine (Optional)"]
        FastAPI["🚀 FastAPI Backend (port 8000)<br/>Local Vision Ingestion &amp; Mirror"]
    end

    subgraph Clients["4. Live Stakeholder Dashboards"]
        Commuter["🗺️ Commuter Radar (/live)<br/>• Marathi &amp; English Bilingual<br/>• Web Speech Voice Audio<br/>• Live Moving Leaflet Marker"]
        Depot["🏢 Depot Command Center (/depot)<br/>• Tactical GIS Fleet Overview<br/>• 1-Click Feeder Dispatch<br/>• Critical Audio Siren (>80%)"]
    end

    DriverPhone -->|"Live GPS Sync @ 3s"| RTDB
    DoorCam -->|"Occupancy Sync"| RTDB
    DoorCam -.->|"Optional Local POST"| FastAPI
    FastAPI -.->|"Mirror to Cloud"| RTDB

    RTDB ==>|"Real-Time Push (onValue)"| Commuter
    RTDB ==>|"Real-Time Push (onValue)"| Depot
```

---

## 🌟 Key Highlights & Regional Innovation

1. **⚡ Serverless Cloud Sync (Firebase Realtime Database)**:
   - All 3 portals (`/driver`, `/live`, `/depot`) synchronize via Firebase Realtime Database.
   - GPS telemetry transmits every 3 seconds, keeping battery consumption low on driver phones while providing stable commuter updates. End-to-end latency is to be benchmarked in the field pilot.
2. **文A Marathi (मराठी) Bilingual Localization**:
   - Complete native localization switchable via the `文A मराठी ↔ English` toggle.
   - All stop names, route corridors, crowd levels, and status indicators render authentically in Marathi script (*उदा. संगमनेर बस स्थानक, कमी गर्दी, फेरी सुरू करा*).
3. **🔊 Accessible Web Speech Voice Announcements ("आवाज सूचना")**:
   - Commuters can listen to synthesized audio announcements in Marathi or English before boarding:  
     *"सावधान, बस क्रमांक MH-17-4521 पुढील 2 मिनिटांत दिल्ली नाका येथे पोहोचत आहे. प्रवासी गर्दी प्रमाण: कमी गर्दी आहे."*
   - Preceded by an acoustic Web Audio API attention chime.

---

## 📱 The 4 Core Portals

### 1. 🏠 Landing Page (`/`)
* **Value Prop**: *"Know where your bus is, and how full it is."*
* **Demonstration Bus Card**: Displays simulated demo bus `MH-17-4521` with dynamic ETA calculation and a 3-color crowd level badge.
* **Corridor Overview**: Shows all 6 official corridor stops with ₹10 flat fare and student pass validity notices.

### 2. 🗺️ Commuter Live Radar (`/live`)
* **100% Public Access**: No login required.
* **Leaflet OpenStreetMap**: Moving bus markers with real-time direction and pulsating beacon.
* **Smart Boarding Stop Selector**: Pick your boarding stop (*तुमचा थांबा*) and receive smoothed live arrival ETAs in minutes.
* **Live Crowd Level Badges**:
  * 🟢 **GREEN (<50%)**: *Low Crowd (<50%)*
  * 🟡 **YELLOW (50% - 80%)**: *Moderate Crowd (50-80%)*
  * 🔴 **RED (>80%)**: *High Crowd (>80%)*

### 3. 🚦 Driver In-Cab Cockpit (`/driver`)
* **Role Demonstration Login**: Requires bus ID and 4-digit PIN (`1234`).
* **Screen Wake Lock API**: Keeps the driver's phone screen awake while driving when placed on the dashboard.
* **Hardware GPS with Fallback**: Uses `navigator.geolocation.watchPosition` with automatic dead-zone buffer when cellular connectivity drops.

### 4. 🏢 Depot Operations Center (`/depot`)
* **Role Demonstration Login**: Username `depot` / password `depot123`.
* **Automated Critical Overload Alert**: When occupancy exceeds 80%, an alarm siren sounds and an overload alert banner appears:  
  `"Sangamner ST ➔ AVCOE Overloaded at 88% - Dispatch Extra Feeder Bus"`
* **Automatic Alert Clearance**: When occupancy drops back to 80% or below, the overload alert automatically clears.
* **1-Click Feeder Bus Dispatch**: Triggers a backup bus dispatch confirmation with an estimated arrival time.

---

## 🔐 Access Control & Security Notice

> [!IMPORTANT]
> **Client-Side Demo Check**: On the static Firebase deployment, the login mechanism is a client-side demo check (`localStorage`) designed for demonstration purposes, not production-grade security. Real role-based access control (RBAC with JWT/OIDC authentication and enterprise IAM for depot operators) is planned as future production work.

| Role | Username / Bus ID | Password / PIN | Notes |
|---|---|---|---|
| **Commuter** | *No login needed* | *Public* | Open to all citizens and students |
| **Driver** | `MH-17-4521` | `1234` | Demo credentials only |
| **Depot Controller**| `depot` | `depot123` | Demo credentials only |

---

## 🗺️ Corridor Stops (Sangamner ST Route)

Coordinates are aligned with OpenStreetMap landmarks along the Sangamner ST Stand ⇄ AVCOE corridor (5.8 km):

| Stop # | Stop Name (मराठी नाव) | Lat | Lng | Landmark Reference |
|:---:|---|:---:|:---:|---|
| **1** | **Sangamner ST Stand** (संगमनेर बस स्थानक) | `19.5768` | `74.2085` | Central MSRTC ST Depot Terminal |
| **2** | **Delhi Naka** (दिल्ली नाका) | `19.5795` | `74.2120` | Delhi Naka Chowk Junction |
| **3** | **Akole Bypass Junction** (अकोले बायपास) | `19.5872` | `74.2045` | Akole Road Highway Bypass |
| **4** | **Ghulewadi Phata** (घुलेवाडी फाटा) | `19.6015` | `74.1920` | NH50 Ghulewadi Connector |
| **5** | **Amrutvahini Campus Gate** (अभियांत्रिकी महाविद्यालय गेट) | `19.6178` | `74.1825` | Main College Campus Entrance |
| **6** | **Amrutvahini College Campus** (अमृतवाहिनी कॉलेज) | `19.6205` | `74.1795` | AVCOE Engineering Terminal |

---

## 🚀 How to Run the Demo

To run the complete synchronized suite locally, start the components in the exact following order:

```text
Start Order:
1. Backend (FastAPI on port 8000)
2. Vision Counter (YOLOv8 --fake ramp or door video)
3. Route Simulator (Bus MH-17-4521 telemetry)
4. Frontend (Next.js on port 3000)
```

### 1-Click Automated Scripts
* **On Windows**: Run `.\run_demo.bat`
* **On Linux / macOS**: Run `./run_demo.sh`

### Manual Step-by-Step Execution
1. **Start Backend**:
   ```bash
   cd backend
   pip install -r requirements.txt
   python -m uvicorn main:app --host 0.0.0.0 --port 8000
   ```
2. **Start Vision Counter**:
   ```bash
   # For guaranteed presentation execution (ramps 55% -> 88% over 30s):
   python vision/count.py --fake --duration 30

   # Or with pre-recorded doorway video:
   python vision/count.py --video vision/door.mp4

   # Or with live webcam:
   python vision/count.py --webcam
   ```
3. **Start Route Simulator**:
   ```bash
   python simulator/simulate.py --bus-id MH-17-4521 --speed 2.0 --interval 3.0 --loop
   ```
4. **Start Frontend UI**:
   ```bash
   cd frontend
   npm install
   npm run build
   npm start
   ```
   Open `http://localhost:3000`.

---

## 🧹 Repository Hygiene & Submission Guidelines

When packaging a ZIP archive for competition submission or code review, **never include local secrets, build caches, or temporary files**:

### Files & Folders to Exclude from Any Submission ZIP:
* `frontend/.env*` (environment configurations)
* `.firebase/` (Firebase CLI cache)
* `*.tsbuildinfo` (TypeScript build caches)
* `node_modules/` and `**/node_modules/`
* `frontend/.next/` (Next.js build cache)
* `frontend/out/` (compiled static export)
* `*firebase-service-account*.json` and `*serviceAccountKey*.json`
* `__pycache__/` and `*.pyc`

A clean zip generator script is provided in the repository root or can be created via Python's standard `zipfile` module.

---

## 👥 Team Pinnacle (TEAM-554)
Built with ❤️ for **AI-THON 2.0 (Track 17: Smart Cities & Urban Mobility)**.
