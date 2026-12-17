import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Webhook,
} from "lucide-react";
import AdminClientsTab from "../components/AdminClientsTab";

const TOKEN_STORAGE_KEY = "matrix3x_admin_token";

interface SecretsView {
  aiProvider: "openai" | "gemini";
  aiModel: string;
  aiKeyConfigured: boolean;
  aiKeyMasked: string;
  fbTokenConfigured: boolean;
  fbTokenMasked: string;
  webhookUrl: string;
  customPrompt: string;
  updatedAt: string | null;
}

export default function SuperAdmin3x() {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [checkingAuth, setCheckingAuth] = useState<boolean>(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState("");

  const [secrets, setSecrets] = useState<SecretsView | null>(null);
  const [aiProvider, setAiProvider] = useState<"openai" | "gemini">("openai");
  const [aiModel, setAiModel] = useState("gpt-4o-mini");
  const [aiKeyInput, setAiKeyInput] = useState("");
  const [fbTokenInput, setFbTokenInput] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [statusMsg, setStatusMsg] = useState("");
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"secrets" | "clients">("secrets");

  const authHeaders = (t = token) => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${t}`,
  });

  async function loadSecrets(activeToken: string) {
    const res = await fetch("/api/admin/secrets", { headers: authHeaders(activeToken) });
    if (res.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setToken("");
      setSecrets(null);
      return;
    }
    const data = await res.json();
    if (data?.ok && data.secrets) {
      const s = data.secrets as SecretsView;
      setSecrets(s);
      setAiProvider(s.aiProvider);
      setAiModel(s.aiModel);
      setWebhookUrl(s.webhookUrl || "");
      setCustomPrompt(s.customPrompt || "");
    }
  }

  useEffect(() => {
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    loadSecrets(token).finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || "Senha inválida.");
        return;
      }
      localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      setToken(data.token);
      setPassword("");
      await loadSecrets(data.token);
    } catch {
      setAuthError("Não foi possível conectar ao servidor.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSecrets(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/secrets", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          aiProvider,
          aiModel,
          aiKey: aiKeyInput,
          fbToken: fbTokenInput,
          webhookUrl,
          customPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setStatusMsg(`❌ ${data?.error || "Erro ao salvar."}`);
        return;
      }
      setAiKeyInput("");
      setFbTokenInput("");
      await loadSecrets(token);
      setStatusMsg("✅ Chaves e configurações salvas com criptografia no servidor!");
    } catch {
      setStatusMsg("❌ Erro de conexão ao salvar.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClearKey(field: "clearAiKey" | "clearFbToken") {
    setBusy(true);
    try {
      await fetch("/api/admin/secrets", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ [field]: true }),
      });
      await loadSecrets(token);
      setStatusMsg("🧹 Chave removida do servidor.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTestAi() {
    setBusy(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/test-ai", {
        method: "POST",
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setTestResult({ ok: false, text: data?.error || "Falha no teste." });
      } else {
        setTestResult({ ok: true, text: data.reply || "Conexão OK!" });
      }
    } catch {
      setTestResult({ ok: false, text: "Erro de rede ao testar IA." });
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/change-password", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setStatusMsg(`❌ ${data?.error || "Não foi possível alterar a senha."}`);
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setStatusMsg("✅ Senha do Super Admin /3x atualizada!");
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setSecrets(null);
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-6">
        <div className="rounded-3xl bg-white p-8 text-center shadow-[var(--shadow)]">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[var(--blue)]" />
          <p className="mt-3 font-extrabold text-[var(--ink)]">Verificando acesso /3x...</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-10">
        <div className="w-full max-w-md rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-blue)] px-3 py-1.5 text-sm font-extrabold text-[var(--blue-dark)]"
            >
              <ArrowLeft className="h-4 w-4" /> Voltar ao App
            </Link>
            <span className="rounded-full bg-[#102a43] px-3 py-1 text-xs font-black tracking-wider text-white">
              SUPER ADMIN /3X
            </span>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--blue)] text-white shadow-md">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-black text-[var(--ink)]">Cofre de Chaves & APIs</h1>
          <p className="mt-2 text-sm font-bold text-[var(--muted)]">
            Área restrita do administrador. As chaves salvas aqui ficam criptografadas no servidor e nunca são expostas aos clientes.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pass" className="mb-1.5 block text-sm font-extrabold text-[var(--ink)]">
                Senha do Super Admin
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha..."
                  className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 pr-12 text-base font-bold outline-none focus:border-[var(--blue)]"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  aria-label="Mostrar senha"
                >
                  {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs font-bold text-[var(--muted)]">
                Primeiro acesso padrão: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[var(--ink)]">admin3x</code> (altere após entrar).
              </p>
            </div>

            {authError && (
              <div className="rounded-2xl bg-[var(--surface-rose)] px-4 py-3 text-sm font-extrabold text-[#a81f33]">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-2xl bg-[var(--blue)] px-5 py-3.5 text-base font-black text-white shadow-md transition hover:bg-[var(--blue-dark)] disabled:opacity-60"
            >
              {busy ? "Entrando..." : "Entrar no Super Admin /3x"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-16">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-blue)] px-3.5 py-2 text-sm font-extrabold text-[var(--blue-dark)]"
            >
              <ArrowLeft className="h-4 w-4" /> App Principal
            </Link>
            <div>
              <p className="text-xs font-black tracking-wider text-[var(--blue)]">PAINEL CENTRAL</p>
              <h1 className="text-lg font-black text-[var(--ink)] sm:text-xl">Super Admin /3x</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3.5 py-2 text-sm font-extrabold text-[var(--ink)] hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" /> Sair
          </button>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-5xl space-y-6 px-4">
        {/* Abas do Super Admin */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("secrets")}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-black transition ${
              tab === "secrets"
                ? "bg-[var(--blue)] text-white shadow-md"
                : "border border-[var(--line)] bg-white text-[var(--ink)]"
            }`}
          >
            <KeyRound className="h-4 w-4" /> Chaves & APIs
          </button>
          <button
            type="button"
            onClick={() => setTab("clients")}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-black transition ${
              tab === "clients"
                ? "bg-[var(--blue)] text-white shadow-md"
                : "border border-[var(--line)] bg-white text-[var(--ink)]"
            }`}
          >
            <Users className="h-4 w-4" /> Clientes (/cliente)
          </button>
        </div>

        {tab === "clients" ? (
          <AdminClientsTab token={token} />
        ) : (
          <>
        {/* Status Cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[var(--muted)]">Motor de IA</span>
              <Sparkles className="h-5 w-5 text-[var(--blue)]" />
            </div>
            <p className="mt-2 text-xl font-black text-[var(--ink)]">
              {secrets?.aiKeyConfigured ? "Conectado" : "Não configurado"}
            </p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">
              {secrets?.aiProvider?.toUpperCase()} · {secrets?.aiModel}
            </p>
          </div>

          <div className="rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[var(--muted)]">Meta / Facebook Ads</span>
              <KeyRound className="h-5 w-5 text-[var(--green)]" />
            </div>
            <p className="mt-2 text-xl font-black text-[var(--ink)]">
              {secrets?.fbTokenConfigured ? "Token Salvo" : "Opcional / Vazio"}
            </p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">
              {secrets?.fbTokenMasked || "Nenhum token configurado"}
            </p>
          </div>

          <div className="rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-[var(--muted)]">Proteção</span>
              <ShieldCheck className="h-5 w-5 text-[var(--green)]" />
            </div>
            <p className="mt-2 text-xl font-black text-[var(--ink)]">AES-256-GCM</p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">
              Chaves isoladas no servidor (nunca vão ao cliente)
            </p>
          </div>
        </section>

        {statusMsg && (
          <div className="rounded-2xl border border-[var(--line)] bg-white px-5 py-3.5 text-sm font-extrabold text-[var(--ink)] shadow-sm">
            {statusMsg}
          </div>
        )}

        {/* Chaves e APIs */}
        <form onSubmit={handleSaveSecrets} className="rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-[var(--ink)]">1. Chaves de IA e APIs do Sistema</h2>
              <p className="mt-1 text-sm font-bold text-[var(--muted)]">
                Configure aqui uma única vez. Todos os seus clientes usam a geração sem ver suas chaves.
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestAi}
              disabled={busy || !secrets?.aiKeyConfigured}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--surface-green)] px-4 py-2.5 text-sm font-black text-[var(--green-dark)] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> Testar Conexão IA
            </button>
          </div>

          {testResult && (
            <div
              className={`mt-4 rounded-2xl px-4 py-3 text-sm font-extrabold ${
                testResult.ok ? "bg-[var(--surface-green)] text-[var(--green-dark)]" : "bg-[var(--surface-rose)] text-[#a81f33]"
              }`}
            >
              {testResult.ok ? `✅ ${testResult.text}` : `❌ ${testResult.text}`}
            </div>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-extrabold text-[var(--ink)]">Provedor de IA</label>
              <select
                value={aiProvider}
                onChange={(e) => {
                  const p = e.target.value as "openai" | "gemini";
                  setAiProvider(p);
                  setAiModel(p === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini");
                }}
                className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
              >
                <option value="openai">OpenAI (ChatGPT / GPT-4o)</option>
                <option value="gemini">Google Gemini</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-extrabold text-[var(--ink)]">Modelo Padrão</label>
              <input
                type="text"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder={aiProvider === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini"}
                className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-extrabold text-[var(--ink)]">
                  Chave da API de IA {secrets?.aiKeyConfigured && <span className="text-[var(--green-dark)]">({secrets.aiKeyMasked})</span>}
                </label>
                {secrets?.aiKeyConfigured && (
                  <button
                    type="button"
                    onClick={() => handleClearKey("clearAiKey")}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#a81f33]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remover chave
                  </button>
                )}
              </div>
              <input
                type="password"
                autoComplete="off"
                value={aiKeyInput}
                onChange={(e) => setAiKeyInput(e.target.value)}
                placeholder={secrets?.aiKeyConfigured ? "Deixe em branco para manter a chave atual, ou cole uma nova" : "Cole aqui sua chave (sk-... ou AIza...)"}
                className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
              />
            </div>

            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-extrabold text-[var(--ink)]">
                  Token Meta / Facebook Ads {secrets?.fbTokenConfigured && <span className="text-[var(--green-dark)]">({secrets.fbTokenMasked})</span>}
                </label>
                {secrets?.fbTokenConfigured && (
                  <button
                    type="button"
                    onClick={() => handleClearKey("clearFbToken")}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#a81f33]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remover token
                  </button>
                )}
              </div>
              <input
                type="password"
                autoComplete="off"
                value={fbTokenInput}
                onChange={(e) => setFbTokenInput(e.target.value)}
                placeholder={secrets?.fbTokenConfigured ? "Deixe em branco para manter o token atual" : "Token de acesso da API de Marketing do Meta (opcional)"}
                className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-[var(--ink)]">
                <Webhook className="h-4 w-4 text-[var(--blue)]" /> Webhook / Integração Externa (n8n, Make, Zapier)
              </label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://seu-webhook.com/matrix3x (opcional)"
                className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-extrabold text-[var(--ink)]">
                Instrução Extra para a IA (opcional)
              </label>
              <textarea
                rows={3}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Ex: Sempre usar linguagem direta e focar em agendamento no WhatsApp..."
                className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-6 w-full rounded-2xl bg-[var(--blue)] px-6 py-4 text-base font-black text-white shadow-md transition hover:bg-[var(--blue-dark)] disabled:opacity-60 sm:w-auto"
          >
            {busy ? "Salvando..." : "Salvar Chaves e Configurações"}
          </button>
        </form>

        {/* Alterar Senha */}
        <form onSubmit={handleChangePassword} className="rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-black text-[var(--ink)]">2. Alterar Senha do Super Admin /3x</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Senha atual"
              required
              className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nova senha (mín. 4 caracteres)"
              required
              className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="mt-4 rounded-2xl bg-[#102a43] px-5 py-3 text-sm font-black text-white hover:opacity-90"
          >
            Atualizar Senha
          </button>
        </form>
          </>
        )}
      </main>
    </div>
  );
}
