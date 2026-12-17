import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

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

export interface ClientProjection {
  preco: number;
  sobra: number;
  investimentoDia: number;
  dias: number;
  custoConversa: number;
  fechaDe10: number;
  metaVendas: number;
}

export interface ClientActuals {
  gastoReal: number;
  visualizacoes: number;
  assistiram75: number;
  visitasPerfil: number;
  cliques: number;
  conversasReal: number;
  responderam: number;
  propostas: number;
  vendasReal: number;
  valorVendido: number;
  fase1Status: string;
  fase2Status: string;
  fase3Status: string;
  fase4Status: string;
}

export interface ClientAccount {
  id: string;
  name: string;
  login: string;
  passwordHash: string;
  nicheName: string;
  nicheRecordId?: string;
  status: "Ativo" | "Pausado" | "Em implantação";
  notes: string;
  projection: ClientProjection;
  actuals: ClientActuals;
  createdAt: string;
  updatedAt: string;
}

export interface StoreData {
  adminPasswordHash: string;
  secrets: EncryptedSecrets;
  records: StoreRecord[];
  clients?: ClientAccount[];
}

let pgPool: Pool | null = null;
let cachedStore: StoreData | null = null;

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

function createDefaultStore(): StoreData {
  const initialPass = process.env.MATRIX3X_ADMIN_PASS || "admin3x";
  return {
    adminPasswordHash: hashPassword(initialPass),
    secrets: {
      aiProvider: "openai",
      aiModel: "gpt-4o-mini",
      webhookUrl: "",
      customPrompt: "",
    },
    records: [],
    clients: [],
  };
}

export async function initStore(): Promise<void> {
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl) {
    pgPool = new Pool({ connectionString: dbUrl });
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS matrix3x_store (
        id INTEGER PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    const res = await pgPool.query("SELECT data FROM matrix3x_store WHERE id = 1");
    if (res.rows.length > 0) {
      cachedStore = res.rows[0].data as StoreData;
      if (!Array.isArray(cachedStore.clients)) cachedStore.clients = [];
    } else {
      cachedStore = createDefaultStore();
      await pgPool.query("INSERT INTO matrix3x_store (id, data) VALUES (1, $1)", [cachedStore]);
    }
    console.log("🗄️  Conectado ao PostgreSQL (DATABASE_URL)");
    return;
  }

  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    cachedStore = createDefaultStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(cachedStore, null, 2), "utf8");
  } else {
    cachedStore = JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as StoreData;
  }
}

export function loadStore(): StoreData {
  if (cachedStore) return cachedStore;
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    cachedStore = createDefaultStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(cachedStore, null, 2), "utf8");
    return cachedStore;
  }
  cachedStore = JSON.parse(fs.readFileSync(STORE_PATH, "utf8")) as StoreData;
  if (!Array.isArray(cachedStore.clients)) cachedStore.clients = [];
  return cachedStore;
}

export function saveStore(data: StoreData): void {
  cachedStore = data;
  if (pgPool) {
    pgPool
      .query("UPDATE matrix3x_store SET data = $1, updated_at = NOW() WHERE id = 1", [data])
      .catch((err) => console.error("Erro ao salvar no PostgreSQL:", err));
    return;
  }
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
