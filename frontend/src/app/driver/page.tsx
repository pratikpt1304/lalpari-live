"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bus,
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
  Battery,
  WifiOff,
  Crosshair,
  Siren,
  Wrench,
  Stethoscope,
  X,
  SunMedium,
  Compass,
  Users,
} from "lucide-react";
import TopNav from "../../components/TopNav";
import {
  updateDriverLocation,
  broadcastIncidentAlert,
  checkGeofence,
  broadcastEmergencySos,
  setDriverTripState,
  advanceBusToStop,
  updateDriverOccupancy,
  subscribeTransitState,
} from "../../lib/firebaseTransit";
import { DEFAULT_STOPS, getDriverWebSocketUrl } from "../../config";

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
  const [gpsSource, setGpsSource] = useState<"DEVICE_GPS" | "SIMULATED">("SIMULATED");
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(null);
  const [tripStartTime, setTripStartTime] = useState<Date | null>(null);
  const [soundEffects, setSoundEffects] = useState<boolean>(true);
  const [quickAlertMessage, setQuickAlertMessage] = useState<string | null>(null);

  // Conductor Passenger Occupancy State
  const [driverOccupancy, setDriverOccupancy] = useState<number>(64);
  const [occupancyNotice, setOccupancyNotice] = useState<string | null>(null);

  // Real-world production states
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineBufferCount, setOfflineBufferCount] = useState<number>(0);
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [geofenceAlert, setGeofenceAlert] = useState<{ name: string; dist: number } | null>(null);
  const [showSosModal, setShowSosModal] = useState<boolean>(false);
  const [sosStatus, setSosStatus] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<any>(null);
  const coordsRef = useRef(currentCoords);
  const wakeLockRef = useRef<any>(null);
  const lastGeofenceStopRef = useRef<string | null>(null);
  const gpsSourceRef = useRef<"DEVICE_GPS" | "SIMULATED">(gpsSource);
  const simStepRef = useRef<number>(0);

  coordsRef.current = currentCoords;
  gpsSourceRef.current = gpsSource;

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

  // Screen WakeLock management (keeps screen awake during driving)
  const requestWakeLock = async () => {
    try {
      if (typeof navigator !== "undefined" && "wakeLock" in navigator) {
        const lock = await (navigator as any).wakeLock.request("screen");
        wakeLockRef.current = lock;
        setWakeLockActive(true);
        lock.addEventListener("release", () => {
          setWakeLockActive(false);
        });
      }
    } catch (err) {
      console.warn("WakeLock request note:", err);
    }
  };

  const releaseWakeLock = async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch (e) {}
      wakeLockRef.current = null;
    }
    setWakeLockActive(false);
  };

  // Re-acquire WakeLock if screen visibility changes during active trip
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === "visible" && tripActive) {
        await requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [tripActive]);

  // Battery status listener
  useEffect(() => {
    if (typeof navigator !== "undefined" && "getBattery" in navigator) {
      (navigator as any)
        .getBattery()
        .then((batt: any) => {
          setBatteryLevel(Math.round(batt.level * 100));
          const update = () => setBatteryLevel(Math.round(batt.level * 100));
          batt.addEventListener("levelchange", update);
        })
        .catch(() => {});
    }
  }, []);

  // Online / Offline network status & offline buffer auto-flush
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      try {
        const stored = localStorage.getItem("lalpari_offline_gps");
        if (stored) {
          const points = JSON.parse(stored);
          if (Array.isArray(points) && points.length > 0) {
            const latest = points[points.length - 1];
            await updateDriverLocation(busId, latest.lat, latest.lng, latest.speed, DEFAULT_STOPS);
          }
          localStorage.removeItem("lalpari_offline_gps");
          setOfflineBufferCount(0);
        }
      } catch (e) {
        console.warn("Offline buffer flush warning:", e);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [busId]);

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

  // Keep driver occupancy in sync with Firebase RTDB
  useEffect(() => {
    const unsubscribe = subscribeTransitState((snapshot) => {
      const b = snapshot.buses?.[busId];
      if (b && typeof b.occupancy_pct === "number") {
        setDriverOccupancy(Math.round(b.occupancy_pct));
      }
    });
    return () => unsubscribe();
  }, [busId]);

  // Guaranteed unmount cleanup for interval timers, watchPosition, websocket, and wakelock
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  const toggleGpsMode = (mode: "DEVICE_GPS" | "SIMULATED") => {
    setGpsSource(mode);
    gpsSourceRef.current = mode;
    playBeep(mode === "SIMULATED" ? 523 : 659, "sine", 0.12);
    if (mode === "SIMULATED") {
      if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setGpsAccuracy(null);
    } else if (tripActive) {
      startDeviceGpsWatch();
    }
  };

  const startDeviceGpsWatch = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGpsSource("SIMULATED");
      gpsSourceRef.current = "SIMULATED";
      return;
    }
    try {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (gpsSourceRef.current !== "DEVICE_GPS") return;
          const rawSpeed = pos.coords.speed;
          const speedKmh = rawSpeed !== null && rawSpeed !== undefined && !isNaN(rawSpeed) ? Math.max(0, Math.round(rawSpeed * 3.6)) : 0;
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          setCurrentCoords({
            lat,
            lng,
            speed: speedKmh,
          });
          if (pos.coords.accuracy) {
            setGpsAccuracy(Math.round(pos.coords.accuracy));
          }

          const geofence = checkGeofence(lat, lng, DEFAULT_STOPS);
          if (geofence.insideGeofence && geofence.stop) {
            if (lastGeofenceStopRef.current !== geofence.stop.id) {
              lastGeofenceStopRef.current = geofence.stop.id;
              setGeofenceAlert({ name: geofence.stop.name, dist: geofence.distanceMeters });
              playBeep(880, "sine", 0.18);
              setTimeout(() => playBeep(1174, "triangle", 0.35), 200);
            }
          } else {
            lastGeofenceStopRef.current = null;
          }
        },
        (err) => {
          console.warn("Geolocation warning, falling back to simulated corridor:", err.message);
          setGpsSource("SIMULATED");
          gpsSourceRef.current = "SIMULATED";
        },
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
      );
      watchIdRef.current = watchId;
    } catch (err) {
      setGpsSource("SIMULATED");
      gpsSourceRef.current = "SIMULATED";
    }
  };

  const handleSetOccupancy = async (newPct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(newPct)));
    setDriverOccupancy(clamped);
    playBeep(clamped > 80 ? 220 : 587, "sine", 0.15);
    const badge = clamped < 50 ? "GREEN" : clamped <= 80 ? "YELLOW" : "RED";
    setOccupancyNotice(`Occupancy: ${clamped}% (${Math.round((clamped / 100) * 50)}/50) • Crowd: ${badge}`);
    try {
      await updateDriverOccupancy(busId, clamped);
    } catch (e) {
      console.warn("Occupancy update warning:", e);
    }
    setTimeout(() => setOccupancyNotice(null), 3500);
  };

  const startTrip = async () => {
    playBeep(659, "triangle", 0.25);
    setTripActive(true);
    setTripStartTime(new Date());

    // Acquire Screen WakeLock
    await requestWakeLock();

    // In SIMULATED mode, start from the active stop or beginning
    if (gpsSourceRef.current === "SIMULATED") {
      const startStop = DEFAULT_STOPS[Math.floor(simStepRef.current) % DEFAULT_STOPS.length];
      coordsRef.current = {
        lat: startStop.lat,
        lng: startStop.lng,
        speed: 26.0,
      };
      setCurrentCoords(coordsRef.current);
    }

    // IMMEDIATE Firebase Cloud Sync so Commuters & Depot see it the exact second button is pressed!
    try {
      await setDriverTripState(
        busId,
        true,
        "फेरी सुरू आहे (Trip Active)",
        coordsRef.current.lat,
        coordsRef.current.lng,
        DEFAULT_STOPS
      );
    } catch (e) {
      console.warn("Immediate trip start sync note:", e);
    }

    // Connect to local WebSocket backend if running locally; otherwise rely on Firebase Realtime Database
    const wsUrl = getDriverWebSocketUrl(busId, driverToken || "demo-driver-token");
    if (wsUrl) {
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setWsConnected(true);
        };

        ws.onclose = () => {
          setWsConnected(false);
        };

        ws.onerror = () => {
          setWsConnected(false);
        };
      } catch (e) {
        // Fallback gracefully to Firebase RTDB
      }
    }

    setWsConnected(true);

    // Geolocation API (Native Device GPS) if selected
    if (gpsSourceRef.current === "DEVICE_GPS") {
      startDeviceGpsWatch();
    }

    // 3-second GPS transmission loop (Smooth Sangamner corridor simulation or real GPS)
    const interval = setInterval(async () => {
      let lat = coordsRef.current.lat;
      let lng = coordsRef.current.lng;
      let spd = coordsRef.current.speed;

      // Simulated corridor progression along the 6 real Sangamner stops
      if (gpsSourceRef.current === "SIMULATED") {
        const total = DEFAULT_STOPS.length;
        simStepRef.current = (simStepRef.current + 0.15) % total;
        const step = simStepRef.current;
        const i1 = Math.floor(step);
        const i2 = (i1 + 1) % total;
        const frac = step - i1;
        const s1 = DEFAULT_STOPS[i1];
        const s2 = DEFAULT_STOPS[i2];
        lat = s1.lat + frac * (s2.lat - s1.lat);
        lng = s1.lng + frac * (s2.lng - s1.lng);
        spd = 26.0 + Math.round((Math.sin(step * 4) * 4) * 10) / 10;
        setCurrentCoords({ lat, lng, speed: spd });

        // Proximity geofence check (<120m)
        const geofence = checkGeofence(lat, lng, DEFAULT_STOPS);
        if (geofence.insideGeofence && geofence.stop) {
          if (lastGeofenceStopRef.current !== geofence.stop.id) {
            lastGeofenceStopRef.current = geofence.stop.id;
            setGeofenceAlert({ name: geofence.stop.name, dist: geofence.distanceMeters });
            playBeep(880, "sine", 0.18);
            setTimeout(() => playBeep(1174, "triangle", 0.35), 200);
          }
        } else {
          lastGeofenceStopRef.current = null;
        }
      }

      // Check online connectivity
      const onlineNow = typeof navigator !== "undefined" ? navigator.onLine : true;

      if (!onlineNow) {
        // Offline Dead-Zone GPS Buffering
        try {
          const stored = localStorage.getItem("lalpari_offline_gps");
          const buffer = stored ? JSON.parse(stored) : [];
          buffer.push({ lat, lng, speed: spd, ts: Date.now() });
          if (buffer.length > 50) buffer.shift();
          localStorage.setItem("lalpari_offline_gps", JSON.stringify(buffer));
          setOfflineBufferCount(buffer.length);
        } catch (e) {}
      } else {
        // Always write to Firebase Cloud Realtime Database (instantly connects all portals!)
        try {
          await updateDriverLocation(busId, lat, lng, spd, DEFAULT_STOPS);
          setWsConnected(true);
          if (offlineBufferCount > 0) {
            localStorage.removeItem("lalpari_offline_gps");
            setOfflineBufferCount(0);
          }
        } catch (err) {
          console.warn("RTDB write warning:", err);
        }
      }

      // Send to local backend WS if active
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

  const stopTrip = async () => {
    playBeep(330, "sine", 0.3);
    setTripActive(false);
    setWsConnected(false);
    setGeofenceAlert(null);

    // Release Screen WakeLock
    await releaseWakeLock();

    // IMMEDIATE Firebase Cloud Sync so Commuters & Depot see trip stopped!
    try {
      await setDriverTripState(
        busId,
        false,
        "स्थानकावर थांबलेली (At Stand)",
        coordsRef.current.lat,
        coordsRef.current.lng,
        DEFAULT_STOPS
      );
    } catch (e) {
      console.warn("Immediate trip stop sync note:", e);
    }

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

  const handleArriveAtStop = async (stopId: string, stopName: string) => {
    playBeep(880, "sine", 0.18);
    setTimeout(() => playBeep(1174, "triangle", 0.35), 200);
    const stopIdx = DEFAULT_STOPS.findIndex((s) => s.id === stopId);
    if (stopIdx !== -1) {
      simStepRef.current = stopIdx;
      const target = DEFAULT_STOPS[stopIdx];
      coordsRef.current = {
        lat: target.lat,
        lng: target.lng,
        speed: tripActive ? 24.0 : 0,
      };
      setCurrentCoords(coordsRef.current);
    }
    setGeofenceAlert({ name: stopName, dist: 0 });
    try {
      await advanceBusToStop(busId, stopId, DEFAULT_STOPS);
    } catch (e) {
      console.warn("Advance stop error:", e);
    }
    setTimeout(() => setGeofenceAlert(null), 5000);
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

  const handleTriggerSos = async (
    type: "BREAKDOWN" | "MEDICAL" | "TRAFFIC" | "ACCIDENT",
    note: string
  ) => {
    playBeep(220, "sawtooth", 0.4);
    setShowSosModal(false);
    setSosStatus(`🚨 SOS Broadcasted: ${type} - Sangamner Depot alerted with live GPS!`);
    try {
      await broadcastEmergencySos(busId, type, note, currentCoords.lat, currentCoords.lng);
    } catch (e) {
      console.warn("SOS broadcast error:", e);
    }
    setTimeout(() => setSosStatus(null), 8000);
  };

  useEffect(() => {
    return () => {
      releaseWakeLock();
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
        <TopNav />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border-2 border-slate-200 p-8 rounded-3xl text-center max-w-sm w-full shadow-xl">
            <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-900">Verifying Driver Session...</p>
            <p className="text-xs text-slate-500 mt-1">Connecting to authenticated cockpit</p>
          </div>
        </div>
      </div>
    );
  }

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

      {/* Main Cockpit Layout */}
      <div className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-6 flex flex-col justify-center">
        <div className="space-y-4">
          {/* Top Bar: Vehicle Profile + Real-World Hardware Status */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border-2 border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center shadow-lg border border-red-400/30 shrink-0">
                <Bus className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {busId}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-full font-bold">
                    <Lock className="w-3 h-3 text-amber-700" />
                    Demo Feeder Fleet
                  </span>
                </div>
                <span className="text-xs text-slate-500 block mt-0.5">
                  Sangamner ST Stand ➔ Amrutvahini College (6 Stops Corridor)
                </span>
              </div>
            </div>

            {/* Hardware & Diagnostics Status Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Screen WakeLock Indicator */}
              <div
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border transition ${
                  wakeLockActive
                    ? "bg-amber-100 text-amber-800 border-amber-300 shadow-sm"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                }`}
                title="Prevents phone screen from turning off while driving"
              >
                <SunMedium className={`w-3.5 h-3.5 ${wakeLockActive ? "text-amber-600 animate-spin-slow" : ""}`} />
                <span>{wakeLockActive ? "SCREEN AWAKE" : "SCREEN AUTO"}</span>
              </div>

              {/* Battery Indicator */}
              {batteryLevel !== null && (
                <div className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1.5">
                  <Battery className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{batteryLevel}%</span>
                </div>
              )}

              {/* Online / Offline Buffer Indicator */}
              <div
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border ${
                  isOnline
                    ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                    : "bg-rose-100 text-rose-800 border-rose-300"
                }`}
              >
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                    <span>4G ONLINE</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-rose-600" />
                    <span>OFFLINE ({offlineBufferCount} BUFFERED)</span>
                  </>
                )}
              </div>

              {/* Sound Toggle */}
              <button
                type="button"
                onClick={() => setSoundEffects(!soundEffects)}
                className="p-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900"
                title="Toggle sound effects"
              >
                {soundEffects ? (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Automatic Geofence Arrival Banner */}
          {geofenceAlert && (
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white p-4 rounded-2xl border-2 border-emerald-400 flex items-center justify-between shadow-2xl animate-bounce">
              <div className="flex items-center gap-3">
                <MapPin className="w-6 h-6 text-white shrink-0 animate-pulse" />
                <div>
                  <span className="text-[10px] uppercase font-mono font-bold tracking-wider bg-black/30 px-2 py-0.5 rounded">
                    AUTOMATIC GEOFENCE TRIGGER (&lt;120m)
                  </span>
                  <p className="text-base sm:text-lg font-black mt-0.5">
                    Arrived at {geofenceAlert.name}!
                  </p>
                  <p className="text-xs text-emerald-100">
                    Distance: {geofenceAlert.dist}m &bull; Audio chime played &amp; ETAs updated for waiting commuters.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGeofenceAlert(null)}
                className="p-1.5 bg-white/20 rounded-xl hover:bg-white/30 text-white text-xs font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* GPS Telemetry Mode Selector (Demo Simulator vs Real Device GPS) */}
          <div className="bg-white rounded-2xl p-3 sm:p-4 border-2 border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-red-600" />
                लोकेशन स्रोत (Telemetry GPS Source):
              </span>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {gpsSource === "SIMULATED"
                  ? "🚌 संगमनेर कॉरिडॉर ऑटो-सिम्युलेटर सक्रिय (६ थांब्यांवरून आपोआप प्रवास करतो)"
                  : "🛰️ मोबाईलचे प्रत्यक्ष GPS सक्रिय (खऱ्या वाहनाच्या प्रवासासाठी)"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleGpsMode("SIMULATED")}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  gpsSource === "SIMULATED"
                    ? "bg-red-600 text-white shadow-md shadow-red-200"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                }`}
              >
                <span>🚌 Route Simulator (Demo)</span>
              </button>
              <button
                type="button"
                onClick={() => toggleGpsMode("DEVICE_GPS")}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  gpsSource === "DEVICE_GPS"
                    ? "bg-red-600 text-white shadow-md shadow-red-200"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200"
                }`}
              >
                <span>🛰️ Phone GPS</span>
              </button>
            </div>
          </div>

          {/* Giant Big Start/Stop Trip Button */}
          <div>
            {!tripActive ? (
              <button
                type="button"
                onClick={startTrip}
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 active:scale-[0.99] text-white font-black py-7 sm:py-8 rounded-3xl text-xl sm:text-2xl flex flex-col items-center justify-center gap-2 shadow-2xl shadow-emerald-900/50 border-2 border-emerald-400/50 transition duration-150 group"
              >
                <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Play className="w-8 h-8 fill-white translate-x-0.5" />
                </div>
                <span className="tracking-wide">START TRIP (सफर सुरू करा)</span>
                <span className="text-xs font-normal text-emerald-200">
                  Broadcast live GPS telemetry every 3s &bull; Screen awake &bull; Geofence auto-log
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopTrip}
                className="w-full bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:scale-[0.99] text-white font-black py-7 sm:py-8 rounded-3xl text-xl sm:text-2xl flex flex-col items-center justify-center gap-2 shadow-2xl shadow-red-900/60 border-2 border-red-400/50 transition duration-150 animate-pulse group"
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

          {/* In-Cab Driver Trip & GPS Status */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Real Trip Status Card (4 cols) */}
            <div className="md:col-span-4 bg-white rounded-3xl p-5 border-2 border-slate-200 flex flex-col justify-between shadow-sm">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                <Bus className="w-4 h-4 text-red-500" />
                <span>फेरी स्थिती (Trip Status)</span>
              </div>

              <div className="my-3">
                <span className={`text-xl font-black block ${tripActive ? "text-emerald-700" : "text-slate-800"}`}>
                  {tripActive ? "सफर सुरू आहे (LIVE)" : "सफर थांबलेली (IDLE)"}
                </span>
                <span className="text-xs text-slate-500 mt-1 block">
                  {tripActive
                    ? "प्रवाशांना नकाशावर थेट स्थान दिसत आहे"
                    : "सुरू करण्यासाठी वर दिलेले हिरवे बटण दाबा"}
                </span>
              </div>

              <div className="w-full bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                <span className="text-slate-500">मार्ग:</span>
                <span className="font-bold text-red-600">रूट १ (६ थांबे)</span>
              </div>
            </div>

            {/* Real-time Telemetry Metrics (8 cols) */}
            <div className="md:col-span-8 bg-white rounded-3xl p-5 border-2 border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Activity className="w-4 h-4 text-[#E11D2A]" />
                  <span>Authenticated Telemetry Stream</span>
                </div>
                <div className="flex items-center gap-2">
                  {gpsAccuracy !== null && (
                    <span className="text-[11px] font-mono text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200 flex items-center gap-1">
                      <Crosshair className="w-3 h-3 text-cyan-600" />
                      &plusmn;{gpsAccuracy}m
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Pings: {pingsSent}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                    Latitude
                  </span>
                  <span className="text-sm font-mono font-bold text-slate-900">
                    {currentCoords.lat.toFixed(6)}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                    Longitude
                  </span>
                  <span className="text-sm font-mono font-bold text-slate-900">
                    {currentCoords.lng.toFixed(6)}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 col-span-2 sm:col-span-1">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                    Sensor Mode
                  </span>
                  <span className="text-sm font-bold text-blue-700 flex items-center gap-1">
                    <Smartphone className="w-3.5 h-3.5" />
                    {gpsSource}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Transmission: <strong>3s Heartbeat</strong></span>
                <span>Last Fix: <strong className="text-slate-800">{lastPingTime}</strong></span>
              </div>
            </div>
          </div>

          {/* Real-time Conductor & Passenger Crowd Control */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-red-600" />
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  प्रवासी गर्दी व भारमान (Conductor & Passenger Control):
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-slate-700">
                  {driverOccupancy}% Capacity ({Math.round((driverOccupancy / 100) * 50)}/50 Seats)
                </span>
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase border ${
                    driverOccupancy < 50
                      ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                      : driverOccupancy <= 80
                      ? "bg-amber-100 text-amber-800 border-amber-300"
                      : "bg-rose-100 text-rose-800 border-rose-300 animate-pulse"
                  }`}
                >
                  {driverOccupancy < 50 ? "GREEN (कमी)" : driverOccupancy <= 80 ? "YELLOW (मध्यम)" : "RED (पूर्ण भरली)"}
                </span>
              </div>
            </div>

            {/* Quick Crowd Level Buttons & Step Increment */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => handleSetOccupancy(35)}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  driverOccupancy < 50
                    ? "bg-emerald-600 text-white border-emerald-700 shadow-sm"
                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                }`}
              >
                <span>🟢 Low (35%)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetOccupancy(65)}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  driverOccupancy >= 50 && driverOccupancy <= 80
                    ? "bg-amber-500 text-white border-amber-600 shadow-sm"
                    : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
                }`}
              >
                <span>🟡 Med (65%)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetOccupancy(88)}
                className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  driverOccupancy > 80
                    ? "bg-rose-600 text-white border-rose-700 shadow-sm animate-pulse"
                    : "bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200"
                }`}
                title="Triggers Emergency Audio Siren at Depot"
              >
                <span>🔴 Overload (88%)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetOccupancy(driverOccupancy + 10)}
                className="py-2 px-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition flex items-center justify-center gap-1"
              >
                <span>+5 Board 🚶</span>
              </button>
              <button
                type="button"
                onClick={() => handleSetOccupancy(driverOccupancy - 10)}
                className="py-2 px-2.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition flex items-center justify-center gap-1"
              >
                <span>-5 Deboard 🚪</span>
              </button>
            </div>

            {/* Occupancy Banner Notice */}
            {occupancyNotice && (
              <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{occupancyNotice}</span>
              </div>
            )}
          </div>

          {/* Real-time Stop Progression Strip (Driver 1-Tap Arrival Confirmation) */}
          <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-red-500" />
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  थांबा आगमन नोंदवा (Confirm Arrival at Stop):
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                {tripActive ? "थांब्यावर टॅप करून थेट प्रवाशांना कळवा" : "फेरी सुरू करा"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {DEFAULT_STOPS.map((stop, idx) => (
                <button
                  type="button"
                  key={stop.id}
                  disabled={!tripActive}
                  onClick={() => handleArriveAtStop(stop.id, stop.name)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    !tripActive
                      ? "bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed"
                      : "bg-slate-50 hover:bg-red-50 active:scale-95 border-slate-200 hover:border-red-400 text-slate-800 shadow-sm"
                  }`}
                >
                  <span className="text-[10px] font-mono text-slate-400 block mb-0.5">
                    थांबा ०{idx + 1}
                  </span>
                  <span className="text-xs font-bold block truncate">
                    {stop.name}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-bold block mt-1">
                    {tripActive ? "येथे आलो 📍" : "बंद"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Incident Reporting Action Strip & Big SOS Trigger */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Quick delays (8 cols) */}
            <div className="sm:col-span-8 bg-white rounded-2xl p-4 border-2 border-slate-200 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Quick Corridor Broadcast:
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReport(
                      "Traffic Delay (वाहतूक कोंडी) broadcasted to Depot & Commuters."
                    )
                  }
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold rounded-xl text-amber-900 transition"
                >
                  Heavy Traffic
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReport(
                      "Full Bus Capacity (गाडी पूर्ण भरली) signaled to Depot."
                    )
                  }
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold rounded-xl text-red-900 transition"
                >
                  Bus Full
                </button>
              </div>
            </div>

            {/* High-Priority SOS Trigger Button (4 cols) */}
            <div className="sm:col-span-4">
              <button
                type="button"
                onClick={() => setShowSosModal(true)}
                className="w-full h-full min-h-[50px] bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 active:scale-95 text-white font-black text-sm px-4 py-3 rounded-2xl border-2 border-red-400 flex items-center justify-center gap-2 shadow-xl shadow-red-950/60 transition"
              >
                <Siren className="w-5 h-5 text-white animate-bounce" />
                <span>EMERGENCY SOS / मदत</span>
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

          {/* SOS Distress Confirmation Banner */}
          {sosStatus && (
            <div className="bg-red-600 text-white p-4 rounded-2xl border-2 border-red-300 text-sm font-black flex items-center gap-3 shadow-2xl animate-pulse">
              <Siren className="w-6 h-6 shrink-0" />
              <span>{sosStatus}</span>
            </div>
          )}
        </div>
      </div>

      {/* Emergency SOS Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-red-500/80 rounded-3xl p-6 max-w-lg w-full text-white shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center">
                  <Siren className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-black">Driver Emergency Distress (SOS)</h3>
                  <p className="text-xs text-slate-400">Direct instant alert to Sangamner Depot Control</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSosModal(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Select the situation below to transmit immediate distress coordinates, bus ID <strong>{busId}</strong>, and initiate emergency depot dispatch:
            </p>

            <div className="space-y-3">
              {/* Option 1: Mechanical Breakdown */}
              <button
                type="button"
                onClick={() =>
                  handleTriggerSos(
                    "BREAKDOWN",
                    "Mechanical engine breakdown or tire puncture on corridor. Need technical towing/maintenance."
                  )
                }
                className="w-full text-left p-4 rounded-2xl bg-slate-950 hover:bg-red-950/40 border-2 border-slate-800 hover:border-red-500/80 transition flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Wrench className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-sm font-bold text-white block">
                    Vehicle Breakdown / गाडी बंद / पंक्चर
                  </span>
                  <span className="text-xs text-slate-400">
                    Engine failure, brake issue, or flat tire halting transit.
                  </span>
                </div>
              </button>

              {/* Option 2: Medical Emergency */}
              <button
                type="button"
                onClick={() =>
                  handleTriggerSos(
                    "MEDICAL",
                    "Passenger medical emergency in transit. Immediate ambulance / first aid assistance requested."
                  )
                }
                className="w-full text-left p-4 rounded-2xl bg-slate-950 hover:bg-red-950/40 border-2 border-slate-800 hover:border-red-500/80 transition flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Stethoscope className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-sm font-bold text-white block">
                    Medical Emergency / वैद्यकीय मदत
                  </span>
                  <span className="text-xs text-slate-400">
                    Commuter health crisis, fainting, or medical intervention needed.
                  </span>
                </div>
              </button>

              {/* Option 3: Highway Accident / Road Blocked */}
              <button
                type="button"
                onClick={() =>
                  handleTriggerSos(
                    "ACCIDENT",
                    "Highway blocked due to accident/protest near corridor. Transit obstructed."
                  )
                }
                className="w-full text-left p-4 rounded-2xl bg-slate-950 hover:bg-red-950/40 border-2 border-slate-800 hover:border-red-500/80 transition flex items-center gap-4 group"
              >
                <div className="w-12 h-12 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-sm font-bold text-white block">
                    Route Blocked / Accident / रस्ता बंद
                  </span>
                  <span className="text-xs text-slate-400">
                    Road obstruction or collision requiring traffic rerouting.
                  </span>
                </div>
              </button>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSosModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel / मागे जा
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
