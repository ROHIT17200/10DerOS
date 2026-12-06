"use client";

import type { PumpRequirement } from "@/lib/ai/tenderSchema";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  FileText,
  Gauge,
  History,
  Settings2,
  Zap,
} from "lucide-react";

function StatusBadge({ status }: { status: string }) {
  if (status === "revised_by_corrigendum") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
        REVISED
      </span>
    );
  }
  if (status === "derived_from_annexure") {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
        ANNEXURE
      </span>
    );
  }
  if (status === "not_stated") {
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-300">
        NOT STATED
      </span>
    );
  }
  return null;
}

function ValueRow({
  label,
  value,
  subValue,
  status,
}: {
  label: string;
  value: string | number | null | undefined;
  subValue?: string | null;
  status?: string;
}) {
  const isMissing =
    value === null ||
    value === undefined ||
    value === "" ||
    status === "not_stated";

  return (
    <div className="py-2 print:py-[2px] border-b border-slate-200/70 last:border-0 flex items-start justify-between gap-3 print:gap-2 text-xs print:text-[9px] print:leading-[1.25]">
      <span className="text-slate-500 shrink-0">{label}</span>
      <div className="text-right">
        <div className="flex items-center justify-end gap-1.5 flex-wrap">
          {isMissing ? (
            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-medium text-[10px] border border-slate-200">
              NOT STATED
            </span>
          ) : (
            <span className="font-semibold text-slate-900">{value}</span>
          )}
          {status && status !== "not_stated" && <StatusBadge status={status} />}
        </div>
        {subValue && !isMissing && (
          <div className="text-[11px] text-slate-500 mt-0.5">{subValue}</div>
        )}
      </div>
    </div>
  );
}

export function PumpCard({ pump }: { pump: PumpRequirement }) {
  const qtyText =
    pump.quantity.total !== null
      ? `${pump.quantity.total} ${pump.quantity.unit}${
          pump.quantity.working !== null || pump.quantity.standby !== null
            ? ` (${pump.quantity.working ?? "?"}W + ${pump.quantity.standby ?? "?"}S)`
            : ""
        }`
      : pump.quantity.rawText || "NOT STATED";

  const flowDisplay =
    pump.flowRatePerPump.rawText ||
    (pump.flowRatePerPump.value !== null
      ? `${pump.flowRatePerPump.value} ${pump.flowRatePerPump.unit ?? ""}`
      : null);

  const flowNormalizedSub =
    pump.flowRatePerPump.normalizedM3Hr !== null
      ? `Normalized: ${
          pump.flowRatePerPump.normalizedMaxM3Hr !== null
            ? `0 – ${pump.flowRatePerPump.normalizedMaxM3Hr}`
            : pump.flowRatePerPump.normalizedM3Hr
        } m³/hr`
      : null;

  const headDisplay =
    pump.totalHead.rawText ||
    (pump.totalHead.value !== null
      ? `${pump.totalHead.value} ${pump.totalHead.unit ?? "m"}`
      : null);

  const headRangeSub =
    pump.totalHead.operatingRangeMinMeters !== null &&
    pump.totalHead.operatingRangeMaxMeters !== null
      ? `Operating range: ${pump.totalHead.operatingRangeMinMeters} m to ${pump.totalHead.operatingRangeMaxMeters} m`
      : pump.totalHead.normalizedMeters !== null &&
          pump.totalHead.unit?.toLowerCase() !== "m"
        ? `Normalized: ${pump.totalHead.normalizedMeters} m`
        : null;

  const pressureDisplay =
    pump.dischargePressure.rawText ||
    (pump.dischargePressure.value !== null
      ? `${pump.dischargePressure.value} ${pump.dischargePressure.unit ?? ""}`
      : null);

  const pressureSub =
    pump.dischargePressure.normalizedBar !== null
      ? `Normalized: ${pump.dischargePressure.normalizedBar} bar`
      : null;

  const tempDisplay =
    pump.liquidConditions.temperatureMinC !== null ||
    pump.liquidConditions.temperatureMaxC !== null
      ? `${pump.liquidConditions.temperatureMinC ?? "?"}°C to ${pump.liquidConditions.temperatureMaxC ?? "?"}°C`
      : null;

  const phDisplay =
    pump.liquidConditions.phMin !== null ||
    pump.liquidConditions.phMax !== null
      ? `${pump.liquidConditions.phMin ?? "?"} – ${pump.liquidConditions.phMax ?? "?"}`
      : null;

  const quickFlow =
    pump.flowRatePerPump.normalizedM3Hr !== null
      ? `${pump.flowRatePerPump.normalizedM3Hr} m³/hr`
      : flowDisplay || "—";

  const quickHead =
    pump.totalHead.normalizedMeters !== null
      ? `${pump.totalHead.normalizedMeters} m TDH`
      : pump.dischargePressure.normalizedBar !== null
        ? `${pump.dischargePressure.normalizedBar} bar`
        : "—";

  const quickPower =
    pump.driver.ratedPowerKw !== null
      ? `${pump.driver.isMinimumPowerOnly ? "≥ " : ""}${pump.driver.ratedPowerKw} kW`
      : pump.driver.ratedPowerHp !== null
        ? `${pump.driver.ratedPowerHp} HP`
        : "—";

  const quickSpeed =
    pump.speedRpm.value !== null
      ? `${pump.speedRpm.isMaxLimit ? "≤ " : ""}${pump.speedRpm.value} rpm`
      : "—";

  return (
    <div
      id={`pump-${pump.pumpId}`}
      className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden scroll-mt-20 print-keep-together print:rounded-2xl print:shadow-none"
    >
      {/* Top Pump Header + Quick Duty Telemetry */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-brand-900 text-white px-6 py-5 space-y-4 print:px-3.5 print:py-2 print:space-y-1.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {pump.dataSheetRef && (
                <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold font-mono">
                  {pump.dataSheetRef}
                </span>
              )}
              <h3 className="text-lg font-bold tracking-tight">{pump.name}</h3>
              <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[11px] font-mono">
                {pump.pumpTypeNormalized}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {pump.pumpTypeRaw || "Pump type not further detailed"} ·{" "}
              <span className="text-slate-400">
                Location: {pump.location || "NOT STATED"}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:items-end gap-1 shrink-0">
            <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold">
              QTY: {qtyText}
            </span>
            {pump.tagNumbers.length > 0 && (
              <span className="text-[11px] text-slate-400 font-mono">
                Tags: {pump.tagNumbers.join(", ")}
              </span>
            )}
          </div>
        </div>

        {/* Quick-Glance Duty Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-white/10 print:gap-1.5 print:pt-1.5">
          <div className="px-3 py-2 print:px-2 print:py-1 rounded-xl bg-white/[0.06] border border-white/10">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Flow Rate
            </span>
            <span className="text-sm font-bold text-cyan-300 tabular-nums">
              {quickFlow}
            </span>
          </div>
          <div className="px-3 py-2 print:px-2 print:py-1 rounded-xl bg-white/[0.06] border border-white/10">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Head / Pressure
            </span>
            <span className="text-sm font-bold text-white tabular-nums">
              {quickHead}
            </span>
          </div>
          <div className="px-3 py-2 print:px-2 print:py-1 rounded-xl bg-white/[0.06] border border-white/10">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Driver Rating
            </span>
            <span className="text-sm font-bold text-amber-300 tabular-nums">
              {quickPower}
            </span>
          </div>
          <div className="px-3 py-2 print:px-2 print:py-1 rounded-xl bg-white/[0.06] border border-white/10">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">
              Speed
            </span>
            <span className="text-sm font-bold text-slate-100 tabular-nums">
              {quickSpeed}
            </span>
          </div>
        </div>
      </div>

      {/* Corrigendum Overrides Callout */}
      {pump.corrigendumChanges.length > 0 && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-3.5 print:px-3.5 print:py-1.5 print:text-[9px]">
          <div className="flex items-center gap-2 text-amber-900 text-xs font-bold mb-1.5">
            <History className="w-4 h-4 text-amber-600" />
            Updated by Corrigendum (Final revised values shown below)
          </div>
          <ul className="space-y-1">
            {pump.corrigendumChanges.map((chg, idx) => (
              <li key={idx} className="text-xs text-amber-950">
                <span className="font-semibold">{chg.corrigendumRef}</span> ·{" "}
                {chg.field}:{" "}
                <span className="line-through text-amber-700/80">
                  {chg.previousValue}
                </span>{" "}
                →{" "}
                <span className="font-bold bg-amber-200/70 px-1.5 py-0.5 rounded">
                  {chg.revisedValue}
                </span>
                {chg.reason && (
                  <span className="text-amber-800"> ({chg.reason})</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* 4-column Technical Grid */}
      <div className="p-6 grid md:grid-cols-2 xl:grid-cols-4 gap-5 print:grid-cols-2 print:gap-1.5 print:p-2.5">
        {/* 1. Hydraulic Duty */}
        <div className="bg-slate-50/80 rounded-2xl p-4 print:p-2 print:rounded-xl border border-slate-200/80">
          <div className="flex items-center gap-2 text-xs print:text-[9px] font-bold text-slate-900 uppercase tracking-wider mb-3 print:mb-1 pb-2 print:pb-0.5 border-b border-slate-200">
            <Gauge className="w-4 h-4 text-brand-600" />
            Hydraulic Duty
          </div>
          <ValueRow
            label="Flow (per pump)"
            value={flowDisplay}
            subValue={flowNormalizedSub}
            status={pump.flowRatePerPump.status}
          />
          <ValueRow
            label="Total Head"
            value={headDisplay}
            subValue={headRangeSub}
            status={pump.totalHead.status}
          />
          {(pump.dischargePressure.value !== null ||
            pump.dischargePressure.rawText) && (
            <ValueRow
              label="Discharge Pressure"
              value={pressureDisplay}
              subValue={pressureSub}
              status={pump.dischargePressure.status}
            />
          )}
          <ValueRow
            label="Speed"
            value={
              pump.speedRpm.rawText ||
              (pump.speedRpm.value !== null ? `${pump.speedRpm.value} rpm` : null)
            }
            status={pump.speedRpm.status}
          />
          <ValueRow
            label="Min Efficiency"
            value={
              pump.minEfficiencyPercent.rawText ||
              (pump.minEfficiencyPercent.value !== null
                ? `${pump.minEfficiencyPercent.value}%`
                : null)
            }
            status={pump.minEfficiencyPercent.status}
          />
          <ValueRow
            label="NPSH Available"
            value={
              pump.npshaMeters.rawText ||
              (pump.npshaMeters.value !== null
                ? `${pump.npshaMeters.value} m`
                : null)
            }
            subValue={pump.npshaMeters.marginRule}
            status={pump.npshaMeters.status}
          />
          <ValueRow
            label="Shut-off Head"
            value={pump.totalHead.shutOffHeadRule}
          />
          <ValueRow
            label="Suction Condition"
            value={pump.suctionCondition}
          />
          <ValueRow
            label="Nozzle Sizes"
            value={
              pump.nozzleSizes.rawText ||
              (pump.nozzleSizes.dischargeDnMm || pump.nozzleSizes.suctionDnMm
                ? `Suction DN ${pump.nozzleSizes.suctionDnMm ?? "?"} / Discharge DN ${pump.nozzleSizes.dischargeDnMm ?? "?"}`
                : null)
            }
          />
        </div>

        {/* 2. Liquid & Process */}
        <div className="bg-slate-50/80 rounded-2xl p-4 print:p-2 print:rounded-xl border border-slate-200/80">
          <div className="flex items-center gap-2 text-xs print:text-[9px] font-bold text-slate-900 uppercase tracking-wider mb-3 print:mb-1 pb-2 print:pb-0.5 border-b border-slate-200">
            <Droplets className="w-4 h-4 text-sky-600" />
            Liquid &amp; Process
          </div>
          <ValueRow
            label="Liquid Handled"
            value={pump.liquidConditions.liquidHandled}
            status={pump.liquidConditions.status}
          />
          <ValueRow
            label="Temperature"
            value={tempDisplay}
            status={tempDisplay ? pump.liquidConditions.status : "not_stated"}
          />
          <ValueRow
            label="Specific Gravity"
            value={pump.liquidConditions.specificGravity}
            status={
              pump.liquidConditions.specificGravity !== null
                ? pump.liquidConditions.status
                : "not_stated"
            }
          />
          <ValueRow
            label="pH Range"
            value={phDisplay}
            status={phDisplay ? pump.liquidConditions.status : "not_stated"}
          />
          <ValueRow
            label="Max Turbidity"
            value={
              pump.liquidConditions.maxTurbidityNtu !== null
                ? `${pump.liquidConditions.maxTurbidityNtu} NTU`
                : null
            }
          />
          <ValueRow
            label="Max Susp. Solids"
            value={
              pump.liquidConditions.maxSuspendedSolidsMgL !== null
                ? `${pump.liquidConditions.maxSuspendedSolidsMgL} mg/l`
                : null
            }
          />
          {pump.liquidConditions.chemicalConcentration && (
            <ValueRow
              label="Concentration"
              value={pump.liquidConditions.chemicalConcentration}
            />
          )}
          {pump.liquidConditions.notes && (
            <p className="mt-2.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
              {pump.liquidConditions.notes}
            </p>
          )}
        </div>

        {/* 3. Materials of Construction */}
        <div className="bg-slate-50/80 rounded-2xl p-4 print:p-2 print:rounded-xl border border-slate-200/80">
          <div className="flex items-center gap-2 text-xs print:text-[9px] font-bold text-slate-900 uppercase tracking-wider mb-3 print:mb-1 pb-2 print:pb-0.5 border-b border-slate-200">
            <Settings2 className="w-4 h-4 text-emerald-600" />
            Materials (MOC)
          </div>
          <ValueRow label="Casing / Bowl" value={pump.materials.casingOrBowl} />
          <ValueRow
            label="Impeller / Diaphragm"
            value={pump.materials.impellerOrDiaphragm}
          />
          <ValueRow label="Shaft" value={pump.materials.shaft} />
          <ValueRow label="Shaft Sleeve" value={pump.materials.shaftSleeve} />
          <ValueRow label="Wear Ring" value={pump.materials.wearRing} />
          <ValueRow label="Bearings" value={pump.materials.bearings} />
          <ValueRow label="Column Pipe" value={pump.materials.columnPipe} />
          <ValueRow label="Shaft Sealing" value={pump.materials.shaftSealing} />
          {pump.materials.otherComponents && (
            <ValueRow
              label="Other MOC"
              value={pump.materials.otherComponents}
            />
          )}
        </div>

        {/* 4. Driver / Motor / Engine */}
        <div className="bg-slate-50/80 rounded-2xl p-4 print:p-2 print:rounded-xl border border-slate-200/80">
          <div className="flex items-center gap-2 text-xs print:text-[9px] font-bold text-slate-900 uppercase tracking-wider mb-3 print:mb-1 pb-2 print:pb-0.5 border-b border-slate-200">
            <Zap className="w-4 h-4 text-amber-600" />
            Driver &amp; Electrical
          </div>
          <ValueRow
            label="Driver Type"
            value={pump.driver.description || pump.driver.driverType}
          />
          <ValueRow
            label="Rating"
            value={
              pump.driver.rawText ||
              (pump.driver.ratedPowerKw !== null
                ? `${pump.driver.ratedPowerKw} kW${pump.driver.isMinimumPowerOnly ? " (min)" : ""}`
                : pump.driver.ratedPowerHp !== null
                  ? `${pump.driver.ratedPowerHp} HP`
                  : null)
            }
            subValue={pump.driver.powerMarginRule}
            status={pump.driver.status}
          />
          <ValueRow
            label="Supply"
            value={
              pump.driver.voltageVolts !== null
                ? `${pump.driver.voltageVolts} V, ${pump.driver.phase ?? 3}-ph, ${pump.driver.frequencyHz ?? 50} Hz`
                : null
            }
            status={
              pump.driver.voltageVolts !== null ? pump.driver.status : "not_stated"
            }
          />
          <ValueRow
            label="Efficiency Class"
            value={pump.driver.efficiencyClassOrPercent}
          />
          <ValueRow label="Enclosure" value={pump.driver.enclosureIp} />
          <ValueRow label="Insulation" value={pump.driver.insulationClass} />
          <ValueRow label="Starting" value={pump.driver.startingMethod} />
          {pump.driver.specialFeatures.length > 0 && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-200">
              <span className="text-[11px] font-semibold text-slate-700">
                Driver Features:
              </span>
              <ul className="mt-1 space-y-0.5 text-[11px] text-slate-600 list-disc list-inside">
                {pump.driver.specialFeatures.map((feat, i) => (
                  <li key={i}>{feat}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: Standards, Approved Makes, Special Requirements, Missing Fields */}
      <div className="px-6 pb-6 space-y-3 print:px-2.5 print:pb-2.5 print:space-y-1.5 print:text-[9px]">
        {pump.specialRequirements.length > 0 && (
          <div className="p-4 print:p-2 rounded-2xl print:rounded-xl bg-brand-50/70 border border-brand-200/80">
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-900 mb-2">
              <CheckCircle2 className="w-4 h-4 text-brand-600" />
              Special &amp; Operating Requirements
            </div>
            <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-800 list-disc list-inside">
              {pump.specialRequirements.map((req, i) => (
                <li key={i}>{req}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid md:grid-cols-3 print:grid-cols-3 gap-3 print:gap-1.5 text-xs print:text-[9px]">
          <div className="p-3.5 print:p-1.5 rounded-2xl print:rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold text-slate-800 block mb-1.5">
              Applicable Standards &amp; Testing
            </span>
            <div className="flex flex-wrap gap-1.5">
              {pump.applicableStandards.length > 0 ? (
                pump.applicableStandards.map((std, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-medium text-slate-700"
                  >
                    {std}
                  </span>
                ))
              ) : (
                <span className="text-slate-500">NOT STATED IN TENDER</span>
              )}
            </div>
            {pump.testingRequirements.length > 0 && (
              <p className="text-[11px] text-slate-600 mt-2">
                Tests: {pump.testingRequirements.join("; ")}
              </p>
            )}
          </div>

          <div className="p-3.5 print:p-1.5 rounded-2xl print:rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold text-slate-800 block mb-1.5 print:mb-0.5">
              Approved Makes
            </span>
            <div className="flex flex-wrap gap-1.5">
              {pump.approvedMakes.length > 0 ? (
                pump.approvedMakes.map((make, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800"
                  >
                    {make}
                  </span>
                ))
              ) : (
                <span className="text-slate-500">NOT STATED IN TENDER</span>
              )}
            </div>
          </div>

          <div className="p-3.5 print:p-1.5 rounded-2xl print:rounded-xl bg-slate-50 border border-slate-200">
            <span className="font-bold text-slate-800 flex items-center gap-1.5 mb-1.5 print:mb-0.5">
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              Source Citations
            </span>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              {pump.sourceCitations.length > 0
                ? pump.sourceCitations
                    .map((s) => `${s.file} (${s.location})`)
                    .join(" · ")
                : "Tender pack"}
            </p>
          </div>
        </div>

        {pump.missingOrAmbiguousFields.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">
                Not Stated / Requires Bidder Selection or Clarification:{" "}
              </span>
              {pump.missingOrAmbiguousFields.join(", ")}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
