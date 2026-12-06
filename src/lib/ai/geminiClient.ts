import { GoogleGenAI, type Part } from "@google/genai";
import type { PreparedPackFile } from "@/lib/parsers/packIngestor";

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export const DEFAULT_GEMINI_MODEL = "gemini-3.0-flash";
export const FALLBACK_GEMINI_MODELS = [
  "gemini-3.0-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash",
];

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

/**
 * Calls ai.models.generateContent and automatically falls back to
 * gemini-3.5-flash-lite if the requested model returns a 404 NOT_FOUND error
 * (e.g., deprecated models for new API keys).
 */
export async function generateContentWithFallback(
  ai: GoogleGenAI,
  preferredModel: string,
  params: {
    contents: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["contents"];
    config?: Parameters<GoogleGenAI["models"]["generateContent"]>[0]["config"];
  }
) {
  const candidates = Array.from(
    new Set([preferredModel, ...FALLBACK_GEMINI_MODELS])
  );
  let lastError: unknown;

  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config,
      });
      return { response, modelUsed: model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isModelNotFound =
        msg.includes("404") ||
        msg.includes("NOT_FOUND") ||
        msg.includes("no longer available");
      if (!isModelNotFound) {
        throw err;
      }
    }
  }

  throw lastError;
}

export function createGeminiClient(overrideApiKey?: string): GoogleGenAI {
  const apiKey = overrideApiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add it to .env.local or provide an API key in the workspace settings."
    );
  }
  return new GoogleGenAI({ apiKey });
}

interface UploadedHandle {
  name: string;
  uri: string;
  mimeType: string;
}

const INLINE_LIMIT_BYTES = 14 * 1024 * 1024; // Keep total inline payload well under 20MB limit

/**
 * Converts a tender pack of PDFs, images, and parsed Excel markdown into Gemini Parts.
 * Automatically uses Gemini Files API for large packs/PDFs and inlineData for smaller packs.
 */
export async function buildPackContentParts(
  ai: GoogleGenAI,
  files: PreparedPackFile[]
): Promise<{ parts: Part[]; cleanup: () => Promise<void> }> {
  const parts: Part[] = [];
  const uploadedFiles: UploadedHandle[] = [];

  const totalBinaryBytes = files
    .filter((f) => f.kind !== "excel")
    .reduce((sum, f) => sum + f.sizeBytes, 0);

  const useFilesApi = totalBinaryBytes > INLINE_LIMIT_BYTES;

  const uploadTasks: Promise<void>[] = [];

  for (const file of files) {
    if (file.kind === "excel") {
      parts.push({
        text: `\n====================\nSTART OF FILE: ${file.fileName} (Excel Workbook)\n====================\n${file.excelMarkdown ?? ""}\n====================\nEND OF FILE: ${file.fileName}\n====================\n`,
      });
      continue;
    }

    parts.push({
      text: `\n--- ATTACHED ${file.kind.toUpperCase()} FILE: ${file.fileName} (${Math.round(file.sizeBytes / 1024)} KB) ---\nNote: Inspect all pages visually even if scanned, skewed, or rotated 90/180 degrees.\n`,
    });

    if (useFilesApi || file.sizeBytes > 8 * 1024 * 1024) {
      const partIndex = parts.length;
      parts.push({ text: "" }); // placeholder to preserve exact file order
      uploadTasks.push(
        (async () => {
          const blob = new Blob([new Uint8Array(file.buffer)], {
            type: file.mimeType,
          });
          const uploaded = await ai.files.upload({
            file: blob,
            config: {
              mimeType: file.mimeType,
              displayName: file.fileName,
            },
          });
          if (uploaded.uri && uploaded.name) {
            uploadedFiles.push({
              name: uploaded.name,
              uri: uploaded.uri,
              mimeType: uploaded.mimeType ?? file.mimeType,
            });
            parts[partIndex] = {
              fileData: {
                fileUri: uploaded.uri,
                mimeType: uploaded.mimeType ?? file.mimeType,
              },
            };
          }
        })()
      );
    } else {
      parts.push({
        inlineData: {
          mimeType: file.mimeType,
          data: file.buffer.toString("base64"),
        },
      });
    }
  }

  if (uploadTasks.length > 0) {
    await Promise.all(uploadTasks);
  }

  const cleanup = async () => {
    for (const f of uploadedFiles) {
      try {
        await ai.files.delete({ name: f.name });
      } catch {
        // best-effort cleanup
      }
    }
  };

  return { parts, cleanup };
}

/**
 * Strips markdown code fences if a model accidentally wraps JSON.
 */
export function extractJsonString(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}
