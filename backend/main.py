import asyncio
import json
import math
import time
import requests
from typing import Dict, List, Any, Optional, Set
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import config

app = FastAPI(title="SmartTransit AI Backend", version="1.0.0")

# Enable CORS for frontend and external local access
# In production, restrict to your actual frontend domains
ALLOWED_ORIGINS = [
    "https://lalpari-live.web.app",
    "https://lalpari-live.firebaseapp.com",
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "*",  # Keep wildcard for hackathon demo; remove in production
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper function for Haversine distance
def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0  # Earth radius in kilometers
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


# Global in-memory state (No database needed for prototype)
class TransitState:
    def __init__(self):
        self.routes = config.ROUTES
        self.stops = config.STOPS
        self.buses: Dict[str, Dict[str, Any]] = {}
        self.alerts: List[Dict[str, Any]] = []
        self.live_connections: Set[WebSocket] = set()

        # Initialize demo buses
        for bus_id, bus_cfg in config.BUSES.items():
            first_stop = self.stops[0]
            initial_occ = bus_cfg.get("initial_occupancy", 28)
            capacity = bus_cfg.get("capacity", 50)
            occ_pct = round((initial_occ / capacity) * 100, 1)

            self.buses[bus_id] = {
                "bus_id": bus_id,
                "label": bus_cfg.get("label", bus_id),
                "route_id": bus_cfg.get("route_id", "ROUTE_1"),
                "route_name": self.routes.get(bus_cfg.get("route_id", "ROUTE_1"), {}).get("name", "College Route"),
                "route_short_name": self.routes.get(bus_cfg.get("route_id", "ROUTE_1"), {}).get("short_name", "College Route"),
                "lat": first_stop["lat"],
                "lng": first_stop["lng"],
                "speed": 18.0,
                "speed_history": [18.0],
                "smoothed_speed": 18.0,
                "capacity": capacity,
                "boarded": initial_occ,
                "deboarded": 0,
                "occupancy_pct": occ_pct,
                "crowd_level": self.get_crowd_level(occ_pct),
                "etas": {},
                "next_stop": self.stops[1]["name"] if len(self.stops) > 1 else self.stops[0]["name"],
                "next_stop_id": self.stops[1]["id"] if len(self.stops) > 1 else self.stops[0]["id"],
                "status": "In Transit",
                "last_update": time.time(),
            }
            self.recalculate_etas(bus_id)
        self.check_alerts()

    def get_crowd_level(self, pct: float) -> str:
        if pct < config.OCCUPANCY_GREEN_MAX:
            return "GREEN"
        elif pct <= config.OCCUPANCY_YELLOW_MAX:
            return "YELLOW"
        else:
            return "RED"

    def recalculate_etas(self, bus_id: str):
        if bus_id not in self.buses:
            return
        bus = self.buses[bus_id]
        bus_lat, bus_lng = bus["lat"], bus["lng"]

        # Smoothed speed: average of speed_history with floor of config.SPEED_FLOOR_KMH
        history = bus.get("speed_history", [])
        if history:
            raw_avg = sum(history) / len(history)
            smoothed = max(raw_avg, config.SPEED_FLOOR_KMH)
        else:
            smoothed = config.SPEED_FLOOR_KMH
        bus["smoothed_speed"] = round(smoothed, 1)

        # Find closest stop or upcoming stop along the sequence
        # We find which stop is immediately ahead
        stops = self.stops
        # Find stop with minimum distance ahead
        # Determine current segment
        closest_stop_idx = 0
        min_dist = float("inf")
        for idx, stop in enumerate(stops):
            d = haversine_km(bus_lat, bus_lng, stop["lat"], stop["lng"])
            if d < min_dist:
                min_dist = d
                closest_stop_idx = idx

        # If bus is very close (<0.05 km) to the stop, it is approaching or at it
        # Target next upcoming stop
        # If closest stop is idx, check if we passed it or heading to idx or idx+1
        # For simple robust ETA along linear route:
        # Distance to next stop + distances along remaining stops
        target_idx = closest_stop_idx
        # Check bearing / projection: if closest is stop 0 and we are moving towards 1, next is 1
        # For hackathon demo, if distance to closest is < 0.08 km, next stop is min(len-1, idx + 1)
        if min_dist < 0.08 and closest_stop_idx < len(stops) - 1:
            next_idx = closest_stop_idx + 1
        else:
            next_idx = closest_stop_idx

        bus["next_stop"] = stops[next_idx]["name"]
        bus["next_stop_id"] = stops[next_idx]["id"]

        etas: Dict[str, float] = {}
        # Calculate ETA to each stop from next_idx onward
        # First: distance from bus to next_idx
        dist_to_next = haversine_km(bus_lat, bus_lng, stops[next_idx]["lat"], stops[next_idx]["lng"])
        
        cumulative_dist = dist_to_next
        eta_hours = (cumulative_dist / smoothed) * config.TRAFFIC_FACTOR
        etas[stops[next_idx]["id"]] = max(0.5, round(eta_hours * 60, 1))

        prev_idx = next_idx
        for i in range(next_idx + 1, len(stops)):
            seg_dist = haversine_km(
                stops[prev_idx]["lat"], stops[prev_idx]["lng"],
                stops[i]["lat"], stops[i]["lng"]
            )
            cumulative_dist += seg_dist
            eta_hours = (cumulative_dist / smoothed) * config.TRAFFIC_FACTOR
            etas[stops[i]["id"]] = max(0.5, round(eta_hours * 60, 1))
            prev_idx = i

        # For stops already passed, set ETA to 0 (Passed)
        for i in range(0, next_idx):
            etas[stops[i]["id"]] = 0.0

        bus["etas"] = etas

    def check_alerts(self):
        new_alerts = []
        for bus_id, bus in self.buses.items():
            occ = bus.get("occupancy_pct", 0)
            if occ > config.ALERT_THRESHOLD_PCT:
                route_name = bus.get("route_short_name", "College Route")
                pct_int = int(round(occ))
                new_alerts.append({
                    "id": f"alert-{bus_id}",
                    "bus_id": bus_id,
                    "route_name": route_name,
                    "occupancy_pct": pct_int,
                    "message": f"{route_name} Overloaded at {pct_int}% - Dispatch Extra Feeder Bus",
                    "severity": "CRITICAL",
                    "timestamp": time.time(),
                })
        self.alerts = new_alerts

    def get_snapshot(self) -> Dict[str, Any]:
        return {
            "buses": self.buses,
            "routes": self.routes,
            "stops": self.stops,
            "alerts": self.alerts,
            "timestamp": time.time(),
            "config": {
                "green_max": config.OCCUPANCY_GREEN_MAX,
                "yellow_max": config.OCCUPANCY_YELLOW_MAX,
                "alert_threshold": config.ALERT_THRESHOLD_PCT,
            }
        }


state = TransitState()


# Firebase Realtime Database Cloud Sync
FIREBASE_RTDB_URL = "https://lalpari-live-default-rtdb.firebaseio.com/transit_state.json"

async def sync_to_firebase(snapshot: Dict[str, Any]):
    try:
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(
            None,
            lambda: requests.put(FIREBASE_RTDB_URL, json=snapshot, timeout=2.5)
        )
    except Exception:
        pass


# Broadcast helper
async def broadcast_state():
    snapshot = state.get_snapshot()
    payload = json.dumps({"type": "STATE_UPDATE", "data": snapshot})
    disconnected = set()
    for ws in list(state.live_connections):
        try:
            await ws.send_text(payload)
        except Exception:
            disconnected.add(ws)
    state.live_connections.difference_update(disconnected)

    # Automatically sync to Firebase Realtime Database cloud relay
    asyncio.create_task(sync_to_firebase(snapshot))


# Data Models
class DriverGPSUpdate(BaseModel):
    bus_id: str
    lat: float
    lng: float
    speed: float = 15.0
    ts: Optional[float] = None


class OccupancyUpdate(BaseModel):
    bus_id: str
    boarded: Optional[int] = None
    deboarded: Optional[int] = None
    occupancy_pct: Optional[float] = None


# REST Endpoints
@app.get("/api/state")
def get_state():
    """Current state snapshot for initial page load"""
    return state.get_snapshot()


@app.post("/api/occupancy")
async def update_occupancy(payload: OccupancyUpdate):
    """
    Receives {bus_id, boarded, deboarded, occupancy_pct} from vision service.
    Updates occupancy, triggers alerts if > 80%, broadcasts via WebSocket.
    """
    bus_id = payload.bus_id
    if bus_id not in state.buses:
        # Initialize if unknown bus
        state.buses[bus_id] = {
            "bus_id": bus_id,
            "label": f"Bus {bus_id}",
            "route_id": "ROUTE_1",
            "route_name": "College Route",
            "route_short_name": "College Route",
            "lat": state.stops[0]["lat"],
            "lng": state.stops[0]["lng"],
            "speed": 15.0,
            "speed_history": [15.0],
            "smoothed_speed": 15.0,
            "capacity": 50,
            "boarded": 0,
            "deboarded": 0,
            "occupancy_pct": 50.0,
            "crowd_level": "YELLOW",
            "etas": {},
            "next_stop": state.stops[0]["name"],
            "next_stop_id": state.stops[0]["id"],
            "status": "In Transit",
            "last_update": time.time(),
        }

    bus = state.buses[bus_id]
    capacity = bus.get("capacity", 50)

    if payload.occupancy_pct is not None:
        pct = float(payload.occupancy_pct)
    else:
        boarded = payload.boarded if payload.boarded is not None else bus.get("boarded", 0)
        deboarded = payload.deboarded if payload.deboarded is not None else bus.get("deboarded", 0)
        net = max(0, boarded - deboarded)
        pct = (net / capacity) * 100

    pct = round(max(0.0, min(100.0, pct)), 1)
    bus["occupancy_pct"] = pct
    if payload.boarded is not None:
        bus["boarded"] = payload.boarded
    if payload.deboarded is not None:
        bus["deboarded"] = payload.deboarded

    bus["crowd_level"] = state.get_crowd_level(pct)
    bus["last_update"] = time.time()

    state.check_alerts()
    await broadcast_state()

    return {
        "status": "ok",
        "bus_id": bus_id,
        "occupancy_pct": pct,
        "crowd_level": bus["crowd_level"],
        "active_alerts": len(state.alerts),
    }


# WebSockets
@app.websocket("/ws/live")
async def websocket_live_endpoint(websocket: WebSocket):
    """
    Subscribes commuter & depot dashboards to live updates.
    Sends immediate snapshot on connect.
    """
    await websocket.accept()
    state.live_connections.add(websocket)
    try:
        # Send immediate current snapshot
        await websocket.send_text(json.dumps({
            "type": "INITIAL_STATE",
            "data": state.get_snapshot()
        }))
        while True:
            # Keep connection alive, listen for ping/pong or client messages
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        state.live_connections.discard(websocket)
    except Exception:
        state.live_connections.discard(websocket)


@app.websocket("/ws/driver/{bus_id}")
async def websocket_driver_endpoint(websocket: WebSocket, bus_id: str):
    """
    Receives driver phone or simulator updates: {bus_id, lat, lng, speed, ts}.
    Requires ?token=DEMO_DRIVER_TOKEN query param (demo-level access control).
    Updates position, speed history, computes ETAs, broadcasts to /ws/live.
    """
    token = websocket.query_params.get("token")
    if token != config.DEMO_DRIVER_TOKEN:
        await websocket.close(code=1008, reason="Unauthorized: Invalid demo driver token")
        return

    await websocket.accept()
    try:
        while True:
            text = await websocket.receive_text()
            try:
                msg = json.loads(text)
            except Exception:
                continue

            lat = float(msg.get("lat", 0))
            lng = float(msg.get("lng", 0))
            speed = float(msg.get("speed", 15.0))

            if bus_id not in state.buses:
                state.buses[bus_id] = {
                    "bus_id": bus_id,
                    "label": f"Bus {bus_id}",
                    "route_id": "ROUTE_1",
                    "route_name": "College Route",
                    "route_short_name": "College Route",
                    "lat": lat,
                    "lng": lng,
                    "speed": speed,
                    "speed_history": [speed],
                    "smoothed_speed": max(speed, config.SPEED_FLOOR_KMH),
                    "capacity": 50,
                    "boarded": 27,
                    "deboarded": 0,
                    "occupancy_pct": 54.0,
                    "crowd_level": "YELLOW",
                    "etas": {},
                    "next_stop": state.stops[0]["name"],
                    "next_stop_id": state.stops[0]["id"],
                    "status": "In Transit",
                    "last_update": time.time(),
                }
            else:
                bus = state.buses[bus_id]
                bus["lat"] = lat
                bus["lng"] = lng
                bus["speed"] = round(speed, 1)
                
                # Append to speed history, keep last SPEED_WINDOW_SIZE
                history = bus.get("speed_history", [])
                history.append(speed)
                if len(history) > config.SPEED_WINDOW_SIZE:
                    history = history[-config.SPEED_WINDOW_SIZE:]
                bus["speed_history"] = history
                bus["last_update"] = time.time()
                bus["status"] = "In Transit" if speed > 1.0 else "At Stop"

            state.recalculate_etas(bus_id)
            state.check_alerts()
            await broadcast_state()

    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"Driver WS error ({bus_id}): {e}")
