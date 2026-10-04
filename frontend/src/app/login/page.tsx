"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Bus,
  ShieldCheck,
  KeyRound,
  User,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Lock,
  Radio,
  Building2,
  Info,
} from "lucide-react";
import TopNav from "../../components/TopNav";
import { DEMO_BUSES } from "../../config";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialRole = searchParams.get("role") === "depot" ? "depot" : "driver";
  const nextUrl = searchParams.get("next");

  const [role, setRole] = useState<"driver" | "depot">(initialRole);
  const [busId, setBusId] = useState<string>("MH-17-4521");
  const [pin, setPin] = useState<string>("");
  const [username, setUsername] = useState<string>("depot");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [showDemoCredentials, setShowDemoCredentials] = useState<boolean>(true);

  // Sync role if url query changes
  useEffect(() => {
    const r = searchParams.get("role");
    if (r === "depot" || r === "driver") {
      setRole(r);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    let authenticatedSuccess = false;
    let sessionData: any = null;

    try {
      const payload =
        role === "driver"
          ? { role, busId, pin: pin.trim() }
          : { role, username: username.trim(), password: password.trim() };

      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        authenticatedSuccess = true;
        const data = await res.json();
        sessionData = {
          authenticated: true,
          role,
          busId: role === "driver" ? busId : undefined,
          user: role === "depot" ? username : undefined,
          driverToken: "demo-driver-token",
        };
      } else if (res.status === 429) {
        const data = await res.json();
        setError(data.error || "Too many failed login attempts. Please wait 1 minute before trying again.");
        setLoading(false);
        return;
      } else if (res.status === 401) {
        const data = await res.json();
        setError(data.error || "Authentication failed. Please verify credentials.");
        setLoading(false);
        return;
      }
    } catch (err: any) {
      // Endpoint may not be present on static hosting (e.g. Firebase Hosting CDN)
    }

    // Static hosting client fallback
    if (!authenticatedSuccess) {
      if (role === "driver") {
        if (pin.trim() === "1234") {
          authenticatedSuccess = true;
          sessionData = {
            authenticated: true,
            role: "driver",
            busId,
            driverToken: "demo-driver-token",
          };
        } else {
          setError("Invalid Driver PIN. Please check demo credentials (PIN 1234).");
          setLoading(false);
          return;
        }
      } else {
        if (username.trim() === "depot" && password.trim() === "depot123") {
          authenticatedSuccess = true;
          sessionData = {
            authenticated: true,
            role: "depot",
            user: username.trim(),
            driverToken: "demo-driver-token",
          };
        } else {
          setError("Invalid Depot credentials. Please check demo credentials (user: depot, pass: depot123).");
          setLoading(false);
          return;
        }
      }
    }

    if (authenticatedSuccess && sessionData) {
      if (typeof window !== "undefined") {
        localStorage.setItem("lalpari_session", JSON.stringify(sessionData));
      }

      const destination =
        nextUrl && nextUrl.startsWith("/")
          ? nextUrl
          : role === "driver"
          ? "/driver"
          : "/depot";

      window.location.href = destination;
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Brand Header Card */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#E11D2A] to-rose-600 shadow-md shadow-red-500/20 mb-3 border border-red-400/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/lalpari-live-icon.svg"
            alt="LalPari Live"
            className="w-9 h-9 object-contain"
          />
        </div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900">
          LalPari<span className="text-[#E11D2A]"> Live</span> Access
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Authorized operations portal for Sangamner ST Division
        </p>
      </div>

      {/* Role Toggle Selector */}
      <div className="bg-slate-100 p-1 rounded-2xl border border-slate-200 flex items-center mb-6 shadow-inner">
        <button
          type="button"
          onClick={() => {
            setRole("driver");
            setError("");
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
            role === "driver"
              ? "bg-[#E11D2A] text-white shadow-md shadow-red-900/20"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-200"
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>Driver Cockpit</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setRole("depot");
            setError("");
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all ${
            role === "depot"
              ? "bg-[#2563EB] text-white shadow-md shadow-blue-900/20"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-200"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Depot Controller</span>
        </button>
      </div>

      {/* Login Form Card */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        {/* Subtle accent border at top */}
        <div
          className={`absolute top-0 left-0 right-0 h-1 transition-colors ${
            role === "driver" ? "bg-[#E11D2A]" : "bg-[#2563EB]"
          }`}
        />

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2.5 animate-shake">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed font-medium">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {role === "driver" ? (
            <>
              {/* Hidden username for browser accessibility and password manager compliance */}
              <input type="hidden" name="username" autoComplete="username" value={busId} />

              {/* Bus Selection */}
              <div>
                <label htmlFor="assigned-bus" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Assigned Bus (गाडी क्रमांक)
                </label>
                <div className="relative">
                  <Bus className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                  <select
                    id="assigned-bus"
                    name="busId"
                    value={busId}
                    onChange={(e) => setBusId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 pl-10 pr-8 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#E11D2A] focus:border-transparent transition-all appearance-none cursor-pointer"
                  >
                    {DEMO_BUSES.map((b) => (
                      <option key={b.id} value={b.id} className="bg-white text-slate-900">
                        {b.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
                </div>
              </div>

              {/* Driver PIN */}
              <div>
                <label htmlFor="driver-pin" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  4-Digit Driver PIN
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="driver-pin"
                    name="pin"
                    autoComplete="current-password"
                    type={showPassword ? "text" : "password"}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 4-digit PIN (e.g. 1234)"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 pl-10 pr-10 text-sm font-mono tracking-widest text-slate-900 placeholder:text-slate-400 placeholder:font-sans placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-[#E11D2A] focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 p-1"
                    aria-label={showPassword ? "Hide PIN" : "Show PIN"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Depot Controller Username */}
              <div>
                <label htmlFor="depot-username" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Controller Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="depot-username"
                    name="username"
                    autoComplete="username"
                    type="text"
                    placeholder="depot"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all"
                  />
                </div>
              </div>

              {/* Depot Controller Password */}
              <div>
                <label htmlFor="depot-password" className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    id="depot-password"
                    name="password"
                    autoComplete="current-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="depot123"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-3 pl-10 pr-10 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2 ${
              role === "driver"
                ? "bg-[#E11D2A] hover:bg-red-700 shadow-red-700/20"
                : "bg-[#2563EB] hover:bg-blue-700 shadow-blue-700/20"
            }`}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Authenticating...</span>
              </span>
            ) : (
              <>
                <span>Sign in as {role === "driver" ? "Driver" : "Depot Controller"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Collapsible Demo Credentials Box */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowDemoCredentials(!showDemoCredentials)}
            className="w-full flex items-center justify-between text-xs font-semibold text-slate-500 hover:text-slate-800 py-1"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Demo credentials only</span>
              <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded font-bold uppercase">
                Demo only
              </span>
            </span>
            {showDemoCredentials ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showDemoCredentials && (
            <div className="mt-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-2">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-red-600" />
                    Driver Role
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Any configured bus + PIN: <code className="text-red-700 font-mono font-bold bg-red-100 px-1 py-0.5 rounded">1234</code>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRole("driver");
                    setPin("1234");
                  }}
                  className="text-[11px] text-red-600 hover:text-red-700 font-semibold underline self-center"
                >
                  Autofill
                </button>
              </div>

              <div className="flex items-start justify-between gap-2 pt-0.5">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Building2 className="w-3 h-3 text-blue-600" />
                    Depot Controller Role
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    User: <code className="text-blue-700 font-mono font-bold bg-blue-100 px-1 py-0.5 rounded">depot</code> &bull; Password: <code className="text-blue-700 font-mono font-bold bg-blue-100 px-1 py-0.5 rounded">depot123</code>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRole("depot");
                    setUsername("depot");
                    setPassword("depot123");
                  }}
                  className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold underline self-center"
                >
                  Autofill
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Commuter Backlink */}
      <div className="text-center mt-6">
        <Link
          href="/live"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <span>Looking for the live bus map?</span>
          <span className="text-[#E11D2A] underline font-bold">Commuters enter here (No login needed)</span>
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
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

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <Suspense
          fallback={
            <div className="w-full max-w-md mx-auto p-8 rounded-3xl bg-white border-2 border-slate-200 text-center text-slate-600 shadow-xl">
              <div className="w-8 h-8 border-2 border-red-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs">Loading secure login portal...</p>
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
