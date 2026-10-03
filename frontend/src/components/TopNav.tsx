"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MapPin, Radio, ShieldAlert, LogIn, LogOut, UserCheck, Languages } from "lucide-react";
import { useLanguage } from "../lib/LanguageContext";

interface SessionData {
  authenticated: boolean;
  role?: "driver" | "depot";
  busId?: string;
  user?: string;
}

export default function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const [session, setSession] = useState<SessionData>({ authenticated: false });
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const checkSession = async () => {
      // 1. Check client-side session first (instant & zero 404s on static CDN)
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("lalpari_session");
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (isMounted && parsed.authenticated) {
              setSession(parsed);
              return;
            }
          } catch (e) {}
        }
      }

      // 2. On local Next.js dev server, check cookie-backed session API
      if (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
        try {
          const res = await fetch("/api/session");
          if (res.ok) {
            const data = await res.json();
            if (isMounted && data.authenticated) {
              setSession(data);
              return;
            }
          }
        } catch (err) {
          // Fall through
        }
      }

      if (isMounted) {
        setSession({ authenticated: false });
      }
    };

    checkSession();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/logout", { method: "POST" });
    } catch (err) {
      // Ignore if on static hosting
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem("lalpari_session");
    }

    setSession({ authenticated: false });
    window.location.href = "/";
  };

  const navLinks = [
    { href: "/live", label: t.nav_live, icon: MapPin, isLive: true },
    { href: "/driver", label: t.nav_driver, icon: Radio },
    { href: "/depot", label: t.nav_depot, icon: ShieldAlert },
  ];

  return (
    <nav className="w-full bg-[#0F172A] border-b border-slate-800 text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-6xl mx-auto px-3 py-2 flex items-center justify-between gap-2">
        {/* Brand Logo -> Links to / */}
        <Link
          href="/"
          className="flex items-center space-x-2 group focus:outline-none focus:ring-2 focus:ring-red-500 rounded-lg pr-1 shrink-0"
          aria-label="LalPari Live Home"
        >
          <div className="relative w-7 h-7 shrink-0 rounded-lg overflow-hidden bg-slate-900 border border-slate-700/60 shadow-sm flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/lalpari-live-icon.svg"
              alt="LalPari Live Icon"
              className="w-full h-full object-contain"
              width={28}
              height={28}
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-sm tracking-tight text-white group-hover:text-red-400 transition-colors">
              LalPari<span className="text-[#E11D2A]">Live</span>
            </span>
            <span className="hidden sm:inline-block text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-1.5 py-0.2 rounded font-bold uppercase tracking-wider">
              {t.nav_brand_tag}
            </span>
          </div>
        </Link>

        {/* Navigation Links & Auth Actions */}
        <div className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto py-0.5">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center space-x-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-red-500 whitespace-nowrap ${
                  isActive
                    ? "bg-[#E11D2A] text-white shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-slate-800"
                }`}
              >
                {item.isLive && (
                  <span className="relative flex h-2 w-2 mr-0.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                  </span>
                )}
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="h-4 w-px bg-slate-700 mx-1 shrink-0" />

          {/* Language Switcher Pill (EN <-> मराठी) */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 transition-all focus:outline-none focus:ring-2 focus:ring-amber-400 whitespace-nowrap"
            title={language === "en" ? "मराठी भाषेत बदला" : "Switch to English"}
          >
            <Languages className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-semibold">{language === "en" ? "मराठी" : "English"}</span>
          </button>

          <div className="h-4 w-px bg-slate-700 mx-0.5 shrink-0" />

          {/* Auth Button: Login vs Role-Logout */}
          {session.authenticated ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-800 border border-slate-700 text-slate-300">
                <UserCheck className="w-3 h-3 text-emerald-400" />
                <span>
                  {session.role === "driver"
                    ? `Driver (${session.busId || "Active"})`
                    : `Depot (${session.user || "depot"})`}
                </span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex items-center space-x-1 px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-950/60 border border-rose-900/50 transition-all focus:outline-none focus:ring-2 focus:ring-rose-500 whitespace-nowrap"
                title="Log out of current session"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>
                  <span className="inline md:hidden text-[10px] uppercase font-bold mr-1 text-slate-300">
                    {session.role === "driver" ? "Driver" : "Depot"}
                  </span>
                  {t.nav_logout}
                </span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-red-500 whitespace-nowrap ${
                pathname === "/login"
                  ? "bg-slate-800 text-white border border-slate-700"
                  : "text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <LogIn className="w-3.5 h-3.5 text-slate-400" />
              <span>{t.nav_login}</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
