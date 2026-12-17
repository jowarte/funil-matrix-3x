import React, { useEffect, useState } from "react";
import { ExternalLink, Plus, Save, Trash2, Users } from "lucide-react";

interface ClientItem {
  id: string;
  name: string;
  login: string;
  nicheName: string;
  nicheRecordId?: string;
  status: "Ativo" | "Pausado" | "Em implantação";
  notes: string;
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
}

interface NicheOpt {
  id: string;
  nome: string;
}

const defaultProj = {
  preco: 3000,
  sobra: 1500,
  investimentoDia: 30,
  dias: 14,
  custoConversa: 20,
  fechaDe10: 2,
  metaVendas: 10,
};

const defaultActuals = {
  gastoReal: 0,
  visualizacoes: 0,
  assistiram75: 0,
  visitasPerfil: 0,
  cliques: 0,
  conversasReal: 0,
  responderam: 0,
  propostas: 0,
  vendasReal: 0,
  valorVendido: 0,
  fase1Status: "Rodando",
  fase2Status: "Rodando",
  fase3Status: "Rodando",
  fase4Status: "Ativo",
};

export default function AdminClientsTab({ token }: { token: string }) {
  const [clients, setClients] = useState<ClientItem[]>([]);
  const [niches, setNiches] = useState<NicheOpt[]>([]);
  const [latestPlanilha, setLatestPlanilha] = useState<Record<string, string> | null>(null);

  const [editId, setEditId] = useState("");
  const [name, setName] = useState("");
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [nicheName, setNicheName] = useState("");
  const [nicheRecordId, setNicheRecordId] = useState("");
  const [status, setStatus] = useState<"Ativo" | "Pausado" | "Em implantação">("Ativo");
  const [notes, setNotes] = useState("");
  const [projection, setProjection] = useState(defaultProj);
  const [actuals, setActuals] = useState(defaultActuals);

  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  async function loadAll() {
    const res = await fetch("/api/admin/clients", { headers });
    const data = await res.json().catch(() => null);
    if (data?.ok) {
      setClients(data.clients || []);
      setNiches(data.niches || []);
      if (data.planilhas?.[0]?.values) {
        setLatestPlanilha(data.planilhas[0].values);
      }
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function resetForm() {
    setEditId("");
    setName("");
    setLogin("");
    setPassword("");
    setNicheName("");
    setNicheRecordId("");
    setStatus("Ativo");
    setNotes("");
    setProjection(defaultProj);
    setActuals(defaultActuals);
  }

  function selectClient(c: ClientItem) {
    setEditId(c.id);
    setName(c.name);
    setLogin(c.login);
    setPassword("");
    setNicheName(c.nicheName || "");
    setNicheRecordId(c.nicheRecordId || "");
    setStatus(c.status);
    setNotes(c.notes || "");
    setProjection({ ...defaultProj, ...c.projection });
    setActuals({ ...defaultActuals, ...c.actuals });
    setMsg(`Editando cliente "${c.name}".`);
  }

  function parseBrNum(v: unknown, fallback = 0): number {
    if (typeof v === "number") return v;
    if (!v) return fallback;
    let s = String(v).trim().replace(/[^\d.,-]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    const n = parseFloat(s);
    return Number.isFinite(n) ? n : fallback;
  }

  function importFromPlanilha() {
    if (!latestPlanilha) {
      setMsg("⚠️ Nenhuma planilha salva encontrada ainda. Salve uma na aba Planilha do App primeiro.");
      return;
    }
    setProjection({
      preco: parseBrNum(latestPlanilha.preco, 3000),
      sobra: parseBrNum(latestPlanilha.sobra, 1500),
      investimentoDia: parseBrNum(latestPlanilha.investimentoDia, 30),
      dias: parseBrNum(latestPlanilha.dias, 14),
      custoConversa: parseBrNum(latestPlanilha.custoConversa, 20),
      fechaDe10: parseBrNum(latestPlanilha.fechaDe10, 2),
      metaVendas: parseBrNum(latestPlanilha.metaVendas, 10),
    });
    setActuals((prev) => ({
      ...prev,
      gastoReal: parseBrNum(latestPlanilha.gastoReal, prev.gastoReal),
      visualizacoes: parseBrNum(latestPlanilha.visualizacoes, prev.visualizacoes),
      assistiram75: parseBrNum(latestPlanilha.assistiram75, prev.assistiram75),
      visitasPerfil: parseBrNum(latestPlanilha.visitasPerfil, prev.visitasPerfil),
      cliques: parseBrNum(latestPlanilha.cliques, prev.cliques),
      conversasReal: parseBrNum(latestPlanilha.conversasReal, prev.conversasReal),
      responderam: parseBrNum(latestPlanilha.responderam, prev.responderam),
      propostas: parseBrNum(latestPlanilha.propostas, prev.propostas),
      vendasReal: parseBrNum(latestPlanilha.vendasReal, prev.vendasReal),
      valorVendido: parseBrNum(latestPlanilha.valorVendido, prev.valorVendido),
    }));
    setMsg("✅ Números importados da última Planilha salva!");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers,
        body: JSON.stringify({
          id: editId || undefined,
          name,
          login,
          password,
          nicheName,
          nicheRecordId,
          status,
          notes,
          projection,
          actuals,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setMsg(`❌ ${data?.error || "Erro ao salvar cliente."}`);
        return;
      }
      await loadAll();
      setEditId(data.client.id);
      setPassword("");
      setMsg(`✅ Cliente "${data.client.name}" salvo! Ele já pode acessar /cliente.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: string, clientName: string) {
    if (!confirm(`Remover a conta de "${clientName}"?`)) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/clients/${id}`, { method: "DELETE", headers });
      if (editId === id) resetForm();
      await loadAll();
      setMsg("🗑️ Cliente removido.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-2xl border-2 border-[var(--line)] bg-white px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[var(--blue)]";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[26px] border border-[var(--line)] bg-white p-5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--surface-blue)] text-[var(--blue)]">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[var(--ink)]">Contas dos Clientes (/cliente)</h2>
            <p className="text-xs font-bold text-[var(--muted)]">
              Cadastre cada cliente, vincule as projeções e atualize os números da campanha.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/cliente"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--surface-green)] px-4 py-2.5 text-xs font-black text-[var(--green-dark)]"
          >
            <ExternalLink className="h-4 w-4" /> Abrir Portal /cliente
          </a>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--blue)] px-4 py-2.5 text-xs font-black text-white"
          >
            <Plus className="h-4 w-4" /> Novo Cliente
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded-2xl border border-[var(--line)] bg-white px-5 py-3 text-sm font-extrabold text-[var(--ink)] shadow-sm">
          {msg}
        </div>
      )}

      {/* Lista de clientes */}
      {clients.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <div
              key={c.id}
              className={`rounded-[22px] border-2 bg-white p-4 shadow-sm transition ${
                editId === c.id ? "border-[var(--blue)]" : "border-[var(--line)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-black text-[var(--ink)]">{c.name}</p>
                  <p className="text-xs font-bold text-[var(--muted)]">Login: {c.login}</p>
                </div>
                <span className="rounded-full bg-[var(--surface-green)] px-2.5 py-1 text-[11px] font-black text-[var(--green-dark)]">
                  {c.status}
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-[var(--blue-dark)]">
                Nicho: {c.nicheName || "Não informado"}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => selectClient(c)}
                  className="flex-1 rounded-xl bg-[var(--surface-blue)] py-2 text-xs font-black text-[var(--blue-dark)]"
                >
                  Editar / Atualizar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(c.id, c.name)}
                  className="rounded-xl bg-[var(--surface-rose)] px-3 py-2 text-xs font-black text-[#a81f33]"
                  aria-label="Excluir cliente"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Formulário do cliente */}
      <form onSubmit={handleSave} className="rounded-[28px] border border-[var(--line)] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-black text-[var(--ink)]">
            {editId ? `Editando: ${name}` : "Cadastrar Novo Cliente"}
          </h3>
          <button
            type="button"
            onClick={importFromPlanilha}
            className="rounded-2xl bg-[var(--surface-yellow)] px-4 py-2 text-xs font-black text-[#9a6100]"
          >
            🧮 Importar números da última Planilha
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">Nome / Empresa *</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Clínica Sorriso" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">Login do Cliente (e-mail ou usuário) *</label>
            <input className={inputCls} value={login} onChange={(e) => setLogin(e.target.value)} placeholder="Ex: clinica@email.com" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">
              {editId ? "Nova Senha / PIN (opcional)" : "Senha / PIN *"}
            </label>
            <input
              type="password"
              className={inputCls}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={editId ? "Deixe vazio para manter" : "Mín. 4 caracteres"}
              required={!editId}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">Nicho do Projeto</label>
            <input className={inputCls} value={nicheName} onChange={(e) => setNicheName(e.target.value)} placeholder="Ex: Energia Solar" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">Vincular Roteiros Salvos (opcional)</label>
            <select className={inputCls} value={nicheRecordId} onChange={(e) => setNicheRecordId(e.target.value)}>
              <option value="">Nenhum vínculo</option>
              {niches.map((n) => (
                <option key={n.id} value={n.id}>{n.nome}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">Status da Conta</label>
            <select className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as any)}>
              <option value="Ativo">Ativo</option>
              <option value="Em implantação">Em implantação</option>
              <option value="Pausado">Pausado</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">Resumo / Observação para o Cliente</label>
          <textarea
            rows={2}
            className={inputCls}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: Campanhas da Fase 1 e 2 rodando bem. Meta desta semana: 15 conversas qualificadas."
          />
        </div>

        <h4 className="mt-6 text-base font-black text-[var(--blue-dark)]">Projeções do Projeto (Planilha)</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[
            ["preco", "Preço do serviço (R$)"],
            ["sobra", "Sobra por venda (R$)"],
            ["investimentoDia", "Investimento/dia (R$)"],
            ["dias", "Dias de campanha"],
            ["custoConversa", "Custo p/ conversa est. (R$)"],
            ["fechaDe10", "Fecha de cada 10"],
            ["metaVendas", "Meta de vendas"],
          ].map(([k, label]) => (
            <div key={k}>
              <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">{label}</label>
              <input
                type="number"
                step="any"
                className={inputCls}
                value={(projection as any)[k]}
                onChange={(e) => setProjection((p) => ({ ...p, [k]: Number(e.target.value) }))}
              />
            </div>
          ))}
        </div>

        <h4 className="mt-6 text-base font-black text-[var(--green-dark)]">Resultados Reais da Campanha</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            ["gastoReal", "Gasto real (R$)"],
            ["visualizacoes", "Visualizações"],
            ["assistiram75", "Assistiram 75%"],
            ["visitasPerfil", "Visitas ao perfil"],
            ["cliques", "Cliques"],
            ["conversasReal", "Conversas WhatsApp"],
            ["responderam", "Responderam"],
            ["propostas", "Propostas enviadas"],
            ["vendasReal", "Vendas fechadas"],
            ["valorVendido", "Valor vendido (R$)"],
          ].map(([k, label]) => (
            <div key={k}>
              <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">{label}</label>
              <input
                type="number"
                step="any"
                className={inputCls}
                value={(actuals as any)[k]}
                onChange={(e) => setActuals((a) => ({ ...a, [k]: Number(e.target.value) }))}
              />
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[
            ["fase1Status", "Status Fase 1 (60%)"],
            ["fase2Status", "Status Fase 2 (25%)"],
            ["fase3Status", "Status Fase 3 (15%)"],
            ["fase4Status", "Status Fase 4 (WhatsApp)"],
          ].map(([k, label]) => (
            <div key={k}>
              <label className="mb-1 block text-xs font-extrabold text-[var(--muted)]">{label}</label>
              <input
                className={inputCls}
                value={(actuals as any)[k]}
                onChange={(e) => setActuals((a) => ({ ...a, [k]: e.target.value }))}
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--blue)] px-6 py-3.5 text-sm font-black text-white shadow-md hover:bg-[var(--blue-dark)] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {busy ? "Salvando..." : editId ? "Salvar Alterações do Cliente" : "Criar Conta do Cliente"}
        </button>
      </form>
    </div>
  );
}
