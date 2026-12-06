"use client";

import { useState } from "react";
import Link from "next/link";
import type { StoredTenderRecord } from "@/lib/storage/tenderStore";
import { PumpCard } from "@/components/PumpCard";
import { UnitComparisonTable } from "@/components/UnitComparisonTable";
import { NonTechConditionsView } from "@/components/NonTechConditionsView";
import { DiscrepanciesPanel } from "@/components/DiscrepanciesPanel";
import {
  ArrowLeft,
  CalendarClock,
  Download,
  FileJson,
  FileSpreadsheet,
  Printer,
  Wrench,
  AlertTriangle,
  ClipboardCheck,
  Package,
  History,
  ListOrdered,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type TabKey = "pumps" | "conditions" | "discrepancies" | "allied";

export function TenderReportView({
  record,
}: {
  record: StoredTenderRecord;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("pumps");
  const [showPrecedence, setShowPrecedence] = useState(false);
  const { extraction } = record;
  const meta = extraction.tenderMetadata;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Export Actions */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Tender Workspace
        </Link>

        <div className="flex items-center gap-2 flex-wrap">
          <a
            href={`/api/tenders/${record.tenderId}/export?format=xlsx`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Download Excel (.xlsx)
          </a>
          <a
            href={`/api/tenders/${record.tenderId}/export?format=json`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition"
          >
            <FileJson className="w-4 h-4" />
            Download JSON
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition"
          >
            <Printer className="w-4 h-4" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Executive Hero Card */}
      <div className="rounded-3xl border border-slate-200 shadow-sm overflow-hidden bg-white">
        <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-brand-900 text-white p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-400/30 text-xs font-bold font-mono">
                  {meta.tenderNumber || "Tender No. Not Stated"}
                </span>
                {meta.corrigendaApplied.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/40 text-xs font-semibold">
                    <History className="w-3.5 h-3.5" />
                    {meta.corrigendaApplied.length} Corrigend
                    {meta.corrigendaApplied.length > 1 ? "a" : "um"} Applied
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px] font-mono">
                  {(record.processingMs / 1000).toFixed(1)}s · {record.fileCount}{" "}
                  files
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-300">
                {meta.issuingAuthority || "Issuing authority not stated"} ·{" "}
                {meta.projectLocation || "Location not stated"}
                {meta.schemeName ? ` · ${meta.schemeName}` : ""}
              </p>
            </div>

            {/* KPI Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
                <div className="text-[11px] text-slate-400">Pump Types</div>
                <div className="text-xl font-bold text-white tabular-nums">
                  {record.pumpCount}
                </div>
                <div className="text-[11px] text-cyan-300">
                  {record.totalPumpUnits} total units
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/25">
                <div className="text-[11px] text-rose-200">Critical Terms</div>
                <div className="text-xl font-bold text-rose-100 tabular-nums">
                  {record.criticalConditionsCount}
                </div>
                <div className="text-[11px] text-rose-300">Must verify</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/25">
                <div className="text-[11px] text-amber-200">Discrepancies</div>
                <div className="text-xl font-bold text-amber-100 tabular-nums">
                  {record.discrepanciesCount}
                </div>
                <div className="text-[11px] text-amber-300">Flagged risks</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10">
                <div className="text-[11px] text-slate-400">Bid Deadline</div>
                <div className="text-xs font-bold text-white mt-1 flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>{meta.bidSubmissionDeadline || "NOT STATED"}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Commercial Strip */}
        <div className="px-6 py-4 bg-white grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">
              Estimated Cost
            </span>
            <span className="font-bold text-slate-900 mt-0.5 block">
              {meta.estimatedCostRaw || "NOT STATED IN TENDER"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">
              Completion Period
            </span>
            <span className="font-bold text-slate-900 mt-0.5 block">
              {meta.completionPeriod || "NOT STATED IN TENDER"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">
              Contract Type
            </span>
            <span className="font-bold text-slate-900 mt-0.5 block">
              {meta.contractType || "NOT STATED IN TENDER"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">
              Site Conditions
            </span>
            <span className="font-semibold text-slate-800 mt-0.5 block line-clamp-2">
              {meta.siteConditionsSummary || "NOT STATED IN TENDER"}
            </span>
          </div>
        </div>

        {/* Expandable Corrigenda & Order of Precedence */}
        {(meta.corrigendaApplied.length > 0 ||
          meta.orderOfPrecedence.length > 0) && (
          <div className="px-6 py-3 bg-slate-50/80 border-t border-slate-200/80 text-xs">
            <button
              type="button"
              onClick={() => setShowPrecedence(!showPrecedence)}
              className="flex items-center justify-between w-full text-left font-semibold text-slate-700 hover:text-slate-900"
            >
              <span className="inline-flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-brand-600" />
                Order of Precedence &amp; Applied Corrigenda (
                {meta.corrigendaApplied.length})
              </span>
              <span className="no-print">
                {showPrecedence ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </span>
            </button>

            <div
              className={
                showPrecedence
                  ? "mt-3 grid md:grid-cols-2 gap-4 pt-3 border-t border-slate-200"
                  : "hidden print:grid mt-3 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200"
              }
            >
                {meta.corrigendaApplied.length > 0 && (
                  <div>
                    <p className="font-bold text-amber-900 mb-1.5">
                      Corrigenda Applied
                    </p>
                    <ul className="space-y-1 text-slate-700 list-disc list-inside">
                      {meta.corrigendaApplied.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {meta.orderOfPrecedence.length > 0 && (
                  <div>
                    <p className="font-bold text-slate-800 mb-1.5">
                      Document Order of Precedence
                    </p>
                    <ul className="space-y-1 text-slate-700">
                      {meta.orderOfPrecedence.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
          </div>
        )}
      </div>

      {/* Section Tabs */}
      <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setActiveTab("pumps")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 ${
            activeTab === "pumps"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Wrench className="w-4 h-4 text-cyan-400" />
          Part A · Pumps ({extraction.pumps.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("conditions")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 ${
            activeTab === "conditions"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <ClipboardCheck className="w-4 h-4 text-emerald-400" />
          Part B · Non-Technical Conditions
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("discrepancies")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 ${
            activeTab === "discrepancies"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          Discrepancies &amp; Traps ({extraction.discrepanciesAndRisks.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("allied")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shrink-0 ${
            activeTab === "allied"
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Package className="w-4 h-4 text-brand-400" />
          Allied Non-Pump Scope &amp; Files (
          {extraction.alliedNonPumpEquipment.length})
        </button>
      </div>

      {/* Interactive Screen Tab Content */}
      <div className="print:hidden space-y-6">
        {activeTab === "pumps" && (
          <div className="space-y-6">
            <UnitComparisonTable pumps={extraction.pumps} />
            {extraction.pumps.map((pump) => (
              <PumpCard key={pump.pumpId} pump={pump} />
            ))}
          </div>
        )}

        {activeTab === "conditions" && (
          <NonTechConditionsView nonTech={extraction.nonTechnicalRequirements} />
        )}

        {activeTab === "discrepancies" && (
          <DiscrepanciesPanel items={extraction.discrepanciesAndRisks} />
        )}

        {activeTab === "allied" && (
          <div className="space-y-6">
            {/* Allied Non-Pump Equipment */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                <h3 className="text-sm font-bold text-slate-900">
                  Allied Non-Pump Equipment (Excluded from Pump Selection)
                </h3>
                <p className="text-xs text-slate-500">
                  Listed separately so cranes, blowers, valves, and electrical
                  panels are never mixed up with pump requirements.
                </p>
              </div>
              {extraction.alliedNonPumpEquipment.length === 0 ? (
                <div className="p-6 text-xs text-slate-500">
                  No separate allied equipment items recorded.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">Equipment</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Quantity</th>
                        <th className="px-4 py-3">Key Specifications</th>
                        <th className="px-4 py-3">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {extraction.alliedNonPumpEquipment.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {item.name}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {item.category}
                          </td>
                          <td className="px-4 py-3 text-slate-800 font-medium">
                            {item.quantity || "NOT STATED"}
                          </td>
                          <td className="px-4 py-3 text-slate-700">
                            {item.keySpecs || "—"}
                          </td>
                          <td className="px-4 py-3 text-slate-500 font-mono">
                            {item.sourceRef || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Source Files Inventory */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Uploaded Pack Files Inventory
                </h3>
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  {extraction.sourceFilesInventory.length} files analyzed
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {extraction.sourceFilesInventory.map((f, idx) => (
                  <div
                    key={idx}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/50"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-slate-900">
                          {f.fileName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                          {f.detectedRole}
                        </span>
                        {f.isReferenceOnly && (
                          <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-bold">
                            REFERENCE ONLY
                          </span>
                        )}
                      </div>
                      <p className="text-slate-600 mt-1">{f.summary}</p>
                    </div>
                    <span className="text-[11px] text-slate-400 uppercase font-mono">
                      {f.fileType}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full Print / PDF Layout: resembles detailed report & keeps each pump on its own intact page */}
      <div className="hidden print:block space-y-6">
        <div className="space-y-4">
          <div className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2">
            <Wrench className="w-4 h-4 text-cyan-400" />
            Part A · Pump Selection Summary Matrix ({extraction.pumps.length})
          </div>
          <UnitComparisonTable pumps={extraction.pumps} />
        </div>

        {extraction.pumps.map((pump) => (
          <div key={`print-${pump.pumpId}`} className="print-page-break">
            <PumpCard pump={pump} />
          </div>
        ))}

        <div className="print-page-break space-y-4">
          <div className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-emerald-400" />
            Part B · Non-Technical &amp; Commercial Conditions
          </div>
          <NonTechConditionsView nonTech={extraction.nonTechnicalRequirements} />
        </div>

        <div className="print-page-break space-y-4">
          <div className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            Discrepancies, Missing Data &amp; Reference-Only Traps (
            {extraction.discrepanciesAndRisks.length})
          </div>
          <DiscrepanciesPanel items={extraction.discrepanciesAndRisks} />
        </div>

        <div className="space-y-4 print-keep-together">
          <div className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2">
            <Package className="w-4 h-4 text-brand-400" />
            Allied Non-Pump Scope ({extraction.alliedNonPumpEquipment.length})
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            {extraction.alliedNonPumpEquipment.length === 0 ? (
              <div className="p-4 text-xs text-slate-500">
                No separate allied equipment items recorded.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5">Equipment</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Quantity</th>
                    <th className="px-4 py-2.5">Key Specifications</th>
                    <th className="px-4 py-2.5">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {extraction.alliedNonPumpEquipment.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 font-semibold text-slate-900">
                        {item.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {item.category}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800">
                        {item.quantity || "NOT STATED"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {item.keySpecs || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 font-mono">
                        {item.sourceRef || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
