import { app, ensureAnonymousAuth } from "./firebase";
import { getDatabase, ref, onValue, set, update, get } from "firebase/database";
import {
  BusState,
  Stop,
  TransitAlert,
  TransitSnapshot,
  DEFAULT_STOPS,
  DEFAULT_BUSES,
  SPEED_FLOOR_KMH,
  TRAFFIC_FACTOR,
  SPEED_WINDOW_SIZE,
  ENABLE_DEMO_GPS_GUARD,
  DEMO_DEFAULT_OCCUPANCY,
} from "../config";

export { app };
export const rtdb = typeof window !== "undefined" ? getDatabase(app) : null;

// Helper: Haversine distance in km
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0;
  const dlat = ((lat2 - lat1) * Math.PI) / 180;
  const dlon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dlon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Helper: Recalculate ETAs for a bus matching the project report:
 * ETA = Haversine distance / smoothed speed x traffic factor
 * Smoothed speed = moving average of the last 5 GPS speed readings with speed floor.
 */
export function recalculateBusEtas(
  lat: number,
  lng: number,
  speedKmh: number,
  stops: Stop[],
  speedHistory: number[] = []
): { etas: Record<string, number>; nextStop: string; nextStopId: string; smoothedSpeed: number } {
  if (!stops || stops.length === 0) {
    return { etas: {}, nextStop: "Terminal", nextStopId: "", smoothedSpeed: SPEED_FLOOR_KMH };
  }

  // 5-reading moving average of GPS speed with speed floor from config (8 km/h)
  const history = speedHistory.length > 0 ? speedHistory : [speedKmh];
  const windowSlice = history.slice(-SPEED_WINDOW_SIZE);
  const rawAvg = windowSlice.reduce((a, b) => a + b, 0) / windowSlice.length;
  const smoothedSpeed = Math.max(rawAvg, SPEED_FLOOR_KMH);

  // Find closest stop to GPS location
  let closestStopIdx = 0;
  let minDistance = Infinity;

  stops.forEach((stop, idx) => {
    const dist = haversineKm(lat, lng, stop.lat, stop.lng);
    if (dist < minDistance) {
      minDistance = dist;
      closestStopIdx = idx;
    }
  });

  // If very close to stop (< 80m), bus has arrived; target next upcoming stop
  let nextIdx = closestStopIdx;
  if (minDistance < 0.08 && closestStopIdx < stops.length - 1) {
    nextIdx = closestStopIdx + 1;
  }

  const nextStop = stops[nextIdx].name;
  const nextStopId = stops[nextIdx].id;

  const etas: Record<string, number> = {};

  // For stops already passed along corridor, set ETA to 0.0
  for (let i = 0; i < nextIdx; i++) {
    etas[stops[i].id] = 0.0;
  }

  // Calculate ETA to next stop and subsequent stops along corridor
  const rawDistToNext = haversineKm(lat, lng, stops[nextIdx].lat, stops[nextIdx].lng);

  // DEMO GUARD: only for laptop/off-route testing (prevents 1000+ min ETA when tested away from corridor)
  let cumulativeDist = (ENABLE_DEMO_GPS_GUARD && rawDistToNext > 2.0)
    ? 0.8
    : Math.max(0.05, rawDistToNext);

  const nextEtaHours = (cumulativeDist / smoothedSpeed) * TRAFFIC_FACTOR;
  let nextEtaMins = Math.round(nextEtaHours * 60 * 10) / 10;
  // DEMO GUARD: only for laptop/off-route testing (clamp to reasonable corridor max during demo)
  if (ENABLE_DEMO_GPS_GUARD) {
    nextEtaMins = Math.min(25.0, Math.max(0.5, nextEtaMins));
  }
  etas[stops[nextIdx].id] = nextEtaMins;

  let prevIdx = nextIdx;
  for (let i = nextIdx + 1; i < stops.length; i++) {
    const segDist = haversineKm(
      stops[prevIdx].lat,
      stops[prevIdx].lng,
      stops[i].lat,
      stops[i].lng
    );
    cumulativeDist += segDist;
    const etaHours = (cumulativeDist / smoothedSpeed) * TRAFFIC_FACTOR;
    let segEtaMins = Math.round(etaHours * 60 * 10) / 10;
    // DEMO GUARD: only for laptop/off-route testing
    if (ENABLE_DEMO_GPS_GUARD) {
      segEtaMins = Math.min(25.0, Math.max(0.5, segEtaMins));
    }
    etas[stops[i].id] = segEtaMins;
    prevIdx = i;
  }

  return { etas, nextStop, nextStopId, smoothedSpeed: Math.round(smoothedSpeed * 10) / 10 };
}

/**
 * Subscribe to the live transit state from Firebase Realtime Database.
 * Runs in real-time across Commuter (/live), Driver (/driver), and Depot (/depot).
 */
export function subscribeTransitState(
  onUpdate: (snapshot: TransitSnapshot) => void,
  onError?: (err: Error) => void
): () => void {
  if (!rtdb) {
    return () => {};
  }

  const stateRef = ref(rtdb, "transit_state");
  const unsubscribe = onValue(
    stateRef,
    (snapshot) => {
      const val = snapshot.val();
      if (val) {
        let busesMap: Record<string, BusState> = {};
        if (val.buses) {
          if (Array.isArray(val.buses)) {
            val.buses.forEach((b: any) => {
              if (b && b.bus_id) busesMap[b.bus_id] = b;
            });
          } else {
            busesMap = val.buses;
          }
        } else {
          busesMap = DEFAULT_BUSES;
        }

        let alertsList: TransitAlert[] = [];
        if (val.alerts) {
          alertsList = Array.isArray(val.alerts) ? val.alerts : Object.values(val.alerts);
        }

        const snapshotData: TransitSnapshot = {
          buses: busesMap,
          routes: val.routes || {},
          stops: val.stops || DEFAULT_STOPS,
          alerts: alertsList,
          timestamp: val.timestamp || Date.now(),
        };

        onUpdate(snapshotData);
      } else {
        onUpdate({
          buses: DEFAULT_BUSES,
          routes: {},
          stops: DEFAULT_STOPS,
          alerts: [],
          timestamp: Date.now(),
        });
      }
    },
    (error) => {
      console.warn("[Firebase RTDB] Subscribe warning (offline/read-only mode):", error.message);
      if (onError) onError(error);
    }
  );

  return unsubscribe;
}

/**
 * Automatically synchronizes depot overload alert:
 * - Fires ONLY when occupancy > 80%
 * - Only once per crossing (no repeats)
 * - Automatically CLEARS when occupancy drops back to <= 80%
 */
export async function syncDepotOverloadAlert(
  busId: string,
  occupancyPct: number,
  routeName: string = "Sangamner ST ➔ AVCOE"
): Promise<void> {
  if (!rtdb) return;

  const alertsRef = ref(rtdb, "transit_state/alerts");
  try {
    const snap = await get(alertsRef);
    const existing: TransitAlert[] = snap.val()
      ? Array.isArray(snap.val())
        ? snap.val()
        : Object.values(snap.val())
      : [];

    const existingOverloadIndex = existing.findIndex(
      (a) => a.bus_id === busId && a.id === `alert-overload-${busId}`
    );

    if (occupancyPct > 80.0) {
      if (existingOverloadIndex === -1) {
        // Fire once on crossing
        const newAlert: TransitAlert = {
          id: `alert-overload-${busId}`,
          bus_id: busId,
          route_name: routeName,
          occupancy_pct: Math.round(occupancyPct),
          message: `${routeName} Overloaded at ${Math.round(occupancyPct)}% - Dispatch Extra Feeder Bus`,
          severity: "CRITICAL",
          timestamp: Date.now() / 1000,
        };
        const updated = [newAlert, ...existing.slice(0, 9)];
        await ensureAnonymousAuth();
        await set(alertsRef, updated);
      }
    } else {
      // Clear if occupancy dropped back to 80% or below
      if (existingOverloadIndex !== -1) {
        const filtered = existing.filter(
          (a) => !(a.bus_id === busId && a.id === `alert-overload-${busId}`)
        );
        await ensureAnonymousAuth();
        await set(alertsRef, filtered);
      }
    }
  } catch (err) {
    console.warn("[Firebase RTDB] syncDepotOverloadAlert warning:", err);
  }
}

/**
 * Update Driver GPS Coordinates & Speed to Firebase Realtime Database.
 * Employs 5-reading moving average of speed and triggers depot overload alert.
 */
export async function updateDriverLocation(
  busId: string,
  lat: number,
  lng: number,
  speed: number,
  stops: Stop[] = DEFAULT_STOPS
): Promise<void> {
  if (!rtdb) return;

  try {
    await ensureAnonymousAuth();
  } catch (err) {
    console.warn("[Firebase RTDB] Anonymous auth unavailable:", err);
  }

  const busRef = ref(rtdb, `transit_state/buses/${busId}`);

  let currentData: any = {};
  try {
    const currentSnap = await get(busRef);
    currentData = currentSnap.val() || {};
  } catch (err) {
    // Read fallback
  }

  const capacity = currentData.capacity || 50;
  const occupancyPct = currentData.occupancy_pct ?? DEMO_DEFAULT_OCCUPANCY;
  const crowdLevel = occupancyPct < 50 ? "GREEN" : occupancyPct <= 80 ? "YELLOW" : "RED";

  // 5-reading moving average of GPS speed
  const rawHistory: number[] = Array.isArray(currentData.speed_history)
    ? currentData.speed_history
    : [currentData.speed || speed];
  const newHistory = [...rawHistory, speed].slice(-SPEED_WINDOW_SIZE);

  const { etas, nextStop, nextStopId, smoothedSpeed } = recalculateBusEtas(
    lat,
    lng,
    speed,
    stops,
    newHistory
  );

  const updatedBus: Partial<BusState> = {
    ...currentData,
    bus_id: busId,
    label: currentData.label || `Bus ${busId}`,
    route_id: currentData.route_id || "ROUTE_1",
    route_name: currentData.route_name || "Sangamner ST Stand -> Amrutvahini College",
    route_short_name: currentData.route_short_name || "Sangamner ST ➔ AVCOE",
    lat,
    lng,
    speed: Math.round(speed * 10) / 10,
    speed_history: newHistory,
    smoothed_speed: smoothedSpeed,
    capacity,
    occupancy_pct: occupancyPct,
    crowd_level: crowdLevel,
    etas,
    next_stop: nextStop,
    next_stop_id: nextStopId,
    trip_active: currentData.trip_active ?? true,
    status: currentData.status || (speed > 1.0 ? "In Transit" : "At Stop"),
    last_update: Date.now(),
  };

  try {
    await set(busRef, updatedBus);
  } catch (err) {
    console.warn("[Firebase RTDB] updateDriverLocation write error (read-only mode active):", err);
  }

  // Sync overload alert for Depot (fires once when > 80%, clears when <= 80%)
  await syncDepotOverloadAlert(busId, occupancyPct, updatedBus.route_short_name || "Route 1");
}

/**
 * Update bus occupancy in Firebase Realtime Database.
 * Allows driver/conductor to adjust occupancy manually or simulate passenger flow,
 * updating crowd levels and triggering depot overload alerts in real-time.
 */
export async function updateDriverOccupancy(
  busId: string,
  occupancyPct: number,
  boarded?: number,
  deboarded?: number
): Promise<void> {
  if (!rtdb) return;

  try {
    await ensureAnonymousAuth();
  } catch (err) {}

  const busRef = ref(rtdb, `transit_state/buses/${busId}`);
  let current: any = {};
  try {
    const snap = await get(busRef);
    current = snap.val() || {};
  } catch (err) {}

  const clampedPct = Math.max(0, Math.min(100, Math.round(occupancyPct)));
  const crowdLevel = clampedPct < 50 ? "GREEN" : clampedPct <= 80 ? "YELLOW" : "RED";

  const updated: Partial<BusState> = {
    ...current,
    bus_id: busId,
    occupancy_pct: clampedPct,
    crowd_level: crowdLevel,
    boarded: boarded !== undefined ? boarded : Math.round((clampedPct / 100) * (current.capacity || 50)),
    deboarded: deboarded !== undefined ? deboarded : current.deboarded || 0,
    last_update: Date.now(),
  };

  try {
    await set(busRef, updated);
  } catch (err) {
    console.warn("[Firebase RTDB] updateDriverOccupancy write error:", err);
  }

  await syncDepotOverloadAlert(busId, clampedPct, updated.route_short_name || "Sangamner ST ➔ AVCOE");
}

/**
 * Set Driver Trip Active/Inactive State immediately in Firebase Realtime Database.
 */
export async function setDriverTripState(
  busId: string,
  tripActive: boolean,
  statusText?: string,
  lat?: number,
  lng?: number,
  stops: Stop[] = DEFAULT_STOPS
): Promise<void> {
  if (!rtdb) return;

  try {
    await ensureAnonymousAuth();
  } catch (err) {
    console.warn("[Firebase RTDB] Anonymous auth unavailable:", err);
  }

  const busRef = ref(rtdb, `transit_state/buses/${busId}`);
  let current: any = {};
  try {
    const snap = await get(busRef);
    current = snap.val() || {};
  } catch (err) {}

  const currentLat = lat ?? current.lat ?? stops[0].lat;
  const currentLng = lng ?? current.lng ?? stops[0].lng;
  const currentSpeed = tripActive ? 22.0 : 0;
  const { etas, nextStop, nextStopId } = recalculateBusEtas(currentLat, currentLng, currentSpeed, stops);

  const updated: Partial<BusState> = {
    ...current,
    bus_id: busId,
    trip_active: tripActive,
    status: statusText || (tripActive ? "फेरी सुरू आहे (Trip Active)" : "स्थानकावर थांबलेली (At Stand)"),
    lat: currentLat,
    lng: currentLng,
    speed: tripActive ? (current.speed || 0) : 0,
    etas,
    next_stop: nextStop,
    next_stop_id: nextStopId,
    last_update: Date.now(),
  };

  try {
    await set(busRef, updated);
  } catch (err) {
    console.warn("[Firebase RTDB] setDriverTripState write error (read-only mode):", err);
  }
}

/**
 * Advance bus to a specific stop immediately.
 */
export async function advanceBusToStop(
  busId: string,
  stopId: string,
  stops: Stop[] = DEFAULT_STOPS
): Promise<void> {
  if (!rtdb) return;

  const targetStop = stops.find((s) => s.id === stopId);
  if (!targetStop) return;

  try {
    await ensureAnonymousAuth();
  } catch (err) {}

  const busRef = ref(rtdb, `transit_state/buses/${busId}`);
  let current: any = {};
  try {
    const snap = await get(busRef);
    current = snap.val() || {};
  } catch (err) {}

  const { etas, nextStop, nextStopId } = recalculateBusEtas(targetStop.lat, targetStop.lng, 25.0, stops);

  const updated: Partial<BusState> = {
    ...current,
    bus_id: busId,
    trip_active: true,
    lat: targetStop.lat,
    lng: targetStop.lng,
    status: `थांब्यावर: ${targetStop.name}`,
    etas,
    next_stop: nextStop,
    next_stop_id: nextStopId,
    last_update: Date.now(),
  };

  try {
    await set(busRef, updated);
  } catch (err) {
    console.warn("[Firebase RTDB] advanceBusToStop write error (read-only mode):", err);
  }
}

/**
 * Check if the vehicle has entered the geofence of any corridor stop (threshold: 120m).
 */
export function checkGeofence(
  lat: number,
  lng: number,
  stops: Stop[] = DEFAULT_STOPS,
  radiusKm: number = 0.12 // 120 meters
): { insideGeofence: boolean; stop: Stop | null; distanceMeters: number } {
  for (const stop of stops) {
    const distKm = haversineKm(lat, lng, stop.lat, stop.lng);
    if (distKm <= radiusKm) {
      return {
        insideGeofence: true,
        stop,
        distanceMeters: Math.round(distKm * 1000),
      };
    }
  }
  return { insideGeofence: false, stop: null, distanceMeters: Infinity };
}

/**
 * Report incident alert or dispatch from driver or depot.
 * Uses real current occupancy of the bus instead of a hardcoded value.
 */
export async function broadcastIncidentAlert(
  busId: string,
  message: string,
  severity: "INFO" | "WARNING" | "CRITICAL" = "WARNING",
  occupancyPct?: number
): Promise<void> {
  if (!rtdb) return;

  try {
    await ensureAnonymousAuth();

    let occ = occupancyPct;
    if (occ === undefined) {
      // Fetch real current occupancy of that bus
      try {
        const snap = await get(ref(rtdb, `transit_state/buses/${busId}/occupancy_pct`));
        occ = typeof snap.val() === "number" ? snap.val() : DEMO_DEFAULT_OCCUPANCY;
      } catch (err) {
        occ = DEMO_DEFAULT_OCCUPANCY;
      }
    }

    const alertsRef = ref(rtdb, "transit_state/alerts");
    const snap = await get(alertsRef);
    const currentAlerts: any[] = snap.val()
      ? Array.isArray(snap.val())
        ? snap.val()
        : Object.values(snap.val())
      : [];

    const finalOcc: number = typeof occ === "number" ? occ : DEMO_DEFAULT_OCCUPANCY;

    const newAlert: TransitAlert = {
      id: `alert-${busId}-${Date.now()}`,
      bus_id: busId,
      route_name: "Sangamner ST ➔ AVCOE",
      occupancy_pct: Math.round(finalOcc),
      message,
      severity,
      timestamp: Date.now() / 1000,
    };

    const updated = [newAlert, ...currentAlerts.slice(0, 9)];
    await set(alertsRef, updated);
  } catch (err) {
    console.warn("[Firebase RTDB] broadcastIncidentAlert write error:", err);
  }
}

/**
 * Emergency Breakdown / SOS Alert System.
 */
export async function broadcastEmergencySos(
  busId: string,
  alertType: "BREAKDOWN" | "MEDICAL" | "TRAFFIC" | "ACCIDENT",
  details: string,
  lat: number,
  lng: number
): Promise<void> {
  if (!rtdb) return;

  const titleMap = {
    BREAKDOWN: "🚨 VEHICLE BREAKDOWN (गाडी बंद / पंक्चर)",
    MEDICAL: "🚑 MEDICAL EMERGENCY (वैद्यकीय मदत आवश्यक)",
    TRAFFIC: "🛑 HIGHWAY BLOCKED (रस्ता बंद / अपघात)",
    ACCIDENT: "⚠️ ACCIDENT / COLLISION (अपघात नोंद)",
  };

  const fullMessage = `${titleMap[alertType] || "EMERGENCY"} - Bus ${busId}: ${details} [GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}]`;

  try {
    await ensureAnonymousAuth();
    await broadcastIncidentAlert(busId, fullMessage, "CRITICAL");
    const busStatusRef = ref(rtdb, `transit_state/buses/${busId}/status`);
    await set(busStatusRef, `EMERGENCY: ${alertType}`);
  } catch (err) {
    console.warn("[Firebase RTDB] broadcastEmergencySos write error:", err);
  }
}
