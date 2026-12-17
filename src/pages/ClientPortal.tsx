import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Check,
  Copy,
  Eye,
  EyeOff,
  LogOut,
  MessageCircle,
  RefreshCw,
  Target,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import InstallBanner from "../components/InstallBanner";
import guiaMapaGeral from "../assets/guia-mapa-geral.jpg";

const CLIENT_TOKEN_KEY = "matrix3x_client_token";

interface ClientDashboardData {
  client: {
    id: string;
    name: string;
    login: string;
    nicheName: string;
    status: string;
    notes: string;
    updatedAt: string;
    projection: {
      preco: number;
      sobra: number;
      investimentoDia: number;
      dias: number;
      custoConversa: number;
      fechaDe10: number;
      metaVendas: number;
    };
    actuals: {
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
    };
  };
  nicheMaterials: {
    nome?: string;
    generated?: Record<string, string>;
  } | null;
}

const fmtMoney = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 }).format(
    Number.isFinite(n) ? n : 0
  );

const fmtNum = (n: number) =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(Number.isFinite(n) ? n : 0);

function ProgressRow({
  label,
  actual,
  target,
  format = fmtNum,
  color = "bg-[var(--blue)]",
}: {
  label: string;
  actual: number;
  target: number;
  format?: (n: number) => string;
  color?: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((actual / target) * 100)) : 0;
  return (
    <div className="rounded-2xl bg-[var(--bg)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold">
        <span className="text-[var(--ink)]">{label}</span>
        <span className="text-[var(--blue-dark)]">
          {format(actual)} <span className="text-[var(--muted)]">de {format(target)} ({pct}%)</span>
        </span>
      </div>
      <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-white">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function ClientPortal() {
  const [token, setToken] = useState<string>(() => localStorage.getItem(CLIENT_TOKEN_KEY) || "");
  const [loading, setLoading] = useState<boolean>(Boolean(localStorage.getItem(CLIENT_TOKEN_KEY)));
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);

  const [dashboard, setDashboard] = useState<ClientDashboardData | null>(null);
  const [copiedKey, setCopiedKey] = useState("");

  async function loadDashboard(activeToken: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/client/dashboard", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        localStorage.removeItem(CLIENT_TOKEN_KEY);
        setToken("");
        setDashboard(null);
        return;
      }
      const data = await res.json();
      if (data?.ok) {
        setDashboard({ client: data.client, nicheMaterials: data.nicheMaterials || null });
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    setBusy(true);
    try {
      const res = await fetch("/api/client/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || "Login ou senha incorretos.");
        return;
      }
      localStorage.setItem(CLIENT_TOKEN_KEY, data.token);
      setToken(data.token);
      setPassword("");
      await loadDashboard(data.token);
    } catch {
      setAuthError("Erro ao conectar com o servidor.");
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(CLIENT_TOKEN_KEY);
    setToken("");
    setDashboard(null);
  }

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1800);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-6">
        <div className="rounded-3xl bg-white p-8 text-center shadow-[var(--shadow)]">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[var(--blue)]" />
          <p className="mt-3 font-extrabold text-[var(--ink)]">Carregando seu painel...</p>
        </div>
      </div>
    );
  }

  if (!token || !dashboard) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-8">
        <div className="w-full max-w-md">
          <InstallBanner />
          <div className="rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
            <div className="mb-5 flex items-center justify-between">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-blue)] px-3 py-1.5 text-xs font-extrabold text-[var(--blue-dark)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Guia do Funil
              </Link>
              <span className="rounded-full bg-[var(--surface-green)] px-3 py-1 text-xs font-black text-[var(--green-dark)]">
                ÁREA DO CLIENTE
              </span>
            </div>

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--green)] text-white shadow-md">
              <UserCheck className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-black text-[var(--ink)]">Acompanhe sua Campanha</h1>
            <p className="mt-1.5 text-sm font-bold text-[var(--muted)]">
              Entre com o login e senha fornecidos pelo seu gestor para ver métricas, projeções e roteiros.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-extrabold text-[var(--ink)]">Login ou E-mail</label>
                <input
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="seu@email.com"
                  required
                  className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 text-base font-bold outline-none focus:border-[var(--blue)]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-extrabold text-[var(--ink)]">Senha / PIN</label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha..."
                    required
                    className="w-full rounded-2xl border-2 border-[var(--line)] bg-white px-4 py-3 pr-12 text-base font-bold outline-none focus:border-[var(--blue)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                  >
                    {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="rounded-2xl bg-[var(--surface-rose)] px-4 py-3 text-sm font-extrabold text-[#a81f33]">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-2xl bg-[var(--green)] px-5 py-3.5 text-base font-black text-white shadow-md transition hover:bg-[var(--green-dark)] disabled:opacity-60"
              >
                {busy ? "Entrando..." : "Acessar Minha Conta"}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const { client, nicheMaterials } = dashboard;
  const p = client.projection;
  const a = client.actuals;

  const projTotalInv = p.investimentoDia * p.dias;
  const projConversas = p.custoConversa > 0 ? projTotalInv / p.custoConversa : 0;
  const projVendas = (projConversas * p.fechaDe10) / 10;
  const projFatura = projVendas * p.preco;
  const projLucro = projVendas * p.sobra - projTotalInv;

  const realCustoConversa = a.conversasReal > 0 ? a.gastoReal / a.conversasReal : 0;
  const realLucro = a.vendasReal * p.sobra - a.gastoReal;
  const realVoltaPor1 = a.gastoReal > 0 ? a.valorVendido / a.gastoReal : 0;

  const generatedScripts = nicheMaterials?.generated
    ? Object.entries(nicheMaterials.generated).filter(([, v]) => typeof v === "string" && v.trim())
    : [];

  return (
    <div className="min-h-screen bg-[var(--bg)] pb-16">
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <p className="text-xs font-black uppercase tracking-wider text-[var(--green-dark)]">
              {client.status} · {client.nicheName || "Funil Matrix 3X"}
            </p>
            <h1 className="text-lg font-black text-[var(--ink)] sm:text-xl">{client.name}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadDashboard(token)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-blue)] px-3.5 py-2 text-xs font-black text-[var(--blue-dark)]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Atualizar
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3.5 py-2 text-xs font-black text-[var(--ink)]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-5xl space-y-6 px-4">
        <InstallBanner />

        {client.notes && (
          <div className="rounded-[24px] border-2 border-[var(--blue)]/20 bg-[var(--surface-blue)] p-5">
            <p className="text-xs font-black uppercase tracking-wider text-[var(--blue-dark)]">📌 Resumo do Gestor</p>
            <p className="mt-1.5 text-base font-bold leading-relaxed text-[var(--ink)]">{client.notes}</p>
          </div>
        )}

        {/* KPIs Executivos */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-[24px] bg-white p-5 shadow-sm">
            <p className="text-xs font-black text-[var(--muted)]">INVESTIDO REAL</p>
            <p className="mt-2 text-2xl font-black text-[var(--ink)]">{fmtMoney(a.gastoReal)}</p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">Projetado: {fmtMoney(projTotalInv)}</p>
          </div>
          <div className="rounded-[24px] bg-white p-5 shadow-sm">
            <p className="text-xs font-black text-[var(--muted)]">FATURAMENTO</p>
            <p className="mt-2 text-2xl font-black text-[var(--blue-dark)]">{fmtMoney(a.valorVendido)}</p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">{fmtNum(a.vendasReal)} venda(s) fechada(s)</p>
          </div>
          <div className={`rounded-[24px] p-5 shadow-sm ${realLucro >= 0 ? "bg-[var(--surface-green)]" : "bg-[var(--surface-rose)]"}`}>
            <p className="text-xs font-black text-[var(--muted)]">LUCRO ESTIMADO</p>
            <p className={`mt-2 text-2xl font-black ${realLucro >= 0 ? "text-[var(--green-dark)]" : "text-[#a81f33]"}`}>
              {fmtMoney(realLucro)}
            </p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">Após pagar anúncios</p>
          </div>
          <div className="rounded-[24px] bg-[var(--surface-yellow)] p-5 shadow-sm">
            <p className="text-xs font-black text-[#9a6100]">RETORNO P/ R$ 1</p>
            <p className="mt-2 text-2xl font-black text-[#9a6100]">{fmtMoney(realVoltaPor1)}</p>
            <p className="mt-1 text-xs font-bold text-[var(--muted)]">
              Custo/conversa: {realCustoConversa > 0 ? fmtMoney(realCustoConversa) : "—"}
            </p>
          </div>
        </section>

        {/* Projeções x Realizado */}
        <section className="rounded-[28px] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-blue)] text-[var(--blue)]">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[var(--ink)]">Projeções do Projeto × Realizado</h2>
              <p className="text-sm font-bold text-[var(--muted)]">
                Acompanhe o quanto falta para bater a meta definida na Planilha.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <ProgressRow
              label="Conversas no WhatsApp"
              actual={a.conversasReal}
              target={projConversas}
              color="bg-[var(--blue)]"
            />
            <ProgressRow
              label="Vendas (Meta do Projeto)"
              actual={a.vendasReal}
              target={p.metaVendas || projVendas}
              color="bg-[var(--green)]"
            />
            <ProgressRow
              label="Faturamento"
              actual={a.valorVendido}
              target={projFatura}
              format={fmtMoney}
              color="bg-[#0d7a8c]"
            />
            <ProgressRow
              label="Lucro Projetado"
              actual={Math.max(0, realLucro)}
              target={Math.max(1, projLucro)}
              format={fmtMoney}
              color="bg-[var(--amber)]"
            />
          </div>
        </section>

        {/* Andamento por Fase */}
        <section className="rounded-[28px] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-green)] text-[var(--green-dark)]">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[var(--ink)]">Andamento do Funil (4 Fases)</h2>
              <p className="text-sm font-bold text-[var(--muted)]">
                Distribuição de verba: 60% Atrair · 25% Aquecer · 15% Converter · WhatsApp
              </p>
            </div>
          </div>

          <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--line)]">
            <img src={guiaMapaGeral} alt="Mapa do Funil Matrix 3X" className="aspect-[16/7] w-full object-cover" />
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl bg-[var(--surface-green)] p-4">
              <p className="text-xs font-black text-[var(--green-dark)]">FASE 1 · 60%</p>
              <p className="mt-1 text-lg font-black">{a.fase1Status}</p>
              <p className="mt-2 text-sm font-bold text-[var(--ink)]">Visualizações: {fmtNum(a.visualizacoes)}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-blue)] p-4">
              <p className="text-xs font-black text-[var(--blue-dark)]">FASE 2 · 25%</p>
              <p className="mt-1 text-lg font-black">{a.fase2Status}</p>
              <p className="mt-2 text-sm font-bold text-[var(--ink)]">Assistiram 75%: {fmtNum(a.assistiram75)}</p>
            </div>
            <div className="rounded-2xl bg-[var(--surface-yellow)] p-4">
              <p className="text-xs font-black text-[#9a6100]">FASE 3 · 15%</p>
              <p className="mt-1 text-lg font-black">{a.fase3Status}</p>
              <p className="mt-2 text-sm font-bold text-[var(--ink)]">
                Cliques: {fmtNum(a.cliques)} · Perfil: {fmtNum(a.visitasPerfil)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#eaf7f0] p-4">
              <p className="text-xs font-black text-[#0d6f39]">FASE 4 · WHATSAPP</p>
              <p className="mt-1 text-lg font-black">{a.fase4Status}</p>
              <p className="mt-2 text-sm font-bold text-[var(--ink)]">
                Resp.: {fmtNum(a.responderam)} · Prop.: {fmtNum(a.propostas)}
              </p>
            </div>
          </div>
        </section>

        {/* Materiais & Roteiros do Projeto */}
        {generatedScripts.length > 0 && (
          <section className="rounded-[28px] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f1eaff] text-[#5e35c9]">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-black text-[var(--ink)]">Roteiros & Textos do Seu Projeto</h2>
                <p className="text-sm font-bold text-[var(--muted)]">{nicheMaterials?.nome || client.nicheName}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {generatedScripts.map(([key, value]) => (
                <div key={key} className="rounded-2xl bg-[var(--bg)] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-[var(--blue-dark)]">{key}</span>
                    <button
                      type="button"
                      onClick={() => copyText(key, value)}
                      className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-xs font-black text-[var(--ink)] shadow-sm"
                    >
                      {copiedKey === key ? <Check className="h-3.5 w-3.5 text-[var(--green)]" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedKey === key ? "Copiado" : "Copiar"}
                    </button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm font-bold leading-relaxed text-[var(--ink)]">{value}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
