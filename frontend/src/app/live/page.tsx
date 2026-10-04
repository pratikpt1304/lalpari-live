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
  Ticket,
} from "lucide-react";
import TopNav from "../../components/TopNav";
import { useLanguage } from "../../lib/LanguageContext";
import { subscribeTransitState } from "../../lib/firebaseTransit";

// Dynamic import of Leaflet map (client-only)
const TransitMap = dynamic(() => import("../../components/TransitMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[360px] bg-white rounded-2xl flex flex-col items-center justify-center text-slate-500 p-6 border border-slate-200">
      <div className="w-10 h-10 border-2 border-red-500 border-t-transparent rounded-full animate-spin mb-3" />
      <span className="text-sm font-bold text-slate-800">
        Loading Map / नकाशा लोड होत आहे...
      </span>
    </div>
  ),
});

export default function CommuterLivePage() {
  const { t, language, formatStopName, isSpeaking, speakAnnouncement } = useLanguage();
  const isMr = language === "mr";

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
      alert(isMr ? "तुमच्या मोबाईलमध्ये GPS सपोर्ट नाही." : "GPS location is not supported by your browser.");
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
          const stopTitle = formatStopName(closestStop.id) || formatStopName(closestStop.name);
          const notice = isMr
            ? `तुमच्या सर्वात जवळचा थांबा: ${stopTitle} (${minDistance} मीटर)`
            : `Nearest stop: ${stopTitle} (~${minDistance}m away)`;
          setNearestNotice(notice);

          // Audio spoken feedback
          speakAnnouncement(
            isMr
              ? `तुमच्या सर्वात जवळचा थांबा ${stopTitle} निवडला आहे.`
              : `Nearest bus stop selected: ${stopTitle}.`
          );

          setTimeout(() => setNearestNotice(null), 5000);
        }
      },
      () => {
        setDetectingGps(false);
        alert(isMr ? "कृपया लोकेशन / GPS परवानगी सुरू करा." : "Please enable GPS/Location permissions.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const selectedStop = stops.find((s) => s.id === selectedStopId) || stops[0];
  const busList = Object.values(buses);
  const activeBus = busList[0] || DEFAULT_BUSES["MH-17-4521"];
  const isTripActive = Boolean(activeBus?.trip_active);
  const isMoving = isTripActive || (activeBus?.speed || 0) > 1.0;
  const occupancy = Math.round(activeBus?.occupancy_pct ?? 45);
  const crowdLevel = activeBus?.crowd_level || "GREEN";

  // Stop progression & passed status
  const busNextIdx = stops.findIndex((s) => s.id === activeBus?.next_stop_id);
  const selectedIdx = stops.findIndex((s) => s.id === selectedStopId);
  const isPassed = isTripActive && busNextIdx > 0 && selectedIdx !== -1 && selectedIdx < busNextIdx;
  const isApproaching = activeBus?.next_stop_id === selectedStopId;

  // Sanitized ETA (capped at 25.0 min for the 5.8 km Sangamner feeder corridor)
  const rawEta = activeBus?.etas?.[selectedStopId];
  const isValidEta = typeof rawEta === "number" && !isNaN(rawEta) && isFinite(rawEta) && rawEta > 0;
  const etaMinutes = isPassed
    ? 0
    : isValidEta
    ? Math.min(25.0, Math.max(0.5, rawEta))
    : isTripActive
    ? 3.0
    : 5.0;

  // Spoken Marathi / English Audio helper
  const handlePlayVoice = () => {
    const stopTitle = formatStopName(selectedStop.id) || formatStopName(selectedStop.name);
    if (isPassed) {
      const speechText = isMr
        ? `लक्ष द्या! बस क्रमांक ${activeBus.bus_id} ${stopTitle} थांब्यावरून पुढे निघून गेली आहे. कृपया पुढील फेरीची वाट पहा.`
        : `Attention passengers. Bus ${activeBus.bus_id} has departed from ${stopTitle}. Please wait for the next service.`;
      speakAnnouncement(speechText);
      return;
    }

    const minutes = Math.max(1, Math.round(etaMinutes));
    const crowdWord = isMr
      ? crowdLevel === "GREEN"
        ? "कमी गर्दी आहे (हिरवा बॅज)"
        : crowdLevel === "YELLOW"
        ? "मध्यम गर्दी आहे (पिवळा बॅज)"
        : "गाडी पूर्ण भरली आहे (लाल बॅज)"
      : crowdLevel === "GREEN"
      ? "low crowd level (Green badge)"
      : crowdLevel === "YELLOW"
      ? "moderate crowd level (Yellow badge)"
      : "high crowd level (Red badge)";

    const speechText = isMr
      ? `लक्ष द्या! संगमनेर ते अमृतवाहिनी कॉलेज लालपरी बस क्रमांक ${activeBus.bus_id}, ${minutes <= 1 ? "आताच" : `${minutes} मिनिटांत`} ${stopTitle} येथे पोहोचत आहे. गाडीत ${crowdWord}.`
      : `Attention passengers. Bus ${activeBus.bus_id} is arriving at ${stopTitle} ${minutes <= 1 ? "now" : `in ${minutes} minutes`}. Currently, ${crowdWord}.`;

    speakAnnouncement(speechText);
  };

  // Direction-based stop sorting
  const orderedStops =
    direction === "UP"
      ? [...stops].sort((a, b) => a.sequence - b.sequence)
      : [...stops].sort((a, b) => b.sequence - a.sequence);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      <TopNav />

      {/* Student prototype disclaimer banner */}
      <div className="bg-[#0F172A] text-slate-300 border-b border-slate-800 text-[11px] py-1 px-4 text-center font-medium">
        <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 mr-2">
          {isMr ? "प्रोटोटाइप" : "PROTOTYPE"}
        </span>
        {isMr
          ? "विद्यार्थी प्रोटोटाइप • सिम्युलेटेड डेटा • अधिकृत एसटी महामंडळ सेवा नाही"
          : "Student prototype - simulated data - not an official MSRTC service"}
      </div>

      {/* Clean Route Selector Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 sticky top-[48px] z-30 shadow-sm">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <Link
              href="/"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition border border-slate-200 shrink-0"
              title={isMr ? "मुख्यपृष्ठ (Home)" : "Back to Home"}
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                <h1 className="text-base sm:text-lg font-black text-slate-900">
                  {isMr
                    ? "संगमनेर ⇄ अमृतवाहिनी कॉलेज (रूट १)"
                    : "Sangamner ST Stand ⇄ Amrutvahini College (Route 1)"}
                </h1>
              </div>
              <span className="text-xs text-slate-500">
                {isMr
                  ? "विद्यार्थी प्रोटोटाइप • संगमनेर फ्लीट (AI-THON Track 17) • ६ थांबे"
                  : "Student Prototype • Sangamner Feeder (AI-THON Track 17) • 6 Stops"}
              </span>
            </div>
          </div>

          {/* Simple Direction Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setDirection("UP")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                direction === "UP"
                  ? "bg-[#E11D2A] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {isMr ? "➡️ कॉलेजकडे" : "➡️ Towards College"}
            </button>
            <button
              type="button"
              onClick={() => setDirection("DOWN")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                direction === "DOWN"
                  ? "bg-[#E11D2A] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {isMr ? "⬅️ स्टँडकडे" : "⬅️ Towards ST Stand"}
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
              {isMr ? "ठीक आहे" : "Dismiss"}
            </button>
          </div>
        )}

        {/* Driver Delay Notification if any */}
        {corridorAlerts.length > 0 && (
          <div className="bg-amber-600/90 text-white p-3 rounded-2xl border border-amber-400 text-xs font-bold flex items-center gap-2.5 shadow-lg">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-200" />
            <div>
              <span className="block font-black text-amber-100 uppercase text-[10px]">
                {isMr ? "वाहतूक सूचना" : "Traffic / Delay Alert"}
              </span>
              <span>{corridorAlerts[0].message}</span>
            </div>
          </div>
        )}

        {/* Driver Trip Sync Status Banner */}
        {isTripActive ? (
          <div className="bg-emerald-50 border-2 border-emerald-500/80 p-3 px-4 rounded-2xl flex items-center justify-between text-xs text-emerald-950 shadow-sm animate-pulse">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span className="font-bold">
                {isMr
                  ? "चालकाने फेरी सुरू केली आहे — बस थेट नकाशावर ट्रॅक होत आहे!"
                  : "Driver has started the trip — Live bus tracking in progress!"}
              </span>
            </div>
            <span className="text-[10px] font-mono font-bold bg-emerald-600 px-2.5 py-0.5 rounded-full text-white">
              {isMr ? "थेट फेरी" : "LIVE TRIP"}
            </span>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 p-3 px-4 rounded-2xl flex items-center justify-between text-xs text-slate-700 shadow-sm">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              <span>
                {isMr
                  ? "बस संगमनेर स्टँडवर सज्ज आहे. चालक फेरी सुरू करताच थेट हालचाल दिसेल."
                  : "Bus is ready at ST Stand. Live tracking begins when driver starts trip."}
              </span>
            </div>
            <Link
              href="/driver"
              className="text-[11px] font-bold text-red-600 hover:text-red-700 underline shrink-0 ml-2"
            >
              {isMr ? "चालक मोड" : "Driver Mode"}
            </Link>
          </div>
        )}

        {/* 1. MAIN LIVE BUS STATUS CARD */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 border-2 border-slate-200 shadow-xl space-y-4">
          {/* Top row: Select Your Stop + GPS Auto-detect */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
            <div className="flex-1">
              <label htmlFor="commuter-stop-select" className="text-xs font-bold text-slate-600 uppercase tracking-wide block mb-1.5">
                {isMr ? "तुम्ही कोणत्या थांब्यावर उभे आहात?" : "Which bus stop are you waiting at?"}
              </label>
              <div className="relative">
                <select
                  id="commuter-stop-select"
                  value={selectedStopId}
                  onChange={(e) => setSelectedStopId(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 border-2 border-slate-300 hover:border-slate-400 rounded-2xl py-3 px-4 text-sm sm:text-base font-black focus:ring-2 focus:ring-[#E11D2A] focus:outline-none cursor-pointer"
                >
                  {orderedStops.map((stop) => (
                    <option key={stop.id} value={stop.id} className="bg-white text-slate-900 py-1">
                      {stop.sequence}. {formatStopName(stop.id) || stop.name}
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
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs sm:text-sm px-4 py-3 rounded-2xl transition flex items-center justify-center gap-2 shadow-md shadow-emerald-700/20 border border-emerald-500"
              >
                <Locate className={`w-4 h-4 ${detectingGps ? "animate-spin text-white" : ""}`} />
                <span>
                  {detectingGps
                    ? isMr ? "शोधत आहे..." : "Locating..."
                    : isMr ? "माझ्या जवळचा थांबा" : "Find Nearest Stop"}
                </span>
              </button>
            </div>
          </div>

          {/* Main Arrival Countdown & Bus Visual */}
          <div className="bg-gradient-to-br from-slate-50 to-white p-4 sm:p-5 rounded-2xl border-2 border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Bus Info */}
            <div className="flex items-center space-x-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center shadow-lg border-2 border-red-400/40 shrink-0">
                <Bus className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl font-black text-slate-900">{activeBus.bus_id}</span>
                  <span className="text-xs bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full border border-red-200">
                    {isMr ? "लालपरी" : "Lal Pari"}
                  </span>
                </div>
                <span className="text-xs text-slate-500 block mt-0.5">
                  {isMr ? "पुढील थांबा: " : "Next Stop: "}
                  <strong className="text-slate-800">
                    {formatStopName(activeBus.next_stop_id) || formatStopName(activeBus.next_stop)}
                  </strong>
                </span>
                <span className="text-xs text-slate-500 block">
                  {isMr ? "स्थिती: " : "Status: "}
                  <strong className={isTripActive ? "text-emerald-700" : "text-slate-700"}>
                    {isTripActive
                      ? isMr ? "फेरी सुरू आहे (थेट GPS)" : "Trip Active (Live GPS)"
                      : isMr ? "स्थानकावर थांबलेली (सज्ज)" : "Stationary at Stand"}
                  </strong>
                </span>
              </div>
            </div>

            {/* Arrival Time Big Display */}
            <div className="flex items-center justify-between md:justify-end gap-5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-200">
              <div className="text-left md:text-right">
                <span className="text-xs font-bold text-slate-600 block">
                  {isMr
                    ? `${formatStopName(selectedStop.id) || selectedStop.name} येथे आगमन:`
                    : `Arriving at ${formatStopName(selectedStop.id) || selectedStop.name}:`}
                </span>
                <div className="flex items-baseline md:justify-end gap-1.5 mt-0.5">
                  {isPassed ? (
                    <div>
                      <span className="text-xl sm:text-2xl font-black text-slate-500 block">
                        {isMr ? "थांबा सुटला" : "Departed"}
                      </span>
                      <span className="text-[11px] font-bold text-slate-400 block">
                        {isMr ? "पुढील फेरीची वाट पहा" : "Wait for next trip"}
                      </span>
                    </div>
                  ) : (
                    <>
                      <span className="text-3xl sm:text-4xl font-black text-emerald-600 font-mono tracking-tight">
                        {etaMinutes <= 0.8 ? (isMr ? "आताच!" : "Now!") : `${etaMinutes.toFixed(1)}`}
                      </span>
                      <span className="text-sm font-bold text-emerald-600">
                        {etaMinutes <= 0.8 ? "" : isMr ? "मिनिटात" : "mins"}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* 1-Tap Voice Announcement */}
              <button
                type="button"
                onClick={handlePlayVoice}
                className={`p-3.5 rounded-2xl text-xs font-bold transition flex flex-col items-center justify-center gap-1 shrink-0 ${
                  isSpeaking
                    ? "bg-amber-500 text-slate-950 animate-pulse shadow-lg"
                    : "bg-red-600 hover:bg-red-500 text-white active:scale-95 shadow-md shadow-red-700/30"
                }`}
                title={isMr ? "ध्वनी सूचना ऐका" : "Listen to audio arrival announcement"}
              >
                <Volume2 className={`w-5 h-5 ${isSpeaking ? "animate-spin" : ""}`} />
                <span className="text-[11px] font-black">
                  {isSpeaking ? (isMr ? "ऐकत आहे..." : "Speaking...") : isMr ? "ऐका 🔊" : "Listen 🔊"}
                </span>
              </button>
            </div>
          </div>

          {/* 3 Quick Facts: Crowd Status, Ticket Fare, Distance */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Crowd Level */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center space-x-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  crowdLevel === "GREEN"
                    ? "bg-emerald-100 text-emerald-700"
                    : crowdLevel === "YELLOW"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  {isMr ? "गर्दी पातळी (Crowd Badge)" : "Crowd Level Badge"}
                </span>
                <span
                  className={`text-xs font-black ${
                    crowdLevel === "GREEN"
                      ? "text-emerald-700"
                      : crowdLevel === "YELLOW"
                      ? "text-amber-700"
                      : "text-red-700"
                  }`}
                >
                  {isMr
                    ? crowdLevel === "GREEN"
                      ? "🟢 कमी गर्दी (<५०%)"
                      : crowdLevel === "YELLOW"
                      ? "🟡 मध्यम गर्दी (५०-८०%)"
                      : "🔴 अतिगर्दी / गाडी भरली (>८०%)"
                    : crowdLevel === "GREEN"
                    ? "🟢 Low Crowd (<50%)"
                    : crowdLevel === "YELLOW"
                    ? "🟡 Moderate (50-80%)"
                    : "🔴 High Crowd (>80%)"}
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {isMr
                    ? `प्रवासी भार: ${occupancy}% (${activeBus.boarded || 18} प्रवासी)`
                    : `Occupancy: ${occupancy}% (${activeBus.boarded || 18} onboard)`}
                </span>
              </div>
            </div>

            {/* Ticket Fare */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  {isMr ? "अंदाजे भाडे" : "Ticket Fare"}
                </span>
                <span className="text-sm font-black text-slate-900">
                  {isMr ? "₹१० (विद्यार्थी पास ग्राह्य)" : "₹10 (Student Pass Valid)"}
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {isMr ? "कॅश किंवा UPI ने द्या" : "Pay via Cash or UPI"}
                </span>
              </div>
            </div>

            {/* Route Status */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] text-slate-500 font-bold uppercase block">
                  {isMr ? "थेट स्थिती" : "Status"}
                </span>
                <span className="text-xs font-black flex items-center gap-1.5">
                  {activeBus?.last_update && (Date.now() - activeBus.last_update > 30000) ? (
                    <span className="text-amber-700">
                      {isMr ? "⚠️ सिग्नल खंडित (Stale >३०s)" : "⚠️ Stale signal (>30s)"}
                    </span>
                  ) : isTripActive ? (
                    <span className="text-emerald-700 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      {isMr ? "मार्ग सुरू आहे (LIVE)" : "Trip In Progress (LIVE)"}
                    </span>
                  ) : (
                    <span className="text-slate-700">
                      {isMr ? "स्थानकावर थांबलेली (At Stand)" : "Stationary at Stand"}
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {activeBus?.last_update ? (
                    <span>
                      {isMr ? "शेवटचे अपडेट: " : "Last updated: "}
                      {new Date(activeBus.last_update).toLocaleTimeString()}
                    </span>
                  ) : (
                    isMr ? "संगमनेर आगार नियंत्रण" : "Sangamner ST Depot"
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. VIEW SWITCHER: MAP vs STOPS LIST */}
        <div className="flex items-center justify-between bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-700 ml-2">
            {isMr ? "बस कोठे पोहोचली आहे?" : "Where is the bus right now?"}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("MAP")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                viewMode === "MAP"
                  ? "bg-[#E11D2A] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{isMr ? "नकाशा" : "Live Map"}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("TIMELINE")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                viewMode === "TIMELINE"
                  ? "bg-[#E11D2A] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{isMr ? "थांब्यांची यादी" : "Stops Schedule"}</span>
            </button>
          </div>
        </div>

        {/* VIEW 1: MAP VIEW */}
        {viewMode === "MAP" && (
          <div className="bg-white rounded-3xl p-3 sm:p-4 border-2 border-slate-200 shadow-xl overflow-hidden flex flex-col">
            <div className="w-full h-[460px] sm:h-[540px] rounded-2xl overflow-hidden border border-slate-200 relative bg-slate-100">
              <TransitMap
                stops={stops}
                buses={buses}
                selectedStopId={selectedStopId}
                onSelectStop={(id) => setSelectedStopId(id)}
                height="100%"
                zoomLevel={13}
              />
            </div>
            <div className="mt-2.5 text-center text-xs text-slate-500 font-medium">
              {isMr
                ? "लालपरी बसचा आयकॉन थेट चालताना दिसेल. थांब्यावर क्लिक करून वेळ पाहू शकता."
                : "The red LalPari bus icon moves in real time. Click any stop pin to view arrival time."}
            </div>
          </div>
        )}

        {/* VIEW 2: STOPS LIST */}
        {viewMode === "TIMELINE" && (
          <div className="bg-white rounded-3xl p-4 sm:p-6 border-2 border-slate-200 shadow-xl space-y-3">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
              {isMr
                ? "संगमनेर ते अमृतवाहिनी कॉलेज — सर्व ६ थांबे"
                : "Sangamner ST Stand to Amrutvahini College — 6 Corridor Stops"}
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
                        ? "bg-red-50 border-2 border-red-500 text-red-950 shadow-md"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                          isSelected
                            ? "bg-red-600 text-white"
                            : isBusApproachingThis
                            ? "bg-emerald-600 text-white animate-bounce"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <span className="text-sm font-bold block text-slate-900">
                          {formatStopName(stop.id) || stop.name}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {isMr ? stop.name : `Stop #${idx + 1}`}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      {isBusApproachingThis ? (
                        <span className="text-xs bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1">
                          <Bus className="w-3.5 h-3.5" />
                          {isMr ? "गाडी येथे येत आहे" : "Approaching Stop"}
                        </span>
                      ) : stopEta !== undefined && stopEta > 0 ? (
                        <span className="text-xs font-bold font-mono text-blue-700">
                          ~{Math.min(25.0, stopEta).toFixed(1)} {isMr ? "मिनिटात" : "mins"}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {isMr ? "थांबा सुटला" : "Passed"}
                        </span>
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
