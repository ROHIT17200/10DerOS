import * as XLSX from "xlsx";

export interface ParsedExcelFile {
  fileName: string;
  sheetCount: number;
  markdownContent: string;
}

/**
 * Parses an Excel (.xlsx / .xls) buffer deterministically into clean tabular
 * markdown so the AI sees exact numeric values, headers, merged notes, and units.
 */
export function parseExcelBuffer(
  fileName: string,
  buffer: Buffer
): ParsedExcelFile {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sections: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json<(string | number | boolean | Date | null)[]>(
      sheet,
      {
        header: 1,
        defval: "",
        blankrows: false,
      }
    );

    if (rows.length === 0) continue;

    const nonEmptyRows = rows
      .map((row) =>
        row.map((cell) => {
          if (cell === null || cell === undefined) return "";
          if (cell instanceof Date) return cell.toISOString().split("T")[0];
          return String(cell).replace(/\s+/g, " ").trim();
        })
      )
      .filter((row) => row.some((c) => c.length > 0));

    if (nonEmptyRows.length === 0) continue;

    const maxCols = Math.max(...nonEmptyRows.map((r) => r.length));
    const padded = nonEmptyRows.map((r) => {
      const copy = [...r];
      while (copy.length < maxCols) copy.push("");
      return copy;
    });

    const lines: string[] = [];
    lines.push(`### Sheet: ${sheetName}`);
    for (let i = 0; i < padded.length; i++) {
      lines.push(`| ${padded[i].join(" | ")} |`);
      if (i === 0) {
        lines.push(`| ${padded[i].map(() => "---").join(" | ")} |`);
      }
    }
    sections.push(lines.join("\n"));
  }

  return {
    fileName,
    sheetCount: workbook.SheetNames.length,
    markdownContent:
      sections.length > 0
        ? `# EXCEL FILE: ${fileName}\n\n${sections.join("\n\n")}`
        : `# EXCEL FILE: ${fileName}\n(Workbook contains no readable rows)`,
  };
}
