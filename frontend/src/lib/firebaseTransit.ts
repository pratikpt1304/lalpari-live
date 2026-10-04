import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase, ref, onValue, set, update, get } from "firebase/database";
import { BusState, Stop, TransitAlert, TransitSnapshot, DEFAULT_STOPS, DEFAULT_BUSES } from "../config";

const firebaseConfig = {
  apiKey: "AIzaSyBXN1ErJQMoBUEDnm29G4i-XHqIGPNZHkQ",
  authDomain: "lalpari-live.firebaseapp.com",
  databaseURL: "https://lalpari-live-default-rtdb.firebaseio.com",
  projectId: "lalpari-live",
  storageBucket: "lalpari-live.firebasestorage.app",
  messagingSenderId: "589822355552",
  appId: "1:589822355552:web:6c9564dc269dd4a8d47b05",
  measurementId: "G-WDB55VF717",
};

// Initialize Firebase singleton
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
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

// Helper: Recalculate ETAs for a bus given its position and speed
export function recalculateBusEtas(
  lat: number,
  lng: number,
  speedKmh: number,
  stops: Stop[]
): { etas: Record<string, number>; nextStop: string; nextStopId: string } {
  if (!stops || stops.length === 0) {
    return { etas: {}, nextStop: "Terminal", nextStopId: "" };
  }

  const smoothedSpeed = Math.max(speedKmh, 12.0); // 12 km/h realistic city transit baseline
  const trafficFactor = 1.15;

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

  // If very close to stop (< 80m), bus has arrived; target the next stop along the route
  let nextIdx = closestStopIdx;
  if (minDistance < 0.08 && closestStopIdx < stops.length - 1) {
    nextIdx = closestStopIdx + 1;
  }

  const nextStop = stops[nextIdx].name;
  const nextStopId = stops[nextIdx].id;

  const etas: Record<string, number> = {};

  // For stops already passed, set ETA to 0.0
  for (let i = 0; i < nextIdx; i++) {
    etas[stops[i].id] = 0.0;
  }

  // Calculate ETA to next stop and subsequent stops
  // SANITIZATION: If device GPS is remote/off-corridor (> 2.0 km away from stop, e.g. laptop dev testing),
  // clamp the initial leg distance to 0.8 km (approx. 2-3 mins at feeder speed) so ETAs never explode to 1000+ mins.
  const rawDistToNext = haversineKm(lat, lng, stops[nextIdx].lat, stops[nextIdx].lng);
  let cumulativeDist = rawDistToNext > 2.0 ? 0.8 : Math.max(0.05, rawDistToNext);

  const nextEtaHours = (cumulativeDist / smoothedSpeed) * trafficFactor;
  etas[stops[nextIdx].id] = Math.min(25.0, Math.max(0.5, Math.round(nextEtaHours * 60 * 10) / 10));

  let prevIdx = nextIdx;
  for (let i = nextIdx + 1; i < stops.length; i++) {
    const segDist = haversineKm(
      stops[prevIdx].lat,
      stops[prevIdx].lng,
      stops[i].lat,
      stops[i].lng
    );
    cumulativeDist += segDist;
    const etaHours = (cumulativeDist / smoothedSpeed) * trafficFactor;
    etas[stops[i].id] = Math.min(25.0, Math.max(0.5, Math.round(etaHours * 60 * 10) / 10));
    prevIdx = i;
  }

  return { etas, nextStop, nextStopId };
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
    // If running in SSR or RTDB unavailable, return noop
    return () => {};
  }

  const stateRef = ref(rtdb, "transit_state");
  const unsubscribe = onValue(
    stateRef,
    (snapshot) => {
      const val = snapshot.val();
      if (val) {
        onUpdate({
          buses: val.buses || {},
          routes: val.routes || {},
          stops: val.stops || DEFAULT_STOPS,
          alerts: val.alerts ? (Array.isArray(val.alerts) ? val.alerts : Object.values(val.alerts)) : [],
          timestamp: val.timestamp || Date.now(),
        });
      } else {
        // Fallback default snapshot if database is empty
        onUpdate({
          buses: DEFAULT_BUSES,
          routes: {},
          stops: DEFAULT_STOPS,
          alerts: [],
          timestamp: Date.now(),
        });
      }
    },
    (err) => {
      console.warn("RTDB subscription error:", err);
      if (onError) onError(err);
    }
  );

  return unsubscribe;
}

/**
 * Update Driver Telemetry (GPS, Speed) in Firebase Realtime Database.
 * All subscribed commuters and depot controllers will see the bus move instantly!
 */
export async function updateDriverLocation(
  busId: string,
  lat: number,
  lng: number,
  speed: number,
  stops: Stop[] = DEFAULT_STOPS
): Promise<void> {
  if (!rtdb) return;

  const { etas, nextStop, nextStopId } = recalculateBusEtas(lat, lng, speed, stops);
  const busRef = ref(rtdb, `transit_state/buses/${busId}`);

  // Fetch current bus info to preserve crowd and capacity data
  const currentSnap = await get(busRef);
  const currentData = currentSnap.val() || {};

  const capacity = currentData.capacity || 50;
  const occupancyPct = currentData.occupancy_pct ?? 54.0;
  const crowdLevel = occupancyPct < 50 ? "GREEN" : occupancyPct <= 80 ? "YELLOW" : "RED";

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
    smoothed_speed: Math.max(8.0, Math.round(speed * 10) / 10),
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

  await set(busRef, updatedBus);
}

/**
 * Set Driver Trip Active/Inactive State immediately in Firebase Realtime Database.
 * When Driver taps START TRIP or STOP TRIP, all portals sync instantly.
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

  const busRef = ref(rtdb, `transit_state/buses/${busId}`);
  const snap = await get(busRef);
  const current = snap.val() || {};

  const currentLat = lat ?? current.lat ?? stops[0].lat;
  const currentLng = lng ?? current.lng ?? stops[0].lng;
  const { etas, nextStop, nextStopId } = recalculateBusEtas(currentLat, currentLng, tripActive ? 22.0 : 0, stops);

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

  await set(busRef, updated);
}

/**
 * Advance bus to a specific stop immediately.
 * Allows driver to tap any stop to announce arrival or sync during demo.
 */
export async function advanceBusToStop(
  busId: string,
  stopId: string,
  stops: Stop[] = DEFAULT_STOPS
): Promise<void> {
  if (!rtdb) return;

  const targetStop = stops.find((s) => s.id === stopId);
  if (!targetStop) return;

  const busRef = ref(rtdb, `transit_state/buses/${busId}`);
  const snap = await get(busRef);
  const current = snap.val() || {};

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

  await set(busRef, updated);
}

/**
 * Check if the vehicle has entered the geofence of any corridor stop (threshold: 120m).
 * Used for automatic arrival detection without driver manual intervention.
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
 */
export async function broadcastIncidentAlert(
  busId: string,
  message: string,
  severity: "INFO" | "WARNING" | "CRITICAL" = "WARNING"
): Promise<void> {
  if (!rtdb) return;

  const alertsRef = ref(rtdb, "transit_state/alerts");
  const snap = await get(alertsRef);
  const currentAlerts: any[] = snap.val() ? (Array.isArray(snap.val()) ? snap.val() : Object.values(snap.val())) : [];

  const newAlert = {
    id: `alert-${busId}-${Date.now()}`,
    bus_id: busId,
    route_name: "Sangamner ST ➔ AVCOE",
    occupancy_pct: 85,
    message,
    severity,
    timestamp: Date.now() / 1000,
  };

  const updated = [newAlert, ...currentAlerts.slice(0, 9)];
  await set(alertsRef, updated);
}

/**
 * Emergency Breakdown / SOS Alert System for Real-World Field Deployments.
 * Broadcasts high-priority distress signals to Depot Situation Room with GPS pinpoint.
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

  // 1. Post to high-priority alerts collection
  await broadcastIncidentAlert(busId, fullMessage, "CRITICAL");

  // 2. Mark bus status as "EMERGENCY" in live fleet state
  const busStatusRef = ref(rtdb, `transit_state/buses/${busId}/status`);
  await set(busStatusRef, `EMERGENCY: ${alertType}`);
}

