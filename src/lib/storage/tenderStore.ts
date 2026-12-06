import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { connectToDatabase, isMongoConfigured } from "@/lib/db";
import { TenderAnalysisModel } from "@/lib/models/TenderAnalysis";
import type { TenderExtractionResult } from "@/lib/ai/tenderSchema";
import {
  buildDemoSeedExtraction,
  DEMO_SAMPLE_TENDER_ID,
} from "@/lib/storage/demoSeed";

export interface StoredTenderSummary {
  tenderId: string;
  userId: string;
  userEmail: string;
  packName: string;
  fileCount: number;
  uploadedFiles: { fileName: string; mimeType: string; sizeBytes: number }[];
  modelUsed: string;
  processingMs: number;
  tenderNumber: string | null;
  title: string;
  issuingAuthority: string | null;
  pumpCount: number;
  totalPumpUnits: number;
  criticalConditionsCount: number;
  discrepanciesCount: number;
  createdAt: string;
  storageMode: "mongodb" | "local_fallback";
}

export interface StoredTenderRecord extends StoredTenderSummary {
  extraction: TenderExtractionResult;
}

const LOCAL_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "10deros-data", "tenders")
  : path.join(process.cwd(), ".local-data", "tenders");

async function ensureLocalDir() {
  await fs.mkdir(LOCAL_DIR, { recursive: true });
}

function toPlainUploadedFiles(
  files?: { fileName: string; mimeType: string; sizeBytes: number }[]
): { fileName: string; mimeType: string; sizeBytes: number }[] {
  return (files ?? []).map((f) => ({
    fileName: String(f.fileName),
    mimeType: String(f.mimeType),
    sizeBytes: Number(f.sizeBytes),
  }));
}

function computeDenormalizedMetrics(extraction: TenderExtractionResult) {
  const pumpCount = extraction.pumps.length;
  const totalPumpUnits = extraction.pumps.reduce(
    (sum, p) => sum + (p.quantity.total ?? 0),
    0
  );
  const criticalConditionsCount =
    extraction.nonTechnicalRequirements.categories.reduce(
      (sum, cat) =>
        sum + cat.items.filter((item) => item.criticality === "critical").length,
      0
    );
  const discrepanciesCount = extraction.discrepanciesAndRisks.length;
  return {
    tenderNumber: extraction.tenderMetadata.tenderNumber ?? null,
    title: extraction.tenderMetadata.title || "Untitled Tender",
    issuingAuthority: extraction.tenderMetadata.issuingAuthority ?? null,
    pumpCount,
    totalPumpUnits,
    criticalConditionsCount,
    discrepanciesCount,
  };
}

export async function saveTenderAnalysis(params: {
  userId: string;
  userEmail: string;
  packName: string;
  uploadedFiles: { fileName: string; mimeType: string; sizeBytes: number }[];
  modelUsed: string;
  processingMs: number;
  extraction: TenderExtractionResult;
}): Promise<StoredTenderRecord> {
  const tenderId = `tnd_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const metrics = computeDenormalizedMetrics(params.extraction);
  const createdAt = new Date().toISOString();

  if (isMongoConfigured()) {
    const dbStatus = await connectToDatabase();
    if (dbStatus.connected) {
      const doc = await TenderAnalysisModel.create({
        tenderId,
        userId: params.userId,
        userEmail: params.userEmail,
        packName: params.packName,
        fileCount: params.uploadedFiles.length,
        uploadedFiles: params.uploadedFiles,
        modelUsed: params.modelUsed,
        processingMs: params.processingMs,
        schemaVersion: "1.0.0",
        ...metrics,
        extraction: params.extraction,
      });

      return {
        tenderId: doc.tenderId,
        userId: doc.userId,
        userEmail: doc.userEmail,
        packName: doc.packName,
        fileCount: doc.fileCount,
        uploadedFiles: toPlainUploadedFiles(doc.uploadedFiles),
        modelUsed: doc.modelUsed,
        processingMs: doc.processingMs,
        ...metrics,
        extraction: params.extraction,
        createdAt: doc.createdAt.toISOString(),
        storageMode: "mongodb",
      };
    }
  }

  // Fallback local storage so non-technical users & evaluators can still test without Atlas
  await ensureLocalDir();
  const record: StoredTenderRecord = {
    tenderId,
    userId: params.userId,
    userEmail: params.userEmail,
    packName: params.packName,
    fileCount: params.uploadedFiles.length,
    uploadedFiles: params.uploadedFiles,
    modelUsed: params.modelUsed,
    processingMs: params.processingMs,
    ...metrics,
    extraction: params.extraction,
    createdAt,
    storageMode: "local_fallback",
  };
  await fs.writeFile(
    path.join(LOCAL_DIR, `${tenderId}.json`),
    JSON.stringify(record, null, 2),
    "utf-8"
  );
  return record;
}

async function readLocalSummaries(userId?: string): Promise<StoredTenderSummary[]> {
  try {
    await ensureLocalDir();
    const files = await fs.readdir(LOCAL_DIR);
    const results: StoredTenderSummary[] = [];
    for (const file of files) {
      if (!file.endsWith(".json")) continue;
      try {
        const raw = await fs.readFile(path.join(LOCAL_DIR, file), "utf-8");
        const parsed = JSON.parse(raw) as StoredTenderRecord;
        if (userId && parsed.userId !== userId) continue;
        const { extraction: _omit, ...summary } = parsed;
        void _omit;
        results.push({ ...summary, storageMode: "local_fallback" });
      } catch {
        // ignore corrupted file
      }
    }
    return results;
  } catch {
    return [];
  }
}

async function seedDemoSampleTender(): Promise<StoredTenderSummary> {
  const extraction = buildDemoSeedExtraction();
  const metrics = computeDenormalizedMetrics(extraction);
  const uploadedFiles = extraction.sourceFilesInventory.map((f) => ({
    fileName: f.fileName,
    mimeType: f.fileType === "image" ? "image/png" : "application/pdf",
    sizeBytes: 420 * 1024,
  }));
  const createdAt = new Date().toISOString();
  const packName = "MIDC/WTP-PHASE2/2026/048 (Sample Demo Pack)";

  if (isMongoConfigured()) {
    const dbStatus = await connectToDatabase();
    if (dbStatus.connected) {
      const existing = await TenderAnalysisModel.findOne({
        tenderId: DEMO_SAMPLE_TENDER_ID,
      })
        .select("-extraction")
        .lean();
      if (existing) {
        return {
          tenderId: existing.tenderId,
          userId: existing.userId,
          userEmail: existing.userEmail,
          packName: existing.packName,
          fileCount: existing.fileCount,
          uploadedFiles: toPlainUploadedFiles(existing.uploadedFiles),
          modelUsed: existing.modelUsed,
          processingMs: existing.processingMs,
          tenderNumber: existing.tenderNumber ?? null,
          title: existing.title,
          issuingAuthority: existing.issuingAuthority ?? null,
          pumpCount: existing.pumpCount ?? 0,
          totalPumpUnits: existing.totalPumpUnits ?? 0,
          criticalConditionsCount: existing.criticalConditionsCount ?? 0,
          discrepanciesCount: existing.discrepanciesCount ?? 0,
          createdAt: new Date(existing.createdAt).toISOString(),
          storageMode: "mongodb",
        };
      }

      const doc = await TenderAnalysisModel.create({
        tenderId: DEMO_SAMPLE_TENDER_ID,
        userId: "demo_sales_engineer",
        userEmail: "sales.engineer@10deros.local",
        packName,
        fileCount: uploadedFiles.length,
        uploadedFiles,
        modelUsed: "gemini-3.0-flash",
        processingMs: 14200,
        schemaVersion: "1.0.0",
        ...metrics,
        extraction,
      });

      return {
        tenderId: doc.tenderId,
        userId: doc.userId,
        userEmail: doc.userEmail,
        packName: doc.packName,
        fileCount: doc.fileCount,
        uploadedFiles: toPlainUploadedFiles(doc.uploadedFiles),
        modelUsed: doc.modelUsed,
        processingMs: doc.processingMs,
        ...metrics,
        createdAt: doc.createdAt.toISOString(),
        storageMode: "mongodb",
      };
    }
  }

  await ensureLocalDir();
  const record: StoredTenderRecord = {
    tenderId: DEMO_SAMPLE_TENDER_ID,
    userId: "demo_sales_engineer",
    userEmail: "sales.engineer@10deros.local",
    packName,
    fileCount: uploadedFiles.length,
    uploadedFiles,
    modelUsed: "gemini-3.0-flash",
    processingMs: 14200,
    ...metrics,
    extraction,
    createdAt,
    storageMode: "local_fallback",
  };
  await fs.writeFile(
    path.join(LOCAL_DIR, `${DEMO_SAMPLE_TENDER_ID}.json`),
    JSON.stringify(record, null, 2),
    "utf-8"
  );
  const { extraction: _omit, ...summary } = record;
  void _omit;
  return summary;
}

export async function listTenderAnalyses(
  userId?: string
): Promise<StoredTenderSummary[]> {
  const byId = new Map<string, StoredTenderSummary>();

  const [mongoDocs, localDocs] = await Promise.all([
    (async () => {
      if (!isMongoConfigured()) return [] as StoredTenderSummary[];
      const dbStatus = await connectToDatabase();
      if (!dbStatus.connected) return [] as StoredTenderSummary[];
      const query = userId ? { userId } : {};
      const docs = await TenderAnalysisModel.find(query)
        .select("-extraction")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

      return docs.map((d) => ({
        tenderId: d.tenderId,
        userId: d.userId,
        userEmail: d.userEmail,
        packName: d.packName,
        fileCount: d.fileCount,
        uploadedFiles: toPlainUploadedFiles(d.uploadedFiles),
        modelUsed: d.modelUsed,
        processingMs: d.processingMs,
        tenderNumber: d.tenderNumber ?? null,
        title: d.title,
        issuingAuthority: d.issuingAuthority ?? null,
        pumpCount: d.pumpCount ?? 0,
        totalPumpUnits: d.totalPumpUnits ?? 0,
        criticalConditionsCount: d.criticalConditionsCount ?? 0,
        discrepanciesCount: d.discrepanciesCount ?? 0,
        createdAt: new Date(d.createdAt).toISOString(),
        storageMode: "mongodb" as const,
      }));
    })(),
    readLocalSummaries(userId),
  ]);

  for (const item of localDocs) {
    byId.set(item.tenderId, item);
  }
  for (const item of mongoDocs) {
    byId.set(item.tenderId, item);
  }

  // Ensure the Demo Sales Engineer account always has a sample tender to explore
  if (byId.size === 0 && userId === "demo_sales_engineer") {
    try {
      const seeded = await seedDemoSampleTender();
      byId.set(seeded.tenderId, seeded);
    } catch {
      // Non-fatal if seeding fails
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getTenderAnalysisById(
  tenderId: string,
  userId?: string
): Promise<StoredTenderRecord | null> {
  if (isMongoConfigured()) {
    const dbStatus = await connectToDatabase();
    if (dbStatus.connected) {
      const query: Record<string, string> = { tenderId };
      if (userId) query.userId = userId;
      const doc = await TenderAnalysisModel.findOne(query).lean();
      if (doc) {
        return {
          tenderId: doc.tenderId,
          userId: doc.userId,
          userEmail: doc.userEmail,
          packName: doc.packName,
          fileCount: doc.fileCount,
          uploadedFiles: toPlainUploadedFiles(doc.uploadedFiles),
          modelUsed: doc.modelUsed,
          processingMs: doc.processingMs,
          tenderNumber: doc.tenderNumber ?? null,
          title: doc.title,
          issuingAuthority: doc.issuingAuthority ?? null,
          pumpCount: doc.pumpCount ?? 0,
          totalPumpUnits: doc.totalPumpUnits ?? 0,
          criticalConditionsCount: doc.criticalConditionsCount ?? 0,
          discrepanciesCount: doc.discrepanciesCount ?? 0,
          extraction: doc.extraction,
          createdAt: new Date(doc.createdAt).toISOString(),
          storageMode: "mongodb",
        };
      }
    }
  }

  try {
    const safeId = path.basename(tenderId).replace(/[^a-zA-Z0-9_-]/g, "");
    const raw = await fs.readFile(path.join(LOCAL_DIR, `${safeId}.json`), "utf-8");
    const parsed = JSON.parse(raw) as StoredTenderRecord;
    if (userId && parsed.userId !== userId) return null;
    return { ...parsed, storageMode: "local_fallback" };
  } catch {
    if (
      tenderId === DEMO_SAMPLE_TENDER_ID &&
      (!userId || userId === "demo_sales_engineer")
    ) {
      const extraction = buildDemoSeedExtraction();
      const metrics = computeDenormalizedMetrics(extraction);
      const uploadedFiles = extraction.sourceFilesInventory.map((f) => ({
        fileName: f.fileName,
        mimeType: f.fileType === "image" ? "image/png" : "application/pdf",
        sizeBytes: 420 * 1024,
      }));
      return {
        tenderId: DEMO_SAMPLE_TENDER_ID,
        userId: "demo_sales_engineer",
        userEmail: "sales.engineer@10deros.local",
        packName: "MIDC/WTP-PHASE2/2026/048 (Sample Demo Pack)",
        fileCount: uploadedFiles.length,
        uploadedFiles,
        modelUsed: "gemini-3.0-flash",
        processingMs: 14200,
        ...metrics,
        extraction,
        createdAt: new Date().toISOString(),
        storageMode: "local_fallback",
      };
    }
    return null;
  }
}

export async function deleteTenderAnalysis(
  tenderId: string,
  userId?: string
): Promise<boolean> {
  let deleted = false;
  if (isMongoConfigured()) {
    const dbStatus = await connectToDatabase();
    if (dbStatus.connected) {
      const query: Record<string, string> = { tenderId };
      if (userId) query.userId = userId;
      const res = await TenderAnalysisModel.deleteOne(query);
      if (res.deletedCount > 0) deleted = true;
    }
  }

  try {
    const safeId = path.basename(tenderId).replace(/[^a-zA-Z0-9_-]/g, "");
    const filePath = path.join(LOCAL_DIR, `${safeId}.json`);
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as StoredTenderRecord;
    if (!userId || parsed.userId === userId) {
      await fs.unlink(filePath);
      deleted = true;
    }
  } catch {
    // ignore if not found locally
  }
  return deleted;
}
