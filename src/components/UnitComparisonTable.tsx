"use client";

import type { PumpRequirement } from "@/lib/ai/tenderSchema";
import { ArrowDownRight } from "lucide-react";

export function UnitComparisonTable({ pumps }: { pumps: PumpRequirement[] }) {
  if (pumps.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden print-keep-together print:shadow-none">
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Pump Selection Software Quick Matrix
          </h3>
          <p className="text-xs text-slate-500">
            Canonical SI values (m³/hr, m, bar) alongside original tender units —
            click any row to jump to its full datasheet
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-slate-200/80 text-xs font-semibold text-slate-700">
          {pumps.length} pump type{pumps.length > 1 ? "s" : ""}
        </span>
      </div>

      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full text-left text-xs print:text-[10px]">
          <thead className="bg-slate-900 text-slate-200 uppercase text-[11px] print:text-[9px]">
            <tr>
              <th className="px-4 py-3 print:px-2 print:py-2">Ref / Name</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Type</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Qty</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Flow (m³/hr)</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Flow (Original)</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Head / Pressure</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Speed</th>
              <th className="px-4 py-3 print:px-2 print:py-2">Driver (kW / V)</th>
              <th className="px-3 py-3 text-right print:hidden">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pumps.map((p) => {
              const normFlow =
                p.flowRatePerPump.normalizedMaxM3Hr !== null
                  ? `0–${p.flowRatePerPump.normalizedMaxM3Hr}`
                  : p.flowRatePerPump.normalizedM3Hr !== null
                    ? `${p.flowRatePerPump.normalizedM3Hr}`
                    : "NOT STATED";

              const headOrPress =
                p.totalHead.normalizedMeters !== null
                  ? `${p.totalHead.normalizedMeters} m`
                  : p.dischargePressure.normalizedBar !== null
                    ? `${p.dischargePressure.normalizedBar} bar`
                    : "NOT STATED";

              return (
                <tr
                  key={p.pumpId}
                  className="hover:bg-brand-50/40 transition-colors"
                >
                  <td className="px-4 py-3 print:px-2 print:py-2 font-semibold text-slate-900">
                    <div className="flex items-center gap-1.5">
                      {p.dataSheetRef && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 text-[10px] font-bold font-mono">
                          {p.dataSheetRef}
                        </span>
                      )}
                      <span>{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2 text-slate-600 font-mono text-[11px] print:text-[9px]">
                    {p.pumpTypeNormalized}
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2 font-bold text-slate-900 tabular-nums">
                    {p.quantity.total ?? "—"}
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2">
                    <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200 font-bold tabular-nums">
                      {normFlow}
                    </span>
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2 text-slate-600">
                    {p.flowRatePerPump.rawText ?? "NOT STATED"}
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2 font-bold text-slate-900 tabular-nums">
                    {headOrPress}
                    {p.corrigendumChanges.length > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] bg-amber-100 text-amber-800 border border-amber-300 font-bold">
                        REV
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2 text-slate-600 tabular-nums">
                    {p.speedRpm.value !== null
                      ? `${p.speedRpm.isMaxLimit ? "≤ " : ""}${p.speedRpm.value} rpm`
                      : "NOT STATED"}
                  </td>
                  <td className="px-4 py-3 print:px-2 print:py-2 text-slate-700 font-medium tabular-nums">
                    {p.driver.ratedPowerKw !== null
                      ? `${p.driver.isMinimumPowerOnly ? "≥ " : ""}${p.driver.ratedPowerKw} kW`
                      : p.driver.ratedPowerHp !== null
                        ? `${p.driver.ratedPowerHp} HP`
                        : "NOT STATED"}
                    {p.driver.voltageVolts ? ` · ${p.driver.voltageVolts} V` : ""}
                  </td>
                  <td className="px-3 py-3 text-right print:hidden">
                    <a
                      href={`#pump-${p.pumpId}`}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Inspect
                      <ArrowDownRight className="w-3.5 h-3.5" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
