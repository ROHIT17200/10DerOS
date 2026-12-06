"use client";

import type { DiscrepancyItem } from "@/lib/ai/tenderSchema";
import { AlertTriangle, ShieldAlert, Info } from "lucide-react";

export function DiscrepanciesPanel({
  items,
}: {
  items: DiscrepancyItem[];
}) {
  if (items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
        No cross-document discrepancies or missing data risks flagged for this
        tender pack.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isHigh = item.severity === "high";
        const isMedium = item.severity === "medium";

        return (
          <div
            key={item.id}
            className={`rounded-2xl border p-4 print-keep-together ${
              isHigh
                ? "bg-rose-50/80 border-rose-200"
                : isMedium
                  ? "bg-amber-50/80 border-amber-200"
                  : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                {isHigh ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                ) : isMedium ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                ) : (
                  <Info className="w-4 h-4 text-slate-600" />
                )}
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    isHigh
                      ? "bg-rose-600 text-white"
                      : isMedium
                        ? "bg-amber-500 text-white"
                        : "bg-slate-600 text-white"
                  }`}
                >
                  {item.severity} · {item.type.replace(/_/g, " ")}
                </span>
                <h4 className="text-sm font-bold text-slate-900">
                  {item.title}
                </h4>
              </div>
              <span className="text-[11px] text-slate-500 font-mono">
                {item.sources.join(" | ")}
              </span>
            </div>

            <p className="text-xs text-slate-800 leading-relaxed mb-2">
              {item.description}
            </p>

            <div className="text-xs bg-white/80 rounded-lg px-3 py-2 border border-slate-200/80 text-slate-900">
              <span className="font-semibold">Recommended Action: </span>
              {item.recommendedAction}
            </div>
          </div>
        );
      })}
    </div>
  );
}
