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

echo [*] Starting Backend API (FastAPI + WebSockets on port 8000)...
start "SmartTransit - Backend API (8000)" cmd /k "cd /d "%ROOT%backend" && python -m uvicorn main:app --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak >nul

echo [*] Starting Frontend UI (Next.js on port 3000)...
start "SmartTransit - Frontend UI (3000)" cmd /k "cd /d "%ROOT%frontend" && node ./node_modules/next/dist/bin/next start -p 3000"

timeout /t 3 /nobreak >nul

echo [*] Starting Route Simulator (Bus MH-17-4521)...
start "SmartTransit - Route Simulator" cmd /k "cd /d "%ROOT%" && python simulator/simulate.py --speed 2.0"

echo.
echo =====================================================================
echo  ALL SERVICES STARTED SUCCESSFULLY!
echo =====================================================================
echo  - Landing Page:     http://localhost:3000/
echo  - Commuter Live:    http://localhost:3000/live
echo  - Driver Cockpit:   http://localhost:3000/driver  (PIN: 1234)
echo  - Depot Dashboard:  http://localhost:3000/depot   (PIN: depot123)
echo  - Backend API:      http://localhost:8000/api/state
echo.
echo  To trigger Vision Passenger Ramp for the 3-minute demo, run:
echo    python vision/count.py --fake
echo =====================================================================
echo.

start http://localhost:3000/
