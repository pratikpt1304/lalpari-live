"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Stop,
  BusState,
  DEFAULT_STOPS,
  DEFAULT_BUSES,
} from "../../config";
import {
  Bus,
  Clock,
  Users,
  MapPin,
  Volume2,
  Locate,
  ArrowLeft,
  ChevronRight,
  Compass,
  AlertTriangle,
  RotateCw,
  Ticket,
} from "lucide-react";
import TopNav from "../../components/TopNav";
import { useLanguage } from "../../lib/LanguageContext";
import { subscribeTransitState } from "../../lib/firebaseTransit";

// Dynamic import of Leaflet map (client-only)
const TransitMap = dynamic(() => import("../../components/TransitMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[360px] bg-slate-900 rounded-2xl flex flex-col items-center justify-center text-slate-400 p-6 border border-slate-800">
      <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mb-3" />
      <span className="text-sm font-bold text-slate-200">नकाशा लोड होत आहे... (Loading Map)</span>
    </div>
  ),
});

export default function CommuterLivePage() {
  const { t, language, formatStopName, isSpeaking, speakAnnouncement } = useLanguage();
  const [stops, setStops] = useState<Stop[]>(DEFAULT_STOPS);
  const [buses, setBuses] = useState<Record<string, BusState>>(DEFAULT_BUSES);
  const [selectedStopId, setSelectedStopId] = useState<string>("STOP_2"); // Default: Delhi Naka
  const [direction, setDirection] = useState<"UP" | "DOWN">("UP"); // UP: ST Stand -> College, DOWN: College -> ST Stand
  const [viewMode, setViewMode] = useState<"MAP" | "TIMELINE">("MAP");
  const [detectingGps, setDetectingGps] = useState<boolean>(false);
  const [nearestNotice, setNearestNotice] = useState<string | null>(null);
  const [corridorAlerts, setCorridorAlerts] = useState<any[]>([]);

  // Real-time Firebase Sync
  useEffect(() => {
    const unsubscribe = subscribeTransitState((snapshot) => {
      if (snapshot.stops && snapshot.stops.length > 0) setStops(snapshot.stops);
      if (snapshot.buses && Object.keys(snapshot.buses).length > 0) setBuses(snapshot.buses);
      if (snapshot.alerts && snapshot.alerts.length > 0) setCorridorAlerts(snapshot.alerts);
    });
    return () => unsubscribe();
  }, []);

  // Distance calculator helper
  const getHaversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // 1-Tap Find Nearest Stop
  const handleFindNearestStop = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      alert("तुमच्या मोबाईलमध्ये GPS सपोर्ट नाही.");
      return;
    }

    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetectingGps(false);
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        let minDistance = Infinity;
        let closestStop = stops[0];

        for (const stop of stops) {
          const dist = getHaversineMeters(userLat, userLng, stop.lat, stop.lng);
          if (dist < minDistance) {
            minDistance = dist;
            closestStop = stop;
          }
        }

        if (closestStop) {
          setSelectedStopId(closestStop.id);
          const stopTitle = formatStopName(closestStop.name);
          const notice =
            language === "mr"
              ? `तुमच्या सर्वात जवळचा थांबा: ${stopTitle} (${minDistance}m)`
              : `Nearest Stop: ${closestStop.name} (${minDistance}m away)`;
          setNearestNotice(notice);

          // Audio spoken feedback
          speakAnnouncement(
            language === "mr"
              ? `तुमच्या सर्वात जवळचा थांबा ${stopTitle} निवडला आहे.`
              : `Selected nearest stop: ${closestStop.name}.`
          );

          setTimeout(() => setNearestNotice(null), 5000);
        }
      },
      () => {
        setDetectingGps(false);
        alert("कृपया लोकेशन / GPS सुरू करा.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const selectedStop = stops.find((s) => s.id === selectedStopId) || stops[0];
  const busList = Object.values(buses);
  const activeBus = busList[0] || DEFAULT_BUSES["MH-17-4521"];
  const etaMinutes = activeBus?.etas?.[selectedStopId] ?? 3;
  const occupancy = Math.round(activeBus?.occupancy_pct ?? 45);
  const crowdLevel = activeBus?.crowd_level || "GREEN";

  // Spoken Marathi Audio helper
  const handlePlayVoice = () => {
    const minutes = Math.max(1, Math.round(etaMinutes));
    const stopTitle = formatStopName(selectedStop.name);
    const crowdWord =
      crowdLevel === "GREEN"
        ? "जागा उपलब्ध आहे"
        : crowdLevel === "YELLOW"
        ? "मध्यम गर्दी आहे"
        : "गाडी पूर्ण भरली आहे";

    const speechText =
      language === "mr"
        ? `लक्ष द्या! संगमनेर ते अमृतवाहिनी कॉलेज लालपरी बस क्रमांक ${activeBus.bus_id}, ${minutes} मिनिटांत ${stopTitle} येथे पोहोचत आहे. गाडीत ${crowdWord}.`
        : `Attention passengers. Bus ${activeBus.bus_id} is arriving at ${selectedStop.name} in ${minutes} minutes. ${crowdWord}.`;

    speakAnnouncement(speechText);
  };

  // Direction-based stop sorting
  const orderedStops =
    direction === "UP"
      ? [...stops].sort((a, b) => a.sequence - b.sequence)
      : [...stops].sort((a, b) => b.sequence - a.sequence);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <TopNav />

      {/* Clean Route Selector Bar */}
      <div className="bg-[#0F172A] border-b border-slate-800 px-4 py-3 sticky top-[48px] z-30 shadow-md">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 transition border border-slate-800 shrink-0"
              title="मागे जा (Home)"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                <h1 className="text-base sm:text-lg font-black text-white">
                  संगमनेर ⇄ अमृतवाहिनी कॉलेज (रूट १)
                </h1>
              </div>
              <span className="text-xs text-slate-400">
                LalPari MSRTC &bull; संगमनेर एसटी आगार &bull; ६ थांबे
              </span>
            </div>
          </div>

          {/* Simple Direction Switcher */}
          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setDirection("UP")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                direction === "UP"
                  ? "bg-[#E11D2A] text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ➡️ कॉलेजकडे (To AVCOE)
            </button>
            <button
              type="button"
              onClick={() => setDirection("DOWN")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                direction === "DOWN"
                  ? "bg-[#E11D2A] text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ⬅️ स्टँडकडे (To ST Stand)
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-5 space-y-4">
        {/* Nearest Stop Toast Notice */}
        {nearestNotice && (
          <div className="bg-emerald-600 text-white p-3 rounded-2xl border border-emerald-400 text-xs font-bold flex items-center justify-between shadow-xl animate-bounce">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0 text-white" />
              <span>{nearestNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNearestNotice(null)}
              className="text-[11px] underline opacity-90 hover:opacity-100"
            >
              ठीक आहे
            </button>
          </div>
        )}

        {/* Driver Delay Notification if any */}
        {corridorAlerts.length > 0 && (
          <div className="bg-amber-600/90 text-white p-3 rounded-2xl border border-amber-400 text-xs font-bold flex items-center gap-2.5 shadow-lg">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-200" />
            <div>
              <span className="block font-black text-amber-100 uppercase text-[10px]">
                वाहतूक सूचना (Traffic Notice)
              </span>
              <span>{corridorAlerts[0].message}</span>
            </div>
          </div>
        )}

        {/* 1. MAIN LIVE BUS STATUS CARD (Simple & Logical) */}
        <div className="bg-slate-900 rounded-3xl p-4 sm:p-6 border-2 border-slate-800 shadow-2xl space-y-4">
          {/* Top row: Select Your Stop + GPS Auto-detect */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-800">
            <div className="flex-1">
              <label htmlFor="commuter-stop-select" className="text-xs font-bold text-slate-400 uppercase tracking-wide block mb-1.5">
                तुम्ही कोणत्या थांब्यावर उभे आहात? (Choose Your Stop)
              </label>
              <div className="relative">
                <select
                  id="commuter-stop-select"
                  value={selectedStopId}
                  onChange={(e) => setSelectedStopId(e.target.value)}
                  className="w-full bg-slate-950 text-white border-2 border-slate-700 hover:border-slate-500 rounded-2xl py-3 px-4 text-sm sm:text-base font-black focus:ring-2 focus:ring-[#E11D2A] focus:outline-none cursor-pointer"
                >
                  {orderedStops.map((stop) => (
                    <option key={stop.id} value={stop.id} className="bg-slate-900 text-white py-1">
                      {stop.sequence}. {formatStopName(stop.name)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* GPS 1-Tap Button */}
            <div className="sm:self-end">
              <button
                type="button"
                onClick={handleFindNearestStop}
                disabled={detectingGps}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-2xl transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 border border-emerald-400/40"
              >
                <Locate className={`w-4 h-4 ${detectingGps ? "animate-spin text-white" : ""}`} />
                <span>{detectingGps ? "शोधत आहे..." : "माझ्या जवळचा थांबा (Nearest Stop)"}</span>
              </button>
            </div>
          </div>

          {/* Main Arrival Countdown & Bus Visual */}
          <div className="bg-gradient-to-br from-slate-950 to-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Bus Info */}
            <div className="flex items-center space-x-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center shadow-xl border-2 border-red-400/40 shrink-0">
                <Bus className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black text-white">{activeBus.bus_id}</span>
                  <span className="text-xs bg-red-600/30 text-red-300 font-bold px-2 py-0.5 rounded-full border border-red-500/40">
                    लालपरी
                  </span>
                </div>
                <span className="text-xs text-slate-400 block mt-0.5">
                  पुढील थांबा: <strong className="text-slate-200">{formatStopName(activeBus.next_stop)}</strong>
                </span>
                <span className="text-xs text-slate-400 block">
                  वेग: <strong className="text-blue-400">{activeBus.speed} किमी/तास</strong>
                </span>
              </div>
            </div>

            {/* Arrival Time Big Display */}
            <div className="flex items-center justify-between md:justify-end gap-5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
              <div className="text-left md:text-right">
                <span className="text-xs font-bold text-slate-400 block">
                  {formatStopName(selectedStop.name)} येथे आगमन:
                </span>
                <div className="flex items-baseline md:justify-end gap-1.5 mt-0.5">
                  <span className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                    {etaMinutes <= 0.5 ? "आताच!" : `${etaMinutes.toFixed(1)}`}
                  </span>
                  <span className="text-sm font-bold text-emerald-400">
                    {etaMinutes <= 0.5 ? "" : "मिनिटात (mins)"}
                  </span>
                </div>
              </div>

              {/* 1-Tap Marathi Spoken Announcement */}
              <button
                type="button"
                onClick={handlePlayVoice}
                className={`p-3.5 rounded-2xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 shrink-0 ${
                  isSpeaking
                    ? "bg-amber-500 text-slate-950 animate-pulse shadow-lg"
                    : "bg-red-600 hover:bg-red-500 text-white active:scale-95 shadow-lg shadow-red-950/60"
                }`}
                title="मराठीत ऐका"
              >
                <Volume2 className={`w-5 h-5 ${isSpeaking ? "animate-spin" : ""}`} />
                <span className="text-[11px] font-black">{isSpeaking ? "ऐकत आहे..." : "ऐका (Voice)"}</span>
              </button>
            </div>
          </div>

          {/* 3 Quick Facts: Crowd Status, Ticket Fare, Distance */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Crowd Level */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  crowdLevel === "GREEN"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : crowdLevel === "YELLOW"
                    ? "bg-amber-500/20 text-amber-400"
                    : "bg-red-500/20 text-red-400"
                }`}
              >
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">गाडीत गर्दी (Crowd)</span>
                <span
                  className={`text-xs font-black ${
                    crowdLevel === "GREEN"
                      ? "text-emerald-400"
                      : crowdLevel === "YELLOW"
                      ? "text-amber-400"
                      : "text-red-400"
                  }`}
                >
                  {crowdLevel === "GREEN"
                    ? "जागा उपलब्ध (Seats Available)"
                    : crowdLevel === "YELLOW"
                    ? "मध्यम गर्दी (Moderate)"
                    : "पूर्ण भरली (Full)"}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  {activeBus.boarded} प्रवासी / {activeBus.capacity} क्षमता
                </span>
              </div>
            </div>

            {/* Ticket Fare */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">अंदाजे भाडे (Fare)</span>
                <span className="text-sm font-black text-white">₹१० (विद्यार्थी पास ग्राह्य)</span>
                <span className="text-[10px] text-slate-500 block">कॅश किंवा UPI ने द्या</span>
              </div>
            </div>

            {/* Route Status */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">थेट स्थिती (Status)</span>
                <span className="text-xs font-black text-emerald-400 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  मार्ग सुरू आहे (Live)
                </span>
                <span className="text-[10px] text-slate-500 block">संगमनेर आगार नियंत्रण कक्ष</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. VIEW SWITCHER: MAP vs STOPS LIST */}
        <div className="flex items-center justify-between bg-slate-900 p-2 rounded-2xl border border-slate-800">
          <span className="text-xs font-bold text-slate-300 ml-2">
            बस कोठे पोहोचली आहे? (Where is the Bus?)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("MAP")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                viewMode === "MAP"
                  ? "bg-[#E11D2A] text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>नकाशा (Map)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("TIMELINE")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                viewMode === "TIMELINE"
                  ? "bg-[#E11D2A] text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>थांब्यांची यादी (Stops List)</span>
            </button>
          </div>
        </div>

        {/* VIEW 1: MAP VIEW */}
        {viewMode === "MAP" && (
          <div className="bg-slate-900 rounded-3xl p-3 border border-slate-800 shadow-xl overflow-hidden min-h-[420px] sm:min-h-[500px] flex flex-col">
            <div className="flex-1 w-full rounded-2xl overflow-hidden border border-slate-800 min-h-[380px] relative">
              <TransitMap
                stops={stops}
                buses={buses}
                selectedStopId={selectedStopId}
                onSelectStop={(id) => setSelectedStopId(id)}
                height="100%"
                zoomLevel={13}
              />
            </div>
            <div className="mt-2 text-center text-xs text-slate-400">
              लालपरी बसचा आयकॉन थेट चालताना दिसेल. थांब्यावर क्लिक करून वेळ पाहू शकता.
            </div>
          </div>
        )}

        {/* VIEW 2: STOPS LIST (Where is my train style) */}
        {viewMode === "TIMELINE" && (
          <div className="bg-slate-900 rounded-3xl p-4 sm:p-6 border border-slate-800 shadow-xl space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              संगमनेर ते अमृतवाहिनी कॉलेज — सर्व ६ थांबे
            </div>

            <div className="space-y-2">
              {orderedStops.map((stop, idx) => {
                const isSelected = stop.id === selectedStopId;
                const isBusApproachingThis = activeBus.next_stop_id === stop.id;
                const stopEta = activeBus.etas?.[stop.id];

                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => setSelectedStopId(stop.id)}
                    className={`w-full p-3.5 rounded-2xl border text-left transition flex items-center justify-between ${
                      isSelected
                        ? "bg-red-600/20 border-red-500 text-white shadow-lg shadow-red-950/50"
                        : "bg-slate-950 hover:bg-slate-800 border-slate-800/80 text-slate-300"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                          isSelected
                            ? "bg-red-600 text-white"
                            : isBusApproachingThis
                            ? "bg-emerald-500 text-white animate-bounce"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <span className="text-sm font-bold block">{formatStopName(stop.name)}</span>
                        <span className="text-[11px] text-slate-400">{stop.name}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      {isBusApproachingThis ? (
                        <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
                          <Bus className="w-3.5 h-3.5" />
                          गाडी येथे येत आहे
                        </span>
                      ) : stopEta !== undefined && stopEta > 0 ? (
                        <span className="text-xs font-bold font-mono text-blue-400">
                          ~{stopEta.toFixed(1)} मिनिटात
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">थांबा सुटला</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
