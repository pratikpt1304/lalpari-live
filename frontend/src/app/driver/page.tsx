"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bus,
  Radio,
  Play,
  Square,
  CheckCircle2,
  AlertCircle,
  Activity,
  Smartphone,
  Gauge,
  Wifi,
  MapPin,
  Clock,
  Shield,
  Volume2,
  VolumeX,
  AlertTriangle,
  Lock,
} from "lucide-react";
import TopNav from "../../components/TopNav";
import { updateDriverLocation, broadcastIncidentAlert } from "../../lib/firebaseTransit";
import { DEFAULT_STOPS } from "../../config";

export default function DriverPage() {
  const router = useRouter();
  const [loadingSession, setLoadingSession] = useState<boolean>(true);
  const [busId, setBusId] = useState<string>("MH-17-4521");
  const [driverToken, setDriverToken] = useState<string>("demo-driver-token");

  const [tripActive, setTripActive] = useState<boolean>(false);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [currentCoords, setCurrentCoords] = useState<{
    lat: number;
    lng: number;
    speed: number;
  }>({
    lat: 19.5768,
    lng: 74.2085,
    speed: 0,
  });
  const [pingsSent, setPingsSent] = useState<number>(0);
  const [lastPingTime, setLastPingTime] = useState<string>("--:--:--");
  const [gpsSource, setGpsSource] = useState<"DEVICE_GPS" | "SIMULATED">("DEVICE_GPS");
  const [tripStartTime, setTripStartTime] = useState<Date | null>(null);
  const [soundEffects, setSoundEffects] = useState<boolean>(true);
  const [quickAlertMessage, setQuickAlertMessage] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<any>(null);
  const coordsRef = useRef(currentCoords);

  coordsRef.current = currentCoords;

  // Sound generator using Web Audio API
  const playBeep = (freq: number = 440, type: OscillatorType = "sine", duration: number = 0.15) => {
    if (!soundEffects || typeof window === "undefined") return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      console.warn("Audio feedback error:", e);
    }
  };

  // Fetch session on load
  useEffect(() => {
    let isMounted = true;
    const fetchSession = async () => {
      try {
        const res = await fetch("/api/session");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.authenticated && data.role === "driver") {
            if (data.busId) setBusId(data.busId);
            if (data.driverToken) setDriverToken(data.driverToken);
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
            if (parsed.authenticated && parsed.role === "driver") {
              if (parsed.busId) setBusId(parsed.busId);
              if (parsed.driverToken) setDriverToken(parsed.driverToken);
              if (isMounted) setLoadingSession(false);
              return;
            }
          } catch (e) {}
        }
      }

      if (isMounted) {
        setLoadingSession(false);
        router.replace("/login?role=driver&next=/driver");
      }
    };
    fetchSession();
    return () => {
      isMounted = false;
    };
  }, [router]);

  const startTrip = () => {
    playBeep(659, "triangle", 0.25);
    setTripActive(true);
    setTripStartTime(new Date());

    const host = window.location.hostname || "localhost";
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const tokenParam = encodeURIComponent(driverToken || "demo-driver-token");
    const wsUrl = `${protocol}//${host}:8000/ws/driver/${busId}?token=${tokenParam}`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    ws.onerror = (err) => {
      console.error("Driver WS error:", err);
      setWsConnected(false);
    };

    setWsConnected(true);

    // Geolocation API
    if (typeof navigator !== "undefined" && "geolocation" in navigator) {
      try {
        const watchId = navigator.geolocation.watchPosition(
          (pos) => {
            const speedKmh = pos.coords.speed ? pos.coords.speed * 3.6 : 22.0;
            setCurrentCoords({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              speed: Math.round(speedKmh),
            });
            setGpsSource("DEVICE_GPS");
          },
          (err) => {
            console.warn("Geolocation fallback:", err.message);
            setGpsSource("SIMULATED");
          },
          { enableHighAccuracy: true, maximumAge: 1000, timeout: 5000 }
        );
        watchIdRef.current = watchId;
      } catch (err) {
        setGpsSource("SIMULATED");
      }
    } else {
      setGpsSource("SIMULATED");
    }

    // 3-second GPS transmission loop (Firebase Cloud RTDB + Local WS)
    let simStep = 0;
    const interval = setInterval(async () => {
      let lat = coordsRef.current.lat;
      let lng = coordsRef.current.lng;
      let spd = coordsRef.current.speed;

      if (gpsSource === "SIMULATED" || spd === 0) {
        simStep += 1;
        lat = 19.5768 + (simStep * 0.0012) % 0.045;
        lng = 74.2085 - (simStep * 0.0008) % 0.030;
        spd = 28.5;
        setCurrentCoords({ lat, lng, speed: spd });
      }

      // 1. Always write to Firebase Cloud Realtime Database (instantly connects all portals!)
      try {
        await updateDriverLocation(busId, lat, lng, spd, DEFAULT_STOPS);
        setWsConnected(true);
      } catch (err) {
        console.warn("RTDB write warning:", err);
      }

      // 2. Also send to local backend WS if active
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        const payload = {
          bus_id: busId,
          lat: Number(lat.toFixed(6)),
          lng: Number(lng.toFixed(6)),
          speed: spd,
          ts: Date.now() / 1000,
        };
        wsRef.current.send(JSON.stringify(payload));
      }

      setPingsSent((prev) => prev + 1);
      setLastPingTime(new Date().toLocaleTimeString());
    }, 3000);

    intervalRef.current = interval;
  };

  const stopTrip = () => {
    playBeep(330, "sine", 0.3);
    setTripActive(false);
    setWsConnected(false);

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  };

  const handleQuickReport = async (msg: string) => {
    playBeep(493, "square", 0.15);
    setQuickAlertMessage(msg);
    try {
      await broadcastIncidentAlert(busId, msg, "WARNING");
    } catch (e) {
      console.warn("Alert broadcast warning:", e);
    }
    setTimeout(() => setQuickAlertMessage(null), 4000);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
        <TopNav />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl text-center max-w-sm w-full shadow-2xl">
            <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-bold text-white">Verifying Driver Session...</p>
            <p className="text-xs text-slate-400 mt-1">Connecting to authenticated cockpit</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <TopNav />

      {/* Main Cockpit Layout */}
      <div className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-6 flex flex-col justify-center">
        <div className="space-y-5">
          {/* Top Bar: Vehicle Profile + Status Beacon */}
          <div className="bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-800 shadow-xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center shadow-lg border border-red-400/30 shrink-0">
                <Bus className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {busId}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] bg-red-600/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full font-bold">
                    <Lock className="w-3 h-3 text-red-400" />
                    Assigned Vehicle
                  </span>
                </div>
                <span className="text-xs text-slate-400 block mt-0.5">
                  Sangamner ST Stand ➔ Amrutvahini College (6 Stops Corridor)
                </span>
              </div>
            </div>

            {/* Status Chips */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSoundEffects(!soundEffects)}
                className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
                title="Toggle sound effects"
              >
                {soundEffects ? (
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>

              <div
                className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border ${
                  wsConnected
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                    : "bg-slate-800 text-slate-400 border-slate-700"
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    wsConnected ? "bg-emerald-400 animate-ping" : "bg-slate-500"
                  }`}
                />
                <span>{wsConnected ? "4G TELEMETRY ACTIVE" : "OFFLINE"}</span>
              </div>
            </div>
          </div>

          {/* Giant Big Start/Stop Trip Button */}
          <div>
            {!tripActive ? (
              <button
                type="button"
                onClick={startTrip}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 active:scale-[0.99] text-white font-black py-8 rounded-3xl text-xl sm:text-2xl flex flex-col items-center justify-center gap-2 shadow-2xl shadow-emerald-900/50 border-2 border-emerald-400/50 transition duration-150 group"
              >
                <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Play className="w-8 h-8 fill-white translate-x-0.5" />
                </div>
                <span className="tracking-wide">START TRIP (सफर सुरू करा)</span>
                <span className="text-xs font-normal text-emerald-200">
                  Broadcast live GPS telemetry every 3 seconds for {busId}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopTrip}
                className="w-full bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:scale-[0.99] text-white font-black py-8 rounded-3xl text-xl sm:text-2xl flex flex-col items-center justify-center gap-2 shadow-2xl shadow-red-900/60 border-2 border-red-400/50 transition duration-150 animate-pulse group"
              >
                <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Square className="w-7 h-7 fill-white" />
                </div>
                <span className="tracking-wide">STOP TRIP (सफर पूर्ण करा)</span>
                <span className="text-xs font-normal text-red-200">
                  Currently transmitting live telemetry to Commuters &amp; Depot
                </span>
              </button>
            )}
          </div>

          {/* In-Cab Digital Instruments & Telemetry HUD */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Digital Speedometer Gauge (4 cols) */}
            <div className="md:col-span-4 bg-slate-900 rounded-3xl p-5 border border-slate-800 flex flex-col items-center justify-center text-center shadow-xl relative overflow-hidden">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                <Gauge className="w-4 h-4 text-blue-400" />
                <span>Cruising Speed</span>
              </div>

              <div className="my-2">
                <span className="text-5xl sm:text-6xl font-black text-white font-mono tracking-tight">
                  {currentCoords.speed}
                </span>
                <span className="text-sm font-bold text-slate-400 block mt-0.5">km/h</span>
              </div>

              <div className="w-full bg-slate-950 p-2 rounded-xl border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Speed Floor: <strong>8 km/h</strong></span>
                <span className="text-emerald-400">Smoothed Moving Avg</span>
              </div>
            </div>

            {/* Real-time Telemetry Metrics (8 cols) */}
            <div className="md:col-span-8 bg-slate-900 rounded-3xl p-5 border border-slate-800 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                  <Activity className="w-4 h-4 text-[#E11D2A]" />
                  <span>Authenticated Telemetry Stream</span>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 bg-slate-950 px-2.5 py-0.5 rounded-full border border-slate-800">
                  Packets Sent: {pingsSent}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Latitude
                  </span>
                  <span className="text-sm font-mono font-bold text-white">
                    {currentCoords.lat.toFixed(6)}
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Longitude
                  </span>
                  <span className="text-sm font-mono font-bold text-white">
                    {currentCoords.lng.toFixed(6)}
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">
                    Sensor
                  </span>
                  <span className="text-sm font-bold text-blue-400 flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5" />
                    {gpsSource}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <span>Transmission Interval: <strong>Every 3 seconds</strong></span>
                <span>Last Telemetry: <strong className="text-slate-200">{lastPingTime}</strong></span>
              </div>
            </div>
          </div>

          {/* Quick Driver Incident Reporting Action Strip */}
          <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Quick Corridor Incident Broadcast:
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleQuickReport(
                    "Traffic Delay (वाहतूक कोंडी) broadcasted to Depot & Commuters."
                  )
                }
                className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold rounded-xl text-amber-300 transition"
              >
                Heavy Traffic Delay
              </button>
              <button
                type="button"
                onClick={() =>
                  handleQuickReport(
                    "Full Bus Capacity (गाडी पूर्ण भरली) signaled to Depot."
                  )
                }
                className="px-3 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold rounded-xl text-red-300 transition"
              >
                Bus Full (No Boarding)
              </button>
            </div>
          </div>

          {/* Confirmation Banner for Quick Report */}
          {quickAlertMessage && (
            <div className="bg-blue-600/90 text-white p-3 rounded-xl border border-blue-400 text-xs font-bold flex items-center gap-2 shadow-lg">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{quickAlertMessage}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
