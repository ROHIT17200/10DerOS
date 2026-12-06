import { NextResponse } from "next/server";
import {
  authenticateUser,
  isHttpsRequest,
  setSessionCookie,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    //parse an json document into javascript object ; 

    const email = typeof body.email === "string" ? body.email : "";
    const password = typeof body.password === "string" ? body.password : "";

    const result = await authenticateUser({ email, password });
    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error ?? "Authentication failed" },
        { status: 401 }
      );
    }

    await setSessionCookie(result.user, isHttpsRequest(request));
    return NextResponse.json({ user: result.user });
  } 
  catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
