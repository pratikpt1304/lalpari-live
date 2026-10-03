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
  capacity: number;
  boarded: number;
  deboarded: number;
  occupancy_pct: number;
  crowd_level: "GREEN" | "YELLOW" | "RED";
  etas: Record<string, number>;
  next_stop: string;
  next_stop_id: string;
  status: string;
  last_update: number;
}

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

  // Explicit env override (set NEXT_PUBLIC_BACKEND_URL=http://192.168.x.x:8000 for LAN dev)
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    return process.env.NEXT_PUBLIC_BACKEND_URL;
  }

  const host = window.location.hostname;

  // Local development
  if (LOCAL_HOSTNAMES.includes(host)) {
    return "http://localhost:8000";
  }

  // Production / Firebase Hosting → use cloud backend
  return RENDER_BACKEND_URL;
}

export function getWebSocketUrl(): string {
  const base = getBackendBaseUrl();
  // Convert http/https → ws/wss correctly (fixes Mixed Content on HTTPS)
  const wsUrl = base.replace(/^http/, "ws");
  return `${wsUrl}/ws/live`;
}

export function getDriverWebSocketUrl(busId: string): string {
  const base = getBackendBaseUrl();
  const wsUrl = base.replace(/^http/, "ws");
  return `${wsUrl}/ws/driver/${busId}`;
}


export const DEMO_BUSES = [
  { id: "MH-17-4521", label: "MH-17-4521 (Sangamner - AVCOE Express)" },
  { id: "MH-17-2104", label: "MH-17-2104 (Akole Bypass Feeder)" },
  { id: "MH-17-8899", label: "MH-17-8899 (Nashik Highway Special)" },
];

export const DEFAULT_STOPS: Stop[] = [
  { id: "STOP_1", name: "Sangamner ST Stand", lat: 19.5768, lng: 74.2096, sequence: 1 },
  { id: "STOP_2", name: "Delhi Naka", lat: 19.5824, lng: 74.2122, sequence: 2 },
  { id: "STOP_3", name: "Akole Bypass", lat: 19.5891, lng: 74.2145, sequence: 3 },
  { id: "STOP_4", name: "Ghulewadi Phata", lat: 19.5962, lng: 74.2188, sequence: 4 },
  { id: "STOP_5", name: "Amrutvahini Campus", lat: 19.6052, lng: 74.2255, sequence: 5 },
];

export const DEFAULT_BUSES: Record<string, BusState> = {
  "MH-17-4521": {
    bus_id: "MH-17-4521",
    label: "MH-17-4521 (Sangamner - AVCOE Express)",
    route_id: "ROUTE_1",
    route_name: "Sangamner ST Stand -> Amrutvahini College",
    route_short_name: "Sangamner ST ➔ AVCOE",
    lat: 19.5855,
    lng: 74.2132,
    speed: 34.5,
    smoothed_speed: 32.0,
    capacity: 50,
    boarded: 22,
    deboarded: 4,
    occupancy_pct: 36.0,
    crowd_level: "GREEN",
    etas: {
      "STOP_1": 0.0,
      "STOP_2": 1.2,
      "STOP_3": 3.8,
      "STOP_4": 6.5,
      "STOP_5": 9.4,
    },
    next_stop: "Akole Bypass",
    next_stop_id: "STOP_3",
    status: "EN_ROUTE",
    last_update: Date.now(),
  },
};
