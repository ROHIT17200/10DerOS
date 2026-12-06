import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/db";
import { getGeminiModel, isGeminiConfigured } from "@/lib/ai/geminiClient";
import { getTenderAnalysisById } from "@/lib/storage/tenderStore";
import { Navbar } from "@/components/Navbar";
import { TenderReportView } from "@/components/TenderReportView";

export const dynamic = "force-dynamic";

export default async function TenderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const mongoConfigured = isMongoConfigured();
  const [record, dbStatus] = await Promise.all([
    getTenderAnalysisById(params.id, user.userId),
    mongoConfigured
      ? connectToDatabase()
      : Promise.resolve({ connected: false, error: "MONGODB_URI not configured" }),
  ]);

  if (!record) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={{ name: user.name, email: user.email }}
        health={{
          geminiConfigured: isGeminiConfigured(),
          geminiModel: getGeminiModel(),
          mongoConfigured,
          mongoConnected: dbStatus.connected,
          mongoMessage: dbStatus.connected
            ? "Connected to MongoDB Atlas"
            : dbStatus.error,
        }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <TenderReportView record={record} />
      </main>
    </div>
  );
}
