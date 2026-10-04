"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import TopNav from "../components/TopNav";
import {
  Bus,
  Smartphone,
  Radio,
  ArrowRight,
  ShieldAlert,
  MapPin,
  CheckCircle2,
  Navigation,
} from "lucide-react";
import { useLanguage } from "../lib/LanguageContext";
import { DEFAULT_STOPS, DEFAULT_BUSES, Stop, BusState } from "../config";
import { subscribeTransitState } from "../lib/firebaseTransit";

export default function LandingPage() {
  const { t, language, formatStopName } = useLanguage();
  const isMr = language === "mr";

  const [stops, setStops] = useState<Stop[]>(DEFAULT_STOPS);
  const [buses, setBuses] = useState<Record<string, BusState>>(DEFAULT_BUSES);
  const [selectedStopId, setSelectedStopId] = useState<string>("STOP_2"); // Delhi Naka
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Subscribe to Firebase RTDB for real-time live data
  useEffect(() => {
    const unsubscribe = subscribeTransitState((snapshot) => {
      if (snapshot.stops && snapshot.stops.length > 0) setStops(snapshot.stops);
      if (snapshot.buses && Object.keys(snapshot.buses).length > 0) setBuses(snapshot.buses);
    });
    return () => unsubscribe();
  }, []);

  // Listen for PWA beforeinstallprompt
  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      setDeferredPrompt(null);
    } else {
      alert(
        isMr
          ? "मोबाईलवर ॲप सुरू करण्यासाठी:\n१. ब्राउझर मेनू (⋮ किंवा Share) वर टॅप करा\n२. 'Add to Home Screen' निवडा"
          : "To install as a mobile app:\n1. Open browser menu (⋮ or Share)\n2. Select 'Add to Home Screen'"
      );
    }
  };

  // Get active bus from real Firebase data
  const busList = Object.values(buses);
  const activeBus = busList[0] || DEFAULT_BUSES["MH-17-4521"];
  const isTripActive = Boolean(activeBus?.trip_active);
  const isMoving = isTripActive || (activeBus?.speed || 0) > 1.0;
  const currentEta = activeBus?.etas?.[selectedStopId] ?? 3.0;
  const crowdLevel =
    activeBus?.crowd_level ||
    (activeBus?.occupancy_pct > 80
      ? "RED"
      : activeBus?.occupancy_pct > 50
      ? "YELLOW"
      : "GREEN");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-[#E11D2A] selection:text-white">
      {/* 0. STUDENT PROTOTYPE DISCLAIMER BANNER (JURY DEFENSE READY) */}
      <div className="bg-[#0F172A] text-slate-300 border-b border-slate-800 text-[11px] py-1.5 px-4 font-medium">
        <div className="max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {isMr ? "विद्यार्थी प्रोटोटाइप" : "STUDENT PROTOTYPE"}
            </span>
            <span className="text-slate-300">
              {isMr
                ? "AI-THON 2.0 (ट्रॅक १७: स्मार्ट शहरे) • संगमनेर कॉरिडोअर • अधिकृत महामंडळ सेवा नाही"
                : "AI-THON 2.0 (Track 17: Smart Cities) • Sangamner Feeder • Student prototype, not an official MSRTC service"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400 font-mono text-[10px]">
            <span className="text-slate-400">
              {isMr ? "चाचणी बस:" : "Demo Bus:"}{" "}
              <strong className="text-emerald-400">MH-17-4521</strong>
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-emerald-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              {isMr ? "सिंक सुरू" : "CLOUD SYNC"}
            </span>
          </div>
        </div>
      </div>

      {/* Top Universal Nav */}
      <TopNav />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80 pt-8 pb-12 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Hero Copy */}
            <div className="lg:col-span-7 text-left space-y-5">
              {/* Route Badge */}
              <div className="inline-flex items-center space-x-2 bg-red-50 border border-red-200/90 px-3.5 py-1 rounded-full text-xs font-bold text-[#E11D2A] shadow-sm">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                <span>
                  {isMr
                    ? "संगमनेर आगार रूट १ प्रात्यक्षिक (Route 1 Feeder Prototype)"
                    : "Sangamner Feeder Prototype • Route 1 (ST Stand ⇄ AVCOE)"}
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-[1.2]">
                {isMr ? (
                  <>
                    संगमनेर एस.टी. स्टँड ⇄ अमृतवाहिनी कॉलेज{" "}
                    <span className="text-[#E11D2A]">थेट लालपरी बस ट्रॅकर</span>
                  </>
                ) : (
                  <>
                    Sangamner ST Stand ⇄ AVCOE{" "}
                    <span className="text-[#E11D2A]">Live LalPari Bus Tracker</span>
                  </>
                )}
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl">
                {isMr
                  ? "बसची वाट पाहत थांब्यावर ताटकळत उभे राहू नका. बस नेमकी कुठे आहे, थांब्यावर किती मिनिटात येईल आणि गर्दी पातळी (हिरवा/पिवळा/लाल बॅज) — सर्व थेट मोबाईलवर पहा."
                  : "No more waiting blindly at bus stops. Check real-time bus location, arrival ETA at your stop, and live crowd level badge (Green/Yellow/Red) directly on your mobile."}
              </p>

              {/* Call to Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href="/live"
                  className="inline-flex items-center justify-center space-x-2.5 bg-[#E11D2A] hover:bg-[#c81925] active:scale-[0.98] text-white font-black text-base px-7 py-4 rounded-2xl shadow-xl shadow-red-600/25 transition-all focus:outline-none focus:ring-4 focus:ring-red-200"
                >
                  <Bus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{isMr ? "लाईव्ह बस बघा" : "Track Live Bus Now"}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 ml-1" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="inline-flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-5 py-4 rounded-2xl border border-slate-800 shadow-md transition active:scale-95"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>{isMr ? "मोबाईलवर सुरू करा (PWA)" : "Install Mobile App (PWA)"}</span>
                </button>
              </div>

              {/* Trust Checkmarks */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {isMr ? "कोणत्याही लॉगिनची गरज नाही" : "No login needed for commuters"}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {isMr ? "एसटी बस तिकीट फक्त ₹१०" : "Fixed ST fare: ₹10 (Student pass valid)"}
                </span>
              </div>
            </div>

            {/* Right Hero Live Bus Status Card (REAL DATA - WHITE THEMED) */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[420px] bg-white rounded-3xl border-2 border-slate-200 shadow-xl p-5 space-y-4">
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-black text-sm shadow-md">
                      LP
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block leading-tight">
                        {isMr ? "संगमनेर आगार रूट १" : "Sangamner Depot Route 1"}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {isMr ? "एस.टी. स्थानक ⇄ अमृतवाहिनी" : "ST Stand ⇄ AVCOE"}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping mr-1.5" />
                      {isTripActive ? (isMr ? "मार्ग सुरू आहे (LIVE GPS)" : "TRIP ACTIVE (LIVE GPS)") : (isMr ? "स्थानकावर सज्ज" : "AT STAND")}
                    </span>
                    <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500 border border-slate-200 font-semibold">
                      {isMr ? "सिम्युलेशन डेटा (Demo)" : "Demo Simulation"}
                    </span>
                  </div>
                </div>

                {/* Bus Number & Ticket Fare */}
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
                      <Bus className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-black text-slate-900 block">
                          {activeBus.bus_id}
                        </span>
                        <span className="text-[9px] font-mono text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-semibold">
                          {isMr ? "चाचणी बस" : "Simulated Bus"}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {isMr ? "पुढील थांबा: " : "Next: "}
                        <strong className="text-slate-800">
                          {formatStopName(activeBus.next_stop_id) || activeBus.next_stop}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      {isMr ? "तिकीट दर" : "Fare"}
                    </span>
                    <span className="text-sm font-black text-emerald-600 font-mono">
                      {isMr ? "₹१०" : "₹10"}
                    </span>
                  </div>
                </div>

                {/* 3-COLOR CROWD LEVEL BADGE (CORE INNOVATION) */}
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      {isMr ? "गर्दी पातळी (Crowd Level):" : "Crowd Level Badge:"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black border ${
                        crowdLevel === "RED"
                          ? "bg-red-100 text-red-800 border-red-300"
                          : crowdLevel === "YELLOW"
                          ? "bg-amber-100 text-amber-800 border-amber-300"
                          : "bg-emerald-100 text-emerald-800 border-emerald-300"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          crowdLevel === "RED"
                            ? "bg-red-500 animate-pulse"
                            : crowdLevel === "YELLOW"
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                        }`}
                      />
                      {crowdLevel === "RED"
                        ? isMr
                          ? "अतिगर्दी (>८०%) • High Crowd"
                          : "High Crowd (>80%)"
                        : crowdLevel === "YELLOW"
                        ? isMr
                          ? "मध्यम गर्दी (५०-८०%) • Moderate"
                          : "Moderate Crowd (50-80%)"
                        : isMr
                        ? "कमी गर्दी (<५०%) • Low Crowd"
                        : "Low Crowd (<50%)"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5 border-t border-slate-200/60">
                    <span>
                      {isMr ? "बस क्षमता:" : "Capacity:"} <strong className="text-slate-700">{activeBus.capacity || 50}</strong>
                    </span>
                    <span>
                      {isMr ? "प्रवासी संख्या (Headcount):" : "AI Vision Count:"} <strong className="text-slate-700">{activeBus.boarded || 18}</strong> ({Math.round(activeBus.occupancy_pct || 36)}%)
                    </span>
                  </div>
                </div>

                {/* Check ETA at Your Stop */}
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
                  <label htmlFor="landing-stop-select" className="text-xs font-bold text-slate-700 block">
                    {isMr ? "तुमच्या थांब्यावरील वेळ तपासा:" : "Check Arrival at Your Stop:"}
                  </label>
                  <select
                    id="landing-stop-select"
                    value={selectedStopId}
                    onChange={(e) => setSelectedStopId(e.target.value)}
                    className="w-full bg-white border border-slate-300 text-slate-900 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    {stops.map((stop) => (
                      <option key={stop.id} value={stop.id}>
                        {stop.sequence}. {formatStopName(stop.id) || stop.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">
                        {isMr ? "अपेक्षित आगमन वेळ:" : "Estimated Arrival:"}
                      </span>
                      {!isTripActive && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          {isMr ? "(सिम्युलेटेड वेळ)" : "(Demo ETA)"}
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-black text-emerald-600 font-mono">
                      {currentEta <= 0.5 ? (isMr ? "आताच!" : "Now!") : `${currentEta.toFixed(1)} ${isMr ? "मिनिटात" : "mins"}`}
                    </span>
                  </div>
                </div>

                {/* Card Action Link */}
                <Link
                  href="/live"
                  className="w-full bg-[#E11D2A] hover:bg-[#c81925] text-white font-bold text-xs py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-md shadow-red-600/20"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{isMr ? "नकाशावर थेट बस पहा" : "Open Live Map View"}</span>
                </Link>

                <div className="text-[10px] text-center text-slate-400 font-medium">
                  {isMr
                    ? "विद्यार्थी प्रोटोटाइप प्रात्यक्षिक • चालक कॉकपिट किंवा थेट GPS द्वारे बस नियंत्रित होते."
                    : "Student Prototype Demo • Telemetry updates via Driver Cockpit or device GPS."}
                </div>
              </div>
            </div>
          </div>

          {/* 6-STOP OFFICIAL CORRIDOR STOPS */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-md space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-600" />
                {isMr
                  ? "रूट १ चे ६ अधिकृत थांबे (संगमनेर आगार)"
                  : "Route 1: 6 Official Corridor Stops (Sangamner Depot)"}
              </span>
              <span className="text-emerald-700 font-bold">
                {isMr ? "तिकीट ₹१० • अंतर ५.८ किमी" : "Fare ₹10 • Distance 5.8 km"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {stops.map((stop, idx) => (
                <button
                  type="button"
                  key={stop.id}
                  onClick={() => setSelectedStopId(stop.id)}
                  className={`p-2.5 rounded-2xl text-left border transition ${
                    selectedStopId === stop.id
                      ? "bg-red-50 border-red-500 text-red-950 shadow-sm"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
                  }`}
                >
                  <span className="text-[10px] font-mono text-slate-400 block mb-0.5">
                    {isMr ? `थांबा ०${idx + 1}` : `STOP 0${idx + 1}`}
                  </span>
                  <span className="text-xs font-bold block leading-tight truncate">
                    {formatStopName(stop.id) || stop.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE 3 SIMPLE ROLES / PORTALS */}
      <section className="py-12 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold tracking-wider text-red-600 uppercase">
              {isMr ? "अ‍ॅप कसे वापरावे" : "How to Use"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
              {isMr ? "३ सोप्या भूमिका" : "3 Simple Modes"}
            </h2>
            <p className="text-slate-600 text-sm mt-1.5">
              {isMr
                ? "प्रवाशांसाठी थेट ट्रॅकिंग, चालकांसाठी जीपीएस ब्रॉडकास्ट आणि आगारासाठी थेट नियंत्रण."
                : "Live tracking for commuters, GPS broadcast for drivers, and fleet control for depot."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Commuter Portal */}
            <Link
              href="/live"
              className="group bg-white hover:bg-slate-50 rounded-3xl p-6 border-2 border-slate-200 hover:border-[#E11D2A] shadow-sm hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-red-100 text-[#E11D2A] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Bus className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-red-600 transition-colors">
                  {isMr ? "१. प्रवासी / विद्यार्थी" : "1. Commuter / Student"}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {isMr
                    ? "कोणत्याही लॉगिनशिवाय थेट नकाशावर बस कुठे आहे ते पहा, आगमन वेळ जाणून घ्या आणि आवाज ऐका."
                    : "No login needed. Track bus on live map, get arrival ETA, and listen to voice announcements."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center text-xs font-bold text-red-600">
                <span>{isMr ? "लाईव्ह ट्रॅकर उघडा" : "Open Live Tracker"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Driver Portal */}
            <Link
              href="/driver"
              className="group bg-white hover:bg-slate-50 rounded-3xl p-6 border-2 border-slate-200 hover:border-blue-600 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Radio className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {isMr ? "२. बस चालक मोड" : "2. Bus Driver Mode"}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {isMr
                    ? "४-अंकी सुरक्षित पिनद्वारे लॉगिन करा, फोन डॅशबोर्डवर ठेवा आणि फेरी सुरू करा. स्क्रीन वेक-लॉक आणि थेट GPS आपोआप लोकेशन ब्रॉडकास्ट करते."
                    : "Secure 4-digit PIN login. Place phone on dashboard and start route. Screen Wake Lock and live GPS broadcast position seamlessly."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center text-xs font-bold text-blue-600">
                <span>{isMr ? "चालक कक्ष उघडा" : "Open Driver Cockpit"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Depot Portal */}
            <Link
              href="/depot"
              className="group bg-white hover:bg-slate-50 rounded-3xl p-6 border-2 border-slate-200 hover:border-slate-800 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 group-hover:text-slate-800 transition-colors">
                  {isMr ? "३. आगार नियंत्रण कक्ष" : "3. Depot Control Room"}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {isMr
                    ? "संगमनेर आगाराचे अधिकारी एकाच स्क्रीनवर मार्गावरील बसेस, वेळेची स्थिती आणि प्रवासी गर्दीचे नियंत्रण करू शकतात."
                    : "Sangamner Depot officials can monitor route buses, schedule adherence, and crowd levels from a single screen."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center text-xs font-bold text-slate-800">
                <span>{isMr ? "डेपो डॅशबोर्ड उघडा" : "Open Depot Console"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. FOOTER */}
      <footer className="bg-white text-slate-600 py-8 border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <div className="flex items-center justify-center sm:justify-start space-x-2 text-slate-900 font-extrabold text-base mb-1">
              <span>LalPari<span className="text-[#E11D2A]">Live</span></span>
              <span className="text-slate-400 font-normal">&bull;</span>
              <span className="text-xs text-slate-600 font-medium">
                {isMr ? "विद्यार्थी इनोव्हेशन प्रकल्प (AI-THON 2.0)" : "Student Innovation Prototype (AI-THON 2.0)"}
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-xl">
              {isMr
                ? "AI-THON 2.0 (ट्रॅक १७: स्मार्ट शहरे व नागरी मोबिलिटी). संगमनेर एस.टी. स्थानक ⇄ अमृतवाहिनी कॉलेज कॉरिडोअरसाठी विकसित प्रोटोटाइप. ही अधिकृत एसटी महामंडळ सेवा नाही."
                : "AI-THON 2.0 (Track 17: Smart Cities & Urban Mobility). Designed for Sangamner ST Stand ⇄ AVCOE feeder corridor. Student prototype, not an official MSRTC service."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2">
            <span className="bg-amber-50 text-amber-900 border border-amber-300 px-3 py-1 rounded-full text-[11px] font-mono font-bold">
              {isMr ? "प्रात्यक्षिक प्रणाली (Demo)" : "Prototype Demo Fleet"}
            </span>
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full text-[11px] font-mono font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
              {isMr ? "क्लाउड टेलिमेट्री सुरू" : "Cloud Sync Active"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
