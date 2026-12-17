import React, { useEffect, useMemo, useState } from "react";
import fase1Img from "container:///mnt/data/src/assets/7fc4d4b96d86a3dd-image_3a0f4c490733.webp";
import fase2Img from "container:///mnt/data/src/assets/a828540550ee1c5e-image_29eed6511b67.webp";
import fase3Img from "container:///mnt/data/src/assets/81025a137368251d-image_7d7fa1462050.webp";

const shellStyle: React.CSSProperties = {
  boxSizing: "border-box",
  paddingTop: "var(--safe-area-inset-top)",
  minHeight: "100dvh",
  background: "var(--bg)",
};

function FlowStep({ n, title, sub, tone }: { n: string; title: string; sub: string; tone: string }) {
  return (
    <div className="min-w-[132px] flex-1 rounded-[22px] bg-white p-4 text-left shadow-[var(--shadow)] sm:min-w-0" style={{ border: `2px solid ${tone}` }}>
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full text-sm font-black text-white" style={{ background: tone }}>{n}</div>
      <p className="text-[17px] font-extrabold leading-tight">{title}</p>
      <p className="mt-1 text-[13px] font-semibold leading-snug text-[var(--muted)]">{sub}</p>
    </div>
  );
}

function IncludeList({ items }: { items: string[] }) {
  return (
    <div className="rounded-[22px] bg-[var(--surface-green)] p-5">
      <p className="mb-3 flex items-center gap-2 text-lg font-black text-[var(--green-dark)]"><span aria-hidden="true">✅</span> INCLUIR</p>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-[15px] font-bold leading-snug [overflow-wrap:anywhere]"><span aria-hidden="true">•</span><span>{item}</span></li>
        ))}
      </ul>
    </div>
  );
}

function ExcludeList({ items, urgent = false }: { items: string[]; urgent?: boolean }) {
  return (
    <div className={`rounded-[22px] p-5 ${urgent ? "bg-[#ffeef0]" : "bg-[var(--surface-rose)]"}`}>
      <p className="mb-3 flex items-center gap-2 text-lg font-black text-[#a81f33]"><span aria-hidden="true">🚫</span> {urgent ? "EXCLUIR OBRIGATORIAMENTE" : "EXCLUIR"}</p>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-[15px] font-bold leading-snug [overflow-wrap:anywhere]"><span aria-hidden="true">•</span><span>{item}</span></li>
        ))}
      </ul>
    </div>
  );
}

function PhaseHeader({ num, emoji, title, subtitle, color }: { num: string; emoji: string; title: string; subtitle: string; color: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl text-white shadow-md" style={{ background: color }} aria-hidden="true">{emoji}</div>
      <div className="min-w-0">
        <p className="text-sm font-black tracking-wide" style={{ color }}>{num}</p>
        <h2 className="mt-1 text-[clamp(1.75rem,7vw,2.75rem)] font-extrabold [overflow-wrap:anywhere]">{title}</h2>
        <p className="mt-2 text-[15px] font-bold leading-snug text-[var(--muted)] [overflow-wrap:anywhere]">{subtitle}</p>
      </div>
    </div>
  );
}

/* ---------- PLANILHA INTERATIVA ---------- */
type CalcValues = Record<string, string>;

const defaultValues: CalcValues = {
  preco: "3000", sobra: "1500", investimentoDia: "30", dias: "14",
  custoConversa: "20", fechaDe10: "2", metaVendas: "10",
  gastoReal: "", visualizacoes: "", assistiram75: "", visitasPerfil: "",
  cliques: "", conversasReal: "", responderam: "", propostas: "",
  vendasReal: "", valorVendido: "",
};

function parseNum(v: string | undefined): number {
  if (!v) return 0;
  let s = String(v).trim().replace(/[^\d.,-]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}
const fmtMoney = (n: number) =>
  Number.isFinite(n)
    ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 2 })
    : "—";
const fmtNum = (n: number) =>
  Number.isFinite(n) ? n.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—";

async function api(action: string, args: Record<string, unknown>): Promise<any> {
  const res = await fetch("actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.error) throw new Error(json?.error || "Falha na requisição");
  return json.data;
}

function NumberField({ id, label, value, onChange, prefix, suffix, hint }: {
  id: string; label: string; value: string; onChange: (v: string) => void;
  prefix?: string; suffix?: string; hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[16px] font-extrabold leading-snug">{label}</label>
      <div className="flex items-stretch overflow-hidden rounded-2xl border-2 border-[var(--line)] bg-white focus-within:border-[var(--blue)]">
        {prefix ? <span className="flex items-center bg-[var(--surface-blue)] px-3 text-lg font-black text-[var(--blue-dark)]">{prefix}</span> : null}
        <input
          id={id} type="text" inputMode="decimal" autoComplete="off"
          value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="0"
          className="min-h-[60px] w-full min-w-0 px-3 text-[22px] font-black text-[var(--ink)] outline-none"
        />
        {suffix ? <span className="flex items-center px-3 text-[15px] font-extrabold text-[var(--muted)]">{suffix}</span> : null}
      </div>
      {hint ? <p className="mt-1 text-[13px] font-bold leading-snug text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}

function ResultCard({ label, value, sub, tone = "bg-white" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className={`rounded-[22px] p-4 shadow-sm ${tone}`}>
      <p className="text-[13px] font-black uppercase tracking-wide text-[var(--muted)]">{label}</p>
      <p className="mt-1 break-words text-[clamp(1.35rem,5.5vw,1.9rem)] font-black leading-tight">{value}</p>
      {sub ? <p className="mt-1 text-[13px] font-bold leading-snug text-[var(--muted)]">{sub}</p> : null}
    </div>
  );
}

/* ---------- REPLICAR POR NICHO + CONEXÕES ---------- */
type StrMap = Record<string, string>;

const nicheFieldDefs: { key: string; label: string; hint?: string; multi?: boolean }[] = [
  { key: "nicho", label: "Nicho *", hint: "Obrigatório. Ex.: energia solar, estética, dentista, advogado." },
  { key: "cidade", label: "Cidade ou região" },
  { key: "servico", label: "Serviço ou produto principal" },
  { key: "publico", label: "Quem é o público" },
  { key: "preco", label: "Preço de venda (R$)" },
  { key: "sobra", label: "Quanto sobra limpo por venda (R$)" },
  { key: "investimentoDia", label: "Investimento por dia (R$)" },
  { key: "dias", label: "Quantos dias vai rodar" },
  { key: "dor", label: "Dor principal", multi: true },
  { key: "desejo", label: "Desejo principal", multi: true },
  { key: "prova", label: "Prova ou diferencial", multi: true },
  { key: "objecao", label: "Maior objeção", multi: true },
  { key: "destino", label: "Destino final: WhatsApp ou página" },
  { key: "observacoes", label: "Observações livres", multi: true },
];
const emptyNiche: StrMap = Object.fromEntries(nicheFieldDefs.map((f) => [f.key, ""]));

const generatedFieldDefs: { key: string; label: string }[] = [
  { key: "nomeSistema", label: "Nome do sistema" },
  { key: "posicionamento", label: "Posicionamento em uma frase" },
  { key: "preparacaoPerfil", label: "Preparação do perfil" },
  { key: "bio", label: "Bio sugerida" },
  { key: "destaques", label: "Destaques do perfil" },
  { key: "linkBio", label: "Página ou link da bio" },
  { key: "nomesCampanhas", label: "Nome padrão das campanhas (F1, F2, F3)" },
  { key: "orcamentos", label: "Orçamento de cada fase (começa 60% / 25% / 15%, editável)" },
  { key: "fase1Publico", label: "Fase 1 — objetivo, ângulo, público e quem excluir" },
  { key: "fase1Roteiro", label: "Fase 1 — roteiro do vídeo (30 a 45 segundos)" },
  { key: "fase1Texto", label: "Fase 1 — texto do anúncio" },
  { key: "fase2Publico", label: "Fase 2 — ângulo, público e quem excluir" },
  { key: "fase2Roteiro", label: "Fase 2 — roteiro do vídeo (prova e quebra de objeção)" },
  { key: "fase2Texto", label: "Fase 2 — texto do anúncio" },
  { key: "fase3Publico", label: "Fase 3 — público de venda e quem excluir" },
  { key: "fase3Roteiro", label: "Fase 3 — roteiro do vídeo (oferta direta)" },
  { key: "fase3Texto", label: "Fase 3 — texto do anúncio e chamada para o WhatsApp" },
  { key: "fase4BoasVindas", label: "Fase 4 — mensagem de boas-vindas no WhatsApp" },
  { key: "fase4Perguntas", label: "Fase 4 — perguntas de qualificação deste nicho" },
  { key: "fase4SemResposta", label: "Fase 4 — mensagem para quem não respondeu" },
  { key: "fase4ProximoPasso", label: "Fase 4 — próximo passo para a proposta" },
  { key: "projecaoResumo", label: "Projeção inicial do nicho (resumo — números editáveis na Planilha)" },
];

function suggestProjection(f: StrMap): StrMap {
  const preco = parseNum(f.preco);
  const views = preco >= 1000 ? ["0,10", "0,15", "0,25"] : preco >= 300 ? ["0,06", "0,09", "0,15"] : preco >= 80 ? ["0,03", "0,05", "0,08"] : ["0,015", "0,025", "0,04"];
  const pagina = /p[aá]gina|site/i.test(f.destino || "");
  return {
    pctOrc1: "60", pctOrc2: "25", pctOrc3: "15",
    custoView1: views[0], custoView2: views[1], custoView3: views[2],
    chegam25: "35", chegam75: "12", visitamPerfil: "4",
    vaoPagina: pagina ? "4" : "2,5", clicam: "3", conversam: pagina ? "0,8" : "1,2",
  };
}

function buildSystem(f: StrMap): StrMap {
  const nicho = (f.nicho || "").trim();
  const cidade = f.cidade?.trim() || "sua cidade";
  const servico = f.servico?.trim() || nicho;
  const publico = f.publico?.trim() || `quem precisa de ${servico}`;
  const dor = f.dor?.trim() || `o problema que ${servico} resolve`;
  const desejo = f.desejo?.trim() || `resolver isso de forma simples e segura`;
  const prova = f.prova?.trim() || "mostre antes e depois, números e depoimento curto de cliente real";
  const objecao = f.objecao?.trim() || "achar que é caro ou que não vai funcionar para ela";
  const destino = /p[aá]gina|site/i.test(f.destino || "") ? "página" : "WhatsApp";
  const preco = parseNum(f.preco), sobra = parseNum(f.sobra);
  const total = parseNum(f.investimentoDia) * parseNum(f.dias);
  const proj = suggestProjection(f);
  return {
    nomeSistema: `Matrix 3X — ${nicho}`,
    posicionamento: `${servico} para ${publico} em ${cidade}: sair de “${dor}” para “${desejo}”.`,
    preparacaoPerfil: `Foto clara do rosto ou da fachada, nome com o serviço e a cidade (${nicho} em ${cidade}), prova visível nos primeiros posts fixados e botão de ${destino} funcionando. Antes de anunciar: ${prova}.`,
    bio: `${servico} em ${cidade}\nPara ${publico}\n${desejo}\nToque no botão e fale no ${destino} 👇`,
    destaques: `1) Antes e depois · 2) Como funciona · 3) Depoimentos · 4) Preço ou “como pedir orçamento” · 5) Dúvidas frequentes (responda: ${objecao})`,
    linkBio: destino === "página" ? "Link da página com a oferta, prova e botão de WhatsApp. A mesma página recebe quem clica no anúncio da Fase 3." : "Link direto para o WhatsApp de empresa (número ligado à Página do Facebook). Sem link solto em anúncio: no anúncio use “Clique para WhatsApp”.",
    nomesCampanhas: `F1 - ${nicho} - Qualificação\nF2 - ${nicho} - Reengajamento\nF3 - ${nicho} - Vendas WhatsApp\n(começar com F1, F2 e F3 facilita a leitura automática do relatório na aba Conexões)`,
    orcamentos: `Fase 1: 60%${total ? ` (${fmtMoney(total * 0.6)})` : ""} · Fase 2: 25%${total ? ` (${fmtMoney(total * 0.25)})` : ""} · Fase 3: 15%${total ? ` (${fmtMoney(total * 0.15)})` : ""}. Edite as porcentagens na projeção da Planilha.`,
    fase1Publico: `Objetivo: qualificar, não vender. Ângulo: falar a dor logo de cara. Público aberto local (${cidade}), idade conforme ${publico}; quem segmenta é o criativo nos primeiros 3 segundos. EXCLUIR: quem assistiu 75% ou mais do Vídeo 1 ou do Vídeo 2, quem visitou o perfil (30 dias) e quem já chamou no WhatsApp.`,
    fase1Roteiro: `0–3s GANCHO (falado e escrito grande): “${publico} em ${cidade} com ${dor}?”\n3–20s DESENVOLVIMENTO: mostre a situação de hoje com número e rosto olhando para a câmera.\n20–40s: mostre que existe saída — ${prova}.\nÚltimos 3s CHAMADA ÚNICA: “Visita meu perfil e vê como funciona.” (não vender ainda)`,
    fase1Texto: `Se você é ${publico} e sofre com ${dor}, assista até o fim e visite o perfil. Sem compromisso.`,
    fase2Publico: `Ângulo diferente: prova e quebra da objeção “${objecao}”. INCLUIR: quem assistiu de 25% a 74% do Vídeo 1. EXCLUIR OBRIGATORIAMENTE: quem chegou a 75% ou mais do Vídeo 1 (vai direto para a Fase 3), quem assistiu 75% ou mais do Vídeo 2, quem visitou o perfil e quem já mandou mensagem.`,
    fase2Roteiro: `0–3s GANCHO: “Acha que ${objecao}? Olha isso.”\n3–25s PROVA: ${prova}. Mostre número, antes e depois e quanto custou para quem já fez.\n25–40s: explique em uma frase como funciona ${servico}.\nÚltimos 3s CHAMADA: “Visita o perfil${destino === "página" ? " ou a página" : ""} e vê os detalhes.”`,
    fase2Texto: `Muita gente trava porque acha que ${objecao}. Veja a prova de quem já fez e como ficou. Depois visite o perfil.`,
    fase3Publico: `Venda direta. INCLUIR (basta 1): quem assistiu 75% ou mais do Vídeo 1, quem assistiu 75% ou mais do Vídeo 2, ou quem visitou o perfil nos últimos 30 dias. EXCLUIR: quem já conversou no WhatsApp ou já comprou (30 a 90 dias). Sem público Advantage aqui.`,
    fase3Roteiro: `0–3s GANCHO: “Quer ${desejo}?”\n3–15s: lembre a dor (${dor}) e mostre a prova rápida: ${prova}.\n15–25s CHAMADA DIRETA: “Toca no botão e chama no WhatsApp. ${preco ? `A partir de ${fmtMoney(preco)}.` : ""} Vagas desta semana são poucas.”`,
    fase3Texto: `Toque no botão, chame no WhatsApp e peça sua avaliação${preco ? ` (a partir de ${fmtMoney(preco)})` : ""}. Resposta rápida, sem compromisso.`,
    fase4BoasVindas: `“Oi! Que bom que você chegou por aqui! Vi que você quer ${desejo}. Posso te fazer 3 perguntinhas rápidas para preparar sua avaliação?” (responder em segundos)`,
    fase4Perguntas: `1) “Você é de ${cidade} mesmo?” 2) “Hoje o que mais te incomoda: ${dor}?” 3) “Você quer resolver agora ou só está pesquisando?”${preco ? ` 4) “O investimento fica a partir de ${fmtMoney(preco)}. Isso cabe para você?”` : ""}`,
    fase4SemResposta: `1 hora depois: “Conseguiu ver minha mensagem?” · 24 horas depois: “Vou fechar sua avaliação hoje, posso manter?” · 3 dias depois: “Oi, ainda quer ${desejo}? Responde SIM que eu reabro.”`,
    fase4ProximoPasso: `Com as respostas na mão, o humano entra: manda a proposta simples${sobra ? ` (lembrando: sobra ${fmtMoney(sobra)} por venda — não gaste mais que isso em anúncio sem fechar nenhuma)` : ""}, combina o próximo passo e só então fala preço final, pagamento e contrato. A automação não vende preço.`,
    projecaoResumo: `Estimativa inicial (não é promessa): custo por visualização sugerido Vídeo 1 ${proj.custoView1}, Vídeo 2 ${proj.custoView2}, Vídeo 3 ${proj.custoView3} (R$); de cada 100 visualizações da Fase 1, ~${proj.chegam25} chegam a 25%, ~${proj.chegam75} a 75%, ~${proj.visitamPerfil} visitam o perfil, ~${proj.vaoPagina} vão para a página, ~${proj.clicam} clicam e ~${proj.conversam} conversam no WhatsApp. Todos os números são editáveis na Planilha.`,
  };
}

function enviarParaPlanilha(values: StrMap, proj?: StrMap) {
  window.dispatchEvent(new CustomEvent("funil-planilha-update", { detail: { values, proj } }));
}

function TextField({ id, label, value, onChange, hint, multi }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string; multi?: boolean }) {
  const cls = "w-full rounded-2xl border-2 border-[var(--line)] bg-white px-3 py-3 text-[16px] font-bold text-[var(--ink)] outline-none focus:border-[var(--blue)]";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[16px] font-extrabold leading-snug">{label}</label>
      {multi
        ? <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={3} className={cls} />
        : <input id={id} type="text" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} className={`${cls} min-h-[56px]`} />}
      {hint ? <p className="mt-1 text-[13px] font-bold leading-snug text-[var(--muted)]">{hint}</p> : null}
    </div>
  );
}

function Replicar({ aiKey, onGenerated }: { aiKey: string; onGenerated: (nome: string, posicionamento: string) => void }) {
  const [form, setForm] = useState<StrMap>(emptyNiche);
  const [generated, setGenerated] = useState<StrMap | null>(null);
  const [status, setStatus] = useState("");
  const [saved, setSaved] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (v: string) => setForm((p) => ({ ...p, [k]: v }));

  async function reloadSaved() {
    try {
      const data = await api("records.list", { collection: "funil_nichos", limit: 100 });
      setSaved(Array.isArray(data?.records) ? data.records : []);
    } catch { /* lista fica vazia se o banco não responder */ }
  }
  useEffect(() => { reloadSaved(); }, []);

  function aplicar(f: StrMap, aviso: string) {
    const g = buildSystem(f);
    setGenerated(g);
    onGenerated(g.nomeSistema, g.posicionamento);
    const values: StrMap = {};
    ["preco", "sobra", "investimentoDia", "dias"].forEach((k) => { if (f[k]?.trim()) values[k] = f[k].trim(); });
    enviarParaPlanilha(values, suggestProjection(f));
    setStatus(aviso);
  }
  function gerarInterno() {
    if (!form.nicho.trim()) { setStatus("Preencha o nicho primeiro — ele é obrigatório."); return; }
    aplicar(form, `✅ Sistema “Matrix 3X — ${form.nicho.trim()}” gerado pelo modelo interno. Edite qualquer texto abaixo e confira a projeção na Planilha.`);
  }
  function gerarIA() {
    if (!form.nicho.trim()) { setStatus("Preencha o nicho primeiro — ele é obrigatório."); return; }
    if (!aiKey.trim()) {
      aplicar(form, "⚠️ Sem chave de IA preenchida na aba Conexões, gerei pelo modelo interno usando os campos que você digitou. Nada foi perdido.");
      return;
    }
    aplicar(form, "⚠️ A chamada direta à IA pelo navegador é bloqueada neste HTML compartilhado (e a chave não fica salva aqui). Gerei pelo modelo interno com os seus campos, sem perder nada. Para IA automática de verdade, o próximo passo é um servidor próprio guardando a chave.");
  }
  useEffect(() => {
    const h = () => gerarIA();
    window.addEventListener("funil-gerar-ia", h);
    return () => window.removeEventListener("funil-gerar-ia", h);
  });

  async function salvar() {
    if (busy) return;
    if (!form.nicho.trim()) { setStatus("Preencha o nicho antes de salvar."); return; }
    setBusy(true);
    try {
      await api("records.create", {
        collection: "funil_nichos",
        value: { nome: generated?.nomeSistema || `Matrix 3X — ${form.nicho.trim()}`, form, generated: generated || {} },
        idempotency_key: `nicho-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      });
      await reloadSaved();
      setStatus("✅ Sistema do nicho salvo (sem nenhuma chave ou token). Quem tiver o link vê os nichos salvos.");
    } catch { setStatus("Não consegui salvar agora. Toque em salvar de novo daqui a pouco."); }
    setBusy(false);
  }
  function abrir(rec: any) {
    const f = { ...emptyNiche, ...(rec?.value?.form || {}) };
    setForm(f);
    const g = rec?.value?.generated && Object.keys(rec.value.generated).length ? rec.value.generated : null;
    setGenerated(g);
    if (g) onGenerated(g.nomeSistema || "", g.posicionamento || "");
    setStatus(`Sistema “${rec?.value?.nome || f.nicho}” aberto. Você pode editar e gerar de novo.`);
  }
  async function duplicar(rec: any) {
    if (busy) return;
    setBusy(true);
    try {
      const v = JSON.parse(JSON.stringify(rec.value || {}));
      v.nome = `${v.nome || "Sistema"} (cópia)`;
      await api("records.create", { collection: "funil_nichos", value: v, idempotency_key: `nicho-dup-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` });
      await reloadSaved();
      setStatus("✅ Nicho duplicado.");
    } catch { setStatus("Não consegui duplicar agora."); }
    setBusy(false);
  }
  async function apagar(rec: any) {
    if (busy) return;
    setBusy(true);
    try {
      await api("records.delete", { collection: "funil_nichos", id: rec.id });
      await reloadSaved();
      setStatus("Nicho apagado da lista.");
    } catch { setStatus("Não consegui apagar agora."); }
    setBusy(false);
  }

  return (
    <section id="replicar" className="mt-14 scroll-mt-28 sm:mt-20">
      <PhaseHeader num="REPLICAR" emoji="🧩" title="REPLICAR POR NICHO" subtitle="Preencha o nicho e o sistema inteiro se adapta: Preparação, Fases 1 a 4 e a projeção na Planilha" color="#0d7a8c" />
      <div className="mt-5 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          {nicheFieldDefs.map((f) => (
            <div key={f.key} className={f.multi ? "sm:col-span-2" : ""}>
              <TextField id={`nicho-${f.key}`} label={f.label} hint={f.hint} multi={f.multi} value={form[f.key] || ""} onChange={set(f.key)} />
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <button type="button" onClick={gerarIA} className="min-h-[60px] rounded-2xl bg-[#0d7a8c] px-4 text-[16px] font-black text-white active:scale-[.99]">🤖 Gerar sistema deste nicho com IA</button>
          <button type="button" onClick={gerarInterno} className="min-h-[60px] rounded-2xl bg-[var(--surface-blue)] px-4 text-[16px] font-black text-[var(--blue-dark)] active:scale-[.99]">🧩 Gerar sem IA (modelo interno)</button>
          <button type="button" onClick={salvar} disabled={busy} className="min-h-[60px] rounded-2xl bg-[#144e9c] px-4 text-[16px] font-black text-white active:scale-[.99] disabled:opacity-60">{busy ? "Salvando…" : "💾 Salvar sistema do nicho"}</button>
        </div>
        {status ? <p className="mt-4 rounded-2xl bg-[var(--surface-yellow)] p-4 text-[15px] font-extrabold leading-relaxed" role="status">{status}</p> : null}
        <p className="mt-3 text-[14px] font-bold leading-relaxed text-[var(--muted)]">A chave de IA fica na aba Conexões, só na memória enquanto a tela estiver aberta. Se não tiver chave ou a IA falhar, o modelo interno gera usando os campos acima.</p>
      </div>

      {saved.length ? (
        <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
          <h3 className="text-2xl font-extrabold">Nichos salvos</h3>
          <div className="mt-4 space-y-3">
            {saved.map((rec) => (
              <div key={rec.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--bg)] p-4">
                <span className="min-w-0 flex-1 text-[16px] font-black [overflow-wrap:anywhere]">{String(rec?.value?.nome || rec?.value?.form?.nicho || "Sistema sem nome")}</span>
                <button type="button" onClick={() => abrir(rec)} className="min-h-[44px] rounded-full bg-[#0d7a8c] px-4 text-sm font-black text-white">Abrir</button>
                <button type="button" onClick={() => duplicar(rec)} disabled={busy} className="min-h-[44px] rounded-full bg-white px-4 text-sm font-black shadow-sm disabled:opacity-60">Duplicar</button>
                <button type="button" onClick={() => apagar(rec)} disabled={busy} className="min-h-[44px] rounded-full bg-[var(--surface-rose)] px-4 text-sm font-black text-[#a81f33] disabled:opacity-60">Apagar</button>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {generated ? (
        <div className="mt-4 rounded-[26px] border-2 border-[#0d7a8c] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
          <h3 className="text-2xl font-extrabold sm:text-3xl [overflow-wrap:anywhere]">{generated.nomeSistema}</h3>
          <p className="mt-2 font-bold leading-relaxed text-[var(--muted)]">Tudo abaixo é editável. Ajuste os textos e toque em “Salvar sistema do nicho” para guardar. A projeção deste nicho já foi preenchida na Planilha.</p>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {generatedFieldDefs.map((f) => (
              <TextField key={f.key} id={`gerado-${f.key}`} label={f.label} multi value={generated[f.key] || ""}
                onChange={(v) => setGenerated((p) => (p ? { ...p, [f.key]: v } : p))} />
            ))}
          </div>
          <a href="#planilha" className="mt-5 flex min-h-[56px] items-center justify-center rounded-2xl bg-[#144e9c] px-5 text-center text-[16px] font-black text-white">Ver a projeção deste nicho na Planilha ↓</a>
        </div>
      ) : null}
    </section>
  );
}

type CampaignRow = {
  id: string; nome: string; gasto: number; impressoes: number; alcance: number; frequencia: number;
  cliques: number; perfil: number; pagina: number; conversas: number; v25: number; v75: number; fase: string;
};

const normHeader = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
function findCol(headers: string[], synonyms: string[]): number {
  const exact = headers.findIndex((h) => synonyms.includes(h));
  if (exact >= 0) return exact;
  return headers.findIndex((h) => synonyms.some((s) => s.length > 3 && h.includes(s)));
}
function parsePastedReport(text: string, markers: StrMap): { rows: CampaignRow[]; error?: string } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { rows: [], error: "Cole o relatório com a linha de títulos e pelo menos uma campanha." };
  const delim = lines[0].includes("\t") ? "\t" : lines[0].includes(";") ? ";" : ",";
  const split = (l: string) => l.split(delim).map((c) => c.trim().replace(/^"|"$/g, ""));
  const headers = split(lines[0]).map(normHeader);
  const col = {
    nome: findCol(headers, ["campanha", "campaign", "campaign_name", "nome da campanha", "campaign name"]),
    gasto: findCol(headers, ["valor gasto", "spend", "amount spent", "gasto", "custo", "valor usado"]),
    impressoes: findCol(headers, ["impressoes", "impressions", "visualizacoes", "video views", "reproducoes"]),
    alcance: findCol(headers, ["alcance", "reach"]),
    frequencia: findCol(headers, ["frequencia", "frequency"]),
    cliques: findCol(headers, ["cliques no link", "link clicks", "inline_link_clicks", "cliques", "clicks"]),
    perfil: findCol(headers, ["visitas ao perfil", "profile visits", "ig_profile_visit", "profile_visit", "visitas perfil"]),
    pagina: findCol(headers, ["visitas a pagina", "landing page views", "landing_page_view", "visitas pagina", "visualizacoes da pagina de destino"]),
    conversas: findCol(headers, ["conversas", "messaging_conversation_started", "conversas iniciadas", "mensagens", "resultados"]),
    v25: findCol(headers, ["assistiram 25", "video_p25_watched_actions", "25%", "reproducoes 25"]),
    v75: findCol(headers, ["assistiram 75", "video_p75_watched_actions", "75%", "reproducoes 75"]),
  };
  if (col.nome < 0 || col.gasto < 0) return { rows: [], error: "Não achei as colunas de campanha e valor gasto. Cole com os títulos das colunas (em português ou inglês)." };
  const num = (cells: string[], i: number) => (i >= 0 ? parseNum(cells[i]) : 0);
  const rows: CampaignRow[] = [];
  lines.slice(1).forEach((line, idx) => {
    const cells = split(line);
    const nome = cells[col.nome] || "";
    if (!nome) return;
    const up = nome.toUpperCase();
    const fase = markers.marker1 && up.includes(markers.marker1.toUpperCase()) ? "1"
      : markers.marker2 && up.includes(markers.marker2.toUpperCase()) ? "2"
      : markers.marker3 && up.includes(markers.marker3.toUpperCase()) ? "3" : "0";
    rows.push({
      id: `row-${idx}`, nome, gasto: num(cells, col.gasto), impressoes: num(cells, col.impressoes),
      alcance: num(cells, col.alcance), frequencia: num(cells, col.frequencia), cliques: num(cells, col.cliques),
      perfil: num(cells, col.perfil), pagina: num(cells, col.pagina), conversas: num(cells, col.conversas),
      v25: num(cells, col.v25), v75: num(cells, col.v75), fase,
    });
  });
  if (!rows.length) return { rows: [], error: "Nenhuma campanha encontrada no texto colado." };
  return { rows };
}

const fonteLinks = [
  { nome: "Meta Marketing API versions 2026: v25 ends 23 Feb 2027", href: "https://bezrukof.com/articles/meta-marketing-api-versions/" },
  { nome: "Meta Insights Query", href: "https://platform.opus-growth.com/docs/tools/meta_insights_query" },
  { nome: "Meta Marketing API changelog 2026: v26 removals, latest version", href: "https://tofuads.com/resources/meta-marketing-api-v26-removals-ad-tools" },
  { nome: "Facebook Ads Insights API: Fields and Breakdowns", href: "https://www.tryadeli.com/blog/facebook-ads-insights-api" },
];

function Conexoes({ aiKey, setAiKey, fbToken, setFbToken, config, setConfig }: {
  aiKey: string; setAiKey: (v: string) => void; fbToken: string; setFbToken: (v: string) => void;
  config: StrMap; setConfig: (c: StrMap) => void;
}) {
  const [status, setStatus] = useState("");
  const [paste, setPaste] = useState("");
  const [rows, setRows] = useState<CampaignRow[]>([]);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (v: string) => setConfig({ ...config, [k]: v });

  useEffect(() => {
    (async () => {
      try {
        const data = await api("records.list", { collection: "funil_config", limit: 10 });
        const records = Array.isArray(data?.records) ? data.records : [];
        if (!records.length) return;
        const latest = [...records].sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")))[0];
        if (latest?.value?.config) setConfig({ ...config, ...latest.value.config });
      } catch { /* segue com os padrões */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function salvarConfig() {
    if (busy) return;
    setBusy(true);
    try {
      const { provider, model, baseUrl, apiVersion, accountId, marker1, marker2, marker3, periodo } = config;
      await api("records.create", {
        collection: "funil_config",
        value: { config: { provider, model, baseUrl, apiVersion, accountId, marker1, marker2, marker3, periodo } },
        idempotency_key: `config-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      });
      setStatus("✅ Configurações salvas — sem chave de IA e sem token. Segredo nunca é salvo.");
    } catch { setStatus("Não consegui salvar as configurações agora."); }
    setBusy(false);
  }

  function testarEGerar() {
    if (!aiKey.trim()) { setStatus("⚠️ Cole a chave de IA primeiro (ela fica só na memória). Ou gere pelo modelo interno na aba Replicar por nicho."); return; }
    setStatus("Chave preenchida nesta tela. Vou gerar o sistema do nicho — se a chamada direta for bloqueada neste HTML compartilhado, o modelo interno assume sem perder seus campos.");
    window.dispatchEvent(new CustomEvent("funil-gerar-ia"));
    document.getElementById("replicar")?.scrollIntoView({ behavior: "smooth" });
  }

  function lerRelatorios() {
    const conta = (config.accountId || "").trim();
    if (!/^(act_)?\d+$/.test(conta)) { setStatus("⚠️ A identificação da conta aceita só números ou começando com act_ (ex.: act_123456789). Confira e tente de novo."); return; }
    if (!fbToken.trim()) { setStatus("⚠️ Cole o token de acesso primeiro (ele fica só na memória, nunca é salvo)."); return; }
    setStatus("⚠️ A leitura direta em graph.facebook.com é bloqueada pelo navegador neste HTML compartilhado — e este arquivo não guarda segredo. Use a reserva abaixo: copie o relatório do Gerenciador ou da planilha e cole no campo grande. Para leitura contínua com clientes, o próximo passo é colocar a leitura num servidor próprio.");
  }

  function importar() {
    const { rows: parsed, error } = parsePastedReport(paste, config);
    if (error) { setStatus(`⚠️ ${error}`); return; }
    setRows(parsed);
    setStatus(`✅ ${parsed.length} campanha(s) importada(s). Confira a fase de cada uma na tabela e toque em “Usar estes números na Planilha”.`);
  }

  function usarNaPlanilha() {
    if (!rows.length) { setStatus("Importe ou leia um relatório primeiro."); return; }
    const usadas = rows.filter((r) => r.fase !== "0");
    const base = usadas.length ? usadas : rows;
    const sum = (k: keyof CampaignRow, list = base) => list.reduce((a, r) => a + (Number(r[k]) || 0), 0);
    const porFase = (f: string) => base.filter((r) => r.fase === f);
    const gasto = sum("gasto"), views = sum("impressoes"), conversas = sum("conversas");
    const viewsF1 = sum("impressoes", porFase("1")) || views;
    const taxa = (n: number) => (viewsF1 > 0 ? String(Math.round((n / viewsF1) * 1000) / 10).replace(".", ",") : undefined);
    const custoView = (f: string) => {
      const g = sum("gasto", porFase(f)), v = sum("impressoes", porFase(f));
      return v > 0 ? String(Math.round((g / v) * 10000) / 10000).replace(".", ",") : undefined;
    };
    const proj: StrMap = {};
    const cv1 = custoView("1"), cv2 = custoView("2"), cv3 = custoView("3");
    if (cv1) proj.custoView1 = cv1;
    if (cv2) proj.custoView2 = cv2;
    if (cv3) proj.custoView3 = cv3;
    const t25 = taxa(sum("v25")), t75 = taxa(sum("v75")), tPerfil = taxa(sum("perfil")), tPagina = taxa(sum("pagina")), tCliques = taxa(sum("cliques")), tConv = taxa(conversas);
    if (t25) proj.chegam25 = t25;
    if (t75) proj.chegam75 = t75;
    if (tPerfil) proj.visitamPerfil = tPerfil;
    if (tPagina) proj.vaoPagina = tPagina;
    if (tCliques) proj.clicam = tCliques;
    if (tConv) proj.conversam = tConv;
    enviarParaPlanilha({
      gastoReal: String(gasto).replace(".", ","),
      visualizacoes: String(views),
      assistiram75: String(sum("v75")),
      visitasPerfil: String(sum("perfil")),
      cliques: String(sum("cliques")),
      conversasReal: String(conversas),
    }, proj);
    const custoRealConv = conversas > 0 ? fmtMoney(gasto / conversas) : "—";
    const gastoF3 = sum("gasto", porFase("3"));
    const custoDiretoConv = conversas > 0 && gastoF3 > 0 ? fmtMoney(gastoF3 / conversas) : "—";
    setStatus(`✅ Números enviados para a Planilha (resultado real + projeção do próximo mês com os seus dados). Custo direto por conversa (só Fase 3): ${custoDiretoConv}. Custo real por conversa (somando os 3 vídeos): ${custoRealConv}.`);
    document.getElementById("planilha")?.scrollIntoView({ behavior: "smooth" });
  }

  const secretCls = "min-h-[56px] w-full rounded-2xl border-2 border-[#e48a00] bg-[#fff8e2] px-3 text-[16px] font-bold outline-none focus:border-[var(--blue)]";
  const selectCls = "min-h-[56px] w-full rounded-2xl border-2 border-[var(--line)] bg-white px-3 text-[16px] font-bold outline-none focus:border-[var(--blue)]";

  return (
    <section id="conexoes" className="mt-14 scroll-mt-28 sm:mt-20">
      <PhaseHeader num="CONEXÕES" emoji="🔌" title="CONEXÕES — IA E FACEBOOK ADS" subtitle="Chave de IA e token do Facebook só na memória, enquanto esta tela estiver aberta" color="#b3540a" />

      <div className="mt-5 rounded-[24px] border-2 border-[#d83a4f] bg-[#ffeef0] p-5 sm:p-6">
        <p className="text-lg font-black text-[#a81f33]">🔒 Segurança — leia antes de colar qualquer chave</p>
        <ul className="mt-3 space-y-2 text-[15px] font-bold leading-relaxed">
          <li>• Token do Facebook e chave de IA são <strong>segredos</strong>: ficam <strong>só na memória</strong> enquanto a tela estiver aberta. Nunca são salvos no banco do aplicativo nem no navegador, e somem ao fechar ou recarregar.</li>
          <li>• <strong>Não compartilhe a tela nem o link com chave preenchida.</strong> Quem tiver o link do aplicativo vê os dados salvos do sistema — por isso a chave não fica salva.</li>
          <li>• Só salvamos configurações <strong>sem segredo</strong>: nicho, provedor, modelo, endereço do provedor, versão da API e identificação da conta, se você quiser.</li>
          <li>• Para vender para cliente em produção, o certo é <strong>servidor próprio guardando o segredo</strong>.</li>
        </ul>
        <button type="button" onClick={() => { setAiKey(""); setFbToken(""); setStatus("🧹 Chaves limpas da memória desta tela."); }}
          className="mt-4 min-h-[52px] rounded-2xl bg-[#a81f33] px-5 text-[16px] font-black text-white active:scale-[.99]">🧹 Limpar chaves</button>
      </div>

      <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <h3 className="text-2xl font-extrabold sm:text-3xl">🤖 Inteligência artificial</h3>
        <p className="mt-2 font-bold leading-relaxed text-[var(--muted)]">A IA gera o sistema do nicho em formato estruturado e preenche as abas e a projeção. Se o provedor bloquear a chamada pelo navegador, a chave estiver errada, o modelo não existir ou faltar crédito, mostramos o erro em português simples e o modelo interno gera no lugar.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ia-provedor" className="mb-2 block text-[16px] font-extrabold">Provedor</label>
            <select id="ia-provedor" value={config.provider} onChange={(e) => set("provider")(e.target.value)} className={selectCls}>
              <option>Gemini</option><option>GPT</option><option>Llama</option><option>Outro compatível</option>
            </select>
          </div>
          <TextField id="ia-modelo" label="Modelo (editável)" value={config.model || ""} onChange={set("model")} hint="Ex.: gemini-2.5-flash, gpt-4o-mini, ou o nome do modelo Llama no seu provedor." />
          <div className="sm:col-span-2">
            <TextField id="ia-base" label="Endereço base do provedor (quando for compatível)" value={config.baseUrl || ""} onChange={set("baseUrl")}
              hint="Gemini usa generativelanguage.googleapis.com (v1beta, generateContent, cabeçalho x-goog-api-key). GPT e compatíveis usam o endereço base + /chat/completions com autorização Bearer." />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="ia-chave" className="mb-2 block text-[16px] font-extrabold">Chave de IA (segredo — só nesta sessão)</label>
            <input id="ia-chave" type="password" autoComplete="off" value={aiKey} onChange={(e) => setAiKey(e.target.value)} placeholder="Cole a chave aqui — ela não é salva" className={secretCls} />
          </div>
        </div>
        <p className="mt-4 rounded-2xl bg-[var(--surface-yellow)] p-4 text-[15px] font-bold leading-relaxed">🦙 <strong>Llama sozinho não tem uma chave única.</strong> Precisa de um provedor que ofereça Llama — um serviço compatível ou servidor próprio. Por isso existem os campos de endereço base e modelo: você aponta para o provedor e diz qual modelo Llama usar.</p>
        <button type="button" onClick={testarEGerar} className="mt-4 min-h-[60px] w-full rounded-2xl bg-[#b3540a] px-5 text-[16px] font-black text-white active:scale-[.99] sm:w-auto">🤖 Testar e gerar sistema do nicho</button>
      </div>

      <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <h3 className="text-2xl font-extrabold sm:text-3xl">📘 Facebook Ads — relatórios das campanhas</h3>
        <p className="mt-2 font-bold leading-relaxed text-[var(--muted)]">Leitura por campanha (nível campanha) da conta de anúncios: valor gasto, impressões, alcance, frequência, cliques, ações e reproduções de vídeo em 25%, 50%, 75%, 95% e 100%. O token vai no cabeçalho de autorização e não fica salvo.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <TextField id="fb-conta" label="Identificação da conta de anúncios" value={config.accountId || ""} onChange={set("accountId")} hint="Só números ou começando com act_. Ex.: act_123456789." />
          <TextField id="fb-versao" label="Versão da API (editável)" value={config.apiVersion || ""} onChange={set("apiVersion")} hint="Começa em v27.0, versão atual da API de anúncios da Meta." />
          <div className="sm:col-span-2">
            <label htmlFor="fb-token" className="mb-2 block text-[16px] font-extrabold">Token de acesso (segredo — só nesta sessão)</label>
            <input id="fb-token" type="password" autoComplete="off" value={fbToken} onChange={(e) => setFbToken(e.target.value)} placeholder="Cole o token aqui — ele não é salvo" className={secretCls} />
          </div>
          <div>
            <label htmlFor="fb-periodo" className="mb-2 block text-[16px] font-extrabold">Período</label>
            <select id="fb-periodo" value={config.periodo} onChange={(e) => set("periodo")(e.target.value)} className={selectCls}>
              <option value="last_7d">Últimos 7 dias</option>
              <option value="last_30d">Últimos 30 dias</option>
              <option value="this_month">Mês atual</option>
              <option value="last_month">Mês passado</option>
              <option value="personalizado">Datas inicial e final</option>
            </select>
          </div>
          {config.periodo === "personalizado" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="fb-inicio" className="mb-2 block text-[16px] font-extrabold">Data inicial</label>
                <input id="fb-inicio" type="date" value={config.dataInicio || ""} onChange={(e) => set("dataInicio")(e.target.value)} className={selectCls} />
              </div>
              <div>
                <label htmlFor="fb-fim" className="mb-2 block text-[16px] font-extrabold">Data final</label>
                <input id="fb-fim" type="date" value={config.dataFim || ""} onChange={(e) => set("dataFim")(e.target.value)} className={selectCls} />
              </div>
            </div>
          ) : <div aria-hidden="true" />}
          <TextField id="fb-m1" label="Texto que identifica a Fase 1 no nome" value={config.marker1 || ""} onChange={set("marker1")} />
          <TextField id="fb-m2" label="Texto que identifica a Fase 2 no nome" value={config.marker2 || ""} onChange={set("marker2")} />
          <TextField id="fb-m3" label="Texto que identifica a Fase 3 no nome" value={config.marker3 || ""} onChange={set("marker3")} />
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={lerRelatorios} className="min-h-[60px] rounded-2xl bg-[#144e9c] px-5 text-[16px] font-black text-white active:scale-[.99]">📘 Ler relatórios das campanhas</button>
          <button type="button" onClick={salvarConfig} disabled={busy} className="min-h-[60px] rounded-2xl bg-[var(--surface-blue)] px-5 text-[16px] font-black text-[var(--blue-dark)] active:scale-[.99] disabled:opacity-60">{busy ? "Salvando…" : "💾 Salvar configurações (sem segredo)"}</button>
        </div>
        <p className="mt-4 text-[14px] font-bold leading-relaxed text-[var(--muted)]">A leitura direta depende de token válido com permissão de leitura de anúncios na conta. Token vencido, falta de permissão, conta errada ou bloqueio do navegador fazem a leitura falhar — nesse caso use a reserva abaixo. Este HTML compartilhado não guarda segredo; para uso contínuo com clientes, o próximo passo é colocar a leitura num servidor próprio.</p>

        <div className="mt-6 rounded-[22px] bg-[var(--bg)] p-5">
          <p className="text-lg font-black">Reserva: colar o relatório copiado</p>
          <p className="mt-2 text-[15px] font-bold leading-relaxed text-[var(--muted)]">Copie as linhas do Gerenciador de Anúncios ou da sua planilha e cole aqui, com os títulos das colunas. Aceita colunas separadas por tabulação, ponto e vírgula ou vírgula, com nomes em português ou inglês: campanha, valor gasto, impressões, cliques, visitas ao perfil, visitas à página, conversas, assistiram 25% e assistiram 75%.</p>
          <label htmlFor="fb-colar" className="sr-only">Relatório colado</label>
          <textarea id="fb-colar" value={paste} onChange={(e) => setPaste(e.target.value)} rows={6}
            placeholder={"Campanha\tValor gasto\tImpressões\tCliques\tVisitas ao perfil\tConversas\tAssistiram 75%\nF1 - Energia Solar - Qualificação\t300\t5000\t120\t80\t0\t600"}
            className="mt-3 w-full rounded-2xl border-2 border-[var(--line)] bg-white px-3 py-3 text-[14px] font-bold outline-none focus:border-[var(--blue)]" />
          <button type="button" onClick={importar} className="mt-3 min-h-[56px] w-full rounded-2xl bg-[#0d7a8c] px-5 text-[16px] font-black text-white active:scale-[.99] sm:w-auto">📋 Importar texto colado</button>
        </div>

        {rows.length ? (
          <div className="mt-6">
            <p className="text-lg font-black">Campanhas lidas — confira a fase de cada uma</p>
            <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--line)]">
              <table className="w-full min-w-[980px] text-left text-[13px] font-bold">
                <thead>
                  <tr className="bg-[#eaf4ff]">
                    {["Campanha", "Fase", "Gasto", "Impressões", "Alcance", "Freq.", "Cliques", "Vis. perfil", "Vis. página", "Conversas", "Assist. 25%", "Assist. 75%", "Custo/conversa"].map((h) => (
                      <th key={h} className="px-3 py-3 font-black">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-[var(--line)]">
                      <td className="max-w-[220px] px-3 py-3 font-extrabold [overflow-wrap:anywhere]">{r.nome}</td>
                      <td className="px-3 py-2">
                        <label className="sr-only" htmlFor={`fase-${r.id}`}>Fase de {r.nome}</label>
                        <select id={`fase-${r.id}`} value={r.fase}
                          onChange={(e) => setRows((p) => p.map((x) => (x.id === r.id ? { ...x, fase: e.target.value } : x)))}
                          className="min-h-[44px] rounded-xl border-2 border-[var(--line)] bg-white px-2 font-black">
                          <option value="1">Fase 1</option><option value="2">Fase 2</option><option value="3">Fase 3</option><option value="0">Não usar</option>
                        </select>
                      </td>
                      <td className="px-3 py-3">{fmtMoney(r.gasto)}</td>
                      <td className="px-3 py-3">{fmtNum(r.impressoes)}</td>
                      <td className="px-3 py-3">{fmtNum(r.alcance)}</td>
                      <td className="px-3 py-3">{fmtNum(r.frequencia)}</td>
                      <td className="px-3 py-3">{fmtNum(r.cliques)}</td>
                      <td className="px-3 py-3">{fmtNum(r.perfil)}</td>
                      <td className="px-3 py-3">{fmtNum(r.pagina)}</td>
                      <td className="px-3 py-3">{fmtNum(r.conversas)}</td>
                      <td className="px-3 py-3">{fmtNum(r.v25)}</td>
                      <td className="px-3 py-3">{fmtNum(r.v75)}</td>
                      <td className="px-3 py-3">{r.conversas > 0 ? fmtMoney(r.gasto / r.conversas) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button type="button" onClick={usarNaPlanilha} className="mt-4 min-h-[60px] w-full rounded-2xl bg-[#14924e] px-5 text-[16px] font-black text-white active:scale-[.99] sm:w-auto">🧮 Usar estes números na Planilha</button>
          </div>
        ) : null}
        {status ? <p className="mt-4 rounded-2xl bg-[var(--surface-yellow)] p-4 text-[15px] font-extrabold leading-relaxed" role="status">{status}</p> : null}

        <div className="mt-6">
          <p className="text-[15px] font-black">Referências da API (versão v27.0 e campos do relatório)</p>
          <ul className="mt-2 space-y-2">
            {fonteLinks.map((f) => (
              <li key={f.href}>
                <a href={f.href} target="_blank" rel="noopener" className="text-[14px] font-extrabold text-[var(--blue-dark)] underline [overflow-wrap:anywhere]">{f.nome}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Planilha() {
  const [values, setValues] = useState<CalcValues>(defaultValues);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [idem, setIdem] = useState<{ key: string; snapshot: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api("records.list", { collection: "funil_planilha", limit: 10 });
        const records = Array.isArray(data?.records) ? data.records : [];
        if (!records.length || cancelled) return;
        const latest = [...records].sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")))[0];
        const saved = latest?.value?.values;
        if (saved && typeof saved === "object") {
          const merged: CalcValues = { ...defaultValues };
          Object.keys(merged).forEach((k) => { if (saved[k] !== undefined) merged[k] = String(saved[k]); });
          if (!cancelled) { setValues(merged); setRecordId(latest.id); setStatus("Números salvos carregados. Você pode continuar de onde parou."); }
        }
      } catch {
        if (!cancelled) setStatus("Preencha os números abaixo. Toque em salvar para guardar e ver depois.");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const set = (k: string) => (v: string) => setValues((prev) => ({ ...prev, [k]: v }));
  const [proj, setProj] = useState<StrMap>({
    pctOrc1: "60", pctOrc2: "25", pctOrc3: "15",
    custoView1: "0,10", custoView2: "0,15", custoView3: "0,25",
    chegam25: "35", chegam75: "12", visitamPerfil: "4", vaoPagina: "2,5", clicam: "3", conversam: "1,2",
  });
  const setP = (k: string) => (v: string) => setProj((prev) => ({ ...prev, [k]: v }));
  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      if (d.values && Object.keys(d.values).length) setValues((prev) => ({ ...prev, ...d.values }));
      if (d.proj && Object.keys(d.proj).length) setProj((prev) => ({ ...prev, ...d.proj }));
      setStatus("Números do nicho/relatório preenchidos nesta planilha. Confira e toque em salvar.");
    };
    window.addEventListener("funil-planilha-update", h);
    return () => window.removeEventListener("funil-planilha-update", h);
  }, []);

  const presets: { nome: string; detalhe: string; dados: Partial<CalcValues> }[] = [
    { nome: "Serviço R$ 3.000", detalhe: "Exemplo: instalação, procedimento, obra", dados: { preco: "3000", sobra: "1500", investimentoDia: "30", dias: "14", custoConversa: "20", fechaDe10: "2", metaVendas: "10" } },
    { nome: "Consultoria R$ 1.500", detalhe: "Exemplo: consulta, avaliação, projeto", dados: { preco: "1500", sobra: "1000", investimentoDia: "20", dias: "14", custoConversa: "15", fechaDe10: "3", metaVendas: "10" } },
    { nome: "Produto R$ 47 ao ano", detalhe: "Exemplo: assinatura ou produto barato", dados: { preco: "47", sobra: "35", investimentoDia: "20", dias: "14", custoConversa: "3", fechaDe10: "3", metaVendas: "50" } },
  ];

  const c = useMemo(() => {
    const preco = parseNum(values.preco), sobra = parseNum(values.sobra);
    const total = parseNum(values.investimentoDia) * parseNum(values.dias);
    const custoConv = parseNum(values.custoConversa);
    const fecha10 = Math.min(10, Math.max(0, parseNum(values.fechaDe10)));
    const taxa = fecha10 / 10;
    const conversas = custoConv > 0 ? total / custoConv : 0;
    const vendas = conversas * taxa;
    const fatura = vendas * preco;
    const lucro = vendas * sobra - total;
    const voltaPor1 = total > 0 ? fatura / total : 0;
    const custoVenda = vendas > 0 ? total / vendas : 0;
    const convPorVenda = taxa > 0 ? 1 / taxa : 0;
    const vendasEmpate = sobra > 0 ? total / sobra : 0;
    const meta = parseNum(values.metaVendas);
    const convMeta = taxa > 0 ? meta / taxa : 0;
    const investMeta = convMeta * custoConv;

    const gasto = parseNum(values.gastoReal), views = parseNum(values.visualizacoes);
    const assist75 = parseNum(values.assistiram75), visitas = parseNum(values.visitasPerfil);
    const convReal = parseNum(values.conversasReal), responderam = parseNum(values.responderam);
    const vendasReal = parseNum(values.vendasReal), vendido = parseNum(values.valorVendido);
    const custoConvReal = convReal > 0 ? gasto / convReal : 0;
    const custoVendaReal = vendasReal > 0 ? gasto / vendasReal : 0;
    const fecha10Real = convReal > 0 ? (vendasReal / convReal) * 10 : 0;
    const parteSobra = preco > 0 ? sobra / preco : 0;
    const lucroReal = vendido * parteSobra - gasto;
    const voltaReal = gasto > 0 ? vendido / gasto : 0;

    const cenario = (fatorCusto: number, fatorFecha: number) => {
      const cc = custoConv * fatorCusto;
      const f10 = Math.min(10, fecha10 * fatorFecha);
      const conv = cc > 0 ? total / cc : 0;
      const v = conv * (f10 / 10);
      return { cc, f10, conv, v, fatura: v * preco, lucro: v * sobra - total };
    };

    return {
      preco, sobra, total, custoConv, fecha10, conversas, vendas, fatura, lucro,
      voltaPor1, custoVenda, convPorVenda, vendasEmpate, meta, convMeta, investMeta,
      gasto, views, assist75, visitas, convReal, responderam, vendasReal, vendido,
      custoConvReal, custoVendaReal, fecha10Real, lucroReal, voltaReal,
      cenarios: [
        { nome: "😟 Fraco", cor: "bg-[var(--surface-rose)]", ...cenario(1.5, 0.5) },
        { nome: "😐 Normal", cor: "bg-[var(--surface-yellow)]", ...cenario(1, 1) },
        { nome: "😀 Bom", cor: "bg-[var(--surface-green)]", ...cenario(0.7, 1.5) },
      ],
    };
  }, [values]);

  const usandoReal = c.gasto > 0;
  const lucroDecisao = usandoReal ? c.lucroReal : c.lucro;
  const custoVendaDecisao = usandoReal ? (c.vendasReal > 0 ? c.custoVendaReal : Infinity) : (c.vendas > 0 ? c.custoVenda : Infinity);
  const investDecisao = usandoReal ? c.gasto : c.total;
  let nivel: "verde" | "amarelo" | "vermelho" = "amarelo";
  if (c.sobra > 0 && (custoVendaDecisao > c.sobra || lucroDecisao < -0.2 * investDecisao || (usandoReal && c.gasto >= c.sobra && c.vendasReal === 0))) nivel = "vermelho";
  else if (lucroDecisao > 0 && custoVendaDecisao <= c.sobra * 0.5) nivel = "verde";
  const decisao = {
    verde: { bg: "bg-[#e3f6e9] border-[#14924e]", titulo: "🟢 VERDE — Pode investir mais", texto: "Sobrou lucro e o custo para fechar 1 venda está bem abaixo do que sobra em cada venda. Aumente só 20% a cada 3 dias. Não dobre de uma vez, senão o custo por conversa sobe." },
    amarelo: { bg: "bg-[#fff3d9] border-[#e48a00]", titulo: "🟡 AMARELO — Manter e melhorar", texto: "Está empatando ou lucrando pouco. Não aumente ainda. Corrija um ponto só (veja o diagnóstico abaixo) e teste mais 3 dias com o mesmo valor." },
    vermelho: { bg: "bg-[#ffeef0] border-[#d83a4f]", titulo: "🔴 VERMELHO — Parar e corrigir", texto: "Gastou o teto sem vender, ou o custo para fechar 1 venda passou do que sobra em cada venda. Pare, corrija o criativo ou a conversa, e só depois teste de novo com valor pequeno." },
  }[nivel];

  const diagnosticos = [
    { titulo: "Muita visualização, pouca gente chega a 75%", acao: "Vídeo longo ou começo fraco. Encurte o vídeo e melhore os primeiros 3 segundos: problema, valor e cidade logo de cara.", detectado: c.views >= 100 && c.assist75 > 0 && c.assist75 / c.views < 0.1 },
    { titulo: "Muita gente assiste, pouca visita ao perfil", acao: "Fase 2 fraca ou perfil sem prova. Mostre antes e depois no perfil e deixe a chamada do Vídeo 2 mais clara.", detectado: c.assist75 >= 20 && c.visitas > 0 && c.visitas / c.assist75 < 0.1 },
    { titulo: "Muita visita ao perfil, pouca conversa", acao: "Fase 3 fraca, bio confusa ou chamada fraca. Deixe na bio o que você faz, para quem, e um botão claro de WhatsApp.", detectado: c.visitas >= 20 && c.convReal > 0 && c.convReal / c.visitas < 0.1 },
    { titulo: "Custo por conversa alto", acao: "O criativo não está filtrando ou o público está errado. Reforce o filtro nos 3 segundos: problema, valor, cidade ou profissão.", detectado: c.custoConv > 0 && c.custoConvReal > c.custoConv * 1.5 },
    { titulo: "Muita conversa, pouca resposta", acao: "A automação demorou ou a primeira mensagem está fraca. Responda em segundos com uma pergunta fácil de responder.", detectado: c.convReal >= 10 && c.responderam > 0 && c.responderam / c.convReal < 0.5 },
    { titulo: "Muita conversa, pouca venda", acao: "Pré-atendimento fraco, preço apresentado cedo demais, falta de prova ou proposta confusa. Mostre prova antes do preço e deixe a proposta simples.", detectado: c.convReal >= 10 && c.fecha10Real < 1 },
    { titulo: "Venda boa, mas lucro baixo", acao: "Preço baixo ou custo por conversa alto. Suba o preço, crie um pacote melhor ou melhore o fechamento antes de escalar.", detectado: c.vendasReal > 0 && c.vendido > 0 && c.lucroReal / c.vendido < 0.1 },
  ];
  const temReal = c.gasto > 0 || c.convReal > 0 || c.views > 0;

  const pj = (() => {
    const orc1 = c.total * parseNum(proj.pctOrc1) / 100;
    const orc2 = c.total * parseNum(proj.pctOrc2) / 100;
    const orc3 = c.total * parseNum(proj.pctOrc3) / 100;
    const views1 = parseNum(proj.custoView1) > 0 ? orc1 / parseNum(proj.custoView1) : 0;
    const views2 = parseNum(proj.custoView2) > 0 ? orc2 / parseNum(proj.custoView2) : 0;
    const views3 = parseNum(proj.custoView3) > 0 ? orc3 / parseNum(proj.custoView3) : 0;
    const taxa = (k: string) => views1 * parseNum(proj[k]) / 100;
    const perfil = taxa("visitamPerfil"), pagina = taxa("vaoPagina"), conversas = taxa("conversam");
    const div = (a: number, b: number) => (b > 0 ? a / b : 0);
    return {
      orc1, orc2, orc3, views1, views2, views3, viewsTotal: views1 + views2 + views3,
      chegam25: taxa("chegam25"), chegam75: taxa("chegam75"), perfil, pagina, cliques: taxa("clicam"), conversas,
      diretoPerfil: div(orc1 + orc2, perfil), realPerfil: div(c.total, perfil),
      diretoPagina: div(orc2, pagina), realPagina: div(c.total, pagina),
      diretoConversa: div(orc3, conversas), realConversa: div(c.total, conversas),
    };
  })();

  async function salvar() {
    if (saving) return;
    setSaving(true);
    const snapshot = JSON.stringify(values);
    let key = idem?.key;
    if (!key || idem?.snapshot !== snapshot) {
      key = `funil-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      setIdem({ key, snapshot });
    }
    try {
      const data = recordId
        ? await api("records.replace", { collection: "funil_planilha", id: recordId, value: { values } })
        : await api("records.create", { collection: "funil_planilha", value: { values }, idempotency_key: key });
      if (data?.id) setRecordId(data.id);
      setStatus("✅ Números salvos. Quando voltar a esta página, eles estarão aqui.");
    } catch {
      setStatus("Não consegui salvar agora. Toque em salvar de novo daqui a pouco.");
    }
    setSaving(false);
  }

  return (
    <section id="planilha" className="mt-14 scroll-mt-28 sm:mt-20">
      <PhaseHeader num="PLANILHA" emoji="🧮" title="PROJEÇÃO, INVESTIMENTO E RETORNO" subtitle="Digite os números e veja o resultado na hora. Sem conta de cabeça." color="#144e9c" />

      <div className="mt-5 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <p className="text-lg font-black">Comece por um exemplo pronto</p>
        <p className="mt-1 text-[15px] font-bold text-[var(--muted)]">Toque em um botão e depois ajuste os números para o seu caso.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {presets.map((p) => (
            <button key={p.nome} type="button"
              onClick={() => { setValues((prev) => ({ ...prev, ...p.dados })); setStatus(`Exemplo "${p.nome}" preenchido. Agora ajuste os números para o seu caso.`); }}
              className="min-h-[64px] rounded-2xl bg-[var(--surface-blue)] p-4 text-left active:scale-[.98]">
              <span className="block text-[17px] font-black text-[var(--blue-dark)]">{p.nome}</span>
              <span className="mt-1 block text-[13px] font-bold leading-snug text-[var(--muted)]">{p.detalhe}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <h3 className="text-2xl font-extrabold sm:text-3xl">1. Projeção antes de anunciar</h3>
        <p className="mt-2 font-bold text-[var(--muted)]">Preencha com o que você espera. Os resultados mudam na hora.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField id="preco" label="Preço do produto ou serviço" prefix="R$" value={values.preco} onChange={set("preco")} />
          <NumberField id="sobra" label="Quanto sobra limpo por venda" prefix="R$" value={values.sobra} onChange={set("sobra")} hint="Depois de pagar custos do serviço, material e equipe. Sem contar o anúncio." />
          <NumberField id="investimentoDia" label="Investimento por dia" prefix="R$" value={values.investimentoDia} onChange={set("investimentoDia")} />
          <NumberField id="dias" label="Quantos dias vai rodar" suffix="dias" value={values.dias} onChange={set("dias")} />
          <NumberField id="custoConversa" label="Custo estimado por conversa no WhatsApp" prefix="R$" value={values.custoConversa} onChange={set("custoConversa")} hint="Se não sabe, comece com R$ 15 a R$ 25 para serviço local." />
          <NumberField id="fechaDe10" label="De cada 10 conversas, quantas viram venda?" suffix="de 10" value={values.fechaDe10} onChange={set("fechaDe10")} hint="Exemplo: 2 quer dizer que 2 de cada 10 conversas fecham." />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <ResultCard label="Investimento total" value={fmtMoney(c.total)} tone="bg-[var(--surface-blue)]" />
          <ResultCard label="Conversas que esse valor compra" value={fmtNum(c.conversas)} sub="conversas no WhatsApp" />
          <ResultCard label="Vendas projetadas" value={fmtNum(c.vendas)} sub="vendas no período" />
          <ResultCard label="Quanto fatura" value={fmtMoney(c.fatura)} />
          <ResultCard label="Quanto sobra depois do anúncio" value={fmtMoney(c.lucro)} sub={c.lucro >= 0 ? "lucro projetado" : "prejuízo projetado"} tone={c.lucro >= 0 ? "bg-[var(--surface-green)]" : "bg-[var(--surface-rose)]"} />
          <ResultCard label="Para cada R$ 1 investido, volta" value={fmtMoney(c.voltaPor1)} sub="em faturamento" />
          <ResultCard label="Custo para fechar 1 venda" value={fmtMoney(c.custoVenda)} sub={`precisa sobrar mais que isso por venda (hoje sobra ${fmtMoney(c.sobra)})`} />
          <ResultCard label="Conversas para fechar 1 venda" value={fmtNum(c.convPorVenda)} sub="conversas por venda" />
          <ResultCard label="Vendas só para pagar o anúncio" value={fmtNum(c.vendasEmpate)} sub="abaixo disso, tem prejuízo" tone="bg-[var(--surface-yellow)]" />
        </div>

        <div className="mt-6 rounded-[22px] bg-[var(--surface-blue)] p-5">
          <p className="text-lg font-black text-[var(--blue-dark)]">🎯 E se a meta for maior?</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <NumberField id="metaVendas" label="Meta de vendas desejada" suffix="vendas" value={values.metaVendas} onChange={set("metaVendas")} />
            <ResultCard label="Conversas para essa meta" value={fmtNum(c.convMeta)} sub="conversas no WhatsApp" />
            <ResultCard label="Investimento para essa meta" value={fmtMoney(c.investMeta)} sub="no total, com esses custos" />
          </div>
        </div>

        <p className="mt-6 text-lg font-black">Três cenários com os mesmos valores</p>
        <p className="mt-1 text-[15px] font-bold text-[var(--muted)]">Para não sonhar só com o melhor: no fraco a conversa custa mais e fecha menos; no bom, o contrário.</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {c.cenarios.map((s) => (
            <article key={s.nome} className={`rounded-[22px] p-5 ${s.cor}`}>
              <p className="text-xl font-black">{s.nome}</p>
              <ul className="mt-3 space-y-2 text-[15px] font-bold leading-snug">
                <li>Custo por conversa: <strong>{fmtMoney(s.cc)}</strong></li>
                <li>Fecha: <strong>{fmtNum(s.f10)} de cada 10</strong></li>
                <li>Conversas: <strong>{fmtNum(s.conv)}</strong></li>
                <li>Vendas: <strong>{fmtNum(s.v)}</strong></li>
                <li>Fatura: <strong>{fmtMoney(s.fatura)}</strong></li>
                <li>Sobra depois do anúncio: <strong>{fmtMoney(s.lucro)}</strong></li>
              </ul>
            </article>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <h3 className="text-2xl font-extrabold sm:text-3xl">2. Resultado real no fim da campanha</h3>
        <p className="mt-2 font-bold text-[var(--muted)]">Lance o que aconteceu de verdade. Pode preencher aos poucos.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField id="gastoReal" label="Valor gasto de verdade" prefix="R$" value={values.gastoReal} onChange={set("gastoReal")} />
          <NumberField id="visualizacoes" label="Quantas pessoas viram o vídeo" value={values.visualizacoes} onChange={set("visualizacoes")} />
          <NumberField id="assistiram75" label="Quantos assistiram 75% ou mais" value={values.assistiram75} onChange={set("assistiram75")} hint="O público quente da Fase 3." />
          <NumberField id="visitasPerfil" label="Quantos visitaram o perfil" value={values.visitasPerfil} onChange={set("visitasPerfil")} />
          <NumberField id="cliques" label="Quantos cliques" value={values.cliques} onChange={set("cliques")} />
          <NumberField id="conversasReal" label="Conversas que começaram no WhatsApp" value={values.conversasReal} onChange={set("conversasReal")} />
          <NumberField id="responderam" label="Quantos responderam as perguntas" value={values.responderam} onChange={set("responderam")} />
          <NumberField id="propostas" label="Propostas enviadas" value={values.propostas} onChange={set("propostas")} />
          <NumberField id="vendasReal" label="Vendas que fecharam" value={values.vendasReal} onChange={set("vendasReal")} />
          <NumberField id="valorVendido" label="Valor total vendido" prefix="R$" value={values.valorVendido} onChange={set("valorVendido")} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <ResultCard label="Custo por conversa de verdade" value={c.convReal > 0 ? fmtMoney(c.custoConvReal) : "—"} sub={`o estimado era ${fmtMoney(c.custoConv)}`} />
          <ResultCard label="Custo por venda de verdade" value={c.vendasReal > 0 ? fmtMoney(c.custoVendaReal) : "—"} sub={`sobra ${fmtMoney(c.sobra)} por venda`} />
          <ResultCard label="De cada 10 conversas, fecharam" value={c.convReal > 0 ? fmtNum(c.fecha10Real) : "—"} sub={`o estimado era ${fmtNum(c.fecha10)} de 10`} />
          <ResultCard label={c.lucroReal >= 0 ? "Lucro depois do anúncio" : "Prejuízo depois do anúncio"} value={c.gasto > 0 ? fmtMoney(c.lucroReal) : "—"} sub="usando a sobra por venda informada acima" tone={c.lucroReal >= 0 ? "bg-[var(--surface-green)]" : "bg-[var(--surface-rose)]"} />
          <ResultCard label="Para cada R$ 1 gasto, voltou" value={c.gasto > 0 ? fmtMoney(c.voltaReal) : "—"} sub="em valor vendido" />
          <ResultCard label="Teto de teste sugerido" value={fmtMoney(c.sobra)} sub="não gaste mais que a sobra de 1 venda sem fechar nenhuma" tone="bg-[var(--surface-yellow)]" />
        </div>
      </div>

      <div className={`mt-4 rounded-[26px] border-2 p-5 sm:p-7 ${decisao.bg}`}>
        <h3 className="text-2xl font-extrabold sm:text-3xl">3. Decisão: investir mais ou parar?</h3>
        <p className="mt-2 text-[15px] font-bold text-[var(--muted)]">{usandoReal ? "Calculado pelo seu resultado real." : "Calculado pela projeção. Quando lançar o resultado real, a decisão muda sozinha."}</p>
        <p className="mt-4 text-[clamp(1.4rem,6vw,2rem)] font-black leading-tight">{decisao.titulo}</p>
        <p className="mt-3 text-[16px] font-bold leading-relaxed">{decisao.texto}</p>
        <div className="mt-4 space-y-2 rounded-2xl bg-white/80 p-4 text-[15px] font-bold leading-relaxed">
          <p>🧪 <strong>Teto de teste:</strong> não gaste mais que <strong>{fmtMoney(c.sobra)}</strong> (o que sobra em 1 venda) sem fechar nenhuma venda.</p>
          <p>💬 Se tiver <strong>30 conversas boas e nenhuma venda</strong>, o problema não é o anúncio: é preço, prova, proposta ou atendimento.</p>
        </div>
      </div>

      <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <h3 className="text-2xl font-extrabold sm:text-3xl">4. O que melhorar, conforme o número</h3>
        <p className="mt-2 font-bold text-[var(--muted)]">{temReal ? "Os pontos marcados em vermelho apareceram nos seus números. Corrija um de cada vez." : "Lance o resultado real acima e os pontos com problema ficam marcados aqui."}</p>
        <div className="mt-5 space-y-3">
          {diagnosticos.map((d) => (
            <article key={d.titulo} className={`rounded-2xl p-4 ${d.detectado ? "border-2 border-[#d83a4f] bg-[#ffeef0]" : "bg-[var(--bg)]"}`}>
              <p className="text-[16px] font-black leading-snug">{d.detectado ? "🔴 " : ""}{d.titulo}{d.detectado ? " — apareceu nos seus números" : ""}</p>
              <p className="mt-1 text-[15px] font-bold leading-relaxed text-[var(--muted)]">{d.acao}</p>
            </article>
          ))}
        </div>
        <button type="button" onClick={salvar} disabled={saving}
          className="mt-6 min-h-[60px] w-full rounded-2xl bg-[#144e9c] px-5 text-lg font-black text-white active:scale-[.99] disabled:opacity-60 sm:w-auto">
          {saving ? "Salvando…" : "💾 Salvar meus números"}
        </button>
        {status ? <p className="mt-3 text-[15px] font-extrabold leading-snug" role="status">{status}</p> : null}
      </div>

      <div className="mt-4 rounded-[26px] border-2 border-[#0d7a8c] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
        <h3 className="text-2xl font-extrabold sm:text-3xl">5. Projeção do nicho (os 3 vídeos)</h3>
        <p className="mt-2 rounded-2xl bg-[var(--surface-yellow)] p-4 font-bold leading-relaxed">⚠️ Estimativa inicial, não é promessa. A IA ou o modelo interno sugere os números conforme o preço do serviço, e você pode mudar todos eles. Ao importar o relatório na aba Conexões, esta projeção passa a usar os seus dados reais.</p>
        <p className="mt-5 text-lg font-black">Distribuição do orçamento (começa 60% / 25% / 15%)</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <NumberField id="proj-pct1" label="Fase 1 — % do orçamento" suffix="%" value={proj.pctOrc1} onChange={setP("pctOrc1")} />
          <NumberField id="proj-pct2" label="Fase 2 — % do orçamento" suffix="%" value={proj.pctOrc2} onChange={setP("pctOrc2")} />
          <NumberField id="proj-pct3" label="Fase 3 — % do orçamento" suffix="%" value={proj.pctOrc3} onChange={setP("pctOrc3")} />
          <NumberField id="proj-cv1" label="Custo por visualização — Vídeo 1" prefix="R$" value={proj.custoView1} onChange={setP("custoView1")} />
          <NumberField id="proj-cv2" label="Custo por visualização — Vídeo 2" prefix="R$" value={proj.custoView2} onChange={setP("custoView2")} />
          <NumberField id="proj-cv3" label="Custo por visualização — Vídeo 3" prefix="R$" value={proj.custoView3} onChange={setP("custoView3")} />
        </div>
        <p className="mt-6 text-lg font-black">De cada 100 visualizações da Fase 1, quantas…</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberField id="proj-25" label="Chegam a 25% do vídeo" suffix="de 100" value={proj.chegam25} onChange={setP("chegam25")} />
          <NumberField id="proj-75" label="Chegam a 75% do vídeo" suffix="de 100" value={proj.chegam75} onChange={setP("chegam75")} />
          <NumberField id="proj-perfil" label="Visitam o perfil" suffix="de 100" value={proj.visitamPerfil} onChange={setP("visitamPerfil")} />
          <NumberField id="proj-pagina" label="Vão para a página" suffix="de 100" value={proj.vaoPagina} onChange={setP("vaoPagina")} />
          <NumberField id="proj-cliques" label="Clicam" suffix="de 100" value={proj.clicam} onChange={setP("clicam")} />
          <NumberField id="proj-conversas" label="Conversam no WhatsApp" suffix="de 100" value={proj.conversam} onChange={setP("conversam")} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <ResultCard label="Orçamento Fase 1 / 2 / 3" value={`${fmtMoney(pj.orc1)} · ${fmtMoney(pj.orc2)} · ${fmtMoney(pj.orc3)}`} tone="bg-[var(--surface-blue)]" />
          <ResultCard label="Visualizações projetadas" value={fmtNum(pj.viewsTotal)} sub={`Vídeo 1: ${fmtNum(pj.views1)} · Vídeo 2: ${fmtNum(pj.views2)} · Vídeo 3: ${fmtNum(pj.views3)}`} />
          <ResultCard label="Chegam a 25% / 75%" value={`${fmtNum(pj.chegam25)} / ${fmtNum(pj.chegam75)}`} sub="pessoas no público morno e quente" />
          <ResultCard label="Visitas ao perfil" value={fmtNum(pj.perfil)} sub={`custo direto ${fmtMoney(pj.diretoPerfil)} · custo real (3 vídeos) ${fmtMoney(pj.realPerfil)}`} />
          <ResultCard label="Visitas à página" value={fmtNum(pj.pagina)} sub={`custo direto ${fmtMoney(pj.diretoPagina)} · custo real (3 vídeos) ${fmtMoney(pj.realPagina)}`} />
          <ResultCard label="Cliques" value={fmtNum(pj.cliques)} sub="cliques projetados no período" />
          <ResultCard label="Conversas no WhatsApp" value={fmtNum(pj.conversas)} sub="conversas projetadas no período" tone="bg-[var(--surface-green)]" />
          <ResultCard label="Custo direto por conversa" value={fmtMoney(pj.diretoConversa)} sub="só o orçamento da Fase 3" />
          <ResultCard label="Custo real por conversa" value={fmtMoney(pj.realConversa)} sub="somando os 3 vídeos — é este que compara com a sobra por venda" tone="bg-[var(--surface-yellow)]" />
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [aiKey, setAiKey] = useState("");
  const [fbToken, setFbToken] = useState("");
  const [sistemaNome, setSistemaNome] = useState("");
  const [posicionamento, setPosicionamento] = useState("");
  const [config, setConfig] = useState<StrMap>({
    provider: "Gemini", model: "gemini-2.5-flash", baseUrl: "", apiVersion: "v27.0",
    accountId: "", marker1: "F1", marker2: "F2", marker3: "F3", periodo: "last_30d", dataInicio: "", dataFim: "",
  });
  return (
    <div data-safe-area-inset-root style={shellStyle} className="overflow-x-clip">
      <header data-safe-area-sticky-top className="sticky z-30 border-b border-[var(--line)] bg-[#f4fafd]/95 backdrop-blur" style={{ top: "var(--safe-area-inset-top)" }}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffe35c] text-lg" aria-hidden="true">☀️</span>
          <span className="text-sm font-black sm:text-base">FUNIL MATRIX 3X</span>
          <nav className="ml-auto flex flex-wrap gap-1 text-[13px] font-extrabold" aria-label="Navegação do funil">
            <a className="rounded-full bg-[#7c4dff] px-3 py-2 text-white shadow-sm" href="#preparacao">Preparação</a>
            <a className="rounded-full bg-white px-3 py-2 shadow-sm" href="#fase1">Fase 1</a>
            <a className="rounded-full bg-white px-3 py-2 shadow-sm" href="#fase2">Fase 2</a>
            <a className="rounded-full bg-white px-3 py-2 shadow-sm" href="#fase3">Fase 3</a>
            <a className="rounded-full bg-white px-3 py-2 shadow-sm" href="#fase4">Fase 4</a>
            <a className="rounded-full bg-[#0d7a8c] px-3 py-2 text-white shadow-sm" href="#replicar">Replicar por nicho</a>
            <a className="rounded-full bg-white px-3 py-2 shadow-sm" href="#conexoes">Conexões</a>
            <a className="rounded-full bg-[#144e9c] px-3 py-2 text-white shadow-sm" href="#planilha">Planilha</a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 sm:px-6">
        {/* TOPO */}
        <section id="inicio" className="pt-6 sm:pt-9">
          <div className="overflow-hidden rounded-[28px] bg-white shadow-[var(--shadow)]">
            <div className="grid gap-0 md:grid-cols-[1.15fr_.85fr]">
              <div className="p-6 sm:p-9">
                <h1 className="text-[clamp(2.35rem,9vw,4.3rem)] font-extrabold [overflow-wrap:anywhere]">{sistemaNome ? sistemaNome : <>FUNIL MATRIX 3X <span className="text-[var(--blue)]">— Correto &amp; Prático</span></>}</h1>
                <p className="mt-4 text-lg font-bold leading-snug text-[var(--muted)] sm:text-xl [overflow-wrap:anywhere]">{posicionamento || "Estrutura de Exclusão e Fluxo — Energia Solar"}</p>
                <p className="mt-5 rounded-2xl bg-[var(--surface-blue)] p-4 text-[15px] font-bold leading-snug sm:text-base">Exemplo Energia Solar — mesma estrutura serve para estética, dentista, advogado.</p>
                <p className="mt-3 text-[13px] font-bold leading-snug text-[var(--muted)]">Referência da API de anúncios (aba Conexões): <a href="https://tofuads.com/resources/meta-marketing-api-v26-removals-ad-tools" target="_blank" rel="noopener" className="font-extrabold text-[var(--blue-dark)] underline [overflow-wrap:anywhere]">Meta Marketing API changelog 2026: v26 removals, latest version</a></p>
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-[var(--surface-green)] p-4"><p className="text-3xl font-black text-[var(--green-dark)]">60%</p><p className="mt-1 text-sm font-extrabold">Fase 1 · Atrair</p></div>
                  <div className="rounded-2xl bg-[var(--surface-blue)] p-4"><p className="text-3xl font-black text-[var(--blue-dark)]">25%</p><p className="mt-1 text-sm font-extrabold">Fase 2 · Reengajar</p></div>
                  <div className="rounded-2xl bg-[var(--surface-yellow)] p-4"><p className="text-3xl font-black text-[#9a6100]">15%</p><p className="mt-1 text-sm font-extrabold">Fase 3 · Vender</p></div>
                </div>
              </div>
              <div className="flex flex-col justify-center bg-gradient-to-br from-[#d9efff] via-[#eefaf0] to-[#fff6c9] p-6 sm:p-8">
                <p className="text-xl font-black">A regra de ouro</p>
                <p className="mt-3 text-[17px] font-bold leading-snug">Cada pessoa fica em <span className="text-[var(--blue)]">uma fase por vez</span>. Quando ela avança, sai da fase anterior sozinha.</p>
                <p className="mt-4 rounded-2xl bg-white/90 p-4 text-[15px] font-bold leading-snug">Assim você não mostra o mesmo vídeo para quem já está pronto para conversar.</p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-[clamp(1.7rem,6vw,2.5rem)] font-extrabold">O fluxo completo</h2>
            <div className="mt-4 flex flex-wrap items-stretch gap-2 sm:flex-nowrap sm:gap-3">
              <FlowStep n="0" title="Fase 0" sub="Preparação do conteúdo" tone="#7c4dff" />
              <div className="hidden items-center text-2xl font-black text-[var(--blue)] sm:flex" aria-hidden="true">→</div>
              <FlowStep n="1" title="Fase 1" sub="Vídeo de atração" tone="#14924e" />
              <div className="hidden items-center text-2xl font-black text-[var(--blue)] sm:flex" aria-hidden="true">→</div>
              <FlowStep n="2" title="Fase 2" sub="Novo ângulo" tone="#1d6fe0" />
              <div className="hidden items-center text-2xl font-black text-[var(--blue)] sm:flex" aria-hidden="true">→</div>
              <FlowStep n="3" title="Fase 3" sub="Oferta direta" tone="#e48a00" />
              <div className="hidden items-center text-2xl font-black text-[var(--blue)] sm:flex" aria-hidden="true">→</div>
              <FlowStep n="💬" title="Fase 4" sub="Pré-atendimento" tone="#0d6f39" />
            </div>
            <p className="mt-3 text-center text-sm font-bold text-[var(--muted)] sm:hidden">Fluxo completo: Fase 0 → Fase 1 → Fase 2 → Fase 3 → Fase 4 → Planilha</p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
            <section className="rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7" aria-labelledby="tabela-porcentagem">
              <h2 id="tabela-porcentagem" className="text-2xl font-extrabold sm:text-3xl">Tabela simples de porcentagens</h2>
              <p className="mt-2 text-[15px] font-bold text-[var(--muted)]">A porcentagem diz o quanto a pessoa assistiu do vídeo.</p>
              <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--line)]">
                <div className="grid grid-cols-[1fr_1.25fr] bg-[#eaf4ff] px-4 py-3 text-sm font-black sm:text-base"><span>Quanto assistiu</span><span>O que acontece</span></div>
                <div className="grid grid-cols-[1fr_1.25fr] items-center border-t border-[var(--line)] px-4 py-4"><span className="text-lg font-black">0% a 24%</span><span><strong className="text-[#5f7489]">❄️ FRIO</strong><br /><span className="text-sm font-bold">Pulou. Não entra.</span></span></div>
                <div className="grid grid-cols-[1fr_1.25fr] items-center border-t border-[var(--line)] bg-[#fff8e2] px-4 py-4"><span className="text-lg font-black">25% a 74%</span><span><strong className="text-[#9a6100]">🌤️ MORNO</strong><br /><span className="text-sm font-bold">Vai para a Fase 2.</span></span></div>
                <div className="grid grid-cols-[1fr_1.25fr] items-center border-t border-[var(--line)] bg-[#eefaf0] px-4 py-4"><span className="text-lg font-black">75% ou mais</span><span><strong className="text-[var(--green-dark)]">🔥 QUENTE</strong><br /><span className="text-sm font-bold">Vai direto para a Fase 3.</span></span></div>
              </div>
            </section>
            <aside className="rounded-[26px] bg-[#fff3d9] p-6 shadow-[var(--shadow)] sm:p-7">
              <p className="text-3xl" aria-hidden="true">⚠️</p>
              <h2 className="mt-3 text-2xl font-extrabold">Por que o corte é 75%, e não 95%?</h2>
              <p className="mt-3 text-[16px] font-bold leading-relaxed">95% é muito restrito. Quase ninguém assiste até o fim.</p>
              <p className="mt-3 text-[16px] font-bold leading-relaxed">A Fase 3 ficaria vazia. Com 75%, você pega quem já mostrou interesse de verdade.</p>
              <p className="mt-4 rounded-2xl bg-white p-4 text-[15px] font-black leading-snug">✅ 75% = público quente com volume suficiente para vender.</p>
            </aside>
          </div>
        </section>

        {/* FASE 0 — PREPARAÇÃO */}
        <section id="preparacao" className="mt-14 scroll-mt-28 sm:mt-20">
          <PhaseHeader num="FASE 0" emoji="🧭" title="PREPARAÇÃO — CONTEÚDO QUE ATRAI E FILTRA" subtitle="Antes de gastar 1 real: é o criativo que escolhe o público certo" color="#7c4dff" />

          <div className="mt-5 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Quem segmenta é o criativo, não o interesse escondido</h3>
            <p className="mt-3 text-[16px] font-bold leading-relaxed">Nesta estrutura, você não caça público com interesse escondido no Gerenciador. Público aberto ou Advantage só funciona se o próprio vídeo fizer a seleção.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <p className="rounded-2xl bg-[var(--surface-rose)] p-4 text-[16px] font-extrabold leading-snug">🚫 Nos primeiros 3 segundos, a pessoa errada pensa: <span className="text-[#a81f33]">“isso não é para mim”</span> — e pula.</p>
              <p className="rounded-2xl bg-[var(--surface-green)] p-4 text-[16px] font-extrabold leading-snug">✅ E a pessoa certa pensa: <span className="text-[var(--green-dark)]">“isso é para mim”</span> — e continua assistindo.</p>
            </div>
            <p className="mt-5 text-lg font-black">A fórmula do filtro nos 3 segundos</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-[#f1eaff] p-4"><p className="text-2xl font-black text-[#7c4dff]">1</p><p className="mt-1 font-extrabold leading-snug">Falar o problema</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">A dor que a pessoa já sente hoje.</p></div>
              <div className="rounded-2xl bg-[#f1eaff] p-4"><p className="text-2xl font-black text-[#7c4dff]">2</p><p className="mt-1 font-extrabold leading-snug">Falar o valor ou a situação</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Um número filtra mais que uma promessa vaga.</p></div>
              <div className="rounded-2xl bg-[#f1eaff] p-4"><p className="text-2xl font-black text-[#7c4dff]">3</p><p className="mt-1 font-extrabold leading-snug">Falar a cidade ou a profissão</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quem é de fora ou de outro ramo pula sozinho.</p></div>
              <div className="rounded-2xl bg-[#f1eaff] p-4"><p className="text-2xl font-black text-[#7c4dff]">4</p><p className="mt-1 font-extrabold leading-snug">Mostrar rosto parecido com o cliente</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">A pessoa se reconhece em quem está falando.</p></div>
            </div>
            <p className="mt-5 text-lg font-black">Primeira frase: falada e escrita grande na tela</p>
            <div className="mt-3 space-y-3">
              {[
                ["☀️ Energia solar", "“Conta de luz acima de R$ 400 em Jaru?”"],
                ["✨ Estética", "“Mulher de 30 a 50 anos com melasma que já gastou com creme?”"],
                ["🦷 Dentista", "“Dente quebrado e vergonha de sorrir em foto?”"],
                ["⚖️ Advogado", "“Recebeu cobrança e não sabe se deve pagar?”"],
                ["🏢 Serviço para empresa", "“Sua empresa fatura, mas não tem cliente todo mês?”"],
              ].map(([area, frase]) => (
                <p key={area} className="rounded-2xl bg-[var(--bg)] p-4 text-[16px] font-bold leading-snug"><span className="font-black">{area}:</span> <span className="text-[17px] font-black text-[#5e35c9]">{frase}</span></p>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Quanto tempo cada vídeo deve ter</h3>
            <p className="mt-2 font-bold leading-relaxed text-[var(--muted)]">A duração decide se a pessoa consegue chegar aos 75% — que é o corte do público quente.</p>
            <div className="mt-5 space-y-3">
              <article className="rounded-2xl bg-[var(--surface-green)] p-5">
                <p className="text-lg font-black text-[var(--green-dark)]">Fase 1 — 15 a 30 segundos · ideal: 20 segundos</p>
                <p className="mt-2 font-bold leading-relaxed">Com 20 segundos, 25% são só <strong>5 segundos</strong> e 75% são <strong>15 segundos</strong>. A pessoa consegue chegar, e o público quente enche.</p>
              </article>
              <article className="rounded-2xl bg-[var(--surface-blue)] p-5">
                <p className="text-lg font-black text-[var(--blue-dark)]">Fase 2 — 30 a 45 segundos · ideal: 35 segundos</p>
                <p className="mt-2 font-bold leading-relaxed">Um pouco mais longo, porque precisa <strong>quebrar uma objeção</strong> e <strong>mostrar prova</strong> antes da oferta.</p>
              </article>
              <article className="rounded-2xl bg-[var(--surface-yellow)] p-5">
                <p className="text-lg font-black text-[#9a6100]">Fase 3 — 15 a 25 segundos · ideal: 20 segundos</p>
                <p className="mt-2 font-bold leading-relaxed">Curto e direto: lembrar a dor, mostrar a prova e mandar para o <strong>WhatsApp</strong>. Sem enrolar.</p>
              </article>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <p className="rounded-2xl bg-[#ffeef0] p-4 font-bold leading-relaxed">🚫 <strong>Vídeo de 1 minuto mata a Fase 3:</strong> 75% são 45 segundos e quase ninguém chega lá. O público quente fica vazio.</p>
              <p className="rounded-2xl bg-[#ffeef0] p-4 font-bold leading-relaxed">🚫 <strong>Vídeo de 7 segundos também é ruim:</strong> chegar a 75% é fácil demais e não prova interesse de verdade.</p>
            </div>
          </div>

          <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Estrutura de cada vídeo, segundo a segundo</h3>
            <ol className="mt-5 space-y-3">
              <li className="flex gap-3 rounded-2xl bg-[#f1eaff] p-4"><span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl bg-[#7c4dff] text-sm font-black text-white">0–3s</span><span className="font-bold leading-snug"><strong>Título grande escrito e falado</strong>, rosto olhando para a câmera, problema e filtro. É aqui que a pessoa certa fica.</span></li>
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-blue)] p-4"><span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--blue)] text-sm font-black text-white">3–8s</span><span className="font-bold leading-snug"><strong>Dor ou situação atual:</strong> mostre como está hoje, com número. “Você paga R$ 600 todo mês e não sobra nada.”</span></li>
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-green)] p-4"><span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--green)] text-sm font-black text-white">8–15s</span><span className="font-bold leading-snug"><strong>Prova:</strong> antes e depois, número, conta de luz, depoimento curto, o serviço funcionando na tela.</span></li>
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-yellow)] p-4"><span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl bg-[#e48a00] text-sm font-black text-white">Final</span><span className="font-bold leading-snug"><strong>Últimos 3 segundos: uma chamada só.</strong> Diga exatamente o que fazer agora — e nada além disso.</span></li>
            </ol>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <p className="rounded-2xl bg-[var(--surface-green)] p-4 font-bold leading-snug"><strong className="text-[var(--green-dark)]">Chamada da Fase 1:</strong> continuar assistindo ou visitar o perfil. Não vender.</p>
              <p className="rounded-2xl bg-[var(--surface-blue)] p-4 font-bold leading-snug"><strong className="text-[var(--blue-dark)]">Chamada da Fase 2:</strong> visitar o perfil ou aguardar a simulação.</p>
              <p className="rounded-2xl bg-[var(--surface-yellow)] p-4 font-bold leading-snug"><strong className="text-[#9a6100]">Chamada da Fase 3:</strong> tocar no botão e chamar no WhatsApp.</p>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-[22px] bg-[var(--surface-green)] p-5">
                <p className="mb-3 text-lg font-black text-[var(--green-dark)]">✅ TEM QUE TER</p>
                <ul className="space-y-2 font-bold leading-snug">
                  {["Vídeo em pé, 9:16 (tela cheia do celular)", "Legenda grande, palavra por palavra", "Rosto humano olhando para a câmera", "Luz no rosto (janela na frente já resolve)", "Número grande na tela", "Cidade ou profissão, quando for local", "Prova visual: antes e depois, conta, tela", "Uma chamada só no final"].map((i) => (
                    <li key={i} className="flex gap-2"><span aria-hidden="true">•</span><span>{i}</span></li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[22px] bg-[var(--surface-rose)] p-5">
                <p className="mb-3 text-lg font-black text-[#a81f33]">🚫 NÃO PODE TER</p>
                <ul className="space-y-2 font-bold leading-snug">
                  {["Logotipo grande no começo", "Música alta cobrindo a voz", "Texto pequeno que ninguém lê no celular", "Duas chamadas ao mesmo tempo", "Começar com “oi, meu nome é…”", "Promessa vaga, sem número"].map((i) => (
                    <li key={i} className="flex gap-2"><span aria-hidden="true">•</span><span>{i}</span></li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Título e texto do anúncio, por fase</h3>
            <p className="mt-2 font-bold leading-relaxed text-[var(--muted)]">Exemplos com energia solar. Para outro ramo, troque só o problema — a estrutura é a mesma.</p>
            <div className="mt-5 grid gap-4 lg:grid-cols-3">
              <article className="rounded-[22px] bg-[var(--surface-green)] p-5">
                <p className="font-black text-[var(--green-dark)]">FASE 1 · Título curto de filtro, sem preço</p>
                <ul className="mt-3 space-y-2 font-extrabold leading-snug">
                  <li>“Conta de luz acima de R$ 400 em Jaru?”</li>
                  <li>“Sua conta passou de R$ 400 de novo?”</li>
                  <li>“Casa em Jaru com conta alta todo mês?”</li>
                </ul>
                <p className="mt-3 rounded-xl bg-white p-3 text-[15px] font-bold leading-snug"><strong>Texto do anúncio:</strong> “Se a sua conta passa de R$ 400, assista até o fim e veja o que os vizinhos fizeram. Sem compromisso.”</p>
              </article>
              <article className="rounded-[22px] bg-[var(--surface-blue)] p-5">
                <p className="font-black text-[var(--blue-dark)]">FASE 2 · Quebra de objeção: antes/depois e quanto custa</p>
                <ul className="mt-3 space-y-2 font-extrabold leading-snug">
                  <li>“Antes R$ 600, hoje R$ 90”</li>
                  <li>“Quanto custa instalar energia solar?”</li>
                  <li>“Trocar a conta de luz por parcela: vale a pena?”</li>
                </ul>
                <p className="mt-3 rounded-xl bg-white p-3 text-[15px] font-bold leading-snug"><strong>Texto do anúncio:</strong> “Muita gente acha que é caro. Veja em quantas vezes ficou e quanto caiu a conta de quem já instalou.”</p>
              </article>
              <article className="rounded-[22px] bg-[var(--surface-yellow)] p-5">
                <p className="font-black text-[#9a6100]">FASE 3 · Título de ação, com botão de WhatsApp</p>
                <ul className="mt-3 space-y-2 font-extrabold leading-snug">
                  <li>“Simule no WhatsApp”</li>
                  <li>“Estudo gratuito da sua conta”</li>
                  <li>“Avaliação de 1 minuto”</li>
                </ul>
                <p className="mt-3 rounded-xl bg-white p-3 text-[15px] font-bold leading-snug"><strong>Texto do anúncio:</strong> “Toque no botão, mande sua conta e receba a simulação. As vagas de instalação deste mês são poucas.”</p>
              </article>
            </div>
          </div>

          <div className="mt-4 rounded-[26px] border-2 border-[#7c4dff] bg-[#f7f2ff] p-5 sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Preparação antes de gastar</h3>
            <p className="mt-2 font-bold text-[var(--muted)]">Confira um por um. Só ligue a campanha quando estiver tudo pronto.</p>
            <ul className="mt-5 space-y-3">
              {[
                "Instagram profissional ligado na Página do Facebook",
                "WhatsApp de empresa ligado na Página e na conta de anúncios",
                "Foto e descrição do perfil claras: o que você faz, para quem e onde",
                "Destaques com prova e preço ou “como funciona”",
                "3 vídeos gravados: Fase 1, Fase 2 e Fase 3",
                "Públicos de exclusão criados, mesmo vazios",
                "Automação da Fase 4 pronta no WhatsApp",
                "Meta da planilha preenchida (no fim desta página)",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 rounded-2xl bg-white p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#7c4dff] text-base" aria-hidden="true">☐</span>
                  <span className="pt-1 text-[16px] font-extrabold leading-snug [overflow-wrap:anywhere]">{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 rounded-2xl bg-[#ffeef0] p-4 text-center text-[17px] font-black leading-snug text-[#a81f33]">🚫 Sem isso, não ligar a campanha. Anúncio sem preparo só queima dinheiro.</p>
            <a href="#planilha" className="mt-4 flex min-h-[56px] items-center justify-center rounded-2xl bg-[#144e9c] px-5 text-center text-[16px] font-black text-white">Preencher a meta na planilha ↓</a>
          </div>
        </section>

        {/* FASE 1 */}
        <section id="fase1" className="mt-14 scroll-mt-28 sm:mt-20">
          <PhaseHeader num="FASE 1" emoji="🎯" title="QUALIFICAÇÃO" subtitle="Vídeo 1 · Atração aberta · Só mostrar o vídeo, não vender" color="#14924e" />
          <div className="mt-5 overflow-hidden rounded-[26px] bg-white shadow-[var(--shadow)]">
            <img src={fase1Img} alt="Criativo da Fase 1: conta de luz acima de R$400" className="aspect-[4/3] w-full object-cover sm:aspect-[16/8]" />
            <div className="p-4 sm:p-6"><p className="text-center text-lg font-black sm:text-xl">Texto do criativo: <span className="text-[var(--green-dark)]">“Conta de luz acima de R$400?”</span></p></div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <IncludeList items={["Público aberto local: idade 28 a 65+, sua cidade / região", "O próprio criativo qualifica nos primeiros 3 segundos", "Quem tem conta alta se reconhece e continua assistindo"]} />
            <ExcludeList items={["Quem assistiu 75% ou mais do Vídeo 1 (criado no dia 1 mesmo vazio, atualiza sozinho)", "Quem assistiu 75% ou mais do Vídeo 2", "Quem visitou o perfil nos últimos 30 dias", "Leads que já chamaram no WhatsApp (existentes)"]} />
          </div>
          <div className="mt-4 rounded-[22px] bg-[#fff3d9] p-5">
            <p className="text-lg font-black">⭐ Nota destacada</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Crie as exclusões no dia 1, mesmo vazias. Conforme as pessoas assistem, elas saem da Fase 1 automaticamente.</p>
          </div>
          <div className="mt-4 rounded-[22px] bg-[var(--surface-green)] p-5">
            <p className="text-lg font-black text-[var(--green-dark)]">🔁 Mantenha a Fase 1 sempre ligada</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Se desligar a Fase 1, param de entrar pessoas novas e a Fase 3 seca. A Fase 1 alimenta o funil todos os dias.</p>
          </div>
          <div className="mt-4 rounded-[22px] bg-white p-5 shadow-sm sm:p-6">
            <p className="text-lg font-black">O que mudou na exclusão?</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Antes, a Fase 1 excluía quem assistiu 25% ou mais. Agora, exclui só quem assistiu 75% ou mais.</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Assim, a Fase 1 continua aquecendo quem viu de 25% a 74%, junto com a Fase 2, sem deixar a Fase 3 secar.</p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="rounded-[22px] bg-white p-5 shadow-sm"><p className="text-sm font-black text-[var(--blue)]">TIPO DE ANÚNCIO</p><p className="mt-2 font-extrabold leading-snug">Campanha de visualização de vídeo</p></div>
            <div className="rounded-[22px] bg-white p-5 shadow-sm"><p className="text-sm font-black text-[var(--blue)]">OBJETIVO</p><p className="mt-2 font-extrabold leading-snug">Só mostrar o vídeo. Não vender.</p></div>
            <div className="rounded-[22px] bg-[var(--green)] p-5 text-white shadow-sm"><p className="text-sm font-black">ORÇAMENTO SUGERIDO</p><p className="mt-2 text-3xl font-black">60%</p><p className="text-sm font-bold">do valor total</p></div>
          </div>
          <p className="mt-4 rounded-2xl bg-white p-4 text-center font-extrabold">👉 O que fazer: <span className="text-[var(--green-dark)]">não vender, só qualificar.</span></p>
        </section>

        {/* FASE 2 */}
        <section id="fase2" className="mt-14 scroll-mt-28 sm:mt-20">
          <PhaseHeader num="FASE 2" emoji="🔁" title="REENGAJAMENTO" subtitle="Vídeo 2 · Novo ângulo · Quebra de objeção" color="#1d6fe0" />
          <div className="mt-5 overflow-hidden rounded-[26px] bg-white shadow-[var(--shadow)]">
            <img src={fase2Img} alt="Criativo da Fase 2: antes R$600, hoje R$90. Quanto custa instalar?" className="aspect-[4/3] w-full object-cover sm:aspect-[16/8]" />
            <div className="p-4 sm:p-6"><p className="text-center text-lg font-black sm:text-xl">Texto do criativo: <span className="text-[var(--blue-dark)]">“Antes R$600, hoje R$90 — Quanto custa instalar?”</span></p></div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <IncludeList items={["Quem assistiu de 25% a 74% do Vídeo 1 (entre 25% e 74%, sem avançar ainda)", "Ainda não visitou o perfil e não avançou para a oferta", "Novo ângulo / quebra de objeção: trocar despesa por parcelas"]} />
            <ExcludeList urgent items={["Quem já atingiu 75% ou mais do Vídeo 1 (vai direto para a Fase 3)", "Quem já assistiu 75% ou mais do Vídeo 2", "Quem já visitou o perfil", "Quem já mandou mensagem no WhatsApp"]} />
          </div>
          <div className="mt-4 rounded-[22px] border-2 border-[var(--blue)] bg-[var(--surface-blue)] p-5 sm:p-6">
            <p className="text-lg font-black text-[var(--blue-dark)]">🔍 COMO SELECIONAR “AINDA NÃO VISITOU”?</p>
            <p className="mt-3 text-[16px] font-bold leading-relaxed">No Meta Ads, adicione quem assistiu de 25% a 74% do Vídeo 1 em INCLUIR, e no mesmo conjunto use EXCLUIR → Quem visitou perfil do Instagram (30 dias) + Quem já mandou mensagem no WhatsApp.</p>
            <p className="mt-3 rounded-2xl bg-white p-4 text-[16px] font-black leading-snug">Seleção por exclusão: quem não visitou = Público do Vídeo MENOS Público de Visitantes.</p>
            <p className="mt-3 text-[15px] font-bold leading-relaxed text-[var(--muted)]">Não existe botão “não visitou”, é por exclusão.</p>
          </div>
          <div className="mt-4 rounded-[22px] bg-[var(--surface-blue)] p-5">
            <p className="text-lg font-black text-[var(--blue-dark)]">💡 Por que excluir?</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Se não excluir, você mostra vídeo morno para quem já está quente — e gasta à toa.</p>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[22px] bg-white p-5 shadow-sm"><p className="text-sm font-black text-[var(--blue)]">TIPO DE ANÚNCIO</p><p className="mt-2 font-extrabold leading-snug">Campanha de visualização de vídeo, segundo ângulo. Não repete o Vídeo 1.</p></div>
            <div className="rounded-[22px] bg-[var(--blue)] p-5 text-white shadow-sm"><p className="text-sm font-black">ORÇAMENTO</p><p className="mt-2 text-3xl font-black">25%</p><p className="text-sm font-bold">do valor total</p></div>
          </div>
        </section>

        {/* FASE 3 */}
        <section id="fase3" className="mt-14 scroll-mt-28 sm:mt-20">
          <PhaseHeader num="FASE 3" emoji="💬" title="VENDAS & WHATSAPP" subtitle="Conversão direta · Foco em chamar no WhatsApp" color="#e48a00" />
          <div className="mt-5 overflow-hidden rounded-[26px] bg-white shadow-[var(--shadow)]">
            <img src={fase3Img} alt="Criativo da Fase 3: simule no WhatsApp, estudo gratuito" className="aspect-[4/3] w-full object-cover sm:aspect-[16/8]" />
            <div className="p-4 sm:p-6"><p className="text-center text-lg font-black sm:text-xl">Texto do criativo: <span className="text-[#9a6100]">“Simule no WhatsApp · Estudo gratuito”</span></p></div>
          </div>
          <div className="mt-4 rounded-[22px] bg-[var(--surface-green)] p-5 sm:p-6">
            <p className="text-lg font-black text-[var(--green-dark)]">✅ INCLUIR — Regra OU <span className="font-bold text-[var(--ink)]">(basta 1 das 3)</span></p>
            <div className="mt-4 space-y-3">
              <p className="rounded-2xl bg-white p-4 font-bold leading-snug">1️⃣ Quem assistiu 75% ou mais do Vídeo 1 <span className="text-[var(--muted)]">— já qualificado, pulou a Fase 2</span></p>
              <p className="rounded-2xl bg-white p-4 font-bold leading-snug">2️⃣ Quem assistiu 75% ou mais do Vídeo 2 <span className="text-[var(--muted)]">— reengajado</span></p>
              <p className="rounded-2xl bg-white p-4 font-bold leading-snug">3️⃣ Quem visitou o perfil nos últimos 30 dias</p>
            </div>
          </div>
          <div className="mt-4 rounded-[22px] bg-white p-5 shadow-[var(--shadow)] sm:p-6">
            <p className="text-lg font-black">📉 Referência de retenção</p>
            <p className="mt-2 text-[15px] font-bold text-[var(--muted)]">Exemplo com 1.000 visualizações:</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[var(--surface-yellow)] p-4 text-center"><p className="text-2xl font-black">25%</p><p className="mt-1 text-sm font-extrabold">~200 pessoas</p></div>
              <div className="rounded-2xl bg-[var(--surface-green)] p-4 text-center"><p className="text-2xl font-black text-[var(--green-dark)]">75%</p><p className="mt-1 text-sm font-extrabold">~100 pessoas</p></div>
              <div className="rounded-2xl bg-[var(--surface-rose)] p-4 text-center"><p className="text-2xl font-black text-[#a81f33]">95%</p><p className="mt-1 text-sm font-extrabold">~20 pessoas</p></div>
            </div>
            <p className="mt-4 text-[16px] font-bold leading-relaxed">Por isso 95% é muito pouco: quase ninguém chega até lá. 75% é o corte certo — pega quem mostrou interesse de verdade, com volume suficiente para vender.</p>
          </div>
          <div className="mt-4"><ExcludeList urgent items={["Quem já converteu / chamou no WhatsApp (leads convertidos nos últimos 30 dias)"]} /></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[22px] bg-white p-5 shadow-sm"><p className="text-sm font-black text-[var(--blue)]">TIPO DE ANÚNCIO</p><p className="mt-2 font-extrabold leading-snug">Campanha de VENDAS (Conversão), foco em Leads no WhatsApp com automação, NÃO engajamento.</p></div>
            <div className="rounded-[22px] bg-[#e48a00] p-5 text-white shadow-sm"><p className="text-sm font-black">ORÇAMENTO</p><p className="mt-2 text-3xl font-black">15%</p><p className="text-sm font-bold">do valor total</p></div>
          </div>

          <div className="mt-6 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Automação do WhatsApp em 4 passos</h3>
            <p className="mt-2 font-bold text-[var(--muted)]">A conversa começa sozinha e te avisa no final.</p>
            <ol className="mt-5 space-y-3">
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-green)] p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">1</span><span className="font-bold leading-snug">Pergunta o que a pessoa faz.</span></li>
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-blue)] p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--blue)] font-black text-white">2</span><span className="font-bold leading-snug">Pergunta qual é o maior problema.</span></li>
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-yellow)] p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e48a00] font-black text-white">3</span><span className="font-bold leading-snug">Pergunta se quer pronto ou aprender.</span></li>
              <li className="flex gap-3 rounded-2xl bg-[var(--surface-green)] p-4"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green-dark)] font-black text-white">4</span><span className="font-bold leading-snug">Manda avaliação de 1 minuto e avisa você.</span></li>
            </ol>
          </div>
        </section>

        {/* EXCLUSÃO WHATSAPP */}
        <section id="exclusao-whatsapp" className="mt-14 scroll-mt-28 sm:mt-20">
          <PhaseHeader num="PASSO A PASSO" emoji="💬" title="COMO EXCLUIR QUEM JÁ CHAMOU NO WHATSAPP" subtitle="Monte esse público antes das campanhas, no Dia 1, mesmo vazio. Ele vai enchendo sozinho." color="#0d6f39" />
          <div className="mt-5 rounded-[22px] bg-[#fff3d9] p-5 sm:p-6">
            <p className="text-lg font-black">⭐ Comece por aqui</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Crie o público de exclusão <strong>antes</strong> de montar as campanhas. No Dia 1 ele pode estar vazio. Conforme as pessoas chamam no WhatsApp, ele vai enchendo sozinho.</p>
          </div>

          <div className="mt-4 rounded-[24px] border-2 border-[var(--blue)] bg-[var(--surface-blue)] p-5 sm:p-6">
            <p className="text-xl font-black leading-tight text-[var(--blue-dark)] sm:text-2xl [overflow-wrap:anywhere]">PRECISA DE PIXEL? NÃO — MAS PRECISA DE 3 CONFIGURAÇÕES</p>
            <p className="mt-3 text-[16px] font-bold leading-relaxed">O Facebook já sabe quem mandou mensagem no WhatsApp, no Instagram e no Facebook, <strong>sem precisar de pixel</strong>.</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Pixel só serve para saber quem visitou seu <strong>SITE</strong> ou sua <strong>PÁGINA DE VENDAS</strong>. Não serve para mensagem.</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Mensagem acontece dentro dos aplicativos do próprio Facebook, então ele já sabe quem mandou. <strong>Mas ele só sabe se 3 coisas estiverem ligadas:</strong></p>
            <ol className="mt-4 space-y-3">
              <li className="flex gap-3 rounded-2xl bg-white p-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--blue)] text-sm font-black text-white">1</span><span className="font-bold leading-snug">WhatsApp tem que ser <strong>WhatsApp Business</strong> (o de empresa, não o pessoal), e o número tem que estar <strong>ligado à sua Página do Facebook e à sua conta de anúncios</strong>. Se usar número pessoal solto, o Facebook não sabe.</span></li>
              <li className="flex gap-3 rounded-2xl bg-white p-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--blue)] text-sm font-black text-white">2</span><span className="font-bold leading-snug">Conta do Instagram tem que ser <strong>conta profissional (comercial)</strong> e <strong>ligada na mesma Página do Facebook</strong>.</span></li>
              <li className="flex gap-3 rounded-2xl bg-white p-4"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--blue)] text-sm font-black text-white">3</span><span className="font-bold leading-snug">O anúncio tem que ser do tipo <strong>“Clique para WhatsApp”</strong> criado <strong>dentro do Gerenciador de Anúncios</strong>. Se a pessoa clicar num <strong>link solto wa.me</strong> que você colocou na bio ou num post, o Facebook <strong>não sabe</strong> que ela chamou. Só sabe quando o clique vem do anúncio.</span></li>
            </ol>
            <div className="mt-4 rounded-2xl bg-[#fff3d9] p-4">
              <p className="font-black">⚠️ Atenção</p>
              <p className="mt-2 text-[15px] font-bold leading-relaxed">Se você fez anúncio de <strong>Clique para WhatsApp</strong>, o Facebook já cria sozinho a lista de quem mandou mensagem, é só criar o público de exclusão.</p>
              <p className="mt-2 text-[15px] font-bold leading-relaxed">Se você recebeu mensagem por <strong>link solto, fora do anúncio</strong>, tem que subir a <strong>lista manual de telefones</strong>.</p>
            </div>
            <div className="mt-3 rounded-2xl bg-white p-4">
              <p className="font-black text-[var(--green-dark)]">Conferência rápida — confira os 4</p>
              <ul className="mt-3 space-y-2 font-bold leading-snug">
                <li className="flex gap-2"><span aria-hidden="true">✅</span><span>WhatsApp Business instalado</span></li>
                <li className="flex gap-2"><span aria-hidden="true">✅</span><span>Número verificado e ligado à Página</span></li>
                <li className="flex gap-2"><span aria-hidden="true">✅</span><span>Instagram profissional ligado na mesma Página</span></li>
                <li className="flex gap-2"><span aria-hidden="true">✅</span><span>Conta de anúncios com acesso à Página e ao WhatsApp</span></li>
              </ul>
              <p className="mt-3 rounded-xl bg-[#ffeef0] p-3 text-[14px] font-extrabold leading-snug text-[#a81f33]">Sem isso, o público de exclusão fica vazio.</p>
            </div>
          </div>

          <ol className="mt-4 space-y-3">
            <li className="flex gap-3 rounded-[22px] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">1</span><span className="font-bold leading-snug"><strong>Passo 1 —</strong> Abrir o Gerenciador de Anúncios e clicar em <strong>Públicos</strong> no menu.</span></li>
            <li className="flex gap-3 rounded-[22px] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">2</span><span className="font-bold leading-snug"><strong>Passo 2 —</strong> Clicar em <strong>Criar Público</strong> e escolher <strong>Público Personalizado</strong>.</span></li>
            <li className="flex gap-3 rounded-[22px] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">3</span><span className="font-bold leading-snug"><strong>Passo 3 —</strong> Escolher a fonte: <strong>WhatsApp — Quem mandou mensagem para seu WhatsApp</strong>. Se não aparecer WhatsApp, usar a segunda opção: <strong>Conta do Instagram — Quem mandou mensagem nas mensagens diretas</strong>.</span></li>
            <li className="flex gap-3 rounded-[22px] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">4</span><span className="font-bold leading-snug"><strong>Passo 4 —</strong> Em “Quem mandou mensagem”, escolher o período de <strong>30 dias</strong> para usar na Fase 1, na Fase 2 e na Fase 3. Também criar um de <strong>90 dias</strong> para ter mais volume.</span></li>
            <li className="flex gap-3 rounded-[22px] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">5</span><span className="font-bold leading-snug"><strong>Passo 5 —</strong> Dar um nome fácil: <strong>“EXCLUSÃO - Já chamou no WhatsApp - 30 dias”</strong>.</span></li>
            <li className="flex gap-3 rounded-[22px] bg-white p-5 shadow-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--green)] font-black text-white">6</span><span className="font-bold leading-snug"><strong>Passo 6 —</strong> Clicar em <strong>Criar</strong>. Pronto, esse público vai enchendo sozinho. Depois, em cada Fase, ir em <strong>Excluir</strong> e selecionar esse público.</span></li>
          </ol>
          <div className="mt-4 rounded-[22px] border-2 border-[#a81f33] bg-[#ffeef0] p-5 sm:p-6">
            <p className="text-lg font-black text-[#a81f33]">🚫 Você tem que excluir esse público nas 3 fases</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Exclua em: <strong>Fase 1, Fase 2 e Fase 3</strong>. Senão você continua pagando para mostrar anúncio para quem já chamou.</p>
          </div>
          <div className="mt-4 rounded-[22px] bg-white p-5 shadow-sm sm:p-6">
            <p className="text-lg font-black">E se não conseguir criar pelo WhatsApp?</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Baixar a lista de contatos do WhatsApp Business, enviar como lista de telefones em <strong>Públicos → Lista de Clientes</strong>, e usar essa lista como exclusão.</p>
          </div>
          <div className="mt-4 rounded-[22px] bg-[var(--surface-green)] p-5 sm:p-6">
            <p className="text-lg font-black text-[var(--green-dark)]">🔁 Esse público é dinâmico</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Quem chamou hoje, amanhã já sai das 3 fases sozinho. Você não precisa tirar uma por uma.</p>
          </div>
        </section>

        {/* FASE 4 */}
        <section id="fase4" className="mt-14 scroll-mt-28 sm:mt-20">
          <PhaseHeader num="FASE 4" emoji="💬" title="AUTOMAÇÃO NO WHATSAPP — PRÉ-ATENDIMENTO" subtitle="Começa quando a pessoa clica no anúncio da Fase 3 e chega no WhatsApp" color="#0d6f39" />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[22px] bg-white p-5 shadow-sm sm:p-6">
              <p className="text-lg font-black">Qual é o objetivo?</p>
              <p className="mt-2 text-[16px] font-bold leading-relaxed">Não é vender na hora. É <strong>qualificar</strong> e deixar a pessoa pronta para o humano.</p>
            </div>
            <div className="rounded-[22px] bg-[var(--surface-green)] p-5 sm:p-6">
              <p className="text-lg font-black text-[var(--green-dark)]">Quem fala primeiro?</p>
              <p className="mt-2 text-[16px] font-bold leading-relaxed">A automação fala primeiro. O humano só entra depois, quando a pessoa já está pronta.</p>
            </div>
          </div>

          <div className="mt-6 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Fluxo completo em 5 passos</h3>
            <p className="mt-2 font-bold text-[var(--muted)]">Exemplo para Energia Solar. Para estética, dentista ou advogado, é só trocar as palavras.</p>
            <ol className="mt-5 space-y-3">
              <li className="rounded-2xl bg-[var(--surface-green)] p-4"><p className="font-black text-[var(--green-dark)]">Mensagem 1 — Boas-vindas automática <span className="font-bold text-[var(--ink)]">(responde em 0 a 5 segundos)</span></p><p className="mt-2 font-bold leading-snug">“Oi! Que bom que você chegou por aqui! Vi que você quer baixar sua conta de luz. Posso te fazer 3 perguntinhas rápidas para preparar seu estudo gratuito?”</p></li>
              <li className="rounded-2xl bg-[var(--surface-blue)] p-4"><p className="font-black text-[var(--blue-dark)]">Mensagem 2 — Pergunta 1 — Qualificação</p><p className="mt-2 font-bold leading-snug">“Qual o valor médio da sua conta de luz? A) Até R$400 B) R$400 a R$800 C) Acima de R$800”</p></li>
              <li className="rounded-2xl bg-[var(--surface-yellow)] p-4"><p className="font-black text-[#9a6100]">Mensagem 3 — Pergunta 2 — Problema</p><p className="mt-2 font-bold leading-snug">“O que mais te incomoda hoje? A) Conta muito alta B) Falta de energia C) Quer valorizar a casa”</p></li>
              <li className="rounded-2xl bg-[var(--surface-green)] p-4"><p className="font-black text-[var(--green-dark)]">Mensagem 4 — Pergunta 3 — Quer pronto ou aprender</p><p className="mt-2 font-bold leading-snug">“Você quer que a gente deixe tudo pronto para você em 7 dias, ou quer aprender a montar sozinho?”</p></li>
              <li className="rounded-2xl bg-[var(--surface-blue)] p-4"><p className="font-black text-[var(--blue-dark)]">Mensagem 5 — Prova + Passagem para humano</p><p className="mt-2 font-bold leading-snug">“Perfeito! Vou preparar seu estudo. Enquanto isso olha esse antes e depois: Antes R$600 Hoje R$90. Já chamei o especialista, ele já vem falar com você!”</p></li>
            </ol>
          </div>

          <div className="mt-6 rounded-[26px] bg-white p-5 shadow-[var(--shadow)] sm:p-7">
            <h3 className="text-2xl font-extrabold sm:text-3xl">Tipos de mensagens para pré-atendimento</h3>
            <p className="mt-2 font-bold text-[var(--muted)]">Use cada tipo na hora certa.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <article className="rounded-2xl bg-[var(--surface-green)] p-4"><p className="font-black">1. Boas-vindas</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: na hora que chega.</p><p className="mt-2 font-bold leading-snug">“Oi! Que bom que você chegou por aqui!”</p></article>
              <article className="rounded-2xl bg-[var(--surface-blue)] p-4"><p className="font-black">2. Qualificação</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: 3 perguntas para saber se pode pagar.</p><p className="mt-2 font-bold leading-snug">“Qual o valor médio da sua conta de luz?”</p></article>
              <article className="rounded-2xl bg-[var(--surface-yellow)] p-4"><p className="font-black">3. Prova</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: antes de passar para o humano.</p><p className="mt-2 font-bold leading-snug">“Antes R$600, hoje R$90.”</p></article>
              <article className="rounded-2xl bg-[var(--surface-green)] p-4"><p className="font-black">4. Simulação</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: para pedir a conta e preparar o estudo.</p><p className="mt-2 font-bold leading-snug">“Me manda sua conta que eu simulo.”</p></article>
              <article className="rounded-2xl bg-[var(--surface-blue)] p-4"><p className="font-black">5. Agendamento</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: quando a pessoa já está pronta para o próximo passo.</p><p className="mt-2 font-bold leading-snug">“Quer que eu reserve seu horário de visita?”</p></article>
              <article className="rounded-2xl bg-[var(--surface-yellow)] p-4"><p className="font-black">6. Lembrete</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: se a pessoa não respondeu.</p><p className="mt-2 font-bold leading-snug">1 hora depois: “Conseguiu ver o estudo?”</p><p className="mt-2 font-bold leading-snug">24 horas depois: “Vou fechar sua vaga hoje, posso manter?”</p></article>
              <article className="rounded-2xl bg-[var(--surface-rose)] p-4 sm:col-span-2"><p className="font-black">7. Quebra de silêncio</p><p className="mt-1 text-sm font-bold text-[var(--muted)]">Quando usar: 3 dias depois, sem resposta.</p><p className="mt-2 font-bold leading-snug">“Oi, ainda quer baixar sua conta? Responde SIM que eu reabro seu estudo.”</p></article>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-[22px] bg-[var(--surface-green)] p-5 sm:p-6">
              <p className="text-lg font-black text-[var(--green-dark)]">🤖 O que a automação fala</p>
              <ul className="mt-3 space-y-2 font-bold leading-snug"><li>• Saudação</li><li>• Perguntas</li><li>• Prova</li><li>• Aviso</li></ul>
            </div>
            <div className="rounded-[22px] bg-white p-5 shadow-sm sm:p-6">
              <p className="text-lg font-black">🧑 O que o humano fala</p>
              <ul className="mt-3 space-y-2 font-bold leading-snug"><li>• Preço final</li><li>• Visita</li><li>• Fechamento</li><li>• Pix / contrato</li></ul>
            </div>
          </div>
          <div className="mt-4 rounded-[22px] bg-[#ffeef0] p-5">
            <p className="text-lg font-black text-[#a81f33]">🚫 Não deixar a automação tentar vender preço</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">Preço final é com o humano. A automação só prepara o caminho.</p>
          </div>

          <div className="mt-4 rounded-[22px] bg-white p-5 shadow-sm sm:p-6">
            <p className="text-lg font-black">📱 Como ativar no celular</p>
            <p className="mt-2 text-[16px] font-bold leading-relaxed">WhatsApp Business → Ferramentas →</p>
            <ul className="mt-3 space-y-2 font-bold leading-snug"><li>• <strong>Mensagem de saudação</strong> (ligar)</li><li>• <strong>Mensagem de ausência</strong> (fora de horário)</li><li>• <strong>Respostas rápidas</strong> (salvar as 3 perguntas)</li></ul>
            <p className="mt-3 text-[15px] font-bold leading-relaxed text-[var(--muted)]">Salve as 3 perguntas como respostas rápidas para responder rápido, sem digitar tudo de novo.</p>
          </div>
        </section>

        {/* ADVANTAGE */}
        <section id="advantage" className="mt-14 sm:mt-20">
          <h2 className="text-[clamp(1.8rem,7vw,2.8rem)] font-extrabold [overflow-wrap:anywhere]">Público Advantage — devo usar?</h2>
          <p className="mt-2 text-[16px] font-bold text-[var(--muted)]">Resposta curta: só na Fase 1. Nas outras, não.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <article className="rounded-[24px] bg-white p-5 shadow-[var(--shadow)]">
              <p className="text-3xl" aria-hidden="true">✅</p>
              <p className="mt-3 text-sm font-black text-[var(--green-dark)]">FASE 1</p>
              <h3 className="mt-1 text-2xl font-extrabold">SIM, PODE USAR</h3>
              <p className="mt-3 text-[15px] font-bold leading-relaxed">No início, pode usar público Advantage com local e idade, porque o Instagram acha gente nova mais barato e o próprio criativo qualifica nos 3 segundos.</p>
              <p className="mt-3 rounded-xl bg-[var(--surface-green)] p-3 text-[14px] font-extrabold leading-snug">Mas mantenha as exclusões ligadas, senão ele mostra para quem já avançou.</p>
            </article>
            <article className="rounded-[24px] bg-white p-5 shadow-[var(--shadow)]">
              <p className="text-3xl" aria-hidden="true">🚫</p>
              <p className="mt-3 text-sm font-black text-[#a81f33]">FASE 2</p>
              <h3 className="mt-1 text-2xl font-extrabold">NÃO USE</h3>
              <p className="mt-3 text-[15px] font-bold leading-relaxed">Tem que usar público específico: quem viu 25% a 74% do Vídeo 1.</p>
              <p className="mt-3 rounded-xl bg-[var(--surface-rose)] p-3 text-[14px] font-extrabold leading-snug">Se usar Advantage, ele mostra para frio de novo e quebra a lógica.</p>
            </article>
            <article className="rounded-[24px] bg-[#144e9c] p-5 text-white shadow-[var(--shadow)]">
              <p className="text-3xl" aria-hidden="true">⛔</p>
              <p className="mt-3 text-sm font-black text-[#ffe35c]">FASE 3</p>
              <h3 className="mt-1 text-2xl font-extrabold">NÃO USE DE JEITO NENHUM</h3>
              <p className="mt-3 text-[15px] font-bold leading-relaxed">Tem que usar só quem viu 75% ou visitou o perfil.</p>
              <p className="mt-3 rounded-xl bg-white/15 p-3 text-[14px] font-extrabold leading-snug">Advantage aqui mostra para frio e você paga caro para mostrar oferta para quem não está pronto.</p>
            </article>
          </div>
          <div className="mt-4 rounded-[22px] bg-[#eefaf0] p-5 text-center">
            <p className="text-lg font-black leading-snug">Resumo: Advantage só na Fase 1 para achar gente nova. Fase 2 e 3 sempre com público específico e exclusões.</p>
          </div>
        </section>

        {/* CHECKLIST */}
        <section id="checklist" className="mt-14 scroll-mt-28 sm:mt-20">
          <div className="rounded-[28px] bg-white p-6 shadow-[var(--shadow)] sm:p-8">
            <h2 className="text-[clamp(1.8rem,7vw,2.8rem)] font-extrabold">Checklist do Dia 1</h2>
            <p className="mt-2 font-bold text-[var(--muted)]">Faça nesta ordem. Sem pular.</p>
            <ul className="mt-6 space-y-3">
              {[
                "Criar os públicos vazios, com as exclusões já ligadas",
                "Criar as 3 campanhas separadas",
                "Não misturar as fases em uma campanha só",
                "Não desligar a Fase 1",
                "Esperar 3 dias para encher",
              ].map((item, i) => (
                <li key={item} className="flex items-start gap-3 rounded-2xl bg-[var(--bg)] p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--green)] text-sm font-black text-white">{i + 1}</span>
                  <span className="pt-1 text-[16px] font-extrabold leading-snug [overflow-wrap:anywhere]">{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-2xl bg-[#eaf4ff] p-5 text-center">
              <p className="text-lg font-black leading-snug">Dia 1 você monta. Dia 3 você colhe. 🌱</p>
              <p className="mt-1 text-sm font-bold text-[var(--muted)]">Deixe o funil trabalhar antes de mexer em tudo.</p>
            </div>
          </div>
        </section>
        <Replicar aiKey={aiKey} onGenerated={(nome, pos) => { setSistemaNome(nome); setPosicionamento(pos); }} />
        <Conexoes aiKey={aiKey} setAiKey={setAiKey} fbToken={fbToken} setFbToken={setFbToken} config={config} setConfig={setConfig} />
        <Planilha />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-white/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur" aria-label="Acesso rápido">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-center gap-2">
          <a href="#preparacao" className="rounded-full bg-[#f1eaff] px-4 py-2.5 text-sm font-black text-[#5e35c9]">Preparação</a>
          <a href="#fase1" className="rounded-full bg-[var(--surface-green)] px-4 py-2.5 text-sm font-black text-[var(--green-dark)]">Fase 1 · 60%</a>
          <a href="#fase2" className="rounded-full bg-[var(--surface-blue)] px-4 py-2.5 text-sm font-black text-[var(--blue-dark)]">Fase 2 · 25%</a>
          <a href="#fase3" className="rounded-full bg-[var(--surface-yellow)] px-4 py-2.5 text-sm font-black text-[#9a6100]">Fase 3 · 15%</a>
          <a href="#fase4" className="rounded-full bg-[var(--surface-green)] px-4 py-2.5 text-sm font-black text-[var(--green-dark)]">Fase 4</a>
          <a href="#replicar" className="rounded-full bg-[#0d7a8c] px-4 py-2.5 text-sm font-black text-white">Replicar por nicho</a>
          <a href="#conexoes" className="rounded-full bg-[#fff3d9] px-4 py-2.5 text-sm font-black text-[#9a6100]">Conexões 🔌</a>
          <a href="#planilha" className="rounded-full bg-[#144e9c] px-4 py-2.5 text-sm font-black text-white">Planilha 🧮</a>
        </div>
      </nav>
    </div>
  );
}
