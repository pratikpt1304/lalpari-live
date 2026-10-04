@echo off
setlocal enabledelayedexpansion
title LalPari Live - Unified Launcher

echo =====================================================================
echo                 LalPari Live - MSRTC Sangamner Fleet
echo        "Know where your bus is, and how full it is."
echo          Track 17: Smart Cities ^& Urban Mobility (AI-THON 2.0)
echo =====================================================================
echo.

set "ROOT=%~dp0"
cd /d "%ROOT%"

echo [1/4] Starting Backend API (FastAPI on port 8000)...
start "LalPari Live - 1. Backend API (8000)" cmd /k "cd /d "%ROOT%backend" && python -m uvicorn main:app --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak >nul

echo [2/4] Starting Vision Passenger Counter (YOLOv8 Demo Simulation)...
start "LalPari Live - 2. Vision Counter" cmd /k "cd /d "%ROOT%" && python vision/count.py --fake --duration 30"

timeout /t 2 /nobreak >nul

echo [3/4] Starting Route Simulator (Bus MH-17-4521 @ 3s GPS updates)...
start "LalPari Live - 3. Route Simulator" cmd /k "cd /d "%ROOT%" && python simulator/simulate.py --speed 2.0"

timeout /t 2 /nobreak >nul

echo [4/4] Starting Frontend UI (Next.js on port 3000)...
start "LalPari Live - 4. Frontend UI (3000)" cmd /k "cd /d "%ROOT%frontend" && node ./node_modules/next/dist/bin/next start -p 3000"

echo.
echo =====================================================================
echo  ALL SERVICES STARTED IN COORDINATED ORDER!
echo =====================================================================
echo  1. Backend API:      http://localhost:8000/api/state
echo  2. Vision Service:   YOLOv8 / Simulated tripwire HUD window active
echo  3. Route Simulator:  Broadcasting Sangamner Corridor telemetry @ 3s
echo  4. Frontend UI:      http://localhost:3000/
echo.
echo  Portals:
echo  - Commuter Live Map: http://localhost:3000/live
echo  - Driver Cockpit:    http://localhost:3000/driver (PIN: 1234)
echo  - Depot Dashboard:   http://localhost:3000/depot  (PIN: depot123)
echo =====================================================================
echo.

timeout /t 3 /nobreak >nul
start http://localhost:3000/
