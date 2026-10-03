# 🚌🔴 LalPari Live (लालपरी लाईव्ह)
### *"Know where your bus is, and how full it is."*

[![AI-THON 2.0](https://img.shields.io/badge/AI--THON_2.0-Track_17:_Smart_Cities_%26_Urban_Mobility-E11D2A?style=for-the-badge)](https://lalpari-live.web.app)
[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-lalpari--live.web.app-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white)](https://lalpari-live.web.app)
[![Team](https://img.shields.io/badge/Team-Pinnacle_(TEAM--554)-0F172A?style=for-the-badge)](https://lalpari-live.web.app)
[![Next.js 14](https://img.shields.io/badge/Next.js_14-App_Router-black?style=flat&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-WebSockets-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![YOLOv8](https://img.shields.io/badge/YOLOv8n-ByteTrack-FF6F00?style=flat&logo=opencv&logoColor=white)](https://ultralytics.com)
[![Firebase](https://img.shields.io/badge/Firebase-Hosting_%26_Analytics-FFCA28?style=flat&logo=firebase&logoColor=black)](https://firebase.google.com/)

---

## 🌐 Live Production URL
**Explore the deployed web app anywhere on desktop or mobile:**  
👉 **[https://lalpari-live.web.app](https://lalpari-live.web.app)**

---

## 💡 The Core Problem & Our Innovation

In rural and semi-urban India, especially across Maharashtra's vast **MSRTC (Maharashtra State Road Transport Corporation)** network, commuters face two major daily struggles:
1. **Blind Waiting**: No real-time bus tracking; passengers wait at rural ST stops for hours without knowing if the bus has left the depot.
2. **Extreme Overcrowding**: Commuters (students, elderly, and women) fight to board already-packed buses while a semi-empty bus runs 10 minutes behind.
3. **Depot Blindspot**: Depot managers have zero live occupancy data and only learn about route overloads after stranded passengers complain.

**LalPari Live** solves this end-to-end using hardware already in place:
* **Driver Smartphone GPS** streams sub-second location telemetry.
* **Door-mounted Computer Vision (YOLOv8 + ByteTrack)** counts passengers boarding and deboarding in real time.
* An **In-Memory Reactive Transit Engine** calculates smoothed Haversine ETAs and crowd badges, broadcasting updates via WebSockets simultaneously to commuters and depot controllers.

---

## 🏗️ Architecture & Real-Time Cloud Sync

```mermaid
flowchart TD
    subgraph Edge["1. In-Bus Telemetry & Edge AI"]
        DriverPhone["📱 Driver Cockpit (/driver)<br/>Device GPS / Corridor Sim @ 3s"]
        DoorCam["📷 Door Camera (vision/count.py)<br/>YOLOv8 + ByteTrack Tripwire"]
    end

    subgraph CloudRelay["2. Firebase Cloud Real-Time Mesh (Zero Cold Start)"]
        RTDB["🔥 Firebase Realtime Database<br/>/transit_state (Latency &lt; 50ms)<br/>24/7 Always-On Serverless Hub"]
    end

    subgraph LocalEngine["3. Local Compute Engine (Optional Offline)"]
        FastAPI["🚀 FastAPI Backend (port 8000)<br/>Haversine ETA + Moving Avg Speed"]
    end

    subgraph Clients["4. Live Stakeholder Dashboards"]
        Commuter["🗺️ Commuter Radar (/live)<br/>• Marathi &amp; English Bilingual<br/>• Web Speech Voice Audio<br/>• Live Moving Leaflet Marker"]
        Depot["🏢 Depot Command Center (/depot)<br/>• Tactical GIS Fleet Overview<br/>• 1-Click Feeder Dispatch<br/>• Critical Audio Siren (>80%)"]
    end

    DriverPhone -->|"Live GPS Sync @ 3s"| RTDB
    DoorCam -->|"Occupancy Sync"| FastAPI
    FastAPI -.->|"Mirror to Cloud"| RTDB
    DriverPhone -.->|"Local Fallback WS"| FastAPI

    RTDB ==>|"Real-Time Push (onValue)"| Commuter
    RTDB ==>|"Real-Time Push (onValue)"| Depot
```

---

## 🌟 Key Highlights & Regional Innovation

1. **⚡ Zero Cold-Start Cloud Sync (Firebase Realtime Database)**:
   - All 3 portals (`/driver`, `/live`, `/depot`) are connected via Firebase Realtime Database with **sub-50ms latency**.
   - Judges and reviewers opening the site experience **instant zero-second loading** without server spin-up delays.
2. **文A Marathi (मराठी) Bilingual Localization**:
   - Complete Maharashtra-native localization switchable via the `文A मराठी ↔ English` toggle pill.
   - All stop names, route corridors, crowd levels, and status indicators render authentically in Marathi script (*उदा. संगमनेर बस स्थानक, जागा उपलब्ध आहे, सफर सुरू करा*).
3. **🔊 Accessible Web Speech Voice Announcements ("आवाज सूचना")**:
   - With one click, commuters hear clear synthesized audio announcements in Marathi or English before boarding:  
     *"सावधान, बस क्रमांक MH-17-4521 पुढील 2 मिनिटांत दिल्ली नाका येथे पोहोचत आहे. प्रवासी भार मध्यम आहे."*
   - Preceded by an acoustic Web Audio API attention chime.

---

## 📱 The 4 Core Portals

### 1. 🏠 High-Converting Landing Page (`/`)
* **Value Prop**: *"Know where your bus is, and how full it is."*
* **Live Animated Route Simulator**: Dynamic CSS/SVG bus illustration cycling through real crowd badges.
* **8 Core Sections**: Hero, Problem Breakdown, 4-step How It Works, Three Portals, Real-time Crowd Badges Explainer, Target Impact Stats, and Instant QR Code.
* **QR Code Scanner**: Scan with any smartphone to open the live bus tracker instantly.

### 2. 🗺️ Commuter Live Radar (`/live`)
* **100% Public Access**: No login or friction required.
* **Leaflet OpenStreetMap**: Moving bus markers with real-time direction and pulsating live beacon.
* **Smart Boarding Stop Selector**: Pick your boarding stop (*तुमचा थांबा*) and receive smoothed live arrival ETAs in minutes.
* **Live Crowd Badges**:
  * 🟢 **GREEN (<50%)**: *Seats Available*
  * 🟡 **YELLOW (50% - 80%)**: *Filling Up (Moderate)*
  * 🔴 **RED (>80%)**: *Overcrowded (Standing Only)*
* **Audio Arrival Chime**: Web Audio API chime alerts commuters when the bus approaches their stop.

### 3. 🚦 Driver In-Cab Cockpit (`/driver`)
* **Role-Protected Access**: Authenticated via driver credentials.
* **Assigned Vehicle Lock**: Vehicle ID (e.g. `MH-17-4521`) is locked from the session.
* **One-Touch Start/Stop Trip**: Connects to `/ws/driver/{bus_id}?token=demo-driver-token`.
* **Hardware GPS with Fallback**: Uses `navigator.geolocation.watchPosition` with automatic fallback to corridor interpolation.
* **Cockpit HUD**: Digital speedometer, 3-second packet ingestion counter, and instant incident broadcast buttons (*Traffic Delay*, *Bus Full*).

### 4. 🏢 Depot Operations Center (`/depot`)
* **Role-Protected Access**: Secure depot controller session.
* **Operator Identification**: Header displays authenticated officer badge (*Operator: depot*).
* **Automated Critical Overload Alerts**: If any bus exceeds 80% occupancy, an alarm siren sounds and a flashing red alert banner appears:  
  `"College Route Overloaded at 88% - Dispatch Extra Feeder Bus"`
* **1-Click Feeder Bus Dispatch**: Instantly triggers emergency feeder bus dispatch with a real-time countdown ETA.
* **Fleet Table & CSV Export**: Full corridor situation room with 1-click audit CSV report download.

---

## 🔐 Access Control & Demo Credentials

> [!IMPORTANT]
> **Demo-grade access control only.** Production would use proper role-based authentication (e.g., JWT/OIDC with driver, depot-controller, and admin roles), with the depot dashboard behind MSRTC corporate credentials.

| Role | Username / Vehicle | Password / PIN | Description |
|---|---|---|---|
| **Commuter** | *No login needed* | *Public* | Open to all citizens and students |
| **Driver** | `MH-17-4521` (or any bus) | `1234` | Authenticated In-Cab cockpit portal |
| **Depot Controller**| `depot` | `depot123` | Tactical transit situation room |

* **Brute-Force Guard**: In-memory IP rate limiter automatically blocks requests with **HTTP 429 (Cooldown: 60s)** after 5 consecutive failed attempts.
* **Role Isolation**: Driver sessions cannot access the Depot console; Depot sessions cannot access the Driver cockpit.

### ⚙️ Environment Variables & Configuration

Create a `.env.local` inside `frontend/` (or copy from `.env.example`):

| Variable | Default Value | Description |
|---|---|---|
| `DEMO_DRIVER_PIN` | `1234` | Driver login PIN |
| `DEMO_DEPOT_USER` | `depot` | Depot controller username |
| `DEMO_DEPOT_PASSWORD` | `depot123` | Depot controller password |
| `AUTH_SECRET` | `change-me-secret-key-32-chars-min!` | HMAC signature secret for HTTP-only cookies |
| `DEMO_DRIVER_TOKEN` | `demo-driver-token` | Authenticated driver token for WebSocket validation |
| `NEXT_PUBLIC_BACKEND_URL` | *(Empty on cloud)* | Custom backend endpoint override (e.g. `http://localhost:8000`) |

---

## 🗺️ Corridor Stops (Sangamner ST Route)

Coordinates are centralized in `backend/config.py` and aligned with OpenStreetMap landmarks around Sangamner:

| Stop # | Stop Name (मराठी नाव) | Lat | Lng | Landmark Reference |
|:---:|---|:---:|:---:|---|
| **1** | **Sangamner ST Stand** (संगमनेर बस स्थानक) | `19.5768` | `74.2085` | Central MSRTC ST Depot Terminal |
| **2** | **Delhi Naka** (दिल्ली नाका) | `19.5795` | `74.2120` | Delhi Naka Chowk Junction |
| **3** | **Akole Bypass Junction** (अकोले बायपास) | `19.5872` | `74.2045` | Akole Road Highway Bypass |
| **4** | **Ghulewadi Phata** (घुलेवाडी फाटा) | `19.6015` | `74.1920` | NH50 Ghulewadi Connector |
| **5** | **Amrutvahini Campus Gate** (अभियांत्रिकी महाविद्यालय गेट) | `19.6178` | `74.1825` | Main College Campus Entrance |
| **6** | **Amrutvahini College Campus** (अमृतवाहिनी कॉलेज) | `19.6205` | `74.1795` | AVCOE Engineering Terminal |

---

## ⚡ 1-Command Local Quickstart

### On Windows
Double-click `run_demo.bat` or run:
```powershell
.\run_demo.bat
```
*(Automatically boots FastAPI on port 8000, Next.js frontend on port 3000, and Route Simulator in separate coordinated windows, then opens your default browser).*

### On Linux / macOS
```bash
chmod +x run_demo.sh
./run_demo.sh
```

---

## 🛠️ Component-by-Component Setup

### 1. Backend (FastAPI + WebSockets)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```
* Snapshot: `http://localhost:8000/api/state`
* Commuter WebSocket: `ws://localhost:8000/ws/live`
* Driver Telemetry: `ws://localhost:8000/ws/driver/MH-17-4521?token=demo-driver-token`

### 2. Frontend (Next.js 14, Tailwind, Leaflet)
```bash
cd frontend
npm install
npm run build
npm start
```
Runs at `http://localhost:3000`.

### 3. Route Simulator
```bash
python simulator/simulate.py --bus-id MH-17-4521 --speed 2.0 --interval 3.0 --loop
```
Interpolates GPS along the 6 stops and sends updates every 3 seconds to the backend.

### 4. Computer Vision Passenger Counter
```bash
# Recommended for Hackathon Evaluation (Guaranteed GPU-free execution)
python vision/count.py --fake --duration 30.0

# With sample door video:
python vision/count.py --video vision/door.mp4

# With live camera:
python vision/count.py --webcam
```

---

## ⏱️ 3-Minute Hackathon Demo Script for Judges

| Time | Screen / Action | What the Judges See |
|:---:|---|---|
| **0:00 - 0:45** | **Landing Page (`https://lalpari-live.web.app`)** | Walk through the problem statement, live animated bus preview with cycling crowd badges, and 8-section layout. Point out that commuters don't need an account. Click **"Open Live Map"**. |
| **0:45 - 1:45** | **Commuter Map (`/live`)** | Select **Ghulewadi Phata**. Point out bus **MH-17-4521** moving live along the corridor every 3s via WebSockets. Highlight the live arrival ETA decreasing and the **Yellow Crowd Badge (54% - Filling Up)**. |
| **1:45 - 2:20** | **Door-Camera AI (`vision/count.py`)** | Run `python vision/count.py --fake`. The OpenCV window shows passengers crossing the virtual tripwire with bounding boxes and IDs. Occupancy climbs past **80%**. Watch the commuter badge turn **RED (Overcrowded)** in real time! |
| **2:20 - 3:00** | **Depot Situation Room (`/depot`)** | Log in with demo autofill (`depot` / `depot123`). The siren triggers and the critical alert appears: *"College Route Overloaded at 88% - Dispatch Extra Feeder Bus"*. Tap **"DISPATCH FEEDER BUS"**; green confirmation immediately appears showing feeder bus assigned with 4-min arrival time. |

---

## 🏷️ Brand Identity & MSRTC Collaboration Strategy

* **Cultural Resonance**: In Maharashtra, the red state transport bus is affectionately known across every village and town as the **"Lal Pari" (लालपरी)**.
* **Pitch Positioning**: Positioned as *"A dedicated smart mobility pilot designed for MSRTC ST Depots and Commuters."*
* **Target Impact**:
  * 📉 **35 - 45%** shorter average commuter wait times.
  * ⛽ **15 - 20%** diesel fuel savings through dynamic feeder dispatch.
  * 🛡️ **Safer boarding** for students, women, and senior citizens.

---

## 👥 Team Pinnacle (TEAM-554)
Built with ❤️ for **AI-THON 2.0 (Track 17: Smart Cities & Urban Mobility)**.
