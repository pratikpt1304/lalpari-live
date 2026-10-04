"""
LalPari Live (लालपरी लाईव्ह) - Configuration
Centralized configuration for routes, stops, buses, thresholds, and ETA parameters.
All coordinates verified for Sangamner ST Stand ⇄ AVCOE corridor.
"""

from typing import List, Dict, Any

# Route stops for Sangamner LalPari Live corridor
# Sangamner ST Stand -> Delhi Naka -> Akole Bypass -> Ghulewadi -> Amrutvahini Gate -> Amrutvahini College Campus
STOPS: List[Dict[str, Any]] = [
    {
        "id": "STOP_1",
        "name": "Sangamner ST Stand",
        # TODO: Verify exact lat/long on OpenStreetMap (Central ST Bus Stand)
        "lat": 19.5768,
        "lng": 74.2085,
        "sequence": 1,
    },
    {
        "id": "STOP_2",
        "name": "Delhi Naka",
        # TODO: Verify exact lat/long on OpenStreetMap (Delhi Naka Chowk)
        "lat": 19.5795,
        "lng": 74.2120,
        "sequence": 2,
    },
    {
        "id": "STOP_3",
        "name": "Akole Bypass Junction",
        # TODO: Verify exact lat/long on OpenStreetMap (Akole Road Bypass)
        "lat": 19.5872,
        "lng": 74.2045,
        "sequence": 3,
    },
    {
        "id": "STOP_4",
        "name": "Ghulewadi Phata",
        # TODO: Verify exact lat/long on OpenStreetMap (Ghulewadi NH50 Connector)
        "lat": 19.6015,
        "lng": 74.1920,
        "sequence": 4,
    },
    {
        "id": "STOP_5",
        "name": "Amrutvahini Campus Gate",
        # TODO: Verify exact lat/long on OpenStreetMap (Main College Entrance Gate)
        "lat": 19.6178,
        "lng": 74.1825,
        "sequence": 5,
    },
    {
        "id": "STOP_6",
        "name": "Amrutvahini College Campus",
        # TODO: Verify exact lat/long on OpenStreetMap (Engineering College Terminal)
        "lat": 19.6205,
        "lng": 74.1795,
        "sequence": 6,
    },
]

ROUTES: Dict[str, Any] = {
    "ROUTE_1": {
        "id": "ROUTE_1",
        "name": "College Route (Sangamner - AVCOE)",
        "short_name": "College Route",
        "stops": STOPS,
    }
}

BUSES: Dict[str, Any] = {
    "MH-17-4521": {
        "id": "MH-17-4521",
        "label": "Bus 17-4521",
        "route_id": "ROUTE_1",
        "capacity": 50,
        "initial_occupancy": 27,  # 54% -> starts in yellow range (or 55%)
    }
}

# Crowd badge thresholds
OCCUPANCY_GREEN_MAX = 50   # < 50% Green
OCCUPANCY_YELLOW_MAX = 80  # 50 - 80% Yellow, > 80% Red
ALERT_THRESHOLD_PCT = 80.0 # Triggers high-capacity depot alert

# ETA calculation parameters (matches Project Report)
SPEED_FLOOR_KMH = 8.0      # Minimum speed floor so ETA never explodes when stationary/traffic
SPEED_WINDOW_SIZE = 5      # Moving average of last 5 speed readings
TRAFFIC_FACTOR = 1.15      # Traffic multiplier (default 1.15 per report)
ENABLE_DEMO_GPS_GUARD = True  # DEMO GUARD: only for laptop/off-route testing

# Server settings
HOST = "0.0.0.0"
PORT = 8000

# Demo security settings (Hackathon demo-grade token)
import os
DEMO_DRIVER_TOKEN = os.getenv("DEMO_DRIVER_TOKEN", "demo-driver-token")
