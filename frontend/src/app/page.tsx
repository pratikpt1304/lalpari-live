"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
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
  QrCode,
  ExternalLink,
} from "lucide-react";

export default function LandingPage() {
  const [baseUrl, setBaseUrl] = useState<string>("http://localhost:3000");
  const [badgeCycleIndex, setBadgeCycleIndex] = useState<number>(0);

  // Read base URL from env or browser origin
  useEffect(() => {
    const envUrl = process.env.NEXT_PUBLIC_BASE_URL;
    if (envUrl) {
      setBaseUrl(envUrl);
    } else if (typeof window !== "undefined") {
      setBaseUrl(window.location.origin);
    }
  }, []);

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
      label: "Seats available",
      pct: "38% Full",
      bg: "bg-emerald-50 text-emerald-800 border-emerald-300",
      dot: "bg-emerald-500",
      iconColor: "text-emerald-600",
    },
    {
      level: "YELLOW",
      label: "Filling up",
      pct: "66% Full",
      bg: "bg-amber-50 text-amber-800 border-amber-300",
      dot: "bg-amber-500",
      iconColor: "text-amber-600",
    },
    {
      level: "RED",
      label: "Overcrowded",
      pct: "88% Full",
      bg: "bg-red-50 text-red-800 border-red-300",
      dot: "bg-red-500",
      iconColor: "text-red-600",
    },
  ];

  const currentBadge = badgeStates[badgeCycleIndex];
  const liveUrl = `${baseUrl}/live`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-[#E11D2A] selection:text-white">
      {/* Top Universal Nav */}
      <TopNav />

      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80 pt-10 pb-16 lg:py-24">
        {/* Subtle decorative radial grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-60" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            
            {/* Left Hero Copy */}
            <div className="lg:col-span-7 text-left space-y-5">
              {/* Civic Tagline Pill */}
              <div className="inline-flex items-center space-x-2 bg-red-50 border border-red-200/80 px-3 py-1 rounded-full text-xs font-semibold text-[#E11D2A]">
                <span className="w-2 h-2 rounded-full bg-[#E11D2A] animate-pulse" />
                <span>AI-THON 2.0 &bull; Track 17: Smart Cities</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#0F172A] leading-[1.15]">
                Know where your bus is,{" "}
                <span className="text-[#E11D2A] underline decoration-red-200 decoration-wavy underline-offset-4">
                  and how full it is.
                </span>
              </h1>

              {/* Subline */}
              <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-xl">
                Live bus tracking and crowd levels for semi-urban commuters,
                starting with Maharashtra&apos;s Sangamner MSRTC corridor.
              </p>

              {/* Call to Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href="/live"
                  className="inline-flex items-center justify-center space-x-2.5 bg-[#E11D2A] hover:bg-[#c81925] active:scale-[0.98] text-white font-bold text-base px-6 py-3.5 rounded-xl shadow-lg shadow-red-600/25 transition-all focus:outline-none focus:ring-4 focus:ring-red-200"
                >
                  <Bus className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Open Live Map</span>
                  <ArrowRight className="w-4 h-4 shrink-0 ml-1" aria-hidden="true" />
                </Link>

                <Link
                  href="/depot"
                  className="inline-flex items-center justify-center space-x-2 bg-white hover:bg-slate-50 active:scale-[0.98] text-[#0F172A] border-2 border-slate-300 hover:border-slate-400 font-bold text-base px-6 py-3.5 rounded-xl transition-all focus:outline-none focus:ring-4 focus:ring-slate-200"
                >
                  <ShieldAlert className="w-5 h-5 text-slate-700 shrink-0" aria-hidden="true" />
                  <span>Depot Dashboard</span>
                </Link>
              </div>

              {/* Mini trust row */}
              <div className="pt-2 flex items-center gap-4 text-xs text-slate-500 font-medium">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" /> No login required for commuters
                </span>
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" /> Real-time sub-second sync
                </span>
              </div>
            </div>

            {/* Right Hero Preview Card (CSS/SVG Animated Map & Badge Simulation) */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[390px] bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-4 relative overflow-hidden">
                {/* Card Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-lg bg-red-600 text-white flex items-center justify-center font-black text-xs">
                      LP
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block leading-tight">
                        Bus MH-17-4521
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Sangamner ST ➔ AVCOE
                      </span>
                    </div>
                  </div>

                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-ping mr-1" />
                    LIVE
                  </span>
                </div>

                {/* Animated Simulated Map Canvas */}
                <div className="my-3 h-[180px] bg-slate-950 rounded-xl relative overflow-hidden border border-slate-800 flex flex-col justify-between p-3">
                  {/* Subtle Grid Background */}
                  <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:12px_12px] opacity-40 pointer-events-none" />

                  {/* Top corridor label */}
                  <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>ROUTE 1 CORRIDOR</span>
                    <span className="text-red-400 font-bold">LAL PARI ACTIVE</span>
                  </div>

                  {/* SVG Route Line with Moving Bus Dot */}
                  <div className="relative z-10 my-auto py-2">
                    <svg viewBox="0 0 320 60" className="w-full h-14 overflow-visible">
                      {/* Base Route Path */}
                      <path
                        d="M 20 30 Q 90 10 160 30 T 300 30"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      {/* Active Blue Progress Path */}
                      <path
                        d="M 20 30 Q 90 10 160 30 T 300 30"
                        fill="none"
                        stroke="#2563EB"
                        strokeWidth="5"
                        strokeDasharray="140 200"
                        strokeDashoffset="0"
                        strokeLinecap="round"
                      />

                      {/* Stops */}
                      <circle cx="20" cy="30" r="5" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
                      <circle cx="90" cy="20" r="4" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
                      <circle cx="160" cy="30" r="4" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
                      <circle cx="230" cy="38" r="4" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />
                      <circle cx="300" cy="30" r="5" fill="#FFFFFF" stroke="#334155" strokeWidth="2" />

                      {/* Moving Red Bus Dot */}
                      <g className="animate-pulse">
                        <circle cx="160" cy="30" r="9" fill="#E11D2A" />
                        <circle cx="160" cy="30" r="14" fill="#E11D2A" opacity="0.3" />
                      </g>
                    </svg>

                    <div className="flex justify-between text-[9px] text-slate-400 px-1 mt-1 font-medium">
                      <span>ST Stand</span>
                      <span>Delhi Naka</span>
                      <span>Akole Bypass</span>
                      <span>AVCOE Gate</span>
                    </div>
                  </div>

                  {/* Live ETA Ticker inside Preview */}
                  <div className="relative z-10 bg-slate-900/90 backdrop-blur-sm rounded-lg px-2.5 py-1.5 flex items-center justify-between text-[11px] border border-slate-800">
                    <span className="text-slate-300 font-medium">
                      Next: <strong className="text-white">Akole Bypass</strong>
                    </span>
                    <span className="text-blue-400 font-bold font-mono">ETA 2.4 mins</span>
                  </div>
                </div>

                {/* Animated Crowd Badge Cycling Card */}
                <div className={`p-3 rounded-xl border transition-all duration-500 ${currentBadge.bg}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Live Passenger Density
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Auto-updates
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className={`w-3 h-3 rounded-full ${currentBadge.dot} animate-pulse`} />
                      <span className="text-sm font-black">{currentBadge.label}</span>
                    </div>
                    <span className="text-xs font-bold font-mono bg-white/80 px-2 py-0.5 rounded border border-slate-200">
                      {currentBadge.pct}
                    </span>
                  </div>
                </div>

                {/* Card Action Link */}
                <Link
                  href="/live"
                  className="mt-3.5 w-full bg-slate-100 hover:bg-red-50 hover:text-[#E11D2A] text-slate-700 font-bold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5"
                >
                  <span>Launch Interactive Simulator</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>


      {/* 2. THE PROBLEM (3 cards) */}
      <section className="py-14 lg:py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold tracking-wider text-[#E11D2A] uppercase">
              The Reality of Semi-Urban Commuting
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1.5">
              The 3 Major Bottlenecks on Rural Transit Corridors
            </h2>
            <p className="text-slate-600 text-sm sm:text-base mt-2">
              Every day, thousands of students and workers in towns like Sangamner face daily uncertainty.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Problem 1 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-red-100 text-[#E11D2A] flex items-center justify-center mb-4">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">
                1. Blind Waiting
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Commuters wait anxiously at bus stops with zero arrival information, unable to know whether the bus left 5 minutes ago or is delayed by 30 minutes.
              </p>
            </div>

            {/* Problem 2 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Users className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">
                2. Overcrowded Buses
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Passengers board dangerously packed buses without prior knowledge, forcing students, women, and senior citizens into hazardous footboard travel.
              </p>
            </div>

            {/* Problem 3 */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A] mb-2">
                3. No Demand Data
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Depot managers schedule routes blindly on static timetables without live passenger density telemetry, leading to mismatched frequency and wasted fuel.
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* 3. HOW IT WORKS (Dark Navy Section for visual contrast) */}
      <section className="py-16 lg:py-24 bg-[#0F172A] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold tracking-widest text-red-400 uppercase">
              End-to-End Pipeline
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mt-1.5">
              How LalPari Live Works
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-2">
              Combining driver smartphone telemetry, door edge-vision AI, and an in-memory transit engine.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Step 1 */}
            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between relative group hover:border-slate-700 transition">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                    <Smartphone className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-black text-slate-500">STEP 01</span>
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  Driver GPS Telemetry
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The driver taps Start Trip on any basic smartphone. High-accuracy GPS transmits to the server every 3 seconds.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between relative group hover:border-slate-700 transition">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
                    <Video className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-black text-slate-500">STEP 02</span>
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  Door Computer Vision
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  A doorway camera powered by YOLOv8n + ByteTrack monitors virtual tripwire crossings, counting boarding vs deboarding.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between relative group hover:border-slate-700 transition">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <Cpu className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-black text-slate-500">STEP 03</span>
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  In-Memory State &amp; ETA
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  FastAPI recalculates smoothed Haversine ETAs (with 8 km/h speed floor) and triggers depot alerts if capacity &gt; 80%.
                </p>
              </div>
            </div>

            {/* Step 4 */}
            <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 flex flex-col justify-between relative group hover:border-slate-700 transition">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                    <Radio className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-black text-slate-500">STEP 04</span>
                </div>
                <h3 className="text-base font-bold text-white mb-1.5">
                  Instant WebSocket Push
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Sub-second broadcasts stream live bus coordinates, arrival minutes, and color crowd badges to commuters and depots.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* 4. THREE PORTALS (Links to the 3 main screens) */}
      <section className="py-14 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold tracking-wider text-[#E11D2A] uppercase">
              Three Unified Portals
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1.5">
              One Cohesive Platform for All Stakeholders
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Commuter Portal */}
            <Link
              href="/live"
              className="group bg-slate-50 hover:bg-white rounded-2xl p-6 border-2 border-slate-200 hover:border-[#E11D2A] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-red-100 text-[#E11D2A] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Bus className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#E11D2A] transition-colors">
                    Commuter View
                  </h3>
                  <span className="text-[10px] bg-red-100 text-[#E11D2A] font-bold px-2 py-0.5 rounded">
                    /live
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  See live buses, ETA and crowd levels. Mobile-first PWA with Leaflet OpenStreetMap and instant stop selector.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center text-xs font-bold text-[#E11D2A]">
                <span>Launch Commuter Portal</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Driver Portal */}
            <Link
              href="/driver"
              className="group bg-slate-50 hover:bg-white rounded-2xl p-6 border-2 border-slate-200 hover:border-[#2563EB] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-blue-100 text-[#2563EB] flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <Radio className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#0F172A] group-hover:text-[#2563EB] transition-colors">
                    Driver Cockpit
                  </h3>
                  <span className="text-[10px] bg-blue-100 text-[#2563EB] font-bold px-2 py-0.5 rounded">
                    /driver
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Start a trip and share your location. Simple PIN authentication (1234), big 1-tap Start/Stop button, and 3s GPS telemetry.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center text-xs font-bold text-[#2563EB]">
                <span>Launch Driver Cockpit</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>

            {/* Depot Portal */}
            <Link
              href="/depot"
              className="group bg-slate-50 hover:bg-white rounded-2xl p-6 border-2 border-slate-200 hover:border-[#0F172A] shadow-sm hover:shadow-xl transition-all flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
                  <ShieldAlert className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-[#0F172A]">
                    Depot Dashboard
                  </h3>
                  <span className="text-[10px] bg-slate-200 text-slate-800 font-bold px-2 py-0.5 rounded">
                    /depot
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Monitor all buses and get overload alerts. Real-time passenger density table, map, and 1-click feeder bus dispatch.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-200 flex items-center text-xs font-bold text-[#0F172A]">
                <span>Launch Depot Console</span>
                <ArrowRight className="w-4 h-4 ml-1.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
              </div>
            </Link>
          </div>
        </div>
      </section>


      {/* 5. CROWD BADGES EXPLAINER */}
      <section className="py-14 bg-slate-50 border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <span className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              Predictive Occupancy
            </span>
            <h2 className="text-2xl font-black text-[#0F172A] mt-1">
              Real-Time Crowd Badges
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Visual comfort signals so commuters know whether to board or wait for the next bus.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Green Badge */}
            <div className="bg-white rounded-xl p-4 border border-emerald-200 shadow-sm flex flex-col items-center text-center">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5 mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                GREEN &lt;50%
              </span>
              <h4 className="text-sm font-bold text-slate-900">Seats available</h4>
              <p className="text-xs text-slate-500 mt-1">
                Plenty of seats; highly comfortable boarding for all passengers.
              </p>
            </div>

            {/* Yellow Badge */}
            <div className="bg-white rounded-xl p-4 border border-amber-200 shadow-sm flex flex-col items-center text-center">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1.5 mb-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                YELLOW 50-80%
              </span>
              <h4 className="text-sm font-bold text-slate-900">Filling up</h4>
              <p className="text-xs text-slate-500 mt-1">
                Limited seating; standing room available in the central aisle.
              </p>
            </div>

            {/* Red Badge */}
            <div className="bg-white rounded-xl p-4 border border-red-200 shadow-sm flex flex-col items-center text-center">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-300 flex items-center gap-1.5 mb-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                RED &gt;80%
              </span>
              <h4 className="text-sm font-bold text-slate-900">Overcrowded</h4>
              <p className="text-xs text-slate-500 mt-1">
                Heavy crowding; depot automatically alerted to dispatch feeder.
              </p>
            </div>
          </div>
        </div>
      </section>


      {/* 6. TARGET IMPACT (Clearly labeled as targets) */}
      <section className="py-14 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold tracking-wider text-[#2563EB] uppercase">
              Projected Outcomes
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] mt-1.5">
              Target Impact
            </h2>
            <p className="text-slate-600 text-sm mt-1">
              Measurable improvements targeted for semi-urban public transport corridors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Stat 1 */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto mb-3">
                <Clock className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="text-3xl sm:text-4xl font-black text-[#0F172A] tracking-tight">
                35-45%
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-1">
                Shorter average waits (target)
              </h3>
              <p className="text-xs text-slate-500 mt-2">
                Commuters time departures to match verified live vehicle positions.
              </p>
            </div>

            {/* Stat 2 */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-xl bg-red-100 text-[#E11D2A] flex items-center justify-center mx-auto mb-3">
                <Fuel className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="text-3xl sm:text-4xl font-black text-[#0F172A] tracking-tight">
                15-20%
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-1">
                Diesel saving (estimated)
              </h3>
              <p className="text-xs text-slate-500 mt-2">
                Depot dynamically schedules extra feeder buses only when demand spikes.
              </p>
            </div>

            {/* Stat 3 */}
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3">
                <HeartHandshake className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="text-3xl sm:text-4xl font-black text-[#0F172A] tracking-tight">
                Zero Footboard
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-1">
                Safer boarding for students, women &amp; seniors
              </h3>
              <p className="text-xs text-slate-500 mt-2">
                Early crowd warnings prevent hazardous overcrowding at terminal stops.
              </p>
            </div>
          </div>

          {/* Mandatory Footnote */}
          <div className="text-center mt-6">
            <p className="text-xs text-slate-400 italic">
              * Estimated targets, to be validated in pilot.
            </p>
          </div>
        </div>
      </section>


      {/* 7. TRY IT: QR CODE SECTION */}
      <section className="py-14 lg:py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl flex flex-col sm:flex-row items-center gap-8">
            {/* Client-side QR Code */}
            <div className="p-4 bg-white rounded-2xl border-2 border-slate-200 shadow-sm shrink-0 flex flex-col items-center">
              <QRCodeSVG
                value={liveUrl}
                size={160}
                level="M"
                includeMargin={true}
                aria-label="QR Code linking to LalPari Live map"
              />
              <span className="text-[10px] text-slate-400 font-mono mt-1">
                Scan with any phone
              </span>
            </div>

            {/* Action text */}
            <div className="space-y-3 text-center sm:text-left">
              <div className="inline-flex items-center space-x-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full text-xs font-bold">
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Instant Mobile Demo</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-[#0F172A]">
                Try It on Your Smartphone
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Scan to watch the bus move on your phone. See live ETA updates and passenger crowd badges adjust in real time.
              </p>
              <div className="pt-1">
                <Link
                  href="/live"
                  className="inline-flex items-center text-sm font-bold text-[#E11D2A] hover:underline"
                >
                  <span>Or open {liveUrl} directly</span>
                  <ArrowRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* 8. FOOTER */}
      <footer className="bg-[#0F172A] text-slate-400 py-10 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <div>
            <div className="flex items-center justify-center sm:justify-start space-x-2 text-white font-extrabold text-base mb-1">
              <span>LalPari<span className="text-[#E11D2A]">Live</span></span>
              <span className="text-slate-500 font-normal">&bull;</span>
              <span className="text-xs text-slate-300 font-medium">Sangamner ST Division</span>
            </div>
            <p className="text-xs text-slate-400">
              Built by Team Pinnacle (TEAM-554) for AI-THON 2.0 | Track 17: Smart Cities &amp; Urban Mobility
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="bg-slate-800/90 text-slate-300 border border-slate-700 px-3 py-1 rounded-full text-[11px] font-mono">
              Prototype: simulated data
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
