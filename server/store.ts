import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.cwd(), "server", "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const KEY_PATH = path.join(DATA_DIR, ".master-key");

export type AiProvider = "openai" | "gemini";

export interface EncryptedSecrets {
  aiProvider: AiProvider;
  aiModel: string;
  aiKeyEnc?: string;
  fbTokenEnc?: string;
  webhookUrl?: string;
  customPrompt?: string;
  updatedAt?: string;
}

export interface StoreRecord {
  id: string;
  collection: string;
  value: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface StoreData {
  adminPasswordHash: string;
  secrets: EncryptedSecrets;
  records: StoreRecord[];
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getMasterKey(): Buffer {
  const envKey = process.env.MATRIX3X_MASTER_KEY;
  if (envKey && envKey.length >= 32) {
    return crypto.createHash("sha256").update(envKey).digest();
  }
  ensureDataDir();
  if (fs.existsSync(KEY_PATH)) {
    const hex = fs.readFileSync(KEY_PATH, "utf8").trim();
    return Buffer.from(hex, "hex");
  }
  const key = crypto.randomBytes(32);
  fs.writeFileSync(KEY_PATH, key.toString("hex"), { mode: 0o600 });
  return key;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHash] = stored.split(":");
  if (!salt || !originalHash) return false;
  const hash = crypto.scryptSync(password, salt, 64);
  const origBuf = Buffer.from(originalHash, "hex");
  if (hash.length !== origBuf.length) return false;
  return crypto.timingSafeEqual(hash, origBuf);
}

export function encryptSecret(plain: string): string {
  const key = getMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(payload?: string): string {
  if (!payload) return "";
  try {
    const [ivHex, tagHex, dataHex] = payload.split(":");
    if (!ivHex || !tagHex || !dataHex) return "";
    const key = getMasterKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return "";
  }
}

export function maskSecret(plain: string): string {
  if (!plain) return "";
  if (plain.length <= 8) return "••••••••";
  return `${plain.slice(0, 4)}••••${plain.slice(-4)}`;
}

export function loadStore(): StoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const initialPass = process.env.MATRIX3X_ADMIN_PASS || "admin3x";
    const initial: StoreData = {
      adminPasswordHash: hashPassword(initialPass),
      secrets: {
        aiProvider: "openai",
        aiModel: "gpt-4o-mini",
        webhookUrl: "",
        customPrompt: "",
      },
      records: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  return JSON.parse(raw) as StoreData;
}

export function saveStore(data: StoreData): void {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export function signToken(payload: Record<string, unknown>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const key = getMasterKey();
  const body = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(body)).toString("base64url");
  const sig = crypto.createHmac("sha256", key).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyToken(token: string): Record<string, unknown> | null {
  try {
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;
    const key = getMasterKey();
    const expected = crypto.createHmac("sha256", key).update(encoded).digest("base64url");
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Record<string, unknown>;
    if (typeof parsed.exp === "number" && parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}
