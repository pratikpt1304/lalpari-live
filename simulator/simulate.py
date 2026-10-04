#!/usr/bin/env python3
"""
LalPari Live (लालपरी लाईव्ह) - Route Simulator
Replays bus MH-17-4521 along the Sangamner ST Stand -> Amrutvahini College route.
Sends real-time driver GPS telemetry to /ws/driver/{bus_id} every 3 seconds.
"""

import os
import argparse
import asyncio
import json
import math
import sys
import time
from typing import List, Dict, Tuple
import websockets
import requests

# Fallback stops in case backend package isn't directly on PYTHONPATH
DEFAULT_STOPS = [
    {"id": "STOP_1", "name": "Sangamner ST Stand", "lat": 19.5768, "lng": 74.2085},
    {"id": "STOP_2", "name": "Delhi Naka", "lat": 19.5795, "lng": 74.2120},
    {"id": "STOP_3", "name": "Akole Bypass Junction", "lat": 19.5872, "lng": 74.2045},
    {"id": "STOP_4", "name": "Ghulewadi Phata", "lat": 19.6015, "lng": 74.1920},
    {"id": "STOP_5", "name": "Amrutvahini Campus Gate", "lat": 19.6178, "lng": 74.1825},
    {"id": "STOP_6", "name": "Amrutvahini College Campus", "lat": 19.6205, "lng": 74.1795},
]


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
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


def generate_interpolated_path(stops: List[Dict], points_per_km: int = 15) -> List[Tuple[float, float, str]]:
    """Generates continuous GPS points with waypoints between route stops."""
    path: List[Tuple[float, float, str]] = []
    for i in range(len(stops) - 1):
        s1 = stops[i]
        s2 = stops[i + 1]
        dist = haversine_km(s1["lat"], s1["lng"], s2["lat"], s2["lng"])
        num_steps = max(5, int(dist * points_per_km))

        for step in range(num_steps):
            t = step / float(num_steps)
            lat = s1["lat"] + t * (s2["lat"] - s1["lat"])
            lng = s1["lng"] + t * (s2["lng"] - s1["lng"])
            leg_name = f"{s1['name']} -> {s2['name']}"
            path.append((lat, lng, leg_name))

    # Add terminal stop
    last = stops[-1]
    path.append((last["lat"], last["lng"], f"Arrived at {last['name']}"))
    return path


async def run_simulation(bus_id: str, host: str, speed_multiplier: float, loop: bool, interval: float, token: str = "demo-driver-token"):
    uri = f"ws://{host}/ws/driver/{bus_id}?token={token}"
    print(f"==================================================")
    print(f" LalPari Live - Route Simulator")
    print(f" Bus: {bus_id}")
    print(f" Server: {uri}")
    print(f" Speed Multiplier: {speed_multiplier}x")
    print(f" Update Interval: {interval}s")
    print(f" Loop: {loop}")
    print(f"==================================================")

    path = generate_interpolated_path(DEFAULT_STOPS, points_per_km=18)
    print(f"Generated {len(path)} waypoints across 6 stops.")

    cycle = 1
    while True:
        print(f"\n[Cycle #{cycle}] Starting trip from Sangamner ST Stand to Amrutvahini College Campus...", flush=True)
        try:
            async with websockets.connect(uri) as ws:
                prev_lat, prev_lng = path[0][0], path[0][1]
                prev_time = time.time()

                for idx, (lat, lng, leg_info) in enumerate(path):
                    now = time.time()
                    dt = now - prev_time
                    if dt > 0:
                        dist = haversine_km(prev_lat, prev_lng, lat, lng)
                        # speed in km/h simulated (scaled)
                        calc_speed = (dist / (interval / 3600.0)) * speed_multiplier
                        # clamp between 15 and 45 km/h for realistic urban speed
                        speed = max(12.0, min(42.0, calc_speed if calc_speed > 0 else 24.0))
                    else:
                        speed = 22.0

                    payload = {
                        "bus_id": bus_id,
                        "lat": round(lat, 6),
                        "lng": round(lng, 6),
                        "speed": round(speed, 1),
                        "ts": now,
                    }

                    try:
                        await ws.send(json.dumps(payload))
                    except Exception:
                        pass

                    # Direct Firebase Realtime Database Cloud Sync
                    try:
                        fb_url = f"https://lalpari-live-default-rtdb.firebaseio.com/transit_state/buses/{bus_id}.json"
                        fb_payload = {
                            "lat": round(lat, 6),
                            "lng": round(lng, 6),
                            "speed": round(speed, 1),
                            "trip_active": True,
                            "status": f"In Transit ({leg_info})",
                            "last_update": int(now * 1000),
                        }
                        requests.patch(fb_url, json=fb_payload, timeout=1.5)
                    except Exception:
                        pass

                    print(
                        f"[{idx+1:02d}/{len(path)}] Bus {bus_id} at ({lat:.4f}, {lng:.4f}) | "
                        f"Speed: {speed:.1f} km/h | {leg_info}",
                        flush=True
                    )

                    prev_lat, prev_lng = lat, lng
                    prev_time = now

                    # Sleep interval scaled by speed multiplier
                    sleep_time = interval / speed_multiplier
                    await asyncio.sleep(sleep_time)

                print(f"[Cycle #{cycle}] Reached terminal destination (Amrutvahini College Campus).", flush=True)
                if not loop:
                    print("Simulation finished (loop=False). Exiting.", flush=True)
                    break

                print("Waiting 5 seconds before returning/looping to ST Stand...", flush=True)
                await asyncio.sleep(5.0)
                cycle += 1

        except (websockets.exceptions.ConnectionClosed, ConnectionRefusedError, OSError) as e:
            print(f"Connection error to {uri}: {e}. Retrying in 3 seconds...")
            await asyncio.sleep(3.0)


def main():
    parser = argparse.ArgumentParser(description="LalPari Live Route Simulator")
    parser.add_argument("--bus-id", default="MH-17-4521", help="Bus registration ID")
    parser.add_argument("--host", default="localhost:8000", help="FastAPI host:port")
    parser.add_argument("--speed", type=float, default=2.0, help="Simulation speed multiplier (default: 2.0x)")
    parser.add_argument("--loop", action="store_true", default=True, help="Loop route continuously (default: True)")
    parser.add_argument("--no-loop", action="store_false", dest="loop", help="Do not loop")
    parser.add_argument("--interval", type=float, default=3.0, help="GPS update interval in seconds (default: 3.0)")
    parser.add_argument(
        "--token",
        default=os.getenv("DEMO_DRIVER_TOKEN", "demo-driver-token"),
        help="Demo driver authentication token (default: DEMO_DRIVER_TOKEN env or demo-driver-token)",
    )

    args = parser.parse_args()
    try:
        asyncio.run(
            run_simulation(
                bus_id=args.bus_id,
                host=args.host,
                speed_multiplier=args.speed,
                loop=args.loop,
                interval=args.interval,
                token=args.token,
            )
        )
    except KeyboardInterrupt:
        print("\nSimulator stopped by user.")


if __name__ == "__main__":
    main()
