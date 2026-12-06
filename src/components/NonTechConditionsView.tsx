"use client";

import { useState } from "react";
import type { TenderExtractionResult } from "@/lib/ai/tenderSchema";
import { AlertOctagon, Search, ShieldAlert } from "lucide-react";

export function NonTechConditionsView({
  nonTech,
}: {
  nonTech: TenderExtractionResult["nonTechnicalRequirements"];
}) {
  const [filter, setFilter] = useState<
    "all" | "critical" | "important" | "routine"
  >("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();

  const filteredCategories = nonTech.categories
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => {
        if (filter !== "all" && item.criticality !== filter) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          (item.exactValues ?? "").toLowerCase().includes(q) ||
          item.sourceRef.toLowerCase().includes(q)
        );
      }),
    }))
    .filter((cat) => cat.items.length > 0);

  const allItems = nonTech.categories.flatMap((c) => c.items);
  const criticalItems = nonTech.categories.flatMap((c) =>
    c.items
      .filter((i) => i.criticality === "critical" || i.disqualificationRisk)
      .map((i) => ({ ...i, categoryName: c.categoryName }))
  );

  const counts = {
    all: allItems.length,
    critical: allItems.filter((i) => i.criticality === "critical").length,
    important: allItems.filter((i) => i.criticality === "important").length,
    routine: allItems.filter((i) => i.criticality === "routine").length,
  };

  return (
    <div className="space-y-6">
      {/* Critical Disqualification Alerts Banner */}
      <div className="bg-gradient-to-r from-rose-50 to-amber-50/60 border border-rose-200 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 text-rose-900 font-bold text-sm mb-2">
          <AlertOctagon className="w-5 h-5 text-rose-600" />
          Critical &amp; Bid-Disqualifying Conditions ({criticalItems.length})
        </div>
        <p className="text-xs text-rose-800 mb-3">
          Missing any of these conditions can lead to immediate bid rejection or
          EMD forfeiture.
        </p>

        {nonTech.bidDecisionHighlights.length > 0 && (
          <ul className="space-y-2">
            {nonTech.bidDecisionHighlights.map((hl, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-xs text-rose-950 font-medium bg-white/80 rounded-xl px-3.5 py-2.5 border border-rose-200/80"
              >
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{hl}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(["all", "critical", "important", "routine"] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setFilter(lvl)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                filter === lvl
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {lvl === "all" ? "All" : lvl} ({counts[lvl]})
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clauses, EMD, penalty..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Dynamic Categories */}
      <div className="space-y-4">
        {filteredCategories.map((cat) => (
          <div
            key={cat.categoryName}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {cat.categoryName}
                </h3>
                {cat.description && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {cat.description}
                  </p>
                )}
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-xs font-semibold text-slate-700">
                {cat.items.length} item{cat.items.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {cat.items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 hover:bg-slate-50/60 transition-colors print-keep-together"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          item.criticality === "critical"
                            ? "bg-rose-100 text-rose-800 border border-rose-200"
                            : item.criticality === "important"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {item.criticality}
                      </span>
                      {item.disqualificationRisk && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white">
                          DISQUALIFICATION RISK
                        </span>
                      )}
                      {item.corrigendumUpdated && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-white">
                          UPDATED BY CORRIGENDUM
                        </span>
                      )}
                      <h4 className="text-sm font-bold text-slate-900">
                        {item.title}
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-500 font-mono shrink-0">
                      {item.sourceRef}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">
                    {item.summary}
                  </p>

                  {item.exactValues && (
                    <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                      <span className="text-slate-500 font-medium">
                        Exact Requirement:
                      </span>
                      <span className="font-bold text-slate-900 font-mono">
                        {item.exactValues}
                      </span>
                    </div>
                  )}

                  {item.corrigendumNote && (
                    <p className="mt-2 text-[11px] text-amber-800 font-medium">
                      Corrigendum Note: {item.corrigendumNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
