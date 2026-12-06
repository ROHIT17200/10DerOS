import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import fs from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { connectToDatabase, isMongoConfigured } from "@/lib/db";
import { UserModel } from "@/lib/models/User";

export const SESSION_COOKIE_NAME = "tenderos_session";

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
  role: "sales_engineer" | "admin";
}

interface LocalUserRecord extends SessionUser {
  passwordHash: string;
  createdAt: string;
}

const LOCAL_USERS_FILE = process.env.VERCEL
  ? path.join(os.tmpdir(), "10deros-data", "users.json")
  : path.join(process.cwd(), ".local-data", "users.json");

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET?.trim() ||
    "tenderos-dev-fallback-secret-please-set-auth-secret-in-env";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    userId: user.userId,
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getAuthSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role === "admin" ? "admin" : "sales_engineer",
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function setSessionCookie(
  user: SessionUser,
  isHttps = false
): Promise<void> {
  const token = await createSessionToken(user);
  cookies().set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return request.url.startsWith("https://");
}

export function clearSessionCookie(): void {
  cookies().delete(SESSION_COOKIE_NAME);
}

async function readLocalUsers(): Promise<LocalUserRecord[]> {
  try {
    const raw = await fs.readFile(LOCAL_USERS_FILE, "utf-8");
    return JSON.parse(raw) as LocalUserRecord[];
  } catch {
    return [];
  }
}

async function writeLocalUsers(users: LocalUserRecord[]): Promise<void> {
  await fs.mkdir(path.dirname(LOCAL_USERS_FILE), { recursive: true });
  await fs.writeFile(LOCAL_USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

export async function registerUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user?: SessionUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();

  if (!email || !name || params.password.length < 6) {
    return { error: "Name, valid email, and password (min 6 chars) are required." };
  }

  const passwordHash = await bcrypt.hash(params.password, 10);

  if (isMongoConfigured()) {
    const db = await connectToDatabase();
    if (db.connected) {
      const existing = await UserModel.findOne({ email }).lean();
      if (existing) {
        return { error: "An account with this email already exists." };
      }
      const created = await UserModel.create({
        email,
        name,
        role: "sales_engineer",
        passwordHash,
      });
      return {
        user: {
          userId: created._id.toString(),
          email: created.email,
          name: created.name,
          role: created.role,
        },
      };
    }
  }

  const localUsers = await readLocalUsers();
  if (localUsers.some((u) => u.email === email)) {
    return { error: "An account with this email already exists." };
  }
  const newUser: LocalUserRecord = {
    userId: `usr_${crypto.randomUUID().slice(0, 12)}`,
    email,
    name,
    role: "sales_engineer",
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  localUsers.push(newUser);
  await writeLocalUsers(localUsers);

  return {
    user: {
      userId: newUser.userId,
      email: newUser.email,
      name: newUser.name,
      role: newUser.role,
    },
  };
}

export async function authenticateUser(params: {
  email: string;
  password: string;
}): Promise<{ user?: SessionUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  if (!email || !params.password) {
    return { error: "Email and password are required." };
  }

  if (isMongoConfigured()) {
    const db = await connectToDatabase();
    if (db.connected) {
      const existing = await UserModel.findOne({ email });
      if (!existing) {
        return { error: "Invalid email or password." };
      }
      const valid = await bcrypt.compare(params.password, existing.passwordHash);
      if (!valid) {
        return { error: "Invalid email or password." };
      }
      return {
        user: {
          userId: existing._id.toString(),
          email: existing.email,
          name: existing.name,
          role: existing.role,
        },
      };
    }
  }

  const localUsers = await readLocalUsers();
  const existing = localUsers.find((u) => u.email === email);
  if (!existing) {
    return { error: "Invalid email or password." };
  }
  const valid = await bcrypt.compare(params.password, existing.passwordHash);
  if (!valid) {
    return { error: "Invalid email or password." };
  }
  return {
    user: {
      userId: existing.userId,
      email: existing.email,
      name: existing.name,
      role: existing.role,
    },
  };
}

export function isDemoLoginAllowed(): boolean {
  return process.env.ALLOW_DEMO_LOGIN !== "false";
}
