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
  Clock,
  Users,
  CheckCircle2,
  Navigation,
  Compass,
  Ticket,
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
  const crowdLevel = activeBus?.crowd_level || "GREEN";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-[#E11D2A] selection:text-white">
      {/* 0. OFFICIAL MSRTC GOVT CIVIC BANNER */}
      <div className="bg-[#0B1120] text-slate-300 border-b border-slate-800 text-[11px] py-1.5 px-4 font-medium">
        <div className="max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-white tracking-wide">
              {isMr
                ? "महाराष्ट्र शासन • महाराष्ट्र राज्य मार्ग परिवहन महामंडळ (MSRTC)"
                : "Government of Maharashtra • Maharashtra State Road Transport Corporation (MSRTC)"}
            </span>
            <span className="text-slate-400 hidden sm:inline">
              {isMr ? "• संगमनेr आगार" : "• Sangamner Depot"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-300 font-mono text-[10px]">
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              {isMr ? "थेट बस सेवा" : "LIVE TRANSIT"}
            </span>
          </div>
        </div>
      </div>

      {/* Top Universal Nav */}
      <TopNav />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-slate-900/60 border-b border-slate-800 pt-8 pb-12 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Hero Copy */}
            <div className="lg:col-span-7 text-left space-y-5">
              {/* Route Badge */}
              <div className="inline-flex items-center space-x-2 bg-red-950/80 border border-red-700/60 px-3.5 py-1 rounded-full text-xs font-bold text-red-300 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span>
                  {isMr
                    ? "एस.टी. महामंडळ संगमनेर आगार • रूट १"
                    : "MSRTC Sangamner Depot • Route 1"}
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-[1.2]">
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
              <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed max-w-xl">
                {isMr
                  ? "बसची वाट पाहत थांब्यावर ताटकळत उभे राहू नका. बस नेमकी कुठे आहे, थांब्यावर किती मिनिटात येईल आणि गाडीत जागा आहे का — सर्व थेट मोबाईलवर पहा."
                  : "No more waiting blindly at bus stops. Check real-time bus location, arrival ETA at your stop, and seat availability directly on your mobile."}
              </p>

              {/* Call to Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href="/live"
                  className="inline-flex items-center justify-center space-x-2.5 bg-[#E11D2A] hover:bg-[#c81925] active:scale-[0.98] text-white font-black text-base px-7 py-4 rounded-2xl shadow-xl shadow-red-950/60 transition-all focus:outline-none focus:ring-4 focus:ring-red-400"
                >
                  <Bus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{isMr ? "लाईव्ह बस बघा" : "Track Live Bus Now"}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 ml-1" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="inline-flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm px-5 py-4 rounded-2xl border border-slate-700 transition active:scale-95"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>{isMr ? "मोबाईलवर सुरू करा (PWA)" : "Install Mobile App (PWA)"}</span>
                </button>
              </div>

              {/* Trust Checkmarks */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  {isMr ? "कोणत्याही लॉगिनची गरज नाही" : "No login needed for commuters"}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  {isMr ? "एसटी बस तिकीट फक्त ₹१०" : "Fixed ST fare: ₹10 (Student pass valid)"}
                </span>
              </div>
            </div>

            {/* Right Hero Live Bus Status Card (REAL DATA) */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[420px] bg-slate-900 rounded-3xl border-2 border-slate-800 shadow-2xl p-5 space-y-4">
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-black text-sm shadow-md">
                      LP
                    </div>
                    <div>
                      <span className="text-xs font-black text-white block leading-tight">
                        {isMr ? "संगमनेर आगार रूट १" : "Sangamner Depot Route 1"}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {isMr ? "एस.टी. स्थानक ⇄ अमृतवाहिनी" : "ST Stand ⇄ AVCOE"}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping mr-1.5" />
                    {isTripActive ? (isMr ? "मार्ग सुरू आहे (LIVE)" : "TRIP ACTIVE") : (isMr ? "स्टँडवर उपलब्ध" : "AT STAND")}
                  </span>
                </div>

                {/* Bus Number & Speed */}
                <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-red-600/20 text-red-400 flex items-center justify-center font-bold">
                      <Bus className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-sm font-black text-white block">
                        {activeBus.bus_id}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {isMr ? "पुढील थांबा: " : "Next: "}
                        <strong className="text-slate-200">
                          {formatStopName(activeBus.next_stop_id) || activeBus.next_stop}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      {isMr ? "तिकीट दर" : "Fare"}
                    </span>
                    <span className="text-sm font-black text-emerald-400 font-mono">
                      {isMr ? "₹१०" : "₹10"}
                    </span>
                  </div>
                </div>

                {/* Check ETA at Your Stop */}
                <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 space-y-2">
                  <label htmlFor="landing-stop-select" className="text-xs font-bold text-slate-300 block">
                    {isMr ? "तुमच्या थांब्यावरील वेळ तपासा:" : "Check Arrival at Your Stop:"}
                  </label>
                  <select
                    id="landing-stop-select"
                    value={selectedStopId}
                    onChange={(e) => setSelectedStopId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    {stops.map((stop) => (
                      <option key={stop.id} value={stop.id}>
                        {stop.sequence}. {formatStopName(stop.id) || stop.name}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-400">
                      {isMr ? "अपेक्षित आगमन वेळ:" : "Estimated Arrival:"}
                    </span>
                    <span className="text-sm font-black text-emerald-400 font-mono">
                      {currentEta <= 0.5 ? (isMr ? "आताच!" : "Now!") : `${currentEta.toFixed(1)} ${isMr ? "मिनिटात" : "mins"}`}
                    </span>
                  </div>
                </div>

                {/* Card Action Link */}
                <Link
                  href="/live"
                  className="w-full bg-[#E11D2A] hover:bg-[#c81925] text-white font-bold text-xs py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-red-950/60"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{isMr ? "नकाशावर थेट बस पहा" : "Open Live Map View"}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 6-STOP OFFICIAL CORRIDOR STOPS */}
          <div className="bg-slate-900 rounded-3xl p-5 border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-500" />
                {isMr
                  ? "रूट १ चे ६ अधिकृत थांबे (संगमनेर आगार)"
                  : "Route 1: 6 Official Corridor Stops (Sangamner Depot)"}
              </span>
              <span className="text-emerald-400 font-bold">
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
                      ? "bg-red-600/30 border-red-500 text-white shadow-md shadow-red-950/50"
                      : "bg-slate-950 hover:bg-slate-850 border-slate-800 text-slate-300"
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
      <section className="py-12 bg-slate-950 border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold tracking-wider text-red-500 uppercase">
              {isMr ? "अ‍ॅप कसे वापरावे" : "How to Use"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
              {isMr ? "३ सोप्या भूमिका" : "3 Simple Modes"}
            </h2>
            <p className="text-slate-400 text-sm mt-1.5">
              {isMr
                ? "प्रवाशांसाठी थेट ट्रॅकिंग, चालकांसाठी जीपीएस ब्रॉडकास्ट आणि आगारासाठी थेट नियंत्रण."
                : "Live tracking for commuters, GPS broadcast for drivers, and fleet control for depot."}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Commuter Portal */}
            <Link
              href="/live"
              className="group bg-slate-900 hover:bg-slate-850 rounded-3xl p-6 border-2 border-slate-800 hover:border-[#E11D2A] shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-red-600/20 text-[#E11D2A] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Bus className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-red-400 transition-colors">
                  {isMr ? "१. प्रवासी / विद्यार्थी" : "1. Commuter / Student"}
                </h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  {isMr
                    ? "कोणत्याही लॉगिनशिवाय थेट नकाशावर बस कुठे आहे ते पहा, आगमन वेळ जाणून घ्या आणि आवाज ऐका."
                    : "No login needed. Track bus on live map, get arrival ETA, and listen to voice announcements."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center text-xs font-bold text-red-400">
                <span>{isMr ? "लाईव्ह ट्रॅकर उघडा" : "Open Live Tracker"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Driver Portal */}
            <Link
              href="/driver"
              className="group bg-slate-900 hover:bg-slate-850 rounded-3xl p-6 border-2 border-slate-800 hover:border-blue-500 shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Radio className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors">
                  {isMr ? "२. बस चालक मोड" : "2. Bus Driver Mode"}
                </h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  {isMr
                    ? "मोबाईल डॅशबोर्डवर ठेवा आणि 'Start Route' दाबा. मोबाईलचा GPS आपोआप बसची लाईव्ह लोकेशन प्रवाशांना पाठवतो."
                    : "Place mobile on dashboard and tap 'Start Route'. Phone GPS automatically broadcasts live bus position."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center text-xs font-bold text-blue-400">
                <span>{isMr ? "चालक कक्ष उघडा" : "Open Driver Cockpit"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Depot Portal */}
            <Link
              href="/depot"
              className="group bg-slate-900 hover:bg-slate-850 rounded-3xl p-6 border-2 border-slate-800 hover:border-slate-500 shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-200 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-slate-300 transition-colors">
                  {isMr ? "३. आगार नियंत्रण कक्ष" : "3. Depot Control Room"}
                </h3>
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                  {isMr
                    ? "संगमनेर आगाराचे अधिकारी एकाच स्क्रीनवर मार्गावरील बसेस, वेळेची स्थिती आणि प्रवासी गर्दीचे नियंत्रण करू शकतात."
                    : "Sangamner Depot officials can monitor route buses, schedule adherence, and crowd levels from a single screen."}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center text-xs font-bold text-slate-300">
                <span>{isMr ? "डेपो डॅशबोर्ड उघडा" : "Open Depot Console"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 3. FOOTER */}
      <footer className="bg-[#0B1120] text-slate-400 py-8 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <div className="flex items-center justify-center sm:justify-start space-x-2 text-white font-extrabold text-base mb-1">
              <span>LalPari<span className="text-[#E11D2A]">Live</span></span>
              <span className="text-slate-500 font-normal">&bull;</span>
              <span className="text-xs text-slate-300 font-medium">
                {isMr ? "संगमनेर एसटी विभाग" : "Sangamner ST Division"}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {isMr
                ? "महाराष्ट्र राज्य मार्ग परिवहन महामंडळ (MSRTC) • संगमनेर आगार स्मार्ट ट्रान्सिट"
                : "Maharashtra State Road Transport Corporation (MSRTC) • Sangamner ST Depot"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="bg-emerald-950 text-emerald-400 border border-emerald-800 px-3 py-1 rounded-full text-[11px] font-mono font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              {isMr ? "थेट सेवा सुरू" : "Live Service Online"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
