import cors from "cors";
import crypto from "node:crypto";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import {
  decryptSecret,
  encryptSecret,
  hashPassword,
  initStore,
  loadStore,
  maskSecret,
  saveStore,
  signToken,
  verifyPassword,
  verifyToken,
  type AiProvider,
} from "./store";

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const payload = verifyToken(token);
  if (!payload || payload.role !== "superadmin") {
    res.status(401).json({ ok: false, error: "Não autorizado. Faça login no Super Admin /3x." });
    return;
  }
  next();
}

/* ---------- PUBLIC STATUS ---------- */
app.get("/api/public/status", (_req, res) => {
  const store = loadStore();
  const aiKey = decryptSecret(store.secrets.aiKeyEnc);
  const fbToken = decryptSecret(store.secrets.fbTokenEnc);
  res.json({
    ok: true,
    aiConfigured: Boolean(aiKey),
    aiProvider: store.secrets.aiProvider,
    aiModel: store.secrets.aiModel,
    fbConfigured: Boolean(fbToken),
  });
});

/* ---------- SUPER ADMIN /3x AUTH ---------- */
app.post("/api/admin/login", (req, res) => {
  const password = String(req.body?.password || "");
  const store = loadStore();
  if (!verifyPassword(password, store.adminPasswordHash)) {
    res.status(401).json({ ok: false, error: "Senha incorreta." });
    return;
  }
  const token = signToken({ role: "superadmin" });
  res.json({ ok: true, token });
});

app.get("/api/admin/me", requireAdmin, (_req, res) => {
  res.json({ ok: true, role: "superadmin" });
});

app.post("/api/admin/change-password", requireAdmin, (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  if (newPassword.length < 4) {
    res.status(400).json({ ok: false, error: "A nova senha deve ter pelo menos 4 caracteres." });
    return;
  }
  const store = loadStore();
  if (!verifyPassword(currentPassword, store.adminPasswordHash)) {
    res.status(401).json({ ok: false, error: "Senha atual incorreta." });
    return;
  }
  store.adminPasswordHash = hashPassword(newPassword);
  saveStore(store);
  res.json({ ok: true });
});

/* ---------- SUPER ADMIN /3x SECRETS & APIS ---------- */
app.get("/api/admin/secrets", requireAdmin, (_req, res) => {
  const store = loadStore();
  const aiKey = decryptSecret(store.secrets.aiKeyEnc);
  const fbToken = decryptSecret(store.secrets.fbTokenEnc);
  res.json({
    ok: true,
    secrets: {
      aiProvider: store.secrets.aiProvider || "openai",
      aiModel: store.secrets.aiModel || "gpt-4o-mini",
      aiKeyConfigured: Boolean(aiKey),
      aiKeyMasked: maskSecret(aiKey),
      fbTokenConfigured: Boolean(fbToken),
      fbTokenMasked: maskSecret(fbToken),
      webhookUrl: store.secrets.webhookUrl || "",
      customPrompt: store.secrets.customPrompt || "",
      updatedAt: store.secrets.updatedAt || null,
    },
  });
});

app.post("/api/admin/secrets", requireAdmin, (req, res) => {
  const store = loadStore();
  const { aiProvider, aiModel, aiKey, fbToken, webhookUrl, customPrompt, clearAiKey, clearFbToken } = req.body || {};

  if (aiProvider === "openai" || aiProvider === "gemini") {
    store.secrets.aiProvider = aiProvider;
  }
  if (typeof aiModel === "string" && aiModel.trim()) {
    store.secrets.aiModel = aiModel.trim();
  }
  if (clearAiKey) {
    delete store.secrets.aiKeyEnc;
  } else if (typeof aiKey === "string" && aiKey.trim()) {
    store.secrets.aiKeyEnc = encryptSecret(aiKey.trim());
  }
  if (clearFbToken) {
    delete store.secrets.fbTokenEnc;
  } else if (typeof fbToken === "string" && fbToken.trim()) {
    store.secrets.fbTokenEnc = encryptSecret(fbToken.trim());
  }
  if (typeof webhookUrl === "string") {
    store.secrets.webhookUrl = webhookUrl.trim();
  }
  if (typeof customPrompt === "string") {
    store.secrets.customPrompt = customPrompt.trim();
  }
  store.secrets.updatedAt = new Date().toISOString();
  saveStore(store);

  res.json({ ok: true });
});

async function callAiProvider(provider: AiProvider, model: string, apiKey: string, prompt: string): Promise<string> {
  if (provider === "gemini") {
    const targetModel = model || "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7 },
      }),
    });
    const data = (await r.json().catch(() => null)) as any;
    if (!r.ok) {
      throw new Error(data?.error?.message || `Erro Gemini (${r.status})`);
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    if (!text) throw new Error("Resposta vazia do Gemini.");
    return text;
  }

  const targetModel = model || "gpt-4o-mini";
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: targetModel,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    }),
  });
  const data = (await r.json().catch(() => null)) as any;
  if (!r.ok) {
    throw new Error(data?.error?.message || `Erro OpenAI (${r.status})`);
  }
  const text = data?.choices?.[0]?.message?.content || "";
  if (!text) throw new Error("Resposta vazia da OpenAI.");
  return text;
}

app.post("/api/admin/test-ai", requireAdmin, async (_req, res) => {
  try {
    const store = loadStore();
    const apiKey = decryptSecret(store.secrets.aiKeyEnc);
    if (!apiKey) {
      res.status(400).json({ ok: false, error: "Nenhuma chave de IA configurada." });
      return;
    }
    const reply = await callAiProvider(
      store.secrets.aiProvider || "openai",
      store.secrets.aiModel || "gpt-4o-mini",
      apiKey,
      'Responda apenas: "OK - Conexao Funil Matrix 3X ativa."'
    );
    res.json({ ok: true, reply });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err?.message || "Falha ao testar API de IA." });
  }
});

/* ---------- AI PROXY FOR CLIENT APP ---------- */
app.post("/api/ai/generate", async (req, res) => {
  try {
    const store = loadStore();
    const apiKey = decryptSecret(store.secrets.aiKeyEnc);
    if (!apiKey) {
      res.status(400).json({
        ok: false,
        error: "Chave de IA não configurada no Super Admin (/3x). Use o botão 'Gerar sistema (sem IA)' ou peça ao administrador.",
      });
      return;
    }
    const form = (req.body?.form || {}) as Record<string, string>;
    const customPrompt = store.secrets.customPrompt ? `\nInstrução extra do sistema:\n${store.secrets.customPrompt}\n` : "";
    const prompt = `Você é um especialista no método Funil Matrix 3X. Gere um sistema completo em português do Brasil, claro e pronto para copiar, no formato JSON EXATO com as chaves:
sistemaNome, posicionamento, nomePerfil, bio, linkBio, orcamentos, fase1Publico, fase1Roteiro, fase1Texto, fase2Publico, fase2Roteiro, fase2Texto, fase3Publico, fase3Roteiro, fase3Texto, fase4BoasVindas, fase4Perguntas, fase4SemResposta, fase4ProximoPasso, projecaoResumo.
Não inclua markdown nem crases, retorne apenas o JSON válido.${customPrompt}
Dados do nicho do cliente:
${JSON.stringify(form, null, 2)}`;

    const raw = await callAiProvider(
      store.secrets.aiProvider || "openai",
      store.secrets.aiModel || "gpt-4o-mini",
      apiKey,
      prompt
    );
    const cleaned = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleaned);
    res.json({ ok: true, data: parsed });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err?.message || "Erro ao gerar com IA." });
  }
});

/* ---------- COMPATIBLE /actions ENDPOINT ---------- */
app.post("/actions", (req, res) => {
  const { action, args = {} } = req.body || {};
  const store = loadStore();

  if (action === "records.list") {
    const collection = String(args.collection || "");
    const limit = Number(args.limit || 100);
    const items = store.records
      .filter((r) => r.collection === collection)
      .slice(-limit)
      .reverse();
    res.json({ ok: true, data: { items } });
    return;
  }

  if (action === "records.create") {
    const collection = String(args.collection || "");
    const value = (args.value || {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      collection,
      value,
      createdAt: now,
      updatedAt: now,
    };
    store.records.push(record);
    saveStore(store);
    res.json({ ok: true, data: { id: record.id, record } });
    return;
  }

  if (action === "records.replace") {
    const id = String(args.id || "");
    const value = (args.value || {}) as Record<string, unknown>;
    const idx = store.records.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "Registro não encontrado." });
      return;
    }
    store.records[idx].value = value;
    store.records[idx].updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ ok: true, data: { id, record: store.records[idx] } });
    return;
  }

  if (action === "records.delete") {
    const id = String(args.id || "");
    store.records = store.records.filter((r) => r.id !== id);
    saveStore(store);
    res.json({ ok: true, data: { id } });
    return;
  }

  res.status(400).json({ ok: false, error: `Ação desconhecida: ${action}` });
});

/* ---------- SERVE FRONTEND IN PRODUCTION ---------- */
const distDir = path.resolve(process.cwd(), "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/actions")) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, "index.html"));
  });
}

initStore()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 Funil Matrix 3X server rodando em http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Erro ao inicializar banco/store:", err);
    process.exit(1);
  });
