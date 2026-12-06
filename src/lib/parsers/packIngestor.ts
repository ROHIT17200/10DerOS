import path from "path";
import { parseExcelBuffer } from "@/lib/parsers/excelParser";

export type SupportedKind = "pdf" | "image" | "excel";

export interface PreparedPackFile {
  fileName: string;
  extension: string;
  kind: SupportedKind;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
  excelMarkdown?: string;
}

const MIME_BY_EXT: Record<string, { kind: SupportedKind; mimeType: string }> = {
  ".pdf": { kind: "pdf", mimeType: "application/pdf" },
  ".png": { kind: "image", mimeType: "image/png" },
  ".jpg": { kind: "image", mimeType: "image/jpeg" },
  ".jpeg": { kind: "image", mimeType: "image/jpeg" },
  ".webp": { kind: "image", mimeType: "image/webp" },
  ".xlsx": {
    kind: "excel",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  ".xls": { kind: "excel", mimeType: "application/vnd.ms-excel" },
};

export function validateAndPreparePackFiles(
  files: { fileName: string; mimeType: string; buffer: Buffer }[]
): { prepared: PreparedPackFile[]; errors: string[] } {
  const prepared: PreparedPackFile[] = [];
  const errors: string[] = [];

  for (const file of files) {
    const baseName = path.basename(file.fileName);
    const ext = path.extname(baseName).toLowerCase();
    const mapping = MIME_BY_EXT[ext];

    if (!mapping) {
      errors.push(
        `Unsupported file type for "${baseName}". Supported formats: PDF, XLSX/XLS, PNG, JPG/JPEG.`
      );
      continue;
    }

    if (file.buffer.length === 0) {
      errors.push(`File "${baseName}" is empty (0 bytes).`);
      continue;
    }

    let excelMarkdown: string | undefined;
    if (mapping.kind === "excel") {
      const parsed = parseExcelBuffer(baseName, file.buffer);
      excelMarkdown = parsed.markdownContent;
    }

    prepared.push({
      fileName: baseName,
      extension: ext,
      kind: mapping.kind,
      mimeType: mapping.mimeType,
      sizeBytes: file.buffer.length,
      buffer: file.buffer,
      excelMarkdown,
    });
  }

  return { prepared, errors };
}
