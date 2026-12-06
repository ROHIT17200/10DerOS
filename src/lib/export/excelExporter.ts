import * as XLSX from "xlsx";
import type { TenderExtractionResult } from "@/lib/ai/tenderSchema";

/**
 * Generates a clean multi-worksheet Excel workbook (.xlsx) tailored for
 * pump sales engineers and estimation teams.
 */
export function buildTenderExcelBuffer(
  extraction: TenderExtractionResult
): Buffer {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Tender Overview
  const meta = extraction.tenderMetadata;
  const overviewRows = [
    ["Field", "Value"],
    ["Tender Number", meta.tenderNumber ?? "NOT STATED IN TENDER"],
    ["Title / Name of Work", meta.title],
    ["Issuing Authority", meta.issuingAuthority ?? "NOT STATED IN TENDER"],
    ["Project Location", meta.projectLocation ?? "NOT STATED IN TENDER"],
    ["Scheme Name", meta.schemeName ?? "NOT STATED IN TENDER"],
    ["Estimated Cost", meta.estimatedCostRaw ?? "NOT STATED IN TENDER"],
    ["NIT Date", meta.nitDate ?? "NOT STATED IN TENDER"],
    ["Bid Submission Deadline", meta.bidSubmissionDeadline ?? "NOT STATED IN TENDER"],
    ["Bid Opening Date", meta.bidOpeningDate ?? "NOT STATED IN TENDER"],
    ["Completion Period", meta.completionPeriod ?? "NOT STATED IN TENDER"],
    ["Contract Type", meta.contractType ?? "NOT STATED IN TENDER"],
    ["Corrigenda Applied", meta.corrigendaApplied.join("; ") || "None"],
    ["Order of Precedence", meta.orderOfPrecedence.join(" > ") || "NOT STATED"],
    ["Site Conditions Summary", meta.siteConditionsSummary ?? "NOT STATED"],
  ];
  const wsOverview = XLSX.utils.aoa_to_sheet(overviewRows);
  wsOverview["!cols"] = [{ wch: 28 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, wsOverview, "Tender Overview");

  // Sheet 2: Pump Technical Matrix (Part A)
  const pumpHeaders = [
    "Pump ID",
    "DS Ref",
    "Pump Name",
    "Service Category",
    "Normalized Pump Type",
    "Raw Pump Type",
    "Tags",
    "Total Qty",
    "Working",
    "Standby",
    "Location",
    "Flow (Raw)",
    "Flow (m3/hr)",
    "Head (Raw)",
    "Head (m)",
    "Head Range (m)",
    "Discharge Pressure (Raw)",
    "Pressure (bar)",
    "Speed (rpm)",
    "Min Efficiency (%)",
    "NPSHa (m)",
    "Suction Condition",
    "Suction DN (mm)",
    "Discharge DN (mm)",
    "Liquid Handled",
    "Temp Range (C)",
    "Specific Gravity",
    "pH Range",
    "Max Turbidity (NTU)",
    "Max TSS (mg/l)",
    "MOC Casing/Bowl",
    "MOC Impeller",
    "MOC Shaft",
    "Shaft Sealing",
    "Driver Type",
    "Motor Power (kW)",
    "Voltage (V)",
    "Starting Method",
    "Standards",
    "Approved Makes",
    "Special Requirements",
    "Missing / Ambiguous",
    "Corrigendum Changes",
  ];

  const pumpRows = extraction.pumps.map((p) => [
    p.pumpId,
    p.dataSheetRef ?? "NOT STATED",
    p.name,
    p.serviceCategory,
    p.pumpTypeNormalized,
    p.pumpTypeRaw ?? "NOT STATED",
    p.tagNumbers.join(", ") || "NOT STATED",
    p.quantity.total ?? "NOT STATED",
    p.quantity.working ?? "NOT STATED",
    p.quantity.standby ?? "NOT STATED",
    p.location ?? "NOT STATED",
    p.flowRatePerPump.rawText ?? "NOT STATED IN TENDER",
    p.flowRatePerPump.normalizedM3Hr ?? "",
    p.totalHead.rawText ?? "NOT STATED IN TENDER",
    p.totalHead.normalizedMeters ?? "",
    p.totalHead.operatingRangeMinMeters !== null &&
    p.totalHead.operatingRangeMaxMeters !== null
      ? `${p.totalHead.operatingRangeMinMeters} - ${p.totalHead.operatingRangeMaxMeters}`
      : "NOT STATED",
    p.dischargePressure.rawText ?? "NOT STATED",
    p.dischargePressure.normalizedBar ?? "",
    p.speedRpm.rawText ?? "NOT STATED IN TENDER",
    p.minEfficiencyPercent.rawText ?? "NOT STATED IN TENDER",
    p.npshaMeters.rawText ?? "NOT STATED IN TENDER",
    p.suctionCondition ?? "NOT STATED IN TENDER",
    p.nozzleSizes.suctionDnMm ?? "NOT STATED",
    p.nozzleSizes.dischargeDnMm ?? "NOT STATED",
    p.liquidConditions.liquidHandled ?? "NOT STATED",
    p.liquidConditions.temperatureMinC !== null &&
    p.liquidConditions.temperatureMaxC !== null
      ? `${p.liquidConditions.temperatureMinC} - ${p.liquidConditions.temperatureMaxC}`
      : "NOT STATED",
    p.liquidConditions.specificGravity ?? "NOT STATED",
    p.liquidConditions.phMin !== null && p.liquidConditions.phMax !== null
      ? `${p.liquidConditions.phMin} - ${p.liquidConditions.phMax}`
      : "NOT STATED",
    p.liquidConditions.maxTurbidityNtu ?? "NOT STATED",
    p.liquidConditions.maxSuspendedSolidsMgL ?? "NOT STATED",
    p.materials.casingOrBowl ?? "NOT STATED",
    p.materials.impellerOrDiaphragm ?? "NOT STATED",
    p.materials.shaft ?? "NOT STATED",
    p.materials.shaftSealing ?? "NOT STATED",
    p.driver.driverType ?? "NOT STATED",
    p.driver.ratedPowerKw ?? p.driver.rawText ?? "NOT STATED",
    p.driver.voltageVolts ?? "NOT STATED",
    p.driver.startingMethod ?? "NOT STATED",
    p.applicableStandards.join("; "),
    p.approvedMakes.join("; "),
    p.specialRequirements.join(" | "),
    p.missingOrAmbiguousFields.join("; "),
    p.corrigendumChanges
      .map((c) => `${c.corrigendumRef}: ${c.field} (${c.previousValue} -> ${c.revisedValue})`)
      .join(" | "),
  ]);

  const wsPumps = XLSX.utils.aoa_to_sheet([pumpHeaders, ...pumpRows]);
  XLSX.utils.book_append_sheet(wb, wsPumps, "Part A - Pumps");

  // Sheet 3: Non-Technical Requirements (Part B)
  const nonTechRows: (string | boolean)[][] = [
    [
      "Category",
      "Criticality",
      "Disqualification Risk",
      "Title",
      "Exact Values",
      "Summary",
      "Corrigendum Updated",
      "Source Ref",
    ],
  ];

  for (const cat of extraction.nonTechnicalRequirements.categories) {
    for (const item of cat.items) {
      nonTechRows.push([
        cat.categoryName,
        item.criticality.toUpperCase(),
        item.disqualificationRisk ? "YES" : "No",
        item.title,
        item.exactValues ?? "",
        item.summary,
        item.corrigendumUpdated ? `YES (${item.corrigendumNote ?? ""})` : "No",
        item.sourceRef,
      ]);
    }
  }
  const wsNonTech = XLSX.utils.aoa_to_sheet(nonTechRows);
  wsNonTech["!cols"] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 16 },
    { wch: 30 },
    { wch: 30 },
    { wch: 55 },
    { wch: 22 },
    { wch: 24 },
  ];
  XLSX.utils.book_append_sheet(wb, wsNonTech, "Part B - Conditions");

  // Sheet 4: Discrepancies & Risks
  const discRows = [
    ["Severity", "Type", "Title", "Description", "Recommended Action", "Sources"],
    ...extraction.discrepanciesAndRisks.map((d) => [
      d.severity.toUpperCase(),
      d.type,
      d.title,
      d.description,
      d.recommendedAction,
      d.sources.join(", "),
    ]),
  ];
  const wsDisc = XLSX.utils.aoa_to_sheet(discRows);
  XLSX.utils.book_append_sheet(wb, wsDisc, "Discrepancies & Risks");

  // Sheet 5: Allied Non-Pump Equipment
  const alliedRows = [
    ["Equipment Name", "Category", "Quantity", "Key Specs", "Source Ref"],
    ...extraction.alliedNonPumpEquipment.map((a) => [
      a.name,
      a.category,
      a.quantity ?? "NOT STATED",
      a.keySpecs ?? "",
      a.sourceRef ?? "",
    ]),
  ];
  const wsAllied = XLSX.utils.aoa_to_sheet(alliedRows);
  XLSX.utils.book_append_sheet(wb, wsAllied, "Allied Non-Pump Scope");

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
