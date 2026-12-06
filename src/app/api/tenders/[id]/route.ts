import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteTenderAnalysis,
  getTenderAnalysisById,
} from "@/lib/storage/tenderStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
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

  return NextResponse.json({ tender: record });
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deleted = await deleteTenderAnalysis(context.params.id, user.userId);
  if (!deleted) {
    return NextResponse.json({ error: "Tender not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
