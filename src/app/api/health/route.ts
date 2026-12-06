import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/db";
import { getGeminiModel, isGeminiConfigured } from "@/lib/ai/geminiClient";
import { isDemoLoginAllowed } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const mongoConfigured = isMongoConfigured();
  const dbStatus = mongoConfigured
    ? await connectToDatabase()
    : { connected: false, error: "MONGODB_URI not set (using local fallback storage)" };

  return NextResponse.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    geminiModel: getGeminiModel(),
    mongoConfigured,
    mongoConnected: dbStatus.connected,
    mongoMessage: dbStatus.connected ? "Connected to MongoDB Atlas" : dbStatus.error,
    demoLoginAllowed: isDemoLoginAllowed(),
  });
}
