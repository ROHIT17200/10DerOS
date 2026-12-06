import { NextResponse } from "next/server";
import { isHttpsRequest, registerUser, setSessionCookie } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name : "";
    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";

    const result = await registerUser({ name, email, password });
    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Registration failed" },
        { status: 400 }
      );
    }

    await setSessionCookie(result.user, isHttpsRequest(request));
    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
