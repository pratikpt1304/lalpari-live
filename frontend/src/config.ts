export interface Stop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  sequence: number;
}

export interface BusState {
  bus_id: string;
  label: string;
  route_id: string;
  route_name: string;
  route_short_name: string;
  lat: number;
  lng: number;
  speed: number;
  smoothed_speed: number;
  speed_history?: number[];
  capacity: number;
  boarded: number;
  deboarded: number;
  occupancy_pct: number;
  crowd_level: "GREEN" | "YELLOW" | "RED";
  etas: Record<string, number>;
  next_stop: string;
  next_stop_id: string;
  status: string;
  trip_active?: boolean;
  last_update: number;
}

// ─── ETA & Demo Constants (matches Project Report) ───────────────────────────
export const DEMO_DEFAULT_OCCUPANCY = 54.0;
export const SPEED_FLOOR_KMH = 8.0;
export const TRAFFIC_FACTOR = 1.15;
export const SPEED_WINDOW_SIZE = 5;
// DEMO GUARD: only for laptop/off-route testing (prevents 1000+ min ETA when tested away from corridor)
export const ENABLE_DEMO_GPS_GUARD = true;

export interface TransitAlert {
  id: string;
  bus_id: string;
  route_name: string;
  occupancy_pct: number;
  message: string;
  severity: string;
  timestamp: number;
}

export interface TransitSnapshot {
  buses: Record<string, BusState>;
  routes: Record<string, any>;
  stops: Stop[];
  alerts: TransitAlert[];
  timestamp: number;
}

// ─── Backend URL Configuration ────────────────────────────────────────────────
// Set NEXT_PUBLIC_BACKEND_URL in your .env.local for local dev (optional).
// On Firebase Hosting (production) this points to the Render-deployed backend.
const RENDER_BACKEND_URL = "https://lalpari-live-backend.onrender.com";

// List of hostnames that should talk to localhost:8000 (local dev)
const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1", "0.0.0.0"];

export function getBackendBaseUrl(): string {
  // Server-side rendering: always use env override or localhost
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";
  }

  // Explicit env override (set NEXT_PUBLIC_BACKEND_URL=... for custom backend)
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL;
  }

  const host = window.location.hostname;

  // Local development
  if (LOCAL_HOSTNAMES.includes(host)) {
    return "http://localhost:8000";
  }

  // Production / Firebase Hosting: Firebase Realtime Database handles real-time cloud sync
  return "";
}

export function getWebSocketUrl(): string | null {
  const base = getBackendBaseUrl();
  if (!base) return null;
  const wsUrl = base.replace(/^http/, "ws");
  return `${wsUrl}/ws/live`;
}

export function getDriverWebSocketUrl(busId: string, token: string = "demo-driver-token"): string | null {
  const base = getBackendBaseUrl();
  if (!base) return null;
  const wsUrl = base.replace(/^http/, "ws");
  const tokenParam = encodeURIComponent(token);
  return `${wsUrl}/ws/driver/${busId}?token=${tokenParam}`;
}


export const DEMO_BUSES = [
  { id: "MH-17-4521", label: "MH-17-4521 (Sangamner - AVCOE Express)" },
  { id: "MH-17-2104", label: "MH-17-2104 (Akole Bypass Feeder)" },
  { id: "MH-17-8899", label: "MH-17-8899 (Nashik Highway Special)" },
];

export const DEFAULT_STOPS: Stop[] = [
  { id: "STOP_1", name: "Sangamner ST Stand", lat: 19.5768, lng: 74.2085, sequence: 1 },
  { id: "STOP_2", name: "Delhi Naka", lat: 19.5795, lng: 74.2120, sequence: 2 },
  { id: "STOP_3", name: "Akole Bypass Junction", lat: 19.5872, lng: 74.2045, sequence: 3 },
  { id: "STOP_4", name: "Ghulewadi Phata", lat: 19.6015, lng: 74.1920, sequence: 4 },
  { id: "STOP_5", name: "Amrutvahini Campus Gate", lat: 19.6178, lng: 74.1825, sequence: 5 },
  { id: "STOP_6", name: "Amrutvahini College Campus", lat: 19.6205, lng: 74.1795, sequence: 6 },
];

export const DEFAULT_BUSES: Record<string, BusState> = {
  "MH-17-4521": {
    bus_id: "MH-17-4521",
    label: "MH-17-4521 (Sangamner - AVCOE)",
    route_id: "ROUTE_1",
    route_name: "Sangamner ST Stand -> Amrutvahini College",
    route_short_name: "Sangamner ST ➔ AVCOE",
    lat: 19.5768,
    lng: 74.2085,
    speed: 0,
    smoothed_speed: 15.0,
    capacity: 50,
    boarded: 18,
    deboarded: 0,
    occupancy_pct: 36.0,
    crowd_level: "GREEN",
    etas: {
      "STOP_1": 0.0,
      "STOP_2": 3.0,
      "STOP_3": 7.0,
      "STOP_4": 11.0,
      "STOP_5": 16.0,
      "STOP_6": 18.0,
    },
    next_stop: "Sangamner ST Stand",
    next_stop_id: "STOP_1",
    status: "Ready at ST Stand",
    last_update: Date.now(),
  },
};
