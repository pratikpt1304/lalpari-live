"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import TopNav from "../components/TopNav";
import {
  Bus,
  Smartphone,
  Video,
  Cpu,
  Radio,
  ArrowRight,
  ShieldAlert,
  MapPin,
  Clock,
  Users,
  AlertTriangle,
  Fuel,
  HeartHandshake,
  CheckCircle2,
  Search,
  Navigation,
} from "lucide-react";
import { useLanguage } from "../lib/LanguageContext";
import { DEFAULT_STOPS, DEFAULT_BUSES, Stop, BusState } from "../config";
import { subscribeTransitState } from "../lib/firebaseTransit";

export default function LandingPage() {
  const { t, language } = useLanguage();
  const isMr = language === "mr";

  const [badgeCycleIndex, setBadgeCycleIndex] = useState<number>(0);
  const [stops, setStops] = useState<Stop[]>(DEFAULT_STOPS);
  const [buses, setBuses] = useState<Record<string, BusState>>(DEFAULT_BUSES);
  const [selectedStopId, setSelectedStopId] = useState<string>("STOP_3"); // Akole Bypass default
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // Subscribe to Firebase RTDB for live updates on landing page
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
          ? "मोबाईलवर सुरू करण्यासाठी:\n१. ब्राउझर मेनू (⋮ किंवा Share) वर टॅप करा\n२. 'Add to Home Screen' निवडा"
          : "To install on your phone:\n1. Tap your browser menu (⋮ or Share)\n2. Select 'Add to Home Screen'"
      );
    }
  };

  // Cycle preview crowd badge: Green -> Yellow -> Red
  useEffect(() => {
    const timer = setInterval(() => {
      setBadgeCycleIndex((prev) => (prev + 1) % 3);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const badgeStates = [
    {
      level: "GREEN",
      label: t.live_crowd_green,
      pct: "38%",
      bg: "bg-emerald-50 text-emerald-800 border-emerald-300",
      dot: "bg-emerald-500",
    },
    {
      level: "YELLOW",
      label: t.live_crowd_yellow,
      pct: "66%",
      bg: "bg-amber-50 text-amber-800 border-amber-300",
      dot: "bg-amber-500",
    },
    {
      level: "RED",
      label: t.live_crowd_red,
      pct: "88%",
      bg: "bg-red-50 text-red-800 border-red-300",
      dot: "bg-red-500",
    },
  ];

  const currentBadge = badgeStates[badgeCycleIndex];

  // Calculate live next bus & ETA for selected stop
  const selectedStop = stops.find((s) => s.id === selectedStopId) || stops[2];
  const busList = Object.values(buses);
  const primaryBus = busList[0] || DEFAULT_BUSES["MH-17-4521"];
  const stopEtaMinutes = primaryBus?.etas?.[selectedStopId] ?? 3.2;
  const busOccupancy = primaryBus?.occupancy_pct ?? 48;
  const isCrowded = busOccupancy > 80;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-[#E11D2A] selection:text-white">
      {/* 0. OFFICIAL MSRTC GOVT CIVIC BANNER */}
      <div className="bg-[#0F172A] text-slate-200 border-b border-slate-800 text-[11px] py-1.5 px-4 font-medium">
        <div className="max-w-6xl mx-auto w-full flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-white tracking-wide">
              {isMr
                ? "महाराष्ट्र शासन • महाराष्ट्र राज्य मार्ग परिवहन महामंडळ (MSRTC)"
                : "Government of Maharashtra • Maharashtra State Road Transport Corporation (MSRTC)"}
            </span>
            <span className="text-slate-400 hidden md:inline">
              {isMr
                ? "• संगमनेर आगार स्मार्ट ट्रान्सिट नेटवर्क"
                : "• Sangamner Depot Smart Transit Network"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-300 font-mono text-[10px]">
            <span className="text-emerald-400 font-bold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              {isMr ? "थेट बस सेवा" : "LIVE BUS SERVICE"}
            </span>
          </div>
        </div>
      </div>

      {/* Top Universal Nav */}
      <TopNav />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80 pt-8 pb-14 lg:py-20">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-60" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Hero Copy */}
            <div className="lg:col-span-7 text-left space-y-5">
              {/* Civic Tagline Pill */}
              <div className="inline-flex items-center space-x-2 bg-red-50 border border-red-200/80 px-3.5 py-1 rounded-full text-xs font-bold text-[#E11D2A] shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#E11D2A] animate-ping" />
                <span>
                  {isMr
                    ? "एस.टी. महामंडळ संगमनेर आगार • रूट १"
                    : "MSRTC Sangamner ST Depot • Route 1"}
                </span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#0F172A] leading-[1.15]">
                {t.hero_headline}
              </h1>

              {/* Subline */}
              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl">
                {t.hero_subline}
              </p>

              {/* Call to Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href="/live"
                  className="inline-flex items-center justify-center space-x-2.5 bg-[#E11D2A] hover:bg-[#c81925] active:scale-[0.98] text-white font-black text-base px-7 py-4 rounded-2xl shadow-xl shadow-red-600/30 transition-all focus:outline-none focus:ring-4 focus:ring-red-200"
                >
                  <Bus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.hero_cta_live}</span>
                  <ArrowRight className="w-4 h-4 shrink-0 ml-1" aria-hidden="true" />
                </Link>

                {/* Instant PWA Install Trigger */}
                <button
                  type="button"
                  onClick={handleInstallPwa}
                  className="inline-flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm px-5 py-4 rounded-2xl shadow-md transition active:scale-95"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>{isMr ? "मोबाईल ॲप (PWA)" : "Install Web App (PWA)"}</span>
                </button>
              </div>

              {/* Mini trust row */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {isMr ? "प्रवाशांसाठी कोणत्याही लॉगिनची गरज नाही" : "No login required for passengers"}
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  {isMr ? "थेट अचूक बस ट्रॅकिंग" : "Real-time live bus tracking"}
                </span>
              </div>
            </div>

            {/* Right Hero Live Interactive Radar & ETA Search Widget */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[400px] bg-white rounded-3xl border-2 border-slate-200 shadow-2xl p-5 relative overflow-hidden space-y-4">
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-black text-xs shadow-md">
                      LP
                    </div>
                    <div>
                      <span className="text-xs font-black text-slate-900 block leading-tight">
                        {isMr ? "संगमनेर थेट बस मार्ग" : "Sangamner Live Corridor"}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium">
                        {isMr ? "एस.टी. स्थानक ➔ अमृतवाहिनी (६ थांबे)" : "ST Stand ➔ AVCOE (6 Stops)"}
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping mr-1" />
                    {isMr ? "थेट स्थान" : "LIVE GPS"}
                  </span>
                </div>

                {/* Instant Stop ETA Selector Widget */}
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                    <span className="flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-[#E11D2A]" />
                      <span>{isMr ? "तुमच्या थांब्यावरील वेळ तपासा:" : "Check ETA at Your Stop:"}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {isMr ? "थेट वेळ" : "Instant ETA"}
                    </span>
                  </div>

                  {/* Dropdown for Stops */}
                  <select
                    value={selectedStopId}
                    onChange={(e) => setSelectedStopId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                  >
                    {stops.map((stop) => (
                      <option key={stop.id} value={stop.id}>
                        {isMr ? (t.stops?.[stop.id] || stop.name) : stop.name}
                      </option>
                    ))}
                  </select>

                  {/* ETA Result Pill */}
                  <div className="bg-white p-3 rounded-xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        {isMr ? "येणारी बस" : "Incoming Vehicle"}
                      </span>
                      <span className="text-xs font-black text-slate-900 flex items-center gap-1">
                        <Bus className="w-3.5 h-3.5 text-red-600" />
                        {primaryBus.bus_id}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        {isMr ? "अपेक्षित वेळ" : "Estimated Arrival"}
                      </span>
                      <span className="text-sm font-black text-blue-600 font-mono">
                        {stopEtaMinutes.toFixed(1)} {isMr ? "मिनिटात" : "mins"}
                      </span>
                    </div>
                  </div>

                  {/* Crowd Indicator Pill */}
                  <div className="flex items-center justify-between text-[11px] px-1 font-medium">
                    <span className="text-slate-500">{isMr ? "गाडीतील गर्दी:" : "Passenger Crowd:"}</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                        isCrowded
                          ? "bg-red-100 text-red-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {isCrowded
                        ? isMr ? "गर्दी आहे (Full)" : "Overcrowded (Full)"
                        : isMr ? "जागा उपलब्ध आहे" : "Seats Available"}
                    </span>
                  </div>
                </div>

                {/* Card Action Link */}
                <Link
                  href="/live"
                  className="w-full bg-[#E11D2A] hover:bg-[#c81925] text-white font-bold text-xs py-3 rounded-xl transition flex items-center justify-center gap-2 shadow-md shadow-red-600/20"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{isMr ? "नकाशावर थेट बस पहा" : "Open Full Route on Live Map"}</span>
                </Link>
              </div>
            </div>
          </div>

          {/* 6-STOP CORRIDOR LINEAGE RIBBON */}
          <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-800 shadow-xl space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span className="font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-500" />
                {isMr
                  ? "रूट १ चे सर्व अधिकृत थांबे (संगमनेर आगार)"
                  : "Route 1 Official Corridor Stops (Sangamner Depot)"}
              </span>
              <span className="text-emerald-400 font-bold hidden sm:inline">
                {isMr ? "६ थांबे" : "6 Stops"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {stops.map((stop, idx) => (
                <button
                  key={stop.id}
                  onClick={() => setSelectedStopId(stop.id)}
                  className={`p-2.5 rounded-2xl text-left border transition ${
                    selectedStopId === stop.id
                      ? "bg-red-600/20 border-red-500 text-white shadow-md shadow-red-950/50"
                      : "bg-slate-950 hover:bg-slate-800/80 border-slate-800 text-slate-300"
                  }`}
                >
                  <span className="text-[10px] font-mono text-slate-500 block mb-0.5">
                    {isMr ? `थांबा ०${idx + 1}` : `STOP 0${idx + 1}`}
                  </span>
                  <span className="text-xs font-bold block leading-tight truncate">
                    {isMr ? (t.stops?.[stop.id] || stop.name) : stop.name}
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {isMr ? stop.name : `Stop #${idx + 1}`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. COMMUTER BENEFITS RIBBON */}
      <section className="bg-white border-b border-slate-200 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-xl sm:text-2xl font-black text-slate-900 block">
                {isMr ? "२ बसेस" : "2 Buses"}
              </span>
              <span className="text-xs font-bold text-emerald-600 block mt-0.5">
                {isMr ? "मार्गावर सुरू" : "Live on Route"}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-xl sm:text-2xl font-black text-slate-900 block">
                {isMr ? "थेट स्थान" : "Live Location"}
              </span>
              <span className="text-xs font-bold text-blue-600 block mt-0.5">
                {isMr ? "लाईव्ह बस नकाशा" : "Live GPS Bus Map"}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-xl sm:text-2xl font-black text-slate-900 block">
                {isMr ? "गर्दीची माहिती" : "Crowd Status"}
              </span>
              <span className="text-xs font-bold text-indigo-600 block mt-0.5">
                {isMr ? "जागा उपलब्ध आहे का" : "Seats Available Info"}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-xl sm:text-2xl font-black text-slate-900 block">
                {isMr ? "अचूक वेळ" : "Accurate Time"}
              </span>
              <span className="text-xs font-bold text-amber-600 block mt-0.5">
                {isMr ? "थांब्यावर आगमन वेळ" : "Stop Arrival Time"}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center col-span-2 sm:col-span-1">
              <span className="text-xl sm:text-2xl font-black text-slate-900 block">
                {isMr ? "मोफत सेवा" : "Free Service"}
              </span>
              <span className="text-xs font-bold text-rose-600 block mt-0.5">
                {isMr ? "कोणताही ॲप नको" : "No App Download"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3. THE PROBLEM */}
      <section className="py-14 lg:py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold tracking-wider text-[#E11D2A] uppercase">
              {isMr ? "ग्रामीण व निमशहरी प्रवासाचे वास्तव" : "Semi-Urban Commuting Bottlenecks"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1.5">
              {t.problem_title}
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              {t.problem_subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Problem 1 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-red-100 text-[#E11D2A] flex items-center justify-center mb-4">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">
                1. {t.problem_1_title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t.problem_1_desc}
              </p>
            </div>

            {/* Problem 2 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">
                2. {t.problem_2_title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t.problem_2_desc}
              </p>
            </div>

            {/* Problem 3 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">
                3. {t.problem_3_title}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {t.problem_3_desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="py-16 lg:py-24 bg-[#0F172A] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold tracking-widest text-red-400 uppercase">
              {isMr ? "कार्यपद्धती" : "End-to-End Pipeline"}
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mt-1.5">
              {t.how_it_works_title}
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-2">
              {t.how_it_works_subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between group hover:border-slate-700 transition">
              <div>
                <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center mb-4 font-bold">
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  {t.step_1_title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {t.step_1_desc}
                </p>
              </div>
            </div>

            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between group hover:border-slate-700 transition">
              <div>
                <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center mb-4 font-bold">
                  <Video className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  {t.step_2_title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {t.step_2_desc}
                </p>
              </div>
            </div>

            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between group hover:border-slate-700 transition">
              <div>
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 font-bold">
                  <Cpu className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  {t.step_3_title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {t.step_3_desc}
                </p>
              </div>
            </div>

            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between group hover:border-slate-700 transition">
              <div>
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-4 font-bold">
                  <Radio className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  {t.step_4_title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {t.step_4_desc}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THREE PORTALS */}
      <section className="py-14 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold tracking-wider text-[#E11D2A] uppercase">
              {isMr ? "एकत्रित प्रणाली" : "Integrated Transit Ecosystem"}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1.5">
              {t.portal_title}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Commuter Portal */}
            <Link
              href="/live"
              className="group bg-slate-50 hover:bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-[#E11D2A] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-red-100 text-[#E11D2A] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Bus className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#E11D2A] transition-colors">
                  {t.portal_commuter_title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {t.portal_commuter_desc}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center text-xs font-bold text-[#E11D2A]">
                <span>{isMr ? "प्रवासी रडार सुरू करा" : "Open Commuter Radar"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Driver Portal */}
            <Link
              href="/driver"
              className="group bg-slate-50 hover:bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-[#2563EB] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-100 text-[#2563EB] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Radio className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                  {t.portal_driver_title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {t.portal_driver_desc}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center text-xs font-bold text-[#2563EB]">
                <span>{isMr ? "चालक कॉकपिट उघडा" : "Open Driver Cockpit"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Depot Portal */}
            <Link
              href="/depot"
              className="group bg-slate-50 hover:bg-white rounded-3xl p-6 border-2 border-slate-200 hover:border-[#0F172A] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-bold text-[#0F172A]">
                  {t.portal_depot_title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {t.portal_depot_desc}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center text-xs font-bold text-[#0F172A]">
                <span>{isMr ? "डेपो नियंत्रण कक्ष उघडा" : "Open Depot Console"}</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. CROWD BADGES EXPLAINER */}
      <section className="py-14 bg-slate-50 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              {isMr ? "प्रवासी गर्दी अंदाज" : "Predictive Occupancy Signals"}
            </span>
            <h2 className="text-2xl font-black text-[#0F172A] mt-1">
              {t.badges_title}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-sm flex flex-col items-center text-center">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5 mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {isMr ? "हिरवा < ५०%" : "GREEN < 50%"}
              </span>
              <h4 className="text-sm font-bold text-slate-900">
                {isMr ? "जागा उपलब्ध" : "Seats Available"}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {t.badge_green_desc}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-sm flex flex-col items-center text-center">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1.5 mb-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                {isMr ? "पिवळा ५०-८०%" : "YELLOW 50-80%"}
              </span>
              <h4 className="text-sm font-bold text-slate-900">
                {isMr ? "मध्यम गर्दी" : "Filling Up"}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {t.badge_yellow_desc}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-red-200 shadow-sm flex flex-col items-center text-center">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-300 flex items-center gap-1.5 mb-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                {isMr ? "लाल > ८०%" : "RED > 80%"}
              </span>
              <h4 className="text-sm font-bold text-slate-900">
                {isMr ? "अतिगर्दी / खचाखच" : "Overcrowded"}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {t.badge_red_desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="bg-[#0F172A] text-slate-400 py-10 border-t border-slate-800">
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
            <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 px-3 py-1 rounded-full text-[11px] font-mono font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              {isMr ? "थेट बस सेवा सुरू" : "Live Fleet Active"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
