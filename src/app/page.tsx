import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/db";
import { getGeminiModel, isGeminiConfigured } from "@/lib/ai/geminiClient";
import { listTenderAnalyses } from "@/lib/storage/tenderStore";
import { WorkspaceDashboard } from "@/components/WorkspaceDashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const mongoConfigured = isMongoConfigured();
  const [dbStatus, tenders] = await Promise.all([
    mongoConfigured
      ? connectToDatabase()
      : Promise.resolve({ connected: false, error: "MONGODB_URI not configured" }),
    listTenderAnalyses(user.userId),
  ]);

  return (
    <WorkspaceDashboard
      user={{ userId: user.userId, name: user.name, email: user.email }}
      initialHealth={{
        geminiConfigured: isGeminiConfigured(),
        geminiModel: getGeminiModel(),
        mongoConfigured,
        mongoConnected: dbStatus.connected,
        mongoMessage: dbStatus.connected
          ? "Connected to MongoDB Atlas"
          : dbStatus.error,
      }}
      initialTenders={tenders}
    />
  );
}
