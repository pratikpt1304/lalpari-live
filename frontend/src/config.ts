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

// Helper to get backend URL dynamically
export function getBackendBaseUrl(): string {
  if (typeof window !== "undefined") {
    // If running on custom port or local network, connect to backend at port 8000
    const host = window.location.hostname || "localhost";
    return `http://${host}:8000`;
  }
  return "http://localhost:8000";
}

export function getWebSocketUrl(): string {
  if (typeof window !== "undefined") {
    const host = window.location.hostname || "localhost";
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${protocol}//${host}:8000/ws/live`;
  }
  return "ws://localhost:8000/ws/live";
}

export const DEMO_BUSES = [
  { id: "MH-17-4521", label: "MH-17-4521 (Sangamner - AVCOE Express)" },
  { id: "MH-17-2104", label: "MH-17-2104 (Akole Bypass Feeder)" },
  { id: "MH-17-8899", label: "MH-17-8899 (Nashik Highway Special)" },
];
