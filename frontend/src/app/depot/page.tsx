"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Stop,
  BusState,
  TransitAlert,
  TransitSnapshot,
  DEFAULT_STOPS,
  DEFAULT_BUSES,
  getBackendBaseUrl,
  getWebSocketUrl,
} from "../../config";
import { subscribeTransitState, broadcastIncidentAlert } from "../../lib/firebaseTransit";
import {
  ShieldAlert,
  Lock,
  Bus,
  Users,
  AlertTriangle,
  Send,
  Radio,
  ArrowLeft,
  CheckCircle,
  Activity,
  Layers,
  MapPin,
  Clock,
  Compass,
  Download,
  Filter,
  Search,
  Bell,
  BellOff,
  Flame,
  Fuel,
  TrendingUp,
} from "lucide-react";
import TopNav from "../../components/TopNav";

const TransitMap = dynamic(() => import("../../components/TransitMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[420px] bg-white animate-pulse rounded-2xl flex flex-col items-center justify-center text-slate-500 font-medium p-6 border border-slate-200">
      <div className="w-12 h-12 rounded-full bg-red-100 border border-red-200 flex items-center justify-center text-red-600 mb-3 animate-spin">
        <Compass className="w-6 h-6" />
      </div>
      <span className="text-sm font-bold text-slate-800">Loading Transit Situation Room...</span>
      <span className="text-xs text-slate-400 mt-1">Connecting to Sangamner GIS feed</span>
    </div>
  ),
});

export default function DepotDashboardPage() {
  const router = useRouter();
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [username, setUsername] = useState<string>("depot");

  const [stops, setStops] = useState<Stop[]>(DEFAULT_STOPS);
  const [buses, setBuses] = useState<Record<string, BusState>>(DEFAULT_BUSES);
  const [alerts, setAlerts] = useState<TransitAlert[]>([]);
  const [connected, setConnected] = useState<boolean>(true);
  const [dispatchedBus, setDispatchedBus] = useState<string | null>(null);
  const [audioAlerts, setAudioAlerts] = useState<boolean>(true);
  const audioAlertsRef = useRef<boolean>(audioAlerts);
  useEffect(() => {
    audioAlertsRef.current = audioAlerts;
  }, [audioAlerts]);
  const prevAlertsCountRef = useRef<number>(0);
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OVERLOADED" | "NORMAL">("ALL");
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Check depot session
  useEffect(() => {
    let isMounted = true;
    const fetchSession = async () => {
      try {
        const res = await fetch("/api/session");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.authenticated && data.role === "depot") {
            if (data.user) setUsername(data.user);
            setLoadingSession(false);
            return;
          }
        }
      } catch (err) {
        // Fall through to localStorage
      }

      // Static fallback for Firebase Hosting
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("lalpari_session");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (parsed.authenticated && parsed.role === "depot") {
              if (parsed.user) setUsername(parsed.user);
              if (isMounted) setLoadingSession(false);
              return;
            }
          } catch (e) {}
        }
      }

      if (isMounted) {
        setLoadingSession(false);
        router.replace("/login?role=depot&next=/depot");
      }
    };
    fetchSession();
    return () => {
      isMounted = false;
    };
  }, [router]);

  // Web Audio alert beep
  const playAlertSiren = () => {
    if (!audioAlertsRef.current || typeof window === "undefined") return;
    try {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxClass) return;
      const audioCtx = new AudioCtxClass();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.warn("Audio alert error (autoplay policy handled):", e);
    }
  };

  useEffect(() => {
    // 1. Subscribe to Firebase Realtime Database (Connected across all portals in cloud!)
    const unsubscribeRtdb = subscribeTransitState((snapshot) => {
      if (snapshot.stops && snapshot.stops.length > 0) setStops(snapshot.stops);
      if (snapshot.buses && Object.keys(snapshot.buses).length > 0) setBuses(snapshot.buses);
      if (snapshot.alerts) {
        if (snapshot.alerts.length > 0 && prevAlertsCountRef.current === 0) {
          playAlertSiren();
        }
        prevAlertsCountRef.current = snapshot.alerts.length;
        setAlerts(snapshot.alerts);
      }
      setConnected(true);
    });

    // 2. Fetch local backend initial snapshot if available
    const fetchInitial = async () => {
      const base = getBackendBaseUrl();
      if (!base) return;
      try {
        const res = await fetch(`${base}/api/state`);
        if (res.ok) {
          const data: TransitSnapshot = await res.json();
          if (data.stops?.length) setStops(data.stops);
          if (data.buses && Object.keys(data.buses).length) setBuses(data.buses);
          if (data.alerts?.length) setAlerts(data.alerts);
        }
      } catch (err) {
        // Handled by Firebase RTDB
      }
    };
    fetchInitial();

    // 3. Optional local WebSocket
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWs = () => {
      const url = getWebSocketUrl();
      if (!url) return;
      try {
        ws = new WebSocket(url);
        ws.onopen = () => setConnected(true);
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "STATE_UPDATE" || msg.type === "INITIAL_STATE") {
              const data: TransitSnapshot = msg.data;
              if (data.stops) setStops(data.stops);
              if (data.buses) setBuses(data.buses);
              if (data.alerts) setAlerts(data.alerts);
            }
          } catch (e) {
            console.error("Depot WS parse error:", e);
          }
        };
        ws.onclose = () => {
          reconnectTimeout = setTimeout(connectWs, 5000);
        };
        ws.onerror = () => {};
      } catch (e) {
        reconnectTimeout = setTimeout(connectWs, 5000);
      }
    };

    connectWs();

    return () => {
      unsubscribeRtdb();
      if (ws) ws.close();
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  const handleDispatchFeeder = (_route: string) => {
    setDispatchedBus("MH-17-Reserve-01");
    setTimeout(() => {
      setDispatchedBus(null);
    }, 5000);
  };

  const handleExportData = () => {
    try {
      const headers = ["Bus ID", "Route", "Status", "Occupancy (%)", "Crowd Level", "Speed (km/h)", "Latitude", "Longitude", "Last Update"];
      const rows = Object.values(buses).map((b) => [
        b.bus_id,
        "\"Sangamner ST Stand <-> AVCOE\"",
        `"${b.status || 'Active'}"`,
        b.occupancy_pct ?? 0,
        b.crowd_level ?? 'GREEN',
        b.speed ?? 0,
        b.lat ?? 0,
        b.lng ?? 0,
        b.last_update ? `"${new Date(b.last_update).toISOString()}"` : `"${new Date().toISOString()}"`
      ]);
      const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `lalpari_telemetry_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setExportNotice("Exported MSRTC Sangamner Corridor Telemetry Log (CSV)");
    } catch (e) {
      setExportNotice("Export failed");
    }
    setTimeout(() => setExportNotice(null), 3500);
  };

  const busList = Object.values(buses);
  const totalBuses = busList.length;
  const avgOccupancy = totalBuses > 0
    ? Math.round(busList.reduce((acc, b) => acc + (b.occupancy_pct || 0), 0) / totalBuses)
    : 0;
  const overloadedBuses = busList.filter((b) => (b.occupancy_pct || 0) > 80);

  const filteredBuses = busList.filter((b) => {
    const matchesSearch =
      (b.bus_id || "").toLowerCase().includes(searchFilter.toLowerCase()) ||
      (b.route_name || "").toLowerCase().includes(searchFilter.toLowerCase());
    if (!matchesSearch) return false;
    if (statusFilter === "OVERLOADED") return (b.occupancy_pct || 0) > 80;
    if (statusFilter === "NORMAL") return (b.occupancy_pct || 0) <= 80;
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <TopNav />

      {/* Student prototype disclaimer banner */}
      <div className="bg-[#0F172A] text-slate-300 border-b border-slate-800 text-[11px] py-1 px-4 text-center font-medium">
        <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 mr-2">
          PROTOTYPE
        </span>
        Student prototype - simulated data - not an official MSRTC service
      </div>

      {/* Controller Mission Header */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 sticky top-[48px] z-30 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Link
              href="/live"
              className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200 transition border border-slate-200"
              title="Return to Live Map"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                  LalPari Transit Operations Center
                </h1>
                <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded font-mono font-bold">
                  PROTOTYPE DEMO
                </span>
                <span className="text-[11px] bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1">
                  <span>Operator:</span>
                  <span className="text-blue-950 font-bold">{username}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Sangamner Feeder Corridor &bull; Automated Feeder Dispatch Prototype (AI-THON 2.0 Track 17)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Audio Alert Toggle */}
            <button
              onClick={() => setAudioAlerts(!audioAlerts)}
              className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 ${
                audioAlerts
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
              title="Toggle audio siren on capacity overload"
            >
              {audioAlerts ? <Bell className="w-4 h-4 text-red-600" /> : <BellOff className="w-4 h-4" />}
              <span className="hidden md:inline">{audioAlerts ? "Sirens ON" : "Sirens OFF"}</span>
            </button>

            {/* Export CSV Report */}
            <button
              onClick={handleExportData}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold transition flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Log</span>
            </button>

            {/* Status Beacon */}
            <div className="flex items-center space-x-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? "bg-emerald-500 animate-ping" : "bg-red-500"
                }`}
              />
              <span className={connected ? "text-emerald-700 font-bold" : "text-red-700 font-bold"}>
                {connected ? "DISPATCH SYNC" : "OFFLINE"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 p-3 sm:p-6 max-w-7xl w-full mx-auto space-y-5">
        {loadingSession ? (
          /* Session Loading Gate */
          <div className="max-w-md mx-auto my-14 bg-white p-8 rounded-3xl border-2 border-slate-200 text-center text-slate-600 shadow-xl space-y-3">
            <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-900">Verifying Depot Controller Session...</p>
            <p className="text-xs text-slate-500">Connecting to Transit Situation Room Prototype</p>
          </div>
        ) : (
          /* Authenticated High-Tech Depot Console */
          <>
            {/* ALERT BANNERS (Emergency SOS Distress & Dynamic Overload Alerts) */}
            {alerts.length > 0 &&
              alerts.map((alert) => {
                const isSos =
                  alert.severity === "CRITICAL" ||
                  alert.message.includes("BREAKDOWN") ||
                  alert.message.includes("EMERGENCY") ||
                  alert.message.includes("🚨") ||
                  alert.message.includes("गाडी बंद");

                return (
                  <div
                    key={alert.id}
                    className={`rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 animate-pulse ${
                      isSos
                        ? "bg-gradient-to-r from-red-700 via-rose-700 to-amber-700 text-white border-red-300 shadow-red-950/80"
                        : "bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white border-red-400/80"
                    }`}
                  >
                    <div className="flex items-center space-x-4">
                      <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center shrink-0 border border-white/30 shadow-inner">
                        <AlertTriangle className="w-8 h-8 text-white" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] px-2.5 py-0.5 rounded-full font-black tracking-wider uppercase border ${
                              isSos
                                ? "bg-red-950/80 text-yellow-300 border-yellow-400/60"
                                : "bg-black/30 text-white border-white/20"
                            }`}
                          >
                            {isSos ? "🚨 DRIVER EMERGENCY SOS DISTRESS" : "CRITICAL OVERLOAD ALERT"}
                          </span>
                          <span className="text-xs text-red-100 font-mono font-bold">
                            Vehicle: {alert.bus_id}
                          </span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                          {alert.message}
                        </h2>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-wrap gap-2">
                      <button
                        onClick={() => handleDispatchFeeder(alert.route_name)}
                        className="w-full sm:w-auto bg-white text-red-700 hover:bg-red-50 active:scale-95 font-black text-sm px-6 py-4 rounded-2xl shadow-2xl transition flex items-center justify-center gap-2.5 border-2 border-red-100"
                      >
                        <Send className="w-5 h-5 text-red-600" />
                        <span>{isSos ? "DISPATCH RECOVERY / RELIEF BUS" : "DISPATCH EXTRA FEEDER BUS"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}

            {/* Feeder Dispatched Confirmation Banner */}
            {dispatchedBus && (
              <div className="bg-emerald-600 text-white p-4 rounded-2xl border-2 border-emerald-400 flex items-center justify-between gap-3 shadow-xl">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 shrink-0" />
                  <div>
                    <span className="text-sm font-bold block">
                      Extra Feeder Bus Dispatched Successfully!
                    </span>
                    <span className="text-xs text-emerald-100">
                      Vehicle <strong>{dispatchedBus}</strong> deployed to Sangamner ST Stand ➔ AVCOE Corridor &bull; ETA 4 mins.
                    </span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold bg-white/20 px-2.5 py-1 rounded-lg">
                  ACTIVE DEPLOYMENT
                </span>
              </div>
            )}

            {/* Export Notice */}
            {exportNotice && (
              <div className="bg-blue-600/90 text-white p-3 rounded-xl border border-blue-400 text-xs font-bold flex items-center gap-2">
                <Download className="w-4 h-4 shrink-0" />
                <span>{exportNotice}</span>
              </div>
            )}

            {/* 5-KPI Top Executive Command Ribbon */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block">
                  Active Fleet Buses
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">{totalBuses}</span>
                  <span className="text-xs text-emerald-600 font-bold">100% Online</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block">
                  Average Occupancy
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">{avgOccupancy}%</span>
                  <span
                    className={`text-xs font-bold ${
                      avgOccupancy > 80
                        ? "text-red-600"
                        : avgOccupancy > 50
                        ? "text-amber-600"
                        : "text-emerald-600"
                    }`}
                  >
                    {avgOccupancy > 80 ? "Critical" : avgOccupancy > 50 ? "Moderate" : "Nominal"}
                  </span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block">
                  Overcrowded Buses
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span
                    className={`text-2xl sm:text-3xl font-black ${
                      overloadedBuses.length > 0 ? "text-red-600" : "text-slate-900"
                    }`}
                  >
                    {overloadedBuses.length}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">&gt;80% Cap</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm">
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block">
                  Fuel Savings (Est.)
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-emerald-600">18.4%</span>
                  <span className="text-xs text-slate-500">Target</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border-2 border-slate-200 shadow-sm col-span-2 sm:col-span-1">
                <span className="text-[11px] text-slate-500 uppercase font-bold tracking-wider block">
                  On-Time Reliability
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl sm:text-3xl font-black text-blue-600">98.8%</span>
                  <span className="text-xs text-slate-500">Corridor</span>
                </div>
              </div>
            </div>

            {/* Main Interactive Command Grid: Situation Map & Fleet Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              
              {/* Fleet Table (7 cols) */}
              <div className="lg:col-span-7 bg-white rounded-3xl border-2 border-slate-200 p-5 shadow-sm flex flex-col space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Bus className="w-5 h-5 text-red-500" />
                    <h3 className="text-base font-bold text-slate-900">
                      Live Vehicle Density &amp; Fleet Status
                    </h3>
                  </div>

                  {/* Filter & Search Bar */}
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search bus..."
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        className="bg-slate-50 border border-slate-300 text-xs py-1.5 pl-8 pr-2.5 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-red-500 w-32"
                      />
                    </div>

                    <select
                      value={statusFilter}
                      onChange={(e: any) => setStatusFilter(e.target.value)}
                      className="bg-slate-50 border border-slate-300 text-xs py-1.5 px-2.5 rounded-xl text-slate-700 focus:outline-none"
                    >
                      <option value="ALL">All Status</option>
                      <option value="OVERLOADED">Overloaded (&gt;80%)</option>
                      <option value="NORMAL">Normal (&le;80%)</option>
                    </select>
                  </div>
                </div>

                {/* Bus Telemetry Table */}
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead className="bg-slate-100 text-slate-600 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-3 rounded-l-xl">Vehicle</th>
                        <th className="py-3 px-3">Route</th>
                        <th className="py-3 px-3">Occupancy Bar</th>
                        <th className="py-3 px-3">Next Stop</th>
                        <th className="py-3 px-3">Trip Status</th>
                        <th className="py-3 px-3 rounded-r-xl">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredBuses.map((bus) => {
                        const isOverloaded = bus.occupancy_pct > 80;
                        const occ = Math.round(bus.occupancy_pct);

                        return (
                          <tr
                            key={bus.bus_id}
                            className={`hover:bg-slate-50 transition ${
                              isOverloaded ? "bg-red-50/50" : ""
                            }`}
                          >
                            <td className="py-3.5 px-3 font-bold text-slate-900">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full ${
                                    bus.crowd_level === "GREEN"
                                      ? "bg-emerald-500"
                                      : bus.crowd_level === "YELLOW"
                                      ? "bg-amber-500"
                                      : "bg-red-500 animate-ping"
                                  }`}
                                />
                                <span>{bus.bus_id}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-slate-500">
                              {bus.route_short_name}
                            </td>
                            <td className="py-3.5 px-3 min-w-[130px]">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px]">
                                  <span
                                    className={`font-bold ${
                                      isOverloaded ? "text-red-600" : "text-slate-700"
                                    }`}
                                  >
                                    {occ}%
                                  </span>
                                  <span className="text-slate-400 font-mono">
                                    {bus.boarded}/{bus.capacity}
                                  </span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      bus.crowd_level === "GREEN"
                                        ? "bg-emerald-500"
                                        : bus.crowd_level === "YELLOW"
                                        ? "bg-amber-500"
                                        : "bg-red-500"
                                    }`}
                                    style={{ width: `${Math.min(100, Math.max(10, occ))}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-slate-900 font-semibold">
                              {bus.next_stop}
                            </td>
                            <td className="py-3.5 px-3">
                              {bus.last_update && (Date.now() - bus.last_update > 30000) ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  {"STALE (>30s)"}
                                </span>
                              ) : bus.trip_active ? (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                                  ACTIVE
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  AT STAND
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              {isOverloaded ? (
                                <button
                                  onClick={() => handleDispatchFeeder(bus.route_name)}
                                  className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-[10px] uppercase shadow-sm transition"
                                >
                                  Dispatch
                                </button>
                              ) : (
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[10px] font-mono">
                                  Normal
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Situation GIS Map (5 cols) */}
              <div className="lg:col-span-5 bg-white rounded-3xl border-2 border-slate-200 p-5 shadow-sm flex flex-col space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Sangamner Tactical Corridor GIS
                    </h3>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">6 Stops Connected</span>
                </div>

                <div className="w-full h-[450px] rounded-2xl overflow-hidden border border-slate-200 relative bg-slate-100">
                  <TransitMap
                    stops={stops}
                    buses={buses}
                    selectedStopId={null}
                    height="100%"
                    zoomLevel={13}
                  />
                </div>
              </div>

            </div>
          </>
        )}
      </main>
    </div>
  );
}
