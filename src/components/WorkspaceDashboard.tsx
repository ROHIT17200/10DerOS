"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar, type HealthStatus } from "@/components/Navbar";
import { UploadPackDropzone } from "@/components/UploadPackDropzone";
import type { StoredTenderSummary } from "@/lib/storage/tenderStore";
import {
  FileText,
  Trash2,
  ArrowUpRight,
  Clock,
  AlertTriangle,
  Wrench,
  FileSpreadsheet,
  Info,
  Search,
  Layers,
  ShieldAlert,
  Timer,
} from "lucide-react";

interface WorkspaceDashboardProps {
  user: { userId: string; name: string; email: string };
  initialHealth: HealthStatus;
  initialTenders: StoredTenderSummary[];
}

export function WorkspaceDashboard({
  user,
  initialHealth,
  initialTenders,
}: WorkspaceDashboardProps) {
  const router = useRouter();
  const [tenders, setTenders] = useState<StoredTenderSummary[]>(initialTenders);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    setTenders(initialTenders);
  }, [initialTenders]);

  async function refreshList() {
    const res = await fetch("/api/tenders", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTenders(data.tenders ?? []);
    }
  }

  async function handleDelete(tenderId: string) {
    setDeletingId(tenderId);
    try {
      const res = await fetch(`/api/tenders/${tenderId}`, { method: "DELETE" });
      if (res.ok) {
        setTenders((prev) => prev.filter((t) => t.tenderId !== tenderId));
      }
    } finally {
      setDeletingId(null);
    }
  }

  const totalUnits = tenders.reduce((sum, t) => sum + t.totalPumpUnits, 0);
  const totalCritical = tenders.reduce(
    (sum, t) => sum + t.criticalConditionsCount,
    0
  );
  const avgSec =
    tenders.length > 0
      ? (
          tenders.reduce((sum, t) => sum + t.processingMs, 0) /
          tenders.length /
          1000
        ).toFixed(1)
      : "0.0";

  const q = searchQuery.trim().toLowerCase();
  const filteredTenders = q
    ? tenders.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.tenderNumber ?? "").toLowerCase().includes(q) ||
          (t.issuingAuthority ?? "").toLowerCase().includes(q) ||
          t.packName.toLowerCase().includes(q)
      )
    : tenders;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} health={initialHealth} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Helpful environment status banner if DB or Gemini isn't in .env yet */}
        {(!initialHealth.mongoConnected || !initialHealth.geminiConfigured) && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3.5 flex items-start gap-3 text-xs text-amber-950">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Environment Setup Notice</p>
              {!initialHealth.geminiConfigured && (
                <p>
                  • <strong>GEMINI_API_KEY</strong> is not set in{" "}
                  <code>.env.local</code>. You can paste a free Gemini API key
                  directly in the upload panel below to run extractions right
                  away.
                </p>
              )}
              {!initialHealth.mongoConnected && (
                <p>
                  • <strong>MongoDB Atlas</strong> is not connected yet (
                  {initialHealth.mongoMessage}). Extractions are currently saved
                  locally in <code>.local-data/</code> and remain downloadable
                  as Excel &amp; JSON.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Workspace KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-brand-50 text-brand-600 border border-brand-100">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Tender Packs
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {tenders.length}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Pump Units
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {totalUnits}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-100">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Critical Clauses
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {totalCritical}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                Avg Extraction
              </p>
              <p className="text-xl font-bold text-slate-900 tabular-nums">
                {avgSec}s
              </p>
            </div>
          </div>
        </section>

        {/* Upload Section */}
        <UploadPackDropzone
          geminiConfigured={initialHealth.geminiConfigured}
          defaultModel={initialHealth.geminiModel}
          onSuccess={(tenderId) => {
            refreshList();
            router.push(`/tenders/${tenderId}`);
          }}
        />

        {/* Processed Tenders History */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Processed Tender Packs ({filteredTenders.length})
              </h2>
              <p className="text-xs text-slate-500">
                Open any tender report to inspect pump duties, commercial
                conditions, and export Excel / JSON.
              </p>
            </div>

            {tenders.length > 0 && (
              <div className="relative sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by tender no, title, authority..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            )}
          </div>

          {filteredTenders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-semibold text-slate-700">
                {tenders.length === 0
                  ? "No tender packs processed yet"
                  : "No tenders match your filter"}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {tenders.length === 0
                  ? "Drag and drop all files of a tender pack above to generate your first structured report."
                  : "Try clearing your search query."}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredTenders.map((t) => (
                <div
                  key={t.tenderId}
                  className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md hover:border-brand-300 transition-all flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200 text-[11px] font-bold font-mono truncate max-w-[70%]">
                        {t.tenderNumber || t.packName}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {new Intl.DateTimeFormat("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          timeZone: "UTC",
                        }).format(new Date(t.createdAt))}
                      </span>
                    </div>

                    <Link
                      href={`/tenders/${t.tenderId}`}
                      className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition line-clamp-2"
                    >
                      {t.title}
                    </Link>
                    <p className="text-xs text-slate-500 mt-1.5">
                      {t.issuingAuthority || "Authority not stated"} ·{" "}
                      {t.fileCount} files · {(t.processingMs / 1000).toFixed(1)}s
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                        <Wrench className="w-3.5 h-3.5 text-brand-600" />
                        {t.pumpCount} types ({t.totalPumpUnits} units)
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 font-semibold text-rose-700 border border-rose-100">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {t.criticalConditionsCount} critical
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <a
                        href={`/api/tenders/${t.tenderId}/export?format=xlsx`}
                        title="Download Excel"
                        className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        disabled={deletingId === t.tenderId}
                        onClick={() => handleDelete(t.tenderId)}
                        title="Delete tender"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <Link
                        href={`/tenders/${t.tenderId}`}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-brand-600 text-white text-xs font-semibold transition"
                      >
                        Open Report
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
