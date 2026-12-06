"use client";

import Link from "next/link";
import {
  Database,
  LogOut,
  Sparkles,
  UserCircle2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export interface HealthStatus {
  geminiConfigured: boolean;
  geminiModel: string;
  mongoConfigured: boolean;
  mongoConnected: boolean;
  mongoMessage?: string;
}

interface NavbarProps {
  user: {
    name: string;
    email: string;
  };
  health: HealthStatus | null;
}

export function Navbar({ user, health }: NavbarProps) {
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  return (
    <header className="no-print sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-brand-600 text-slate-950 flex items-center justify-center font-black text-sm shadow-md shadow-cyan-500/20 group-hover:scale-105 transition-transform">
            10D
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-white tracking-tight text-lg leading-none">
                10DerOS
              </span>
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                AI
              </span>
            </div>
            <span className="hidden sm:block text-[11px] text-slate-400">
              Pump Tender Intelligence
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 flex-wrap justify-end">
          {health && (
            <>
              <span
                title={health.mongoMessage || "Database status"}
                className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                  health.mongoConnected
                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-400/30"
                    : "bg-amber-500/10 text-amber-300 border-amber-400/30"
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                {health.mongoConnected ? "MongoDB Atlas" : "Local Storage"}
              </span>

              <span
                className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                  health.geminiConfigured
                    ? "bg-cyan-500/10 text-cyan-200 border-cyan-400/30"
                    : "bg-rose-500/10 text-rose-300 border-rose-400/30"
                }`}
              >
                {health.geminiConfigured ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                )}
                <Sparkles className="w-3 h-3 text-cyan-400" />
                {health.geminiConfigured
                  ? health.geminiModel
                  : "Gemini Key Needed"}
              </span>
            </>
          )}

          <div className="flex items-center gap-2.5 pl-3 border-l border-white/10">
            <UserCircle2 className="w-5 h-5 text-cyan-400 shrink-0" />
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-xs font-semibold text-white">{user.name}</p>
              <p className="text-[11px] text-slate-400">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="ml-1 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
