import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { Request, Response } from "express";

export interface ShopUser {
  id: string;
  email: string;
  shopName: string;
  ownerName: string;
  neighborhood: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  shopName: string;
  ownerName: string;
  neighborhood: string;
  spaceName: string;
}

const DATA_DIR = path.resolve(process.cwd(), ".data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const COOKIE_NAME = "khata_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Ephemeral fallback CSPRNG secret when SESSION_SECRET isn't provided via env.
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString("hex");

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, actualSalt, 64).toString("hex");
  return { salt: actualSalt, hash };
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function seedDemoUsers(): ShopUser[] {
  const ashaCred = hashPassword("khata-demo-1");
  const dasCred = hashPassword("khata-demo-2");
  const now = new Date().toISOString();
  return [
    {
      id: "asha_kirana",
      email: "asha@khatarecall.local",
      shopName: "Asha Kirana & General",
      ownerName: "Asha Devi",
      neighborhood: "Salt Lake Sector 2",
      passwordHash: ashaCred.hash,
      salt: ashaCred.salt,
      createdAt: now,
    },
    {
      id: "das_stores",
      email: "das@khatarecall.local",
      shopName: "Das Provision Stores",
      ownerName: "Ratan Das",
      neighborhood: "Barrackpore Station Road",
      passwordHash: dasCred.hash,
      salt: dasCred.salt,
      createdAt: now,
    },
  ];
}

function loadUsers(): ShopUser[] {
  ensureDataDir();
  if (!fs.existsSync(USERS_FILE)) {
    const seeded = seedDemoUsers();
    fs.writeFileSync(USERS_FILE, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
  try {
    const raw = fs.readFileSync(USERS_FILE, "utf8");
    const parsed = JSON.parse(raw) as ShopUser[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : seedDemoUsers();
  } catch {
    return seedDemoUsers();
  }
}

function saveUsers(users: ShopUser[]): void {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

export function toPublicUser(user: ShopUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    shopName: user.shopName,
    ownerName: user.ownerName,
    neighborhood: user.neighborhood,
    spaceName: `user_${user.id}`,
  };
}

export function findUserById(userId: string): ShopUser | null {
  return loadUsers().find((u) => u.id === userId) ?? null;
}

export function listDemoShops(): Array<{
  id: string;
  email: string;
  shopName: string;
  ownerName: string;
  neighborhood: string;
}> {
  return loadUsers()
    .filter((u) => u.id === "asha_kirana" || u.id === "das_stores")
    .map((u) => ({
      id: u.id,
      email: u.email,
      shopName: u.shopName,
      ownerName: u.ownerName,
      neighborhood: u.neighborhood,
    }));
}

export function authenticateUser(email: string, password: string): ShopUser | null {
  const normalized = email.trim().toLowerCase();
  const user = loadUsers().find((u) => u.email.toLowerCase() === normalized);
  if (!user) return null;
  return verifyPassword(password, user.salt, user.passwordHash) ? user : null;
}

export function registerUser(input: {
  email: string;
  password: string;
  shopName: string;
  ownerName: string;
  neighborhood: string;
}): { user?: ShopUser; error?: string } {
  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) return { error: "Enter a valid email address." };
  if (input.password.length < 6) return { error: "Password must be at least 6 characters." };
  if (input.shopName.trim().length < 2) return { error: "Enter your shop name." };

  const users = loadUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return { error: "An account with this email already exists." };
  }

  const baseId = input.shopName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
  const id = `${baseId || "shop"}_${crypto.randomBytes(3).toString("hex")}`;
  const { salt, hash } = hashPassword(input.password);

  const user: ShopUser = {
    id,
    email,
    shopName: input.shopName.trim().slice(0, 80),
    ownerName: input.ownerName.trim().slice(0, 60) || "Shop Owner",
    neighborhood: input.neighborhood.trim().slice(0, 60) || "Local Market",
    passwordHash: hash,
    salt,
    createdAt: new Date().toISOString(),
  };

  users.push(user);
  saveUsers(users);
  return { user };
}

function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function signPayload(payloadB64: string): string {
  return crypto.createHmac("sha256", SESSION_SECRET).update(payloadB64).digest("base64url");
}

function createToken(userId: string): string {
  const payload = JSON.stringify({ uid: userId, exp: Date.now() + SESSION_TTL_MS });
  const b64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signPayload(b64);
  return `${b64}.${sig}`;
}

function verifyToken(token: string): { uid: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = signPayload(b64);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(b64, "base64url").toString("utf8")) as {
      uid?: string;
      exp?: number;
    };
    if (!decoded.uid || typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    return { uid: decoded.uid };
  } catch {
    return null;
  }
}

export function setSessionCookie(req: Request, res: Response, userId: string): void {
  const token = createToken(userId);
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    maxAge: SESSION_TTL_MS,
    path: "/",
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: "/",
  });
}

export function getAuthenticatedUser(req: Request): ShopUser | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const verified = verifyToken(token);
  if (!verified) return null;
  return findUserById(verified.uid);
}
