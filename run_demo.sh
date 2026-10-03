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

echo "[*] Starting Backend API (FastAPI + WebSockets on port 8000)..."
(cd backend && python3 -m uvicorn main:app --host 0.0.0.0 --port 8000) &
BACKEND_PID=$!
sleep 2

echo "[*] Starting Frontend UI (Next.js on port 3000)..."
(cd frontend && npm start) &
FRONTEND_PID=$!
sleep 3

echo "[*] Starting Route Simulator (Bus MH-17-4521)..."
python3 simulator/simulate.py --speed 2.0 &
SIM_PID=$!

echo ""
echo "====================================================================="
echo " ALL SERVICES RUNNING!"
echo " - Landing Page:   http://localhost:3000/"
echo " - Commuter Live:  http://localhost:3000/live"
echo " - Driver View:    http://localhost:3000/driver (PIN: 1234)"
echo " - Depot View:     http://localhost:3000/depot  (PIN: depot123)"
echo " - Backend API:    http://localhost:8000/api/state"
echo ""
echo " In a new terminal, launch the Vision Passenger Ramp:"
echo "   python3 vision/count.py --fake"
echo "====================================================================="

# Wait for background processes
wait
