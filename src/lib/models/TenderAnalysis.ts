import mongoose, { Schema, Document, Model } from "mongoose";
import type { TenderExtractionResult } from "@/lib/ai/tenderSchema";

export interface ITenderAnalysis extends Document {
  tenderId: string;
  userId: string;
  userEmail: string;
  packName: string;
  fileCount: number;
  uploadedFiles: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }[];
  modelUsed: string;
  processingMs: number;
  schemaVersion: string;
  // Denormalized queryable fields for cross-tender market analytics (Section 06)
  tenderNumber: string | null;
  title: string;
  issuingAuthority: string | null;
  pumpCount: number;
  totalPumpUnits: number;
  criticalConditionsCount: number;
  discrepanciesCount: number;
  extraction: TenderExtractionResult;
  createdAt: Date;
  updatedAt: Date;
}

const TenderAnalysisSchema = new Schema<ITenderAnalysis>(
  {
    tenderId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    userEmail: { type: String, required: true },
    packName: { type: String, required: true },
    fileCount: { type: Number, required: true },
    uploadedFiles: [
      {
        fileName: { type: String, required: true },
        mimeType: { type: String, required: true },
        sizeBytes: { type: Number, required: true },
      },
    ],
    modelUsed: { type: String, required: true },
    processingMs: { type: Number, required: true },
    schemaVersion: { type: String, default: "1.0.0" },
    tenderNumber: { type: String, default: null, index: true },
    title: { type: String, required: true },
    issuingAuthority: { type: String, default: null, index: true },
    pumpCount: { type: Number, default: 0 },
    totalPumpUnits: { type: Number, default: 0 },
    criticalConditionsCount: { type: Number, default: 0 },
    discrepanciesCount: { type: Number, default: 0 },
    extraction: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

// Compound indexes for fast user history & future market intelligence queries
TenderAnalysisSchema.index({ userId: 1, createdAt: -1 });
TenderAnalysisSchema.index({ "extraction.pumps.pumpTypeNormalized": 1 });
TenderAnalysisSchema.index({ "extraction.pumps.serviceCategory": 1 });
TenderAnalysisSchema.index({
  "extraction.pumps.flowRatePerPump.normalizedM3Hr": 1,
});
TenderAnalysisSchema.index({ "extraction.pumps.totalHead.normalizedMeters": 1 });
TenderAnalysisSchema.index({
  "extraction.pumps.applicableStandards": 1,
});
TenderAnalysisSchema.index({ createdAt: -1 });

export const TenderAnalysisModel: Model<ITenderAnalysis> =
  mongoose.models.TenderAnalysis ||
  mongoose.model<ITenderAnalysis>("TenderAnalysis", TenderAnalysisSchema);
