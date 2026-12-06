import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { validateAndPreparePackFiles } from "@/lib/parsers/packIngestor";
import { extractTenderPack } from "@/lib/ai/extractor";
import {
  listTenderAnalyses,
  saveTenderAnalysis,
} from "@/lib/storage/tenderStore";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const tenders = await listTenderAnalyses(user.userId);
    return NextResponse.json({ tenders });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load tender history.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  
  try {
    const formData = await request.formData();
    const rawFiles = formData.getAll("files");
    const packNameInput = formData.get("packName");
    const overrideApiKeyInput = formData.get("apiKey");
    const overrideModelInput = formData.get("model");

    const fileEntries = rawFiles.filter(
      (item): item is File => item instanceof File
    );

    if (fileEntries.length === 0) {
      return NextResponse.json(
        { error: "Please upload at least one tender file (PDF, XLSX, PNG, or JPG)." },
        { status: 400 }
      );
    }

    const buffers = await Promise.all(
      fileEntries.map(async (f) => ({
        fileName: f.name,
        mimeType: f.type,
        buffer: Buffer.from(await f.arrayBuffer()),
      }))
    );

    const { prepared, errors } = validateAndPreparePackFiles(buffers);
    if (errors.length > 0 && prepared.length === 0) {
      return NextResponse.json(
        { error: errors.join(" ") },
        { status: 400 }
      );
    }

    const overrideApiKey =
      typeof overrideApiKeyInput === "string" && overrideApiKeyInput.trim()
        ? overrideApiKeyInput.trim()
        : undefined;

    const overrideModel =
      typeof overrideModelInput === "string" && overrideModelInput.trim()
        ? overrideModelInput.trim()
        : undefined;

    const { extraction, modelUsed, processingMs } = await extractTenderPack({
      files: prepared,
      overrideApiKey,
      overrideModel,
    });

    const packName =
      typeof packNameInput === "string" && packNameInput.trim()
        ? packNameInput.trim()
        : extraction.tenderMetadata.tenderNumber ||
          extraction.tenderMetadata.title ||
          `Tender Pack (${prepared.length} files)`;

    const saved = await saveTenderAnalysis({
      userId: user.userId,
      userEmail: user.email,
      packName,
      uploadedFiles: prepared.map((f) => ({
        fileName: f.fileName,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
      })),
      modelUsed,
      processingMs,
      extraction,
    });

    return NextResponse.json(
      {
        tender: saved,
        warnings: errors,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Tender extraction failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
