import { z } from "zod";

export const FieldStatusEnum = z.enum([
  "stated",
  "revised_by_corrigendum",
  "derived_from_annexure",
  "not_stated",
]);

export const PumpCategoryEnum = z.enum([
  "raw_water",
  "clear_water",
  "backwash",
  "chemical_dosing",
  "sludge_or_washwater",
  "fire_main_electric",
  "fire_diesel",
  "fire_jockey",
  "booster",
  "sewage_drainage",
  "boiler_feed",
  "process_other",
]);

export const PumpTypeNormalizedEnum = z.enum([
  "vertical_turbine",
  "horizontal_split_casing",
  "end_suction_centrifugal",
  "multistage_vertical_inline",
  "submersible_non_clog",
  "metering_diaphragm",
  "positive_displacement",
  "self_priming",
  "other",
]);

export const QuantitySpecSchema = z.object({
  total: z.number().nullable(),
  working: z.number().nullable(),
  standby: z.number().nullable(),
  unit: z.string().default("Nos"),
  rawText: z.string().nullable(),
});

export const FlowRateSpecSchema = z.object({
  value: z.number().nullable(),
  minValue: z.number().nullable(),
  maxValue: z.number().nullable(),
  unit: z.string().nullable(),
  normalizedM3Hr: z.number().nullable(),
  normalizedMaxM3Hr: z.number().nullable(),
  rawText: z.string().nullable(),
  status: FieldStatusEnum,
});

export const HeadSpecSchema = z.object({
  value: z.number().nullable(),
  unit: z.string().nullable(),
  normalizedMeters: z.number().nullable(),
  operatingRangeMinMeters: z.number().nullable(),
  operatingRangeMaxMeters: z.number().nullable(),
  shutOffHeadRule: z.string().nullable(),
  rawText: z.string().nullable(),
  status: FieldStatusEnum,
});

export const PressureSpecSchema = z.object({
  value: z.number().nullable(),
  unit: z.string().nullable(),
  normalizedBar: z.number().nullable(),
  rawText: z.string().nullable(),
  status: FieldStatusEnum,
});

export const NumericSpecSchema = z.object({
  value: z.number().nullable(),
  unit: z.string().nullable(),
  rawText: z.string().nullable(),
  status: FieldStatusEnum,
});

export const NozzleSizesSchema = z.object({
  suctionDnMm: z.number().nullable(),
  dischargeDnMm: z.number().nullable(),
  rawText: z.string().nullable(),
});

export const LiquidConditionsSchema = z.object({
  liquidHandled: z.string().nullable(),
  temperatureMinC: z.number().nullable(),
  temperatureMaxC: z.number().nullable(),
  specificGravity: z.number().nullable(),
  phMin: z.number().nullable(),
  phMax: z.number().nullable(),
  maxTurbidityNtu: z.number().nullable(),
  maxSuspendedSolidsMgL: z.number().nullable(),
  chemicalConcentration: z.string().nullable(),
  notes: z.string().nullable(),
  status: FieldStatusEnum,
});

export const MaterialsOfConstructionSchema = z.object({
  casingOrBowl: z.string().nullable(),
  impellerOrDiaphragm: z.string().nullable(),
  shaft: z.string().nullable(),
  shaftSleeve: z.string().nullable(),
  wearRing: z.string().nullable(),
  bearings: z.string().nullable(),
  columnPipe: z.string().nullable(),
  shaftSealing: z.string().nullable(),
  otherComponents: z.string().nullable(),
});

export const DriverSpecSchema = z.object({
  driverType: z
    .enum(["electric_motor", "diesel_engine", "other"])
    .nullable(),
  description: z.string().nullable(),
  ratedPowerKw: z.number().nullable(),
  ratedPowerHp: z.number().nullable(),
  isMinimumPowerOnly: z.boolean().default(false),
  powerMarginRule: z.string().nullable(),
  voltageVolts: z.number().nullable(),
  phase: z.number().nullable(),
  frequencyHz: z.number().nullable(),
  efficiencyClassOrPercent: z.string().nullable(),
  enclosureIp: z.string().nullable(),
  insulationClass: z.string().nullable(),
  startingMethod: z.string().nullable(),
  specialFeatures: z.array(z.string()).default([]),
  rawText: z.string().nullable(),
  status: FieldStatusEnum,
});

export const CorrigendumChangeSchema = z.object({
  corrigendumRef: z.string(),
  field: z.string(),
  previousValue: z.string(),
  revisedValue: z.string(),
  reason: z.string().nullable(),
});

export const SourceCitationSchema = z.object({
  file: z.string(),
  location: z.string(),
});

export const PumpRequirementSchema = z.object({
  pumpId: z.string(),
  dataSheetRef: z.string().nullable(),
  name: z.string(),
  serviceCategory: PumpCategoryEnum,
  pumpTypeNormalized: PumpTypeNormalizedEnum,
  pumpTypeRaw: z.string().nullable(),
  tagNumbers: z.array(z.string()).default([]),
  location: z.string().nullable(),
  quantity: QuantitySpecSchema,
  flowRatePerPump: FlowRateSpecSchema,
  totalHead: HeadSpecSchema,
  dischargePressure: PressureSpecSchema,
  speedRpm: z.object({
    value: z.number().nullable(),
    isMaxLimit: z.boolean().default(false),
    rawText: z.string().nullable(),
    status: FieldStatusEnum,
  }),
  minEfficiencyPercent: NumericSpecSchema,
  npshaMeters: z.object({
    value: z.number().nullable(),
    marginRule: z.string().nullable(),
    rawText: z.string().nullable(),
    status: FieldStatusEnum,
  }),
  operatingRangeRule: z.string().nullable(),
  suctionCondition: z.string().nullable(),
  nozzleSizes: NozzleSizesSchema,
  liquidConditions: LiquidConditionsSchema,
  materials: MaterialsOfConstructionSchema,
  driver: DriverSpecSchema,
  applicableStandards: z.array(z.string()).default([]),
  testingRequirements: z.array(z.string()).default([]),
  approvedMakes: z.array(z.string()).default([]),
  specialRequirements: z.array(z.string()).default([]),
  missingOrAmbiguousFields: z.array(z.string()).default([]),
  corrigendumChanges: z.array(CorrigendumChangeSchema).default([]),
  sourceCitations: z.array(SourceCitationSchema).default([]),
});

export const ConditionItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  exactValues: z.string().nullable(),
  criticality: z.enum(["critical", "important", "routine"]),
  disqualificationRisk: z.boolean(),
  corrigendumUpdated: z.boolean().default(false),
  corrigendumNote: z.string().nullable(),
  sourceRef: z.string(),
});

export const NonTechCategorySchema = z.object({
  categoryName: z.string(),
  description: z.string().nullable(),
  items: z.array(ConditionItemSchema),
});

export const DiscrepancyItemSchema = z.object({
  id: z.string(),
  severity: z.enum(["high", "medium", "low"]),
  type: z.enum([
    "corrigendum_override",
    "cross_document_conflict",
    "missing_data",
    "reference_only_trap",
    "unrealistic_or_risky_value",
    "site_constraint",
  ]),
  title: z.string(),
  description: z.string(),
  affectedEntities: z.array(z.string()).default([]),
  recommendedAction: z.string(),
  sources: z.array(z.string()).default([]),
});

export const AlliedEquipmentSchema = z.object({
  name: z.string(),
  category: z.string(),
  quantity: z.string().nullable(),
  keySpecs: z.string().nullable(),
  sourceRef: z.string().nullable(),
});

export const SourceFileSummarySchema = z.object({
  fileName: z.string(),
  fileType: z.string(),
  detectedRole: z.string(),
  isReferenceOnly: z.boolean().default(false),
  summary: z.string(),
});

export const TenderExtractionResultSchema = z.object({
  tenderMetadata: z.object({
    tenderNumber: z.string().nullable(),
    title: z.string(),
    issuingAuthority: z.string().nullable(),
    projectLocation: z.string().nullable(),
    schemeName: z.string().nullable(),
    estimatedCostRaw: z.string().nullable(),
    estimatedCostNumeric: z.number().nullable(),
    currency: z.string().nullable(),
    nitDate: z.string().nullable(),
    bidSubmissionDeadline: z.string().nullable(),
    bidOpeningDate: z.string().nullable(),
    completionPeriod: z.string().nullable(),
    contractType: z.string().nullable(),
    orderOfPrecedence: z.array(z.string()).default([]),
    corrigendaApplied: z.array(z.string()).default([]),
    siteConditionsSummary: z.string().nullable(),
  }),
  pumps: z.array(PumpRequirementSchema),
  nonTechnicalRequirements: z.object({
    bidDecisionHighlights: z.array(z.string()).default([]),
    categories: z.array(NonTechCategorySchema),
  }),
  discrepanciesAndRisks: z.array(DiscrepancyItemSchema),
  alliedNonPumpEquipment: z.array(AlliedEquipmentSchema),
  sourceFilesInventory: z.array(SourceFileSummarySchema),
});

export type TenderExtractionResult = z.infer<
  typeof TenderExtractionResultSchema
>;
export type PumpRequirement = z.infer<typeof PumpRequirementSchema>;
export type ConditionItem = z.infer<typeof ConditionItemSchema>;
export type DiscrepancyItem = z.infer<typeof DiscrepancyItemSchema>;

/**
 * Deterministic unit normalization helper used to verify/repair LLM-calculated
 * canonical SI values (m3/hr for flow, meters for head, bar for pressure).
 */
export function normalizeFlowToM3Hr(
  value: number | null,
  unit: string | null
): number | null {
  if (value === null || !Number.isFinite(value) || !unit) return null;
  const u = unit.trim().toLowerCase().replace(/\s+/g, "");
  if (u === "m3/hr" || u === "m³/hr" || u === "cum/hr" || u === "m3/h") {
    return roundTo(value, 4);
  }
  if (u === "lps" || u === "l/s" || u === "lit/sec" || u === "l/sec") {
    return roundTo(value * 3.6, 4);
  }
  if (u === "lpm" || u === "l/min" || u === "lit/min") {
    return roundTo(value * 0.06, 4);
  }
  if (u === "lph" || u === "l/hr" || u === "l/h") {
    return roundTo(value / 1000, 4);
  }
  if (u === "usgpm" || u === "gpm") {
    return roundTo(value * 0.2271247, 4);
  }
  if (u === "mld") {
    return roundTo((value * 1000) / 24, 4);
  }
  return null;
}

export function normalizeHeadToMeters(
  value: number | null,
  unit: string | null
): number | null {
  if (value === null || !Number.isFinite(value) || !unit) return null;
  const u = unit.trim().toLowerCase().replace(/\s+/g, "");
  if (u === "m" || u === "mwc" || u === "meter" || u === "meters" || u === "mlc") {
    return roundTo(value, 3);
  }
  if (u === "ft" || u === "feet") {
    return roundTo(value * 0.3048, 3);
  }
  return null;
}

export function normalizePressureToBar(
  value: number | null,
  unit: string | null
): number | null {
  if (value === null || !Number.isFinite(value) || !unit) return null;
  const u = unit.trim().toLowerCase().replace(/\s+/g, "");
  if (u.startsWith("kg/cm2") || u.startsWith("kg/cm²")) {
    return roundTo(value * 0.980665, 3);
  }
  if (u === "bar" || u === "barg") {
    return roundTo(value, 3);
  }
  if (u === "kpa") {
    return roundTo(value * 0.01, 3);
  }
  if (u === "mpa") {
    return roundTo(value * 10, 3);
  }
  if (u === "psi" || u === "psig") {
    return roundTo(value * 0.0689476, 3);
  }
  return null;
}

function roundTo(num: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}

/**
 * Post-processes an extraction result to enforce deterministic SI unit conversions
 * and flag empty/missing fields cleanly without inventing values.
 */
export function postProcessExtractionResult(
  raw: TenderExtractionResult
): TenderExtractionResult {
  return {
    ...raw,
    pumps: raw.pumps.map((pump) => {
      const normFlow =
        normalizeFlowToM3Hr(
          pump.flowRatePerPump.value,
          pump.flowRatePerPump.unit
        ) ?? pump.flowRatePerPump.normalizedM3Hr;

      const normMaxFlow =
        normalizeFlowToM3Hr(
          pump.flowRatePerPump.maxValue,
          pump.flowRatePerPump.unit
        ) ?? pump.flowRatePerPump.normalizedMaxM3Hr;

      const normHead =
        normalizeHeadToMeters(pump.totalHead.value, pump.totalHead.unit) ??
        pump.totalHead.normalizedMeters;

      const normPressure =
        normalizePressureToBar(
          pump.dischargePressure.value,
          pump.dischargePressure.unit
        ) ?? pump.dischargePressure.normalizedBar;

      return {
        ...pump,
        flowRatePerPump: {
          ...pump.flowRatePerPump,
          normalizedM3Hr: normFlow,
          normalizedMaxM3Hr: normMaxFlow,
        },
        totalHead: {
          ...pump.totalHead,
          normalizedMeters: normHead,
        },
        dischargePressure: {
          ...pump.dischargePressure,
          normalizedBar: normPressure,
        },
      };
    }),
  };
}
