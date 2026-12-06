import { z } from "zod";
import {
  buildPackContentParts,
  createGeminiClient,
  extractJsonString,
  generateContentWithFallback,
  getGeminiModel,
} from "@/lib/ai/geminiClient";
import {
  postProcessExtractionResult,
  TenderExtractionResultSchema,
  type TenderExtractionResult,
} from "@/lib/ai/tenderSchema";
import type { PreparedPackFile } from "@/lib/parsers/packIngestor";

const TriageReportSchema = z.object({
  files: z.array(
    z.object({
      fileName: z.string(),
      detectedRole: z.string(),
      isReferenceOnly: z.boolean().default(false),
      keyFindings: z.string(),
    })
  ),
  orderOfPrecedence: z.array(z.string()).default([]),
  corrigendumOverrides: z
    .array(
      z.object({
        corrigendumFile: z.string(),
        targetReference: z.string(),
        originalProvision: z.string(),
        revisedProvision: z.string(),
        reason: z.string().nullable(),
      })
    )
    .default([]),
  crossReferenceContext: z.object({
    siteAndMeteorologicalSummary: z.string().nullable(),
    liquidQualitySummary: z.string().nullable(),
    electricalSupplyRules: z.string().nullable(),
    hydraulicDrawingsSummary: z.string().nullable(),
    approvedMakesSummary: z.string().nullable(),
  }),
  pumpTypesDetected: z.array(
    z.object({
      name: z.string(),
      dataSheetOrItemRef: z.string().nullable(),
      tagNumbers: z.array(z.string()).default([]),
      isExistingOrReferenceOnly: z.boolean().default(false),
      whereFound: z.string(),
    })
  ),
  potentialDiscrepancies: z.array(z.string()).default([]),
});

type TriageReport = z.infer<typeof TriageReportSchema>;

const TRIAGE_PROMPT = `You are a senior mechanical/hydraulic tender analyst working for an industrial pump manufacturer.
You are given ALL files from a single tender pack (PDFs—including scanned, skewed, or rotated 90°/180° pages—engineering drawings, and Excel spreadsheets).

Perform Pass 1: Document Triage, Corrigendum Mapping, and Cross-Reference Resolution.
Rules:
1. Inspect EVERY file and EVERY page visually and textually. Some pages may be rotated 90° or 180°—read them carefully.
2. Identify each file's role (e.g., Main Tender/NIT, Corrigendum/Addendum, BOQ, Site Data Annexure, Water/Liquid Quality Annexure, Hydraulic Drawing, Existing/Reference Equipment Data, etc.).
3. Explicitly detect any documents or sections marked "for reference only" (such as existing old pumps to be dismantled) so they are NEVER mixed up with new pumps to be supplied.
4. Identify the tender's Order of Precedence and EVERY Corrigendum/Addendum override (e.g., revised head, capacity, dates, reservoir levels, BOQ notes).
5. Extract cross-reference context needed by pump selection engineers:
   - Site conditions (altitude, ambient max/min/design temp, humidity, seismic zone, wind speed, access road constraints)
   - Liquid quality (temperature range, pH, max turbidity, max suspended solids, specific gravity, chemical concentration)
   - Electrical supply rules (e.g., voltage thresholds by kW rating, frequency, permissible variation, efficiency classes)
   - Hydraulic drawings (RL levels, LWL/HWL/HFL/FSL/LSL, pipe DN, lengths, submergence/clearance notes)
   - Approved makes list
6. List every NEW pump type required to be supplied vs any existing/reference pumps vs non-pump equipment.
7. Flag any cross-document discrepancies, missing data, or risky constraints.

Return ONLY valid JSON matching this exact structure:
{
  "files": [{ "fileName": string, "detectedRole": string, "isReferenceOnly": boolean, "keyFindings": string }],
  "orderOfPrecedence": [string],
  "corrigendumOverrides": [{ "corrigendumFile": string, "targetReference": string, "originalProvision": string, "revisedProvision": string, "reason": string | null }],
  "crossReferenceContext": {
    "siteAndMeteorologicalSummary": string | null,
    "liquidQualitySummary": string | null,
    "electricalSupplyRules": string | null,
    "hydraulicDrawingsSummary": string | null,
    "approvedMakesSummary": string | null
  },
  "pumpTypesDetected": [{ "name": string, "dataSheetOrItemRef": string | null, "tagNumbers": [string], "isExistingOrReferenceOnly": boolean, "whereFound": string }],
  "potentialDiscrepancies": [string]
}`;

function buildSynthesisPrompt(triage: TriageReport): string {
  return `You are a senior pump application engineer and tender bid manager extracting structured requirements from a complete tender pack.
Below is the Pass 1 Triage & Cross-Reference Report from inspecting all files in this pack:
${JSON.stringify(triage, null, 2)}

Now produce Pass 2: The complete, software-ready, auditable JSON extraction of this tender pack.

CRITICAL ENGINEERING & ACCURACY RULES (MUST OBEY ALL):
1. ZERO FABRICATION: Extract ONLY information explicitly present in the tender pack. If a parameter is NOT stated in the tender, set numeric fields to null, rawText to null, status to "not_stated", and list the missing parameter in "missingOrAmbiguousFields". NEVER guess or fill in typical defaults!
2. APPLY CORRIGENDA & ORDER OF PRECEDENCE: Where a Corrigendum/Addendum revises a Data Sheet, NIT date, drawing level, or BOQ, put the FINAL REVISED VALUE in the primary fields, set status to "revised_by_corrigendum", and add a detailed entry in "corrigendumChanges" (for pumps) or "corrigendumUpdated: true" (for conditions).
3. SEPARATE PUMPS FROM EVERYTHING ELSE:
   - Include ONLY NEW pumps to be supplied/selected in "pumps".
   - DO NOT include existing pumps marked "for reference only" / to be dismantled in "pumps" (capture them in "discrepanciesAndRisks" as a "reference_only_trap" warning so the sales engineer does not accidentally quote them).
   - DO NOT mix non-pump equipment (cranes, air blowers, valves, piping, switchgear, transformers, PLC/SCADA, tanks, agitators) into "pumps"; put them in "alliedNonPumpEquipment".
4. RESOLVE CROSS-REFERENCES FOR EVERY PUMP:
   - If a pump data sheet says "as per Annexure-B", "as per Clause 6.7.2", "per Cl. 6.1.5", or "based on Drawing ...", resolve the actual numbers/rules from those annexures/clauses/drawings into the pump's fields and set status to "derived_from_annexure" (keeping exact citations in "sourceCitations").
   - For chemical dosing or pressure-rated pumps where head in meters is not given, populate "dischargePressure" cleanly and leave "totalHead.value" null with status "not_stated" (do NOT invent head in meters unless specified).
   - Capture EVERY special or unusual technical requirement for that pump in "specialRequirements" (e.g., HI 9.8 submergence, 0.6D floor clearance, frequent starts/hr, 150% flow at >=65% head, TAC approval, +/-1% accuracy, dual 12V battery, etc.).
5. NORMALIZED ENUMS FOR DATABASE ANALYTICS:
   - serviceCategory MUST be one of: "raw_water", "clear_water", "backwash", "chemical_dosing", "sludge_or_washwater", "fire_main_electric", "fire_diesel", "fire_jockey", "booster", "sewage_drainage", "boiler_feed", "process_other"
   - pumpTypeNormalized MUST be one of: "vertical_turbine", "horizontal_split_casing", "end_suction_centrifugal", "multistage_vertical_inline", "submersible_non_clog", "metering_diaphragm", "positive_displacement", "self_priming", "other"
   - status MUST be one of: "stated", "revised_by_corrigendum", "derived_from_annexure", "not_stated"
6. PART B (NON-TECHNICAL REQUIREMENTS):
   - Capture EVERY non-technical condition in THIS tender dynamically (do NOT use a fixed checklist; include all tender-specific clauses: deadlines, EMD/tender fee & MSE exemptions, financial/technical turnover/bid capacity eligibility, mandatory documents & forms, site visit certificate, local content/Make in India, land-border rules, no-JV rules, penalties/LDs/efficiency shortfall rejection, payment milestones, firm price/price variation, completion/DLP/O&M/training, service centre distance, dismantling uptime limits, TPI charges, arbitration/jurisdiction, etc.).
   - Mark "criticality": "critical" and "disqualificationRisk": true for any condition that would reject/disqualify the bid or forfeit EMD if missed.
7. DISCREPANCIES, MISSING DATA & RISKS:
   - Highlight cross-document conflicts (e.g., drawing showing pre-corrigendum level vs corrigendum), missing selection inputs (e.g., missing NPSHa where bidder must verify), reference-only traps, site access constraints, and tight commercial risks.

Return ONLY valid JSON matching this exact TypeScript/JSON schema:
{
  "tenderMetadata": {
    "tenderNumber": string | null,
    "title": string,
    "issuingAuthority": string | null,
    "projectLocation": string | null,
    "schemeName": string | null,
    "estimatedCostRaw": string | null,
    "estimatedCostNumeric": number | null,
    "currency": string | null,
    "nitDate": string | null,
    "bidSubmissionDeadline": string | null,
    "bidOpeningDate": string | null,
    "completionPeriod": string | null,
    "contractType": string | null,
    "orderOfPrecedence": [string],
    "corrigendaApplied": [string],
    "siteConditionsSummary": string | null
  },
  "pumps": [
    {
      "pumpId": string,
      "dataSheetRef": string | null,
      "name": string,
      "serviceCategory": "raw_water" | "clear_water" | "backwash" | "chemical_dosing" | "sludge_or_washwater" | "fire_main_electric" | "fire_diesel" | "fire_jockey" | "booster" | "sewage_drainage" | "boiler_feed" | "process_other",
      "pumpTypeNormalized": "vertical_turbine" | "horizontal_split_casing" | "end_suction_centrifugal" | "multistage_vertical_inline" | "submersible_non_clog" | "metering_diaphragm" | "positive_displacement" | "self_priming" | "other",
      "pumpTypeRaw": string | null,
      "tagNumbers": [string],
      "location": string | null,
      "quantity": { "total": number | null, "working": number | null, "standby": number | null, "unit": string, "rawText": string | null },
      "flowRatePerPump": { "value": number | null, "minValue": number | null, "maxValue": number | null, "unit": string | null, "normalizedM3Hr": number | null, "normalizedMaxM3Hr": number | null, "rawText": string | null, "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated" },
      "totalHead": { "value": number | null, "unit": string | null, "normalizedMeters": number | null, "operatingRangeMinMeters": number | null, "operatingRangeMaxMeters": number | null, "shutOffHeadRule": string | null, "rawText": string | null, "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated" },
      "dischargePressure": { "value": number | null, "unit": string | null, "normalizedBar": number | null, "rawText": string | null, "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated" },
      "speedRpm": { "value": number | null, "isMaxLimit": boolean, "rawText": string | null, "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated" },
      "minEfficiencyPercent": { "value": number | null, "unit": string | null, "rawText": string | null, "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated" },
      "npshaMeters": { "value": number | null, "marginRule": string | null, "rawText": string | null, "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated" },
      "operatingRangeRule": string | null,
      "suctionCondition": string | null,
      "nozzleSizes": { "suctionDnMm": number | null, "dischargeDnMm": number | null, "rawText": string | null },
      "liquidConditions": {
        "liquidHandled": string | null,
        "temperatureMinC": number | null,
        "temperatureMaxC": number | null,
        "specificGravity": number | null,
        "phMin": number | null,
        "phMax": number | null,
        "maxTurbidityNtu": number | null,
        "maxSuspendedSolidsMgL": number | null,
        "chemicalConcentration": string | null,
        "notes": string | null,
        "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated"
      },
      "materials": {
        "casingOrBowl": string | null,
        "impellerOrDiaphragm": string | null,
        "shaft": string | null,
        "shaftSleeve": string | null,
        "wearRing": string | null,
        "bearings": string | null,
        "columnPipe": string | null,
        "shaftSealing": string | null,
        "otherComponents": string | null
      },
      "driver": {
        "driverType": "electric_motor" | "diesel_engine" | "other" | null,
        "description": string | null,
        "ratedPowerKw": number | null,
        "ratedPowerHp": number | null,
        "isMinimumPowerOnly": boolean,
        "powerMarginRule": string | null,
        "voltageVolts": number | null,
        "phase": number | null,
        "frequencyHz": number | null,
        "efficiencyClassOrPercent": string | null,
        "enclosureIp": string | null,
        "insulationClass": string | null,
        "startingMethod": string | null,
        "specialFeatures": [string],
        "rawText": string | null,
        "status": "stated" | "revised_by_corrigendum" | "derived_from_annexure" | "not_stated"
      },
      "applicableStandards": [string],
      "testingRequirements": [string],
      "approvedMakes": [string],
      "specialRequirements": [string],
      "missingOrAmbiguousFields": [string],
      "corrigendumChanges": [{ "corrigendumRef": string, "field": string, "previousValue": string, "revisedValue": string, "reason": string | null }],
      "sourceCitations": [{ "file": string, "location": string }]
    }
  ],
  "nonTechnicalRequirements": {
    "bidDecisionHighlights": [string],
    "categories": [
      {
        "categoryName": string,
        "description": string | null,
        "items": [
          {
            "id": string,
            "title": string,
            "summary": string,
            "exactValues": string | null,
            "criticality": "critical" | "important" | "routine",
            "disqualificationRisk": boolean,
            "corrigendumUpdated": boolean,
            "corrigendumNote": string | null,
            "sourceRef": string
          }
        ]
      }
    ]
  },
  "discrepanciesAndRisks": [
    {
      "id": string,
      "severity": "high" | "medium" | "low",
      "type": "corrigendum_override" | "cross_document_conflict" | "missing_data" | "reference_only_trap" | "unrealistic_or_risky_value" | "site_constraint",
      "title": string,
      "description": string,
      "affectedEntities": [string],
      "recommendedAction": string,
      "sources": [string]
    }
  ],
  "alliedNonPumpEquipment": [
    { "name": string, "category": string, "quantity": string | null, "keySpecs": string | null, "sourceRef": string | null }
  ],
  "sourceFilesInventory": [
    { "fileName": string, "fileType": string, "detectedRole": string, "isReferenceOnly": boolean, "summary": string }
  ]
}`;
}

export interface ExtractionRunOutput {
  extraction: TenderExtractionResult;
  modelUsed: string;
  processingMs: number;
}

export async function extractTenderPack(params: {
  files: PreparedPackFile[];
  overrideApiKey?: string;
  overrideModel?: string;
}): Promise<ExtractionRunOutput> {
  const start = Date.now();
  const ai = createGeminiClient(params.overrideApiKey);
  const model = params.overrideModel?.trim() || getGeminiModel();

  const { parts, cleanup } = await buildPackContentParts(ai, params.files);

  try {
    // Pass 1: Triage & Cross-Reference Mapping
    const { response: triageResponse, modelUsed: resolvedModel } =
      await generateContentWithFallback(ai, model, {
        contents: [
          {
            role: "user",
            parts: [...parts, { text: TRIAGE_PROMPT }],
          },
        ],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      });

    const triageJsonText = extractJsonString(triageResponse.text ?? "{}");
    const triageParsed = TriageReportSchema.safeParse(
      JSON.parse(triageJsonText)
    );
    const triageReport: TriageReport = triageParsed.success
      ? triageParsed.data
      : {
          files: params.files.map((f) => ({
            fileName: f.fileName,
            detectedRole: f.kind,
            isReferenceOnly: false,
            keyFindings: "Analyzed in synthesis pass",
          })),
          orderOfPrecedence: [],
          corrigendumOverrides: [],
          crossReferenceContext: {
            siteAndMeteorologicalSummary: null,
            liquidQualitySummary: null,
            electricalSupplyRules: null,
            hydraulicDrawingsSummary: null,
            approvedMakesSummary: null,
          },
          pumpTypesDetected: [],
          potentialDiscrepancies: [],
        };

    // Pass 2: Master Synthesis
    const synthesisPrompt = buildSynthesisPrompt(triageReport);
    const { response: synthesisResponse } = await generateContentWithFallback(
      ai,
      resolvedModel,
      {
        contents: [
          {
            role: "user",
            parts: [...parts, { text: synthesisPrompt }],
          },
        ],
        config: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }
    );

    let rawJsonText = extractJsonString(synthesisResponse.text ?? "{}");
    let parsedObj: unknown;
    try {
      parsedObj = JSON.parse(rawJsonText);
    } catch {
      parsedObj = {};
    }

    let validated = TenderExtractionResultSchema.safeParse(parsedObj);

    // One automatic schema-repair retry if Gemini returned minor structural mismatch
    if (!validated.success) {
      const errorSummary = validated.error.issues
        .slice(0, 12)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");

      const { response: repairResponse } = await generateContentWithFallback(
        ai,
        resolvedModel,
        {
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `The previous JSON extraction failed schema validation with these errors:\n${errorSummary}\n\nFix ONLY the JSON structure/types to conform strictly to the schema without dropping or inventing any tender facts. Return valid JSON only.\n\nOriginal JSON:\n${rawJsonText}`,
                },
              ],
            },
          ],
          config: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }
      );

      rawJsonText = extractJsonString(repairResponse.text ?? "{}");
      const repairedObj = JSON.parse(rawJsonText);
      validated = TenderExtractionResultSchema.safeParse(repairedObj);
    }

    if (!validated.success) {
      const details = validated.error.issues
        .slice(0, 6)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      throw new Error(
        `AI output could not be validated against the tender schema: ${details}`
      );
    }

    const processed = postProcessExtractionResult(validated.data);
    return {
      extraction: processed,
      modelUsed: resolvedModel,
      processingMs: Date.now() - start,
    };
  } finally {
    await cleanup();
  }
}
