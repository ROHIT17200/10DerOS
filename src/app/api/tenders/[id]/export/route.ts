import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getTenderAnalysisById } from "@/lib/storage/tenderStore";
import { buildTenderExcelBuffer } from "@/lib/export/excelExporter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const record = await getTenderAnalysisById(context.params.id, user.userId);
  if (!record) {
    return NextResponse.json({ error: "Tender not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "json";
  const safeBase = (record.tenderNumber || record.tenderId).replace(
    /[^a-zA-Z0-9_-]/g,
    "_"
  );

  if (format === "xlsx") {
    const buffer = buildTenderExcelBuffer(record.extraction);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeBase}_Requirements.xlsx"`,
      },
    });
  }

  const payload = JSON.stringify(
    {
      schemaVersion: "1.0.0",
      tenderId: record.tenderId,
      packName: record.packName,
      processedAt: record.createdAt,
      modelUsed: record.modelUsed,
      ...record.extraction,
    },
    null,
    2
  );

  return new NextResponse(payload, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeBase}_Requirements.json"`,
    },
  });
}
