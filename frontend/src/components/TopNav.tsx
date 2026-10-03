"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, UserCheck, Languages } from "lucide-react";
import { useLanguage } from "../lib/LanguageContext";

interface SessionData {
  authenticated: boolean;
  role?: "driver" | "depot";
  busId?: string;
  user?: string;
}

export default function TopNav() {
  const pathname = usePathname();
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
      if (
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
      ) {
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

  return (
    <nav className="w-full bg-[#0F172A] border-b border-slate-800 text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-3">
        {/* Brand Logo -> Links to / */}
        <Link
          href="/"
          className="flex items-center space-x-2.5 group focus:outline-none focus:ring-2 focus:ring-red-500 rounded-lg pr-1 shrink-0"
          aria-label="LalPari Live Home"
        >
          <div className="relative w-8 h-8 shrink-0 rounded-lg overflow-hidden bg-slate-900 border border-slate-700/60 shadow-sm flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/lalpari-live-icon.svg"
              alt="LalPari Live Icon"
              className="w-full h-full object-contain"
              width={32}
              height={32}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-black text-base tracking-tight text-white group-hover:text-red-400 transition-colors">
              LalPari<span className="text-[#E11D2A]">Live</span>
            </span>
            <span className="hidden sm:inline-block text-[9px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
              {t.nav_brand_tag}
            </span>
          </div>
        </Link>

        {/* Right Actions: Language Switcher & Authenticated Staff Actions */}
        <div className="flex items-center space-x-2 shrink-0">
          {/* Language Switcher Pill (EN <-> मराठी) */}
          <button
            type="button"
            onClick={toggleLanguage}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 transition-all focus:outline-none focus:ring-2 focus:ring-amber-400 whitespace-nowrap shadow-sm"
            title={language === "en" ? "मराठी भाषेत बदला" : "Switch to English"}
          >
            <Languages className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="font-semibold">{language === "en" ? "मराठी" : "English"}</span>
          </button>

          {/* If authenticated as Driver or Depot, show active status badge and logout button */}
          {session.authenticated && (
            <div className="flex items-center gap-2 ml-1">
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 border border-slate-700 text-slate-300">
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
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
                className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-300 hover:text-white hover:bg-rose-950/60 border border-rose-900/50 transition-all focus:outline-none focus:ring-2 focus:ring-rose-500 whitespace-nowrap"
                title="Log out of current staff session"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>{t.nav_logout}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
