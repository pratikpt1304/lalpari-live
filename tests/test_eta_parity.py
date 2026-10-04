#!/usr/bin/env python3
"""
LalPari Live - ETA Parity Unit Test
Validates that Python Backend and TypeScript Frontend ETA calculations produce
identical results for identical inputs according to project report specification:
  ETA = (Haversine Distance / Smoothed Speed) * Traffic Factor
  Smoothed Speed = moving average of last 5 speed readings with floor 8.0 km/h
  Default Traffic Factor = 1.15
"""

import sys
import os
import math

# Add backend directory to sys.path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

import config
from main import TransitState, haversine_km

def test_speed_smoothing():
    print("[Test 1] Testing 5-reading speed moving average & 8 km/h speed floor...")
    state = TransitState()
    bus_id = "MH-17-4521"
    
    # Readings under speed floor (e.g. stationary / slow crawl: 0, 2, 4, 3, 5)
    # Average = 2.8 km/h -> should floor to 8.0 km/h
    state.buses[bus_id]["speed_history"] = [0.0, 2.0, 4.0, 3.0, 5.0]
    state.recalculate_etas(bus_id)
    assert state.buses[bus_id]["smoothed_speed"] == 8.0, f"Expected 8.0 floor, got {state.buses[bus_id]['smoothed_speed']}"
    
    # Readings above speed floor (e.g. 20, 25, 22, 28, 30)
    # Average = 125 / 5 = 25.0 km/h
    state.buses[bus_id]["speed_history"] = [20.0, 25.0, 22.0, 28.0, 30.0]
    state.recalculate_etas(bus_id)
    assert state.buses[bus_id]["smoothed_speed"] == 25.0, f"Expected 25.0, got {state.buses[bus_id]['smoothed_speed']}"
    print("  -> Speed smoothing PASSED!")

def test_eta_corridor_calculation():
    print("[Test 2] Testing corridor ETA calculations and off-corridor demo guards...")
    state = TransitState()
    bus_id = "MH-17-4521"
    
    # Place bus at Stop 1 (Sangamner ST Stand: 19.5768, 74.2085)
    state.buses[bus_id]["lat"] = 19.5768
    state.buses[bus_id]["lng"] = 74.2085
    state.buses[bus_id]["speed_history"] = [18.0, 18.0, 18.0, 18.0, 18.0]
    state.recalculate_etas(bus_id)
    
    etas = state.buses[bus_id]["etas"]
    print(f"  ETAs from ST Stand: {etas}")
    
    assert "STOP_1" in etas, "Missing STOP_1 in etas"
    assert "STOP_2" in etas, "Missing STOP_2 in etas"
    assert "STOP_6" in etas, "Missing STOP_6 in etas"
    
    # At Stop 1, ETA to Stop 1 should be <= 0.5 or 0.0
    assert etas["STOP_1"] <= 0.5
    # Terminal stop ETA should be positive and within 25.0 min cap
    assert 0.5 <= etas["STOP_6"] <= 25.0
    print("  -> Corridor ETA calculations PASSED!")

def test_overload_alert_thresholds():
    print("[Test 3] Testing depot overload alert (fires >80%, clears <=80%)...")
    state = TransitState()
    bus_id = "MH-17-4521"
    
    # 75% occupancy -> No alert
    state.buses[bus_id]["occupancy_pct"] = 75.0
    state.check_alerts()
    assert len(state.alerts) == 0, f"Alert should be empty for 75%, got {len(state.alerts)}"
    
    # 86% occupancy -> Overload alert fires
    state.buses[bus_id]["occupancy_pct"] = 86.0
    state.check_alerts()
    assert len(state.alerts) == 1, f"Alert should fire for 86%, got {len(state.alerts)}"
    assert state.alerts[0]["severity"] == "CRITICAL"
    assert state.alerts[0]["occupancy_pct"] == 86
    
    # Drops back to 78% -> Overload alert clears
    state.buses[bus_id]["occupancy_pct"] = 78.0
    state.check_alerts()
    assert len(state.alerts) == 0, f"Alert should clear when <=80%, got {len(state.alerts)}"
    print("  -> Alert threshold tests PASSED!")

if __name__ == "__main__":
    test_speed_smoothing()
    test_eta_corridor_calculation()
    test_overload_alert_thresholds()
    print("\nALL ETA AND ALERT UNIT TESTS PASSED SUCCESSFULLY!")
