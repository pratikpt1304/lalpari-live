"use client";

import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import {
  Stop,
  BusState,
  TransitSnapshot,
  DEFAULT_STOPS,
  DEFAULT_BUSES,
  getBackendBaseUrl,
  getWebSocketUrl,
} from "../../config";
import {
  Bus,
  Clock,
  Users,
  MapPin,
  Compass,
  Radio,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  Bell,
  BellOff,
  Navigation2,
  Gauge,
  Sparkles,
  Share2,
  Layers,
  Search,
  Filter,
  CheckCircle2,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import TopNav from "../../components/TopNav";
import { useLanguage } from "../../lib/LanguageContext";
import { subscribeTransitState } from "../../lib/firebaseTransit";

// Dynamic import of Leaflet map to disable SSR
const TransitMap = dynamic(() => import("../../components/TransitMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[380px] bg-slate-900 animate-pulse rounded-2xl flex flex-col items-center justify-center text-slate-400 font-medium p-6 border border-slate-800">
      <div className="w-12 h-12 rounded-full bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-500 mb-3 animate-spin">
        <Compass className="w-6 h-6" />
      </div>
      <span className="text-sm font-bold text-slate-200">Loading Sangamner Transit GIS Map...</span>
      <span className="text-xs text-slate-500 mt-1">Fetching live MSRTC corridor telemetry</span>
    </div>
  ),
});

export default function CommuterLivePage() {
  const { t, language, formatStopName, isSpeaking, speakAnnouncement, stopSpeaking } = useLanguage();
  const [stops, setStops] = useState<Stop[]>(DEFAULT_STOPS);
  const [buses, setBuses] = useState<Record<string, BusState>>(DEFAULT_BUSES);
  const [selectedStopId, setSelectedStopId] = useState<string>("STOP_2"); // Default to Delhi Naka
  const [connected, setConnected] = useState<boolean>(true);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [mounted, setMounted] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [mobileTab, setMobileTab] = useState<"MAP" | "ARRIVALS" | "STOPS">("ARRIVALS");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Sound ping helper using Web Audio API (no external sound files required)
  const playArrivalChime = () => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.warn("Audio chime error:", e);
    }
  };

  // Subscribe to Firebase Realtime Database & Local WebSocket fallback
  useEffect(() => {
    setMounted(true);

    // 1. Subscribe to Firebase Realtime Database (Instant, cloud-synced across portals!)
    const unsubscribeRtdb = subscribeTransitState((snapshot) => {
      if (snapshot.stops && snapshot.stops.length > 0) {
        setStops(snapshot.stops);
      }
      if (snapshot.buses && Object.keys(snapshot.buses).length > 0) {
        setBuses(snapshot.buses);
      }
      setConnected(true);
      setLastUpdated(new Date());
    });

    // 2. Fetch initial snapshot from local backend if running
    const fetchInitial = async () => {
      const base = getBackendBaseUrl();
      if (!base) return;
      try {
        const res = await fetch(`${base}/api/state`);
        if (res.ok) {
          const data: TransitSnapshot = await res.json();
          if (data.stops?.length) setStops(data.stops);
          if (data.buses && Object.keys(data.buses).length) setBuses(data.buses);
        }
      } catch (err) {
        // Handled by Firebase RTDB
      }
    };
    fetchInitial();

    // 3. Connect to WebSocket if local backend is running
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
              setLastUpdated(new Date());
            }
          } catch (e) {
            console.error("Error parsing WS payload:", e);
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

  const selectedStop = stops.find((s) => s.id === selectedStopId) || stops[0];
  const busList = Object.values(buses);

  const filteredStops = stops.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Universal Top Nav */}
      <TopNav />

      {/* Corridor Header & Live Mission Banner */}
      <div className="bg-[#0F172A] border-b border-slate-800 text-white px-4 py-3.5 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 flex items-center justify-center font-black text-white shadow-lg border border-red-400/30 shrink-0">
              LP
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white">
                  {t.live_hero_title}
                </h1>
                <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full font-bold">
                  {t.nav_brand_tag} Sangamner
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5">
                <span>{t.live_corridor_label}</span>
                <span className="text-slate-600">&bull;</span>
                <span className="text-slate-400">{stops.length} {t.live_tab_stops}</span>
              </p>
            </div>
          </div>

          {/* Right Action Tools */}
          <div className="flex items-center gap-2.5">
            {/* Audio chime toggle */}
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) playArrivalChime();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                soundEnabled
                  ? "bg-blue-600/20 text-blue-400 border-blue-500/40"
                  : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
              title="Toggle audio arrival chime"
            >
              {soundEnabled ? (
                <>
                  <Bell className="w-3.5 h-3.5 text-blue-400 animate-bounce" />
                  <span>{t.live_sound_on}</span>
                </>
              ) : (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  <span>{t.live_sound_off}</span>
                </>
              )}
            </button>

            {/* Share Link */}
            <button
              onClick={handleShare}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 hover:text-white border border-slate-800 transition flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? t.live_copied : t.live_share_link}</span>
            </button>

            {/* Live Telemetry Pill */}
            <div className="flex items-center space-x-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? "bg-emerald-400 animate-pulse" : "bg-red-400"
                }`}
              />
              <span className={connected ? "text-emerald-400 font-bold" : "text-red-400 font-bold"}>
                {connected ? t.live_status_live : "OFFLINE"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Tab Switcher (Visible only on mobile screens) */}
      <div className="lg:hidden bg-slate-900 border-b border-slate-800 px-4 py-2 flex items-center justify-around text-xs font-bold">
        <button
          onClick={() => setMobileTab("ARRIVALS")}
          className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition ${
            mobileTab === "ARRIVALS"
              ? "bg-[#E11D2A] text-white shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{t.live_tab_arrivals}</span>
        </button>
        <button
          onClick={() => setMobileTab("MAP")}
          className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition ${
            mobileTab === "MAP"
              ? "bg-[#E11D2A] text-white shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{t.live_tab_map}</span>
        </button>
        <button
          onClick={() => setMobileTab("STOPS")}
          className={`flex items-center gap-1.5 py-1.5 px-3 rounded-lg transition ${
            mobileTab === "STOPS"
              ? "bg-[#E11D2A] text-white shadow-sm"
              : "text-slate-400 hover:text-white"
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>{t.live_tab_stops} ({stops.length})</span>
        </button>
      </div>

      {/* Main Full-Width Responsive Workspace */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left Column: Live Arrival Feed & Stop Selector (Desktop: 5 cols) */}
        <div
          className={`lg:col-span-5 flex flex-col space-y-4 ${
            mobileTab === "MAP" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Stop Selector & Search Card */}
          <div className="bg-slate-900/90 rounded-2xl p-4 border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="stop-select" className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#E11D2A]" />
                {t.live_select_stop_label}
              </label>
              <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">
                {stops.length} {t.live_tab_stops}
              </span>
            </div>

            {/* Quick dropdown */}
            <div className="relative">
              <select
                id="stop-select"
                value={selectedStopId}
                onChange={(e) => setSelectedStopId(e.target.value)}
                className="w-full bg-slate-950 text-white border-2 border-slate-700/80 hover:border-slate-600 rounded-xl py-2.5 px-3.5 text-sm font-bold focus:ring-2 focus:ring-[#E11D2A] focus:outline-none shadow-inner cursor-pointer"
              >
                {stops.map((stop) => (
                  <option key={stop.id} value={stop.id} className="bg-slate-900 text-white py-1">
                    {stop.sequence}. {formatStopName(stop.name)}
                  </option>
                ))}
              </select>
            </div>

            {/* Stop summary pill */}
            <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs">
              <div className="truncate">
                <span className="text-slate-400 text-[11px]">{t.live_select_stop_label}: </span>
                <strong className="text-white font-bold">{formatStopName(selectedStop?.name)}</strong>
              </div>
              <span className="text-[10px] text-red-400 font-mono font-bold shrink-0">
                #{selectedStop?.sequence} / {stops.length}
              </span>
            </div>
          </div>

          {/* Active Buses for Selected Stop */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                {t.live_hero_title}
              </h2>
              <span className="text-[10px] font-mono text-slate-400">
                sync {mounted ? lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : "--:--:--"}
              </span>
            </div>

            {busList.length === 0 ? (
              <div className="bg-slate-900 rounded-2xl p-8 border border-dashed border-slate-800 text-center space-y-2">
                <Bus className="w-8 h-8 text-slate-600 mx-auto animate-pulse" />
                <p className="text-sm font-bold text-slate-300">{t.loading}</p>
                <p className="text-xs text-slate-500">Connecting to telemetry network...</p>
              </div>
            ) : (
              busList.map((bus) => {
                const eta = bus.etas ? bus.etas[selectedStopId] : undefined;
                const isPassed = eta === 0.0;
                const crowd = bus.crowd_level;
                const occ = Math.round(bus.occupancy_pct);
                const crowdText = crowd === "GREEN" ? t.live_crowd_green : crowd === "YELLOW" ? t.live_crowd_yellow : t.live_crowd_red;

                return (
                  <div
                    key={bus.bus_id}
                    className="bg-slate-900 rounded-2xl border-2 border-slate-800 hover:border-slate-700 p-4 shadow-xl transition space-y-3.5 group"
                  >
                    {/* Header Row: Vehicle ID + Route Name + Crowd Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-black text-sm shadow-md border border-red-400/40 shrink-0">
                          <Bus className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-base font-black text-white group-hover:text-red-400 transition">
                              {bus.bus_id}
                            </span>
                            <span className="text-[10px] bg-slate-800 text-slate-300 font-mono px-1.5 py-0.2 rounded border border-slate-700">
                              Lal Pari
                            </span>
                          </div>
                          <span className="text-xs text-slate-400 block">
                            {bus.route_short_name} &bull; {formatStopName("Sangamner ST Stand")}
                          </span>
                        </div>
                      </div>

                      {/* Dynamic Crowd Badge */}
                      <div
                        className={`px-3 py-1 rounded-xl text-xs font-black flex items-center gap-1.5 shrink-0 ${
                          crowd === "GREEN"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : crowd === "YELLOW"
                            ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                            : "bg-red-500/20 text-red-300 border border-red-500/40 animate-pulse"
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>{occ}%</span>
                        <span className="text-[10px] opacity-90 font-medium">
                          ({crowdText})
                        </span>
                      </div>
                    </div>

                    {/* ETA Hero Highlight Card with Voice Announcement Button */}
                    <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
                          <Clock className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="text-xs text-slate-400 font-medium block">
                            {t.live_arriving_in}:
                          </span>
                          <span className="text-xs font-semibold text-slate-300">
                            {formatStopName(selectedStop?.name)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5">
                        {/* Voice Announcement Button (Speaks in Marathi or English) */}
                        <button
                          type="button"
                          onClick={() => {
                            const minutes = Math.max(1, Math.round(eta ?? 2));
                            const stopTitle = formatStopName(selectedStop?.name || "थांबा");
                            const announcement = t.live_voice_announcement_template(
                              bus.bus_id,
                              stopTitle,
                              minutes,
                              crowdText
                            );
                            speakAnnouncement(announcement);
                          }}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm border ${
                            isSpeaking
                              ? "bg-amber-500/25 text-amber-300 border-amber-500/50 animate-pulse"
                              : "bg-red-600/20 text-red-300 border-red-500/40 hover:bg-red-600/30 hover:text-white"
                          }`}
                          title="Click to hear spoken arrival announcement"
                        >
                          <Volume2 className={`w-3.5 h-3.5 shrink-0 ${isSpeaking ? "text-amber-400 animate-spin" : "text-red-400"}`} />
                          <span>{isSpeaking ? t.live_voice_speaking : t.live_voice_alert_btn}</span>
                        </button>

                        <div>
                          {isPassed ? (
                            <span className="text-xs font-bold text-slate-400 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                              Passed
                            </span>
                          ) : eta !== undefined ? (
                            <div className="text-right">
                              <span className="text-2xl font-black text-blue-400 tracking-tight">
                                {eta < 1 ? "< 1" : eta.toFixed(1)}
                              </span>
                              <span className="text-xs font-bold text-blue-400 ml-1">{t.mins}</span>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500">{t.loading}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Visual Passenger Capacity Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
                        <span>{t.live_occupancy}: <strong>{bus.boarded}</strong> / {bus.capacity}</span>
                        <span className="font-mono">{occ}%</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            crowd === "GREEN"
                              ? "bg-emerald-500"
                              : crowd === "YELLOW"
                              ? "bg-amber-500"
                              : "bg-red-500"
                          }`}
                          style={{ width: `${Math.min(100, Math.max(8, occ))}%` }}
                        />
                      </div>
                    </div>

                    {/* Bottom Telemetry Metrics */}
                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-800/80 text-slate-300">
                      <div className="flex items-center gap-1.5 truncate">
                        <Navigation2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span className="text-slate-400 truncate">{t.live_next_stop}: </span>
                        <strong className="text-white truncate">{formatStopName(bus.next_stop)}</strong>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 font-mono">
                        <Gauge className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span className="text-slate-400">{t.live_speed}: </span>
                        <strong className="text-blue-300">{bus.speed} {t.kmh}</strong>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Corridor Timeline */}
          <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 shadow-xl space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#E11D2A]" />
                {t.live_corridor_timeline}
              </h3>
              <span className="text-[10px] text-slate-500">{stops.length} {t.live_tab_stops}</span>
            </div>

            <div className="space-y-1.5">
              {stops.map((stop, idx) => {
                const isSelected = stop.id === selectedStopId;
                const busAtStop = busList.find((b) => b.next_stop_id === stop.id);
                return (
                  <button
                    key={stop.id}
                    onClick={() => {
                      setSelectedStopId(stop.id);
                      setMobileTab("ARRIVALS");
                    }}
                    className={`w-full text-left flex items-center justify-between p-2 rounded-xl text-xs transition ${
                      isSelected
                        ? "bg-red-600/20 border border-red-500/50 text-white font-bold"
                        : "hover:bg-slate-800/60 text-slate-300 border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                          isSelected ? "bg-[#E11D2A] text-white" : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate">{formatStopName(stop.name)}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {busAtStop && (
                        <span className="text-[10px] bg-red-600/30 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full font-bold">
                          {t.active}
                        </span>
                      )}
                      <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Full-Height Situational Transit Map (Desktop: 7 cols) */}
        <div
          className={`lg:col-span-7 flex flex-col min-h-[460px] lg:min-h-[680px] bg-slate-900 rounded-3xl p-3 border border-slate-800 shadow-2xl relative ${
            mobileTab === "ARRIVALS" ? "hidden lg:flex" : "flex"
          }`}
        >
          {/* Map Subtitle & Coordinates Banner */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800/80 mb-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
              <span className="font-bold text-white">Live Situational GIS Corridor</span>
              <span className="text-[10px] text-slate-500 hidden sm:inline">(Sangamner Sector)</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
              <span>Center: 19.585° N, 74.200° E</span>
            </div>
          </div>

          {/* Leaflet Map Component container - takes full remaining space */}
          <div className="flex-1 w-full rounded-2xl overflow-hidden border border-slate-800 relative z-10">
            <TransitMap
              stops={stops}
              buses={buses}
              selectedStopId={selectedStopId}
              onSelectStop={(id) => {
                setSelectedStopId(id);
                setMobileTab("ARRIVALS");
              }}
              height="100%"
              zoomLevel={13}
            />
          </div>

          {/* Map Bottom Legend / Helper Card */}
          <div className="mt-2.5 bg-slate-950/80 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> &lt;50% Green
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> 50-80% Yellow
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> &gt;80% Overcrowded
              </span>
            </div>
            <span className="text-slate-500 italic">
              Interactive: Click any stop marker or bus pin
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
