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
  type ClientAccount,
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

/* ---------- SUPER ADMIN /3x: GESTÃO DE CLIENTES ---------- */
function sanitizeClient(c: ClientAccount) {
  const { passwordHash: _, ...safe } = c;
  return safe;
}

app.get("/api/admin/clients", requireAdmin, (_req, res) => {
  const store = loadStore();
  const clients = (store.clients || []).map(sanitizeClient);
  const niches = store.records
    .filter((r) => r.collection === "funil_nichos")
    .map((r) => ({ id: r.id, nome: String((r.value as any)?.nome || (r.value as any)?.form?.nicho || "Nicho sem nome") }));
  const planilhas = store.records
    .filter((r) => r.collection === "funil_planilha")
    .slice(-5)
    .reverse()
    .map((r) => ({ id: r.id, values: (r.value as any)?.values || {} }));
  res.json({ ok: true, clients, niches, planilhas });
});

app.post("/api/admin/clients", requireAdmin, (req, res) => {
  const store = loadStore();
  if (!Array.isArray(store.clients)) store.clients = [];
  const body = req.body || {};
  const id = typeof body.id === "string" && body.id.trim() ? body.id.trim() : "";
  const name = String(body.name || "").trim();
  const login = String(body.login || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!name || !login) {
    res.status(400).json({ ok: false, error: "Nome e login do cliente são obrigatórios." });
    return;
  }

  const num = (v: unknown, def = 0) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : def;
  };

  const projection = {
    preco: num(body.projection?.preco, 3000),
    sobra: num(body.projection?.sobra, 1500),
    investimentoDia: num(body.projection?.investimentoDia, 30),
    dias: num(body.projection?.dias, 14),
    custoConversa: num(body.projection?.custoConversa, 20),
    fechaDe10: num(body.projection?.fechaDe10, 2),
    metaVendas: num(body.projection?.metaVendas, 10),
  };

  const actuals = {
    gastoReal: num(body.actuals?.gastoReal, 0),
    visualizacoes: num(body.actuals?.visualizacoes, 0),
    assistiram75: num(body.actuals?.assistiram75, 0),
    visitasPerfil: num(body.actuals?.visitasPerfil, 0),
    cliques: num(body.actuals?.cliques, 0),
    conversasReal: num(body.actuals?.conversasReal, 0),
    responderam: num(body.actuals?.responderam, 0),
    propostas: num(body.actuals?.propostas, 0),
    vendasReal: num(body.actuals?.vendasReal, 0),
    valorVendido: num(body.actuals?.valorVendido, 0),
    fase1Status: String(body.actuals?.fase1Status || "Rodando"),
    fase2Status: String(body.actuals?.fase2Status || "Rodando"),
    fase3Status: String(body.actuals?.fase3Status || "Rodando"),
    fase4Status: String(body.actuals?.fase4Status || "Ativo"),
  };

  const now = new Date().toISOString();
  const status = body.status === "Pausado" || body.status === "Em implantação" ? body.status : "Ativo";

  if (id) {
    const idx = store.clients.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: "Cliente não encontrado." });
      return;
    }
    const conflict = store.clients.find((c) => c.login === login && c.id !== id);
    if (conflict) {
      res.status(400).json({ ok: false, error: "Já existe outro cliente com esse login." });
      return;
    }
    const existing = store.clients[idx];
    store.clients[idx] = {
      ...existing,
      name,
      login,
      passwordHash: password.trim() ? hashPassword(password.trim()) : existing.passwordHash,
      nicheName: String(body.nicheName || existing.nicheName || ""),
      nicheRecordId: typeof body.nicheRecordId === "string" ? body.nicheRecordId : existing.nicheRecordId,
      status,
      notes: String(body.notes ?? existing.notes ?? ""),
      projection,
      actuals,
      updatedAt: now,
    };
    saveStore(store);
    res.json({ ok: true, client: sanitizeClient(store.clients[idx]) });
    return;
  }

  if (!password.trim() || password.trim().length < 4) {
    res.status(400).json({ ok: false, error: "Defina uma senha/PIN com pelo menos 4 caracteres." });
    return;
  }
  if (store.clients.some((c) => c.login === login)) {
    res.status(400).json({ ok: false, error: "Já existe um cliente com esse login." });
    return;
  }

  const created: ClientAccount = {
    id: crypto.randomUUID(),
    name,
    login,
    passwordHash: hashPassword(password.trim()),
    nicheName: String(body.nicheName || ""),
    nicheRecordId: typeof body.nicheRecordId === "string" ? body.nicheRecordId : "",
    status,
    notes: String(body.notes || ""),
    projection,
    actuals,
    createdAt: now,
    updatedAt: now,
  };
  store.clients.push(created);
  saveStore(store);
  res.json({ ok: true, client: sanitizeClient(created) });
});

app.delete("/api/admin/clients/:id", requireAdmin, (req, res) => {
  const store = loadStore();
  const id = String(req.params.id || "");
  store.clients = (store.clients || []).filter((c) => c.id !== id);
  saveStore(store);
  res.json({ ok: true });
});

/* ---------- PORTAL DO CLIENTE (/cliente) ---------- */
function requireClient(req: express.Request, res: express.Response, next: express.NextFunction) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  const payload = verifyToken(token);
  if (!payload || payload.role !== "client" || typeof payload.clientId !== "string") {
    res.status(401).json({ ok: false, error: "Sessão expirada. Faça login novamente." });
    return;
  }
  (req as any).clientId = payload.clientId;
  next();
}

app.post("/api/client/login", (req, res) => {
  const login = String(req.body?.login || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const store = loadStore();
  const client = (store.clients || []).find((c) => c.login === login);
  if (!client || !verifyPassword(password, client.passwordHash)) {
    res.status(401).json({ ok: false, error: "Login ou senha incorretos." });
    return;
  }
  const token = signToken({ role: "client", clientId: client.id });
  res.json({ ok: true, token, client: sanitizeClient(client) });
});

app.get("/api/client/dashboard", requireClient, (req, res) => {
  const clientId = String((req as any).clientId || "");
  const store = loadStore();
  const client = (store.clients || []).find((c) => c.id === clientId);
  if (!client) {
    res.status(404).json({ ok: false, error: "Conta não encontrada." });
    return;
  }
  const nicheRecord = client.nicheRecordId
    ? store.records.find((r) => r.id === client.nicheRecordId && r.collection === "funil_nichos")
    : null;

  res.json({
    ok: true,
    client: sanitizeClient(client),
    nicheMaterials: nicheRecord ? nicheRecord.value : null,
  });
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
