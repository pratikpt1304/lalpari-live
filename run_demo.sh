#!/usr/bin/env bash
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

echo "====================================================================="
echo "                LalPari Live - MSRTC Sangamner Fleet"
echo "       \"Know where your bus is, and how full it is.\""
echo "         Track 17: Smart Cities & Urban Mobility (AI-THON 2.0)"
echo "====================================================================="

# Clean shutdown handler
cleanup() {
    echo ""
    echo "Shutting down background services..."
    kill $(jobs -p) 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

command -v python3 >/dev/null 2>&1 || { echo "[ERROR] python3 is required but not installed. Aborting." >&2; exit 1; }
command -v node >/dev/null 2>&1 || { echo "[ERROR] node is required but not installed. Aborting." >&2; exit 1; }

if [ ! -d "frontend/.next" ]; then
    echo "[Notice] Next.js build not found. Running npm run build first..."
    (cd frontend && npm run build)
fi

echo "[1/4] Starting Backend API (FastAPI on port 8000)..."
(cd backend && python3 -m uvicorn main:app --host 0.0.0.0 --port 8000) &
BACKEND_PID=$!
sleep 2

echo "[2/4] Starting Vision Passenger Counter (YOLOv8 Demo Simulation)..."
python3 vision/count.py --fake --duration 30 &
VISION_PID=$!
sleep 2

echo "[3/4] Starting Route Simulator (Bus MH-17-4521 @ 3s GPS updates)..."
python3 simulator/simulate.py --speed 2.0 &
SIM_PID=$!
sleep 2

echo "[4/4] Starting Frontend UI (Next.js on port 3000)..."
(cd frontend && npm start) &
FRONTEND_PID=$!

echo ""
echo "====================================================================="
echo " ALL SERVICES RUNNING IN COORDINATED ORDER!"
echo " 1. Backend API:     http://localhost:8000/api/state"
echo " 2. Vision Service:  YOLOv8 / Simulated tripwire HUD active"
echo " 3. Route Simulator: Telemetry active @ 3s interval"
echo " 4. Frontend UI:     http://localhost:3000/"
echo ""
echo " - Commuter Live:    http://localhost:3000/live"
echo " - Driver View:      http://localhost:3000/driver (PIN: 1234)"
echo " - Depot View:       http://localhost:3000/depot  (PIN: depot123)"
echo "====================================================================="

# Wait for background processes
wait
