import { NextResponse } from "next/server";
import {
  isDemoLoginAllowed,
  isHttpsRequest,
  setSessionCookie,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  
  if (!isDemoLoginAllowed()) {
    return NextResponse.json(
      { error: "Demo access is disabled on this server." },
      { status: 403 }
    );
  }

  const demoUser = {
    userId: "demo_sales_engineer",
    email: "sales.engineer@10deros.local",
    name: "Sales Engineer (Demo)",
    role: "sales_engineer" as const,
  };

  await setSessionCookie(demoUser, isHttpsRequest(request));
  return NextResponse.json({ user: demoUser });
}
