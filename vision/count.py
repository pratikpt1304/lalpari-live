#!/usr/bin/env python3
"""
LalPari Live - Vision Passenger Counter
Ultralytics YOLOv8n + ByteTrack passenger boarding/deboarding counter.
Monitors bus door video feed, detects passengers crossing virtual tripwire,
and updates backend transit state at /api/occupancy in real time.
"""

import argparse
import os
import sys
import time
from typing import Dict, Set, Tuple
import cv2
import numpy as np
import requests

DEFAULT_BUS_ID = "MH-17-4521"
DEFAULT_CAPACITY = 50


def post_occupancy_update(host: str, bus_id: str, boarded: int, deboarded: int, occupancy_pct: float):
    # Clamp occupancy to valid 0..100 range and ensure safe integer passenger counts
    occupancy_pct = max(0.0, min(100.0, float(occupancy_pct)))
    boarded = max(0, int(boarded))
    deboarded = max(0, int(deboarded))
    crowd = "RED" if occupancy_pct > 80.0 else ("YELLOW" if occupancy_pct >= 50.0 else "GREEN")
    
    # 1. Local backend update (if running)
    if host:
        url = f"http://{host}/api/occupancy"
        payload = {
            "bus_id": bus_id,
            "boarded": boarded,
            "deboarded": deboarded,
            "occupancy_pct": round(occupancy_pct, 1),
        }
        try:
            requests.post(url, json=payload, timeout=1.0)
        except Exception:
            pass

    # 2. Direct Firebase Cloud Sync (updates https://lalpari-live.web.app live immediately)
    try:
        fb_url = f"https://lalpari-live-default-rtdb.firebaseio.com/transit_state/buses/{bus_id}.json"
        fb_payload = {
            "boarded": boarded,
            "deboarded": deboarded,
            "occupancy_pct": round(occupancy_pct, 1),
            "crowd_level": crowd,
            "last_update": int(time.time() * 1000),
        }
        requests.patch(fb_url, json=fb_payload, timeout=2.0)
    except Exception:
        pass
    return None


def generate_sample_door_video(path: str, duration_sec: int = 15, fps: int = 24):
    """Generates a synthetic passenger doorway video if no door.mp4 exists."""
    print(f"[Vision Service] Generating synthetic door demo video at {path}...", flush=True)
    w, h = 640, 480
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    out = cv2.VideoWriter(path, fourcc, fps, (w, h))

    total_frames = duration_sec * fps
    passengers = [
        {"x": 220, "y": 40, "speed": 4, "size": 35, "color": (50, 180, 50)},
        {"x": 420, "y": -80, "speed": 3.5, "size": 38, "color": (200, 100, 50)},
        {"x": 300, "y": -200, "speed": 4.5, "size": 32, "color": (100, 120, 220)},
        {"x": 250, "y": -340, "speed": 3.8, "size": 36, "color": (180, 80, 180)},
        {"x": 380, "y": -480, "speed": 4.2, "size": 34, "color": (60, 200, 220)},
    ]

    for frame_idx in range(total_frames):
        img = np.full((h, w, 3), (35, 30, 30), dtype=np.uint8)
        # Draw bus door frame
        cv2.rectangle(img, (120, 0), (520, h), (55, 50, 50), -1)
        cv2.rectangle(img, (120, 0), (520, h), (180, 180, 180), 3)
        # Steps
        for y_step in [120, 240, 360]:
            cv2.line(img, (120, y_step), (520, y_step), (70, 65, 65), 2)

        # Move passengers
        for p in passengers:
            curr_y = int(p["y"] + frame_idx * p["speed"]) % (h + 100) - 50
            if 0 <= curr_y <= h:
                # Body
                cv2.circle(img, (p["x"], curr_y), p["size"], p["color"], -1)
                # Head
                cv2.circle(img, (p["x"], curr_y - 25), int(p["size"] * 0.5), (220, 220, 220), -1)

        out.write(img)
    out.release()
    print(f"[Vision Service] Sample video created successfully at {path}", flush=True)


def run_fake_mode(bus_id: str, host: str, duration_sec: float = 30.0, capacity: int = DEFAULT_CAPACITY):
    """
    Fake mode: skips YOLO model and smoothly ramps occupancy from 55% to 88%
    over ~30 seconds, providing guaranteed reliable demo execution.
    """
    print("=" * 60, flush=True)
    print(" LalPari Live - Vision Passenger Counter (DEMO / FAKE MODE)", flush=True)
    print(f" Bus ID: {bus_id} | Target Host: {host}", flush=True)
    print(" Ramping occupancy from 55% to 88% over ~30 seconds...", flush=True)
    print("=" * 60, flush=True)

    w, h = 640, 480
    start_pct = 55.0
    target_pct = 88.0
    start_occ = int(round(capacity * (start_pct / 100.0)))  # ~27 or 28
    target_occ = int(round(capacity * (target_pct / 100.0)))  # 44

    boarded = start_occ
    deboarded = 0

    start_time = time.time()
    last_post_time = 0.0

    # Notify backend of initial 55% baseline
    post_occupancy_update(host, bus_id, boarded, deboarded, start_pct)

    sim_passenger_y = 50
    sim_track_id = 101

    try:
        while True:
            elapsed = time.time() - start_time
            t = min(1.0, elapsed / duration_sec)
            current_pct = start_pct + t * (target_pct - start_pct)
            current_occ = int(round(start_occ + t * (target_occ - start_occ)))
            boarded = current_occ

            # Send update to backend ~once per 0.8s or when integer count changes
            now = time.time()
            if now - last_post_time >= 0.8:
                resp = post_occupancy_update(host, bus_id, boarded, deboarded, current_pct)
                alert_flag = " [CRITICAL ALERT TRIGGERED!]" if current_pct > 80.0 else ""
                print(
                    f"[Vision Telemetry] Occupancy: {current_pct:.1f}% ({boarded}/{capacity} passengers) | "
                    f"Boarded: +{boarded - start_occ} | Elapsed: {elapsed:.1f}s{alert_flag}",
                    flush=True
                )
                last_post_time = now

            # Render OpenCV UI Canvas
            frame = np.full((h, w, 3), (25, 20, 20), dtype=np.uint8)

            # Bus Door graphic
            cv2.rectangle(frame, (100, 40), (540, h - 20), (45, 40, 40), -1)
            cv2.rectangle(frame, (100, 40), (540, h - 20), (140, 140, 140), 2)
            cv2.putText(frame, "BUS DOOR ENTRY PORTAL", (210, 75), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (180, 180, 180), 2)

            # Virtual Tripwire Line (y = 260)
            tripwire_y = 260
            line_color = (0, 0, 255) if current_pct > 80.0 else (0, 220, 255)
            cv2.line(frame, (100, tripwire_y), (540, tripwire_y), line_color, 3)
            cv2.putText(
                frame,
                "--- VIRTUAL TRIPWIRE (COUNT LINE) ---",
                (140, tripwire_y - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                line_color,
                1,
            )

            # Animate walking passenger crossing the tripwire
            sim_passenger_y = (sim_passenger_y + 6)
            if sim_passenger_y > h - 40:
                sim_passenger_y = 90
                sim_track_id += 1

            # Draw simulated detected person bounding box
            px = 320
            py = sim_passenger_y
            cv2.rectangle(frame, (px - 35, py - 45), (px + 35, py + 45), (0, 255, 120), 2)
            cv2.circle(frame, (px, py - 20), 16, (0, 255, 120), -1)
            cv2.putText(
                frame,
                f"Person #{sim_track_id} (0.94)",
                (px - 45, py - 52),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                (0, 255, 120),
                1,
            )

            # Direction Arrow
            cv2.arrowedLine(frame, (px, py + 5), (px, py + 35), (0, 255, 120), 2, tipLength=0.3)

            # Top Info HUD Banner
            cv2.rectangle(frame, (0, 0), (w, 40), (15, 23, 42), -1)
            cv2.putText(
                frame,
                f"LalPari Live - Door Vision Counter (Bus {bus_id})",
                (12, 26),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2,
            )

            # Bottom Counters HUD
            cv2.rectangle(frame, (0, h - 75), (w, h), (15, 23, 42), -1)
            cv2.putText(
                frame,
                f"Boarded: {boarded}  Deboarded: {deboarded}  Capacity: {capacity}",
                (16, h - 45),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.5,
                (200, 200, 200),
                1,
            )

            # Occupancy badge color
            occ_badge_color = (0, 200, 80) if current_pct < 50 else (0, 180, 255) if current_pct <= 80 else (0, 0, 255)
            badge_text = f"OCCUPANCY: {current_pct:.1f}% ({'OVERLOADED' if current_pct > 80 else 'MEDIUM' if current_pct >= 50 else 'NOMINAL'})"
            cv2.putText(
                frame,
                badge_text,
                (16, h - 16),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                occ_badge_color,
                2,
            )

            # Top Right Demo Tag
            cv2.rectangle(frame, (w - 180, 8), (w - 10, 32), (0, 120, 255), -1)
            cv2.putText(frame, "SIMULATED FAKE MODE", (w - 172, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1)

            try:
                cv2.imshow("LalPari Live - Computer Vision Door Counter", frame)
                key = cv2.waitKey(40) & 0xFF
                if key == 27 or key == ord("q"):
                    print("Vision service exited by user.", flush=True)
                    break
            except Exception:
                time.sleep(0.04)

            if elapsed >= duration_sec + 5.0:
                # Keep holding at 88% with visual alert
                pass

    except KeyboardInterrupt:
        print("Vision service stopped by user.", flush=True)
    finally:
        cv2.destroyAllWindows()


def run_yolo_mode(
    bus_id: str,
    host: str,
    video_source: str,
    capacity: int = DEFAULT_CAPACITY,
    conf_threshold: float = 0.35,
):
    """
    Runs live YOLOv8n + ByteTrack passenger counting.
    Tracks persons crossing tripwire line to detect boarding and deboarding.
    """
    try:
        from ultralytics import YOLO
    except ImportError:
        print("ERROR: ultralytics package is not installed. Run 'pip install ultralytics'.", flush=True)
        sys.exit(1)

    print("=" * 60, flush=True)
    print(f" LalPari Live - Live YOLOv8 + ByteTrack Vision Counter", flush=True)
    print(f" Bus ID: {bus_id} | Source: {video_source}", flush=True)
    print("=" * 60, flush=True)

    print("[Vision Service] Loading YOLOv8n model...", flush=True)
    model_path = "yolov8n.pt"
    if not os.path.exists(model_path):
        candidates = [
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "yolov8n.pt"),
            os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "yolov8n.pt"),
        ]
        for c in candidates:
            if os.path.exists(c):
                model_path = c
                break
    model = YOLO(model_path)

    cap = cv2.VideoCapture(int(video_source) if video_source.isdigit() else video_source)
    if not cap.isOpened():
        print(f"ERROR: Cannot open video source '{video_source}'.", flush=True)
        return

    # Track historical center coordinates: track_id -> (last_y, counted_direction)
    track_history: Dict[int, float] = {}
    counted_ids: Set[int] = set()

    safe_capacity = max(1, capacity)
    boarded = min(safe_capacity, 27)  # start at 54% default baseline
    deboarded = 0
    tripwire_ratio = 0.55  # horizontal tripwire line at 55% of frame height

    last_post_time = 0.0
    prev_occ_pct = round((boarded / safe_capacity) * 100.0, 1)

    # Initial update
    post_occupancy_update(host, bus_id, boarded, deboarded, prev_occ_pct)

    while True:
        ret, frame = cap.read()
        if not ret:
            # Loop video seamlessly
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            ret, frame = cap.read()
            if not ret:
                break

        h, w = frame.shape[:2]
        tripwire_y = int(h * tripwire_ratio)

        # Run YOLO with ByteTrack (person class is class 0 in COCO)
        results = model.track(
            frame,
            persist=True,
            classes=[0],  # Person class only
            conf=conf_threshold,
            tracker="bytetrack.yaml",
            verbose=False,
        )

        counts_changed = False

        if results and results[0].boxes and results[0].boxes.id is not None:
            boxes = results[0].boxes.xyxy.cpu().numpy()
            track_ids = results[0].boxes.id.int().cpu().tolist()
            confs = results[0].boxes.conf.cpu().numpy()

            for box, track_id, conf in zip(boxes, track_ids, confs):
                x1, y1, x2, y2 = box
                cx = int((x1 + x2) / 2)
                cy = int((y1 + y2) / 2)

                # Draw person bounding box
                cv2.rectangle(frame, (int(x1), int(y1)), (int(x2), int(y2)), (0, 255, 120), 2)
                cv2.circle(frame, (cx, cy), 4, (0, 255, 255), -1)
                cv2.putText(
                    frame,
                    f"ID:{track_id} ({conf:.2f})",
                    (int(x1), int(y1) - 6),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.45,
                    (0, 255, 120),
                    1,
                )

                # Check tripwire crossing
                if track_id in track_history:
                    prev_y = track_history[track_id]
                    if track_id not in counted_ids:
                        # Moving Downwards -> Boarding into bus
                        if prev_y < tripwire_y and cy >= tripwire_y:
                            boarded += 1
                            counted_ids.add(track_id)
                            counts_changed = True
                            print(f"[Tripwire Event] Person #{track_id} BOARDED. Total Boarded: {boarded}", flush=True)

                        # Moving Upwards -> Deboarding out of bus
                        elif prev_y > tripwire_y and cy <= tripwire_y:
                            deboarded += 1
                            counted_ids.add(track_id)
                            counts_changed = True
                            print(f"[Tripwire Event] Person #{track_id} DEBOARDED. Total Deboarded: {deboarded}", flush=True)

                track_history[track_id] = cy

        # Calculate live occupancy percentage safely
        net_passengers = max(0, min(safe_capacity, boarded - deboarded))
        occ_pct = max(0.0, min(100.0, round((net_passengers / safe_capacity) * 100.0, 1)))

        # POST update if counts changed or periodically every 3 seconds
        now = time.time()
        if counts_changed or (now - last_post_time >= 3.0 and occ_pct != prev_occ_pct):
            post_occupancy_update(host, bus_id, boarded, deboarded, occ_pct)
            prev_occ_pct = occ_pct
            last_post_time = now

        # Draw Tripwire Line
        line_color = (0, 0, 255) if occ_pct > 80.0 else (0, 220, 255)
        cv2.line(frame, (0, tripwire_y), (w, tripwire_y), line_color, 2)
        cv2.putText(
            frame,
            "TRIPWIRE COUNT LINE",
            (10, tripwire_y - 8),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.45,
            line_color,
            1,
        )

        # HUD Overlay: Top Banner
        cv2.rectangle(frame, (0, 0), (w, 36), (15, 23, 42), -1)
        cv2.putText(
            frame,
            f"LalPari Live - Door Vision Counter | Bus {bus_id}",
            (10, 24),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (255, 255, 255),
            2,
        )

        # HUD Overlay: Bottom Status
        cv2.rectangle(frame, (0, h - 55), (w, h), (15, 23, 42), -1)
        occ_color = (0, 220, 80) if occ_pct < 50 else (0, 180, 255) if occ_pct <= 80 else (0, 0, 255)
        status_text = f"Occupancy: {occ_pct:.1f}% ({net_passengers}/{capacity}) | Boarded: +{boarded} | Deboarded: -{deboarded}"
        cv2.putText(frame, status_text, (10, h - 22), cv2.FONT_HERSHEY_SIMPLEX, 0.52, occ_color, 2)

        try:
            cv2.imshow("LalPari Live - Computer Vision Door Counter", frame)
            key = cv2.waitKey(20) & 0xFF
            if key == 27 or key == ord("q"):
                break
        except Exception:
            time.sleep(0.02)

    cap.release()
    cv2.destroyAllWindows()


def main():
    parser = argparse.ArgumentParser(description="LalPari Live Vision Service")
    parser.add_argument("--bus-id", default=DEFAULT_BUS_ID, help="Target Bus Registration ID")
    parser.add_argument("--host", default="localhost:8000", help="FastAPI backend host:port")
    parser.add_argument("--video", default="vision/door.mp4", help="Video file path or camera index")
    parser.add_argument("--webcam", action="store_true", help="Use webcam (camera index 0)")
    parser.add_argument(
        "--fake",
        action="store_true",
        help="Simulate passenger boarding and ramp occupancy 55%% -> 88%% over 30s",
    )
    parser.add_argument("--duration", type=float, default=30.0, help="Duration for fake ramp in seconds")
    parser.add_argument("--capacity", type=int, default=DEFAULT_CAPACITY, help="Bus passenger capacity")

    args = parser.parse_args()

    if args.fake:
        run_fake_mode(bus_id=args.bus_id, host=args.host, duration_sec=args.duration, capacity=args.capacity)
    else:
        video_src = "0" if args.webcam else args.video
        if not args.webcam and not os.path.exists(video_src):
            alt_paths = [
                os.path.basename(video_src),
                os.path.join("vision", os.path.basename(video_src)),
                os.path.join(os.path.dirname(os.path.abspath(__file__)), os.path.basename(video_src)),
            ]
            for alt in alt_paths:
                if os.path.exists(alt):
                    video_src = alt
                    break

        if not args.webcam and not os.path.exists(video_src):
            print(f"[Vision Service] Notice: '{video_src}' not found.", flush=True)
            # Generate sample door video so real YOLO test works immediately
            generate_sample_door_video(video_src)

        run_yolo_mode(
            bus_id=args.bus_id,
            host=args.host,
            video_source=video_src,
            capacity=args.capacity,
        )


if __name__ == "__main__":
    main()
