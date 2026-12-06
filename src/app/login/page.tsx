"use client";

import { useState, useEffect } from "react";
import {
  FileCheck2,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  Cpu,
  Layers,
  Zap,
  Loader2,
} from "lucide-react";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoAllowed, setDemoAllowed] = useState(true);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        if (typeof data.demoLoginAllowed === "boolean") {
          setDemoAllowed(data.demoLoginAllowed);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        setLoading(false);
        return;
      }
      window.location.assign("/");
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  }

  async function handleDemoAccess() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to start demo session");
        setDemoLoading(false);
        return;
      }
      window.location.assign("/");
    } catch {
      setError("Network error while starting demo session.");
      setDemoLoading(false);
    }
  }

  const isBusy = loading || demoLoading;

  return (
    <div className="relative min-h-screen bg-slate-950 text-white overflow-hidden flex items-center justify-center p-4 sm:p-6">
      {/* Futuristic Cyber Grid & Ambient Orbs */}
      <div className="pointer-events-none fixed inset-0 bg-cyber-grid" />
      <div className="pointer-events-none fixed -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-cyan-500/15 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 -right-32 w-[560px] h-[560px] rounded-full bg-brand-600/20 blur-[140px]" />

      <div className="relative z-10 w-full max-w-5xl grid lg:grid-cols-12 rounded-3xl border border-white/10 bg-slate-900/60 backdrop-blur-2xl shadow-[0_24px_90px_-15px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Left Futuristic Intelligence Showcase */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-brand-900/40 border-b lg:border-b-0 lg:border-r border-white/10 relative overflow-hidden">
          <div className="pointer-events-none absolute right-6 top-6 w-28 h-28 rounded-full border border-cyan-400/20 animate-float-slow" />

          <div>
            <div className="flex items-center justify-between gap-3 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-brand-600 flex items-center justify-center font-black text-sm text-slate-950 shadow-lg shadow-cyan-500/25">
                  10D
                </div>
                <div>
                  <span className="text-xl font-bold tracking-tight text-white block leading-none">
                    10DerOS
                  </span>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
                    Hydraulic AI Engine
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                System Online
              </span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/25 text-cyan-300 text-xs font-medium mb-4">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              Next-Gen Tender Intelligence for Pump OEMs
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight bg-gradient-to-r from-white via-slate-100 to-cyan-200 bg-clip-text text-transparent">
              Turn 300-page tender packs into pump selection specs in seconds.
            </h1>

            <p className="mt-4 text-slate-300/90 text-sm leading-relaxed">
              Ingest multi-file tender packs—digital &amp; rotated scanned PDFs,
              corrigenda, engineering drawings, and Excel BOQs—into auditable,
              SI-normalized pump duty sheets and risk matrices.
            </p>
          </div>

          {/* Capability Telemetry Cards */}
          <div className="mt-8 space-y-3">
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-cyan-400/30 transition flex items-start gap-3.5">
              <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Part A · Pump Selection Ready
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Normalized flow (m³/hr), TDH (m), NPSHa, MOC, motor ratings &amp;
                  corrigendum overrides.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-amber-400/30 transition flex items-start gap-3.5">
              <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-300 shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Part B · Disqualification &amp; Commercial Radar
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Flags EMD traps, efficiency shortfall penalties, and
                  cross-document drawing conflicts.
                </p>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-4 text-[11px] font-mono text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                2-Pass Multimodal AI
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-brand-400" />
                Excel &amp; JSON Export
              </span>
            </div>
          </div>
        </div>

        {/* Right Glassmorphic Auth Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center bg-slate-900/40">
          <div className="max-w-md w-full mx-auto">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 p-1 bg-slate-950/80 border border-white/10 rounded-xl mb-7">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`py-2.5 text-xs font-semibold rounded-lg transition-all ${
                  mode === "login"
                    ? "bg-gradient-to-r from-brand-600 to-cyan-600 text-white shadow-lg shadow-brand-600/25"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`py-2.5 text-xs font-semibold rounded-lg transition-all ${
                  mode === "register"
                    ? "bg-gradient-to-r from-brand-600 to-cyan-600 text-white shadow-lg shadow-brand-600/25"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="text-2xl font-bold text-white tracking-tight">
              {mode === "login"
                ? "Access Engineering Workspace"
                : "Initialize Engineer Account"}
            </h2>
            <p className="text-xs text-slate-400 mt-1 mb-6">
              {mode === "login"
                ? "Sign in to manage tender packs, hydraulic specs, and exports."
                : "Create your account to persist tender analyses across sessions."}
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rohan Dhaygude"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-950/70 text-white placeholder-slate-500 border border-white/10 rounded-xl focus:outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/20 transition"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@company.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-950/70 text-white placeholder-slate-500 border border-white/10 rounded-xl focus:outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/20 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-950/70 text-white placeholder-slate-500 border border-white/10 rounded-xl focus:outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-500/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 p-0.5"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-3 px-4 bg-gradient-to-r from-brand-600 via-brand-500 to-cyan-500 hover:from-brand-500 hover:to-cyan-400 text-white text-sm font-semibold rounded-xl shadow-lg shadow-brand-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    {mode === "login" ? "Enter Workspace" : "Create Account"}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {demoAllowed && (
              <>
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase tracking-wider font-mono">
                    <span className="bg-slate-900 px-3 text-slate-400">
                      Instant Evaluation
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDemoAccess}
                  disabled={isBusy}
                  className="group w-full py-3 px-4 bg-white/[0.04] hover:bg-white/[0.09] text-slate-100 text-sm font-semibold rounded-xl border border-cyan-400/30 hover:border-cyan-400/60 transition-all flex items-center justify-center gap-2.5 disabled:opacity-50"
                >
                  {demoLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                      Launching Demo Workspace...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                      Launch Demo Sales Engineer
                    </>
                  )}
                </button>
                <p className="text-[11px] text-center text-slate-500 mt-2.5">
                  Includes a pre-loaded MIDC 45 MLD WTP sample tender report.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
