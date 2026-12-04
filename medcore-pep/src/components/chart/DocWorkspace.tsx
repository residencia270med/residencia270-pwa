"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ClipboardCheck, Copy, FilePlus2, FileText, FileSignature, Lock, PenLine, Printer, Save, Search, Trash2, XCircle } from "lucide-react";
import { api, ApiError, fmtDateTime, toLocalInput } from "@/lib/client/api";
import { can, useEnv } from "../env/EnvContext";
import { abrirImpressao } from "@/lib/client/print";
import { useMe } from "../AppShell";
import { Confirm, Empty, Field, Modal, Spinner, useToast } from "../ui";
import { StatusPill, subjectBody, subjectQuery, type Doc, type Subject } from "./common";
import { Editor, emptyContent } from "./editors";

export type ModuleDef = {
  key: string;
  label: string;
  /** Abas de modelos: cada aba cria um documento daquele modelo. */
  tabs: { template: string; label: string; disabled?: string }[];
  /** Tipos listados no histórico lateral deste módulo. */
  types: string[];
  /** Consulta médica: "Novo" abre a escolha do modelo conforme o histórico do paciente. */
  chooser?: boolean;
  /** Resultados: a lista lateral mostra só os documentos da aba aberta (laboratoriais ou imagem). */
  listByTab?: boolean;
};

const CHOICES: Record<string, { label: string; desc: string }> = {
  CONSULTA_PRIMEIRA: { label: "Primeira consulta médica", desc: "Admissão do paciente: QP/HDA, medicações, antecedentes, exame físico, hipóteses e conduta" },
  CONSULTA_RETORNO: { label: "Consulta de retorno", desc: "Reavaliação e acompanhamento do tratamento" },
  FOLHA_BRANCO: { label: "Folha em branco", desc: "Consultas seguintes e reavaliações: texto livre com títulos e listas" },
};

const OK = "OPERAÇÃO REALIZADA COM SUCESSO";

export function DocWorkspace({ mod, subject, fixedDocId, onSubjectChanged }: { mod: ModuleDef; subject: Subject; fixedDocId?: string; onSubjectChanged?: () => void }) {
  const { env } = useEnv();
  const me = useMe();
  const toast = useToast();
  const [tab, setTab] = useState(mod.tabs.find((t) => !t.disabled)?.template ?? mod.tabs[0].template);
  const [list, setList] = useState<Doc[] | null>(null);
  const [filter, setFilter] = useState("");
  const [statusF, setStatusF] = useState("");
  const [doc, setDoc] = useState<Doc | null>(null);
  const [content, setContent] = useState<any>(null);
  const [clinicalDate, setClinicalDate] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [askDiscard, setAskDiscard] = useState<Doc | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [leaveTo, setLeaveTo] = useState<null | (() => void)>(null);
  const [chooserOpen, setChooserOpen] = useState(false);
  const docRef = useRef<Doc | null>(null);
  docRef.current = doc;
  const contentRef = useRef<any>(null);
  contentRef.current = content;

  const types = useMemo(() => [...mod.types, "RETIFICACAO"], [mod.types]);

  const loadList = useCallback(async () => {
    const all = await api<Doc[]>(`/api/environments/${env.id}/documents?${subjectQuery(subject)}&type=${types.join(",")}`);
    // Retificações aparecem no módulo do documento original.
    const ids = new Set(all.filter((d) => d.type !== "RETIFICACAO").map((d) => d.id));
    setList(all.filter((d) => d.type !== "RETIFICACAO" || (d.parentId && ids.has(d.parentId))));
    return all;
  }, [env.id, subject, types]);

  const open = useCallback(
    async (id: string) => {
      const d = await api<Doc>(`/api/environments/${env.id}/documents/${id}`);
      setDoc(d);
      setContent(d.content);
      // Documento aberto fica no endereço (?d=...), sem criar nova entrada no histórico.
      const u = new URL(window.location.href);
      if (u.searchParams.get("d") !== d.id) { u.searchParams.set("d", d.id); window.history.replaceState(window.history.state, "", u); }
      setClinicalDate(toLocalInput(d.clinicalDate));
      setDirty(false);
      setLastSaved(null);
      if (d.template !== "RETIFICACAO" && mod.tabs.some((t) => t.template === d.template)) setTab(d.template);
    },
    [env.id, mod.tabs],
  );

  useEffect(() => {
    (async () => {
      try {
        const all = await loadList();
        if (fixedDocId) return open(fixedDocId);
        const wanted = new URLSearchParams(window.location.search).get("d");
        if (wanted && all.some((d) => d.id === wanted)) return open(wanted);
        // Abre o rascunho mais recente do usuário, se houver; senão o último documento.
        const mine = all.find((d) => d.status === "RASCUNHO" && d.authorId === me.id && d.type !== "RETIFICACAO");
        if (mine) await open(mine.id);
        else if (all[0]) await open(all[0].id);
      } catch (e) {
        toast("erro", (e as Error).message);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mod.key, subject]);

  const editable = !!doc && doc.status === "RASCUNHO" && can(env, "clinical.write") && (doc.authorId === me.id || can(env, "clinical.sign"));
  const canSign = can(env, "clinical.sign") && me.signEligible;

  // Proteção contra perda: aviso ao sair com alterações não salvas.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = useCallback(
    async (silent = false): Promise<Doc | null> => {
      const d = docRef.current;
      if (!d || d.status !== "RASCUNHO") return d;
      setBusy(true);
      const sent = content;
      try {
        const r = await api<Doc>(`/api/environments/${env.id}/documents/${d.id}`, {
          method: "PUT",
          body: { content: sent, version: d.version, clinicalDate: clinicalDate ? new Date(clinicalDate).toISOString() : undefined },
        });
        setDoc(r);
        // Se o usuário continuou digitando durante o salvamento, mantém como "não salvo".
        if (contentRef.current === sent) setDirty(false);
        setLastSaved(new Date());
        if (!silent) toast("ok", OK);
        loadList().catch(() => {});
        if (r.type === "ATENDIMENTO_AVULSO") onSubjectChanged?.();
        return r;
      } catch (e) {
        toast("erro", (e as Error).message + (silent ? "\n(Salvamento automático não concluído — salve manualmente.)" : ""));
        return null;
      } finally {
        setBusy(false);
      }
    },
    [content, clinicalDate, env.id, loadList, toast, onSubjectChanged],
  );

  // Salvamento automático do rascunho no servidor (nunca no navegador).
  useEffect(() => {
    if (!dirty || !editable) return;
    const h = setTimeout(() => save(true), 15000);
    return () => clearTimeout(h);
  }, [dirty, editable, content, save]);

  // Ctrl/Cmd+S salva.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (editable && dirty) save();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [editable, dirty, save]);

  function guard(fn: () => void) {
    if (dirty) setLeaveTo(() => fn);
    else fn();
  }

  async function act<T>(fn: () => Promise<T>, msg = OK): Promise<T | null> {
    setBusy(true);
    try {
      const r = await fn();
      toast("ok", msg);
      return r;
    } catch (e) {
      toast("erro", (e as Error).message);
      if (e instanceof ApiError && e.status === 409) loadList().catch(() => {});
      return null;
    } finally {
      setBusy(false);
    }
  }

  /** Paciente já tem consulta fechada? (o simples cadastro não conta como consulta) */
  const hasPriorConsult = !!list?.some((d) => d.type === "EVOLUCAO" && d.status === "FECHADO");
  function pedirNovo() {
    if (mod.chooser) setChooserOpen(true);
    else novo();
  }
  async function novo(template = tab) {
    const d = await act(() => api<Doc>(`/api/environments/${env.id}/documents`, { body: { ...subjectBody(subject), template, content: emptyContent(template) } }), "Novo documento criado em rascunho.");
    if (d) {
      await loadList();
      await open(d.id);
    }
  }
  async function copiar() {
    if (dirty && !(await save(true))) return;
    const d = await act(() => api<Doc>(`/api/environments/${env.id}/documents/${doc!.id}/copy`, { method: "POST" }), "Cópia criada em rascunho, com a data atual.");
    if (d) {
      await loadList();
      await open(d.id);
    }
  }
  async function fechar() {
    setCloseOpen(false);
    let cur = doc!;
    if (dirty) {
      const s = await save(true);
      if (!s) return;
      cur = s;
    }
    const d = await act(() => api<Doc>(`/api/environments/${env.id}/documents/${cur.id}/close`, { body: { version: cur.version } }), "Documento fechado. " + OK);
    if (d) {
      await loadList();
      await open(d.id);
      if (d.type === "ATENDIMENTO_AVULSO") onSubjectChanged?.();
    }
  }
  async function cancelar(reason: string) {
    const d = await act(() => api<Doc>(`/api/environments/${env.id}/documents/${doc!.id}/cancel`, { body: { reason } }), "Documento cancelado. Para corrigir, clique em “Copiar para corrigir”: um novo rascunho idêntico será aberto.");
    if (d) {
      setCancelOpen(false);
      await loadList();
      await open(d.id);
    }
  }
  async function descartar(d: Doc) {
    setAskDiscard(null);
    const r = await act(() => api(`/api/environments/${env.id}/documents/${d.id}/discard`, { method: "POST" }), "Rascunho excluído.");
    if (r) {
      if (doc?.id === d.id) {
        setDoc(null);
        setContent(null);
        setDirty(false);
      }
      const all = await loadList();
      if (doc?.id === d.id && all[0] && !fixedDocId) open(all[0].id);
    }
  }
  async function retificar() {
    const d = await act(() => api<Doc>(`/api/environments/${env.id}/documents/${doc!.id}/retify`, { body: {} }), "Retificação criada em rascunho. Descreva a correção e feche o documento.");
    if (d) {
      await loadList();
      await open(d.id);
    }
  }
  async function imprimir(items?: number[]) {
    if (dirty && !(await save(true))) return;
    const q = items ? `?itens=${items.join(",")}` : "";
    abrirImpressao(`/print/${env.id}/${doc!.id}${q}`);
  }

  const tplOf = (d: Doc) => (d.template === "RETIFICACAO" ? list?.find((x) => x.id === d.parentId)?.template : d.template);
  const shown = (list ?? []).filter((d) => {
    if (mod.listByTab && tplOf(d) !== tab) return false;
    if (statusF && d.status !== statusF) return false;
    if (!filter.trim()) return true;
    const k = filter.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    return `${d.title} ${d.authorName} ${fmtDateTime(d.clinicalDate)}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(k);
  });

  const isExam = doc && (doc.template === "SOLICITACAO_LAB" || doc.template === "SOLICITACAO_IMAGEM");
  const parent = doc?.parentId && doc.relation === "RETIFICACAO" ? list?.find((d) => d.id === doc.parentId) : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Centro: folha do documento */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col">
          {mod.tabs.length > 1 && !mod.chooser && (
            <div className="no-print flex gap-0.5 overflow-x-auto border-b border-mc-line bg-slate-100 px-2 pt-1.5" role="tablist">
              {mod.tabs.map((t) => (
                <button
                  key={t.template}
                  role="tab"
                  aria-selected={tab === t.template}
                  title={t.disabled}
                  disabled={!!t.disabled}
                  onClick={() => guard(() => {
                    setTab(t.template);
                    const first = list?.find((d) => d.template === t.template);
                    if (first) open(first.id);
                    else { setDoc(null); setContent(null); setDirty(false); }
                  })}
                  className={`whitespace-nowrap rounded-t border border-b-0 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide disabled:opacity-40 ${tab === t.template ? "border-mc-line bg-white text-mc-blue" : "border-transparent text-slate-600 hover:bg-white/60"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto bg-[#dfe5ec] p-2 sm:p-4">
            {list === null ? (
              <Spinner />
            ) : !doc ? (
              <div className="mx-auto max-w-3xl rounded border border-mc-line bg-white p-8 text-center">
                <p className="text-sm text-slate-600">Nenhum documento aberto.</p>
                {can(env, "clinical.write") && !mod.tabs.find((t) => t.template === tab)?.disabled && (
                  <button className="btn-primary mt-4" onClick={pedirNovo} disabled={busy}><FilePlus2 className="h-4 w-4" /> {mod.chooser ? `Nova ${mod.label.toLowerCase()}` : `Novo — ${mod.tabs.find((t) => t.template === tab)?.label}`}</button>
                )}
              </div>
            ) : (
              <article className="mx-auto max-w-4xl bg-white shadow-md ring-1 ring-slate-300" data-testid="doc-sheet">
                <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-400 px-3 py-2">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-mc-navy">{doc.title}</h2>
                  <StatusPill s={doc.status} />
                  <span className="text-xs text-slate-500">Nº {doc.number}</span>
                  {doc.relation === "COPIA" && <span className="text-xs text-slate-500">(cópia)</span>}
                  <div className="ml-auto flex items-center gap-2 text-xs text-slate-600">
                    <label className="flex items-center gap-1">
                      Data do atendimento:
                      <input type="datetime-local" className="inp w-auto px-1 py-0.5 text-xs" value={clinicalDate} readOnly={!editable} onChange={(e) => { setClinicalDate(e.target.value); setDirty(true); }} aria-label="Data do atendimento" />
                    </label>
                  </div>
                </header>
                {parent && (
                  <div className="border-b border-slate-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                    Retificação do documento nº {parent.number} — {parent.title} ({fmtDateTime(parent.clinicalDate)}). O original permanece inalterado.
                  </div>
                )}
                {doc.status === "CANCELADO" && (
                  <div className="border-b border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900">
                    <b>Documento cancelado</b> em {fmtDateTime(doc.canceledAt)} por {doc.canceledByName}. Justificativa: {doc.cancelReason}
                    {can(env, "clinical.write") && doc.type !== "RETIFICACAO" && doc.type !== "ATENDIMENTO_AVULSO" && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <button className="btn-primary px-2 py-1 text-xs" disabled={busy} onClick={copiar}><Copy className="h-3.5 w-3.5" /> Copiar para corrigir</button>
                        <span>Cria um novo rascunho idêntico, para você ajustar e fechar e assinar novamente.</span>
                      </div>
                    )}
                  </div>
                )}
                <div className={`space-y-2 p-2 sm:p-3 ${doc.status === "CANCELADO" ? "opacity-70" : ""}`}>
                  <Editor template={doc.template} c={content} set={(c) => { setContent(c); setDirty(true); }} ro={!editable} subject={subject} envId={env.id} />
                </div>
                {doc.retificacoes && doc.retificacoes.length > 0 && (
                  <div className="border-t border-slate-300 p-3">
                    <h3 className="mb-1 text-[11px] font-bold uppercase text-slate-600">Retificações</h3>
                    {doc.retificacoes.map((r) => (
                      <button key={r.id} className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-mc-sky" onClick={() => guard(() => open(r.id))}>
                        <StatusPill s={r.status} /> <span className="ml-1">{r.status === "FECHADO" ? `Fechada em ${fmtDateTime(r.finalizedAt)} por ${r.finalizedByName}` : `Rascunho de ${r.authorName}`}</span>
                      </button>
                    ))}
                  </div>
                )}
                <footer className="border-t border-slate-400 px-3 py-2 text-xs text-slate-600">
                  <div>Elaborado por: <b>{doc.authorName}</b> em {fmtDateTime(doc.createdAt)}</div>
                  {doc.finalizedAt && (
                    <div className="mt-0.5 flex items-center gap-1 text-emerald-800">
                      <Lock className="h-3.5 w-3.5" /> Fechado e assinado eletronicamente no sistema por <b>{doc.finalizedByName}</b> ({doc.finalizedByCouncil}) em {fmtDateTime(doc.finalizedAt)}
                    </div>
                  )}
                  {doc.status === "RASCUNHO" && (
                    <div className="mt-0.5 text-amber-800">
                      Rascunho — {dirty ? "alterações não salvas" : lastSaved ? `salvo às ${lastSaved.toLocaleTimeString("pt-BR")}` : `última gravação ${fmtDateTime(doc.updatedAt)}`}
                    </div>
                  )}
                </footer>
              </article>
            )}
          </div>
        </section>

        {/* Painel direito: histórico do tipo */}
        <aside className="no-print flex max-h-72 shrink-0 flex-col border-t border-mc-line bg-white lg:max-h-none lg:w-80 lg:border-l lg:border-t-0" aria-label="Documentos anteriores">
          <div className="space-y-1.5 border-b border-mc-line bg-slate-50 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2 top-2 h-3.5 w-3.5 text-slate-400" />
              <input className="inp py-1 pl-7 text-xs" placeholder="Filtrar" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filtrar documentos" />
            </div>
            <select className="inp py-1 text-xs" value={statusF} onChange={(e) => setStatusF(e.target.value)} aria-label="Filtrar por situação">
              <option value="">Todas as situações</option>
              <option value="RASCUNHO">Rascunhos</option>
              <option value="FECHADO">Fechados</option>
              <option value="CANCELADO">Cancelados</option>
            </select>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto" data-testid="doc-list">
            {list && shown.length === 0 && <Empty>Nenhum documento.</Empty>}
            {shown.map((d) => {
              const sel = doc?.id === d.id;
              return (
                <li key={d.id} className={`group flex items-stretch border-b border-mc-line ${sel ? "bg-mc-sel text-white" : "hover:bg-mc-sky"}`}>
                  <button className="min-w-0 flex-1 px-2.5 py-2 text-left" onClick={() => guard(() => open(d.id))} aria-current={sel}>
                    <div className={`truncate text-[11px] font-bold uppercase ${sel ? "text-white" : "text-mc-navy"} ${d.status === "CANCELADO" ? "line-through" : ""}`}>{d.title}</div>
                    <div className={`truncate text-[11px] ${sel ? "text-sky-100" : "text-slate-600"}`}>{fmtDateTime(d.clinicalDate)} - {d.authorName}</div>
                    <div className="mt-0.5"><StatusPill s={d.status} /></div>
                  </button>
                  {d.status === "RASCUNHO" && (d.authorId === me.id || env.role === "ADMIN") && can(env, "clinical.write") && !(fixedDocId && d.id === fixedDocId && d.type === "ATENDIMENTO_AVULSO") && (
                    <button className={`px-2 ${sel ? "text-white hover:bg-white/10" : "text-red-700 hover:bg-red-50"}`} onClick={() => setAskDiscard(d)} aria-label={`Excluir rascunho ${d.title}`} title="Excluir rascunho">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>
      </div>

      {/* Barra inferior de ações */}
      <div className="no-print sticky bottom-0 z-20 flex flex-wrap items-center gap-1.5 border-t border-mc-line bg-white px-2 py-2 shadow-[0_-2px_6px_rgba(0,0,0,0.05)]" role="toolbar" aria-label="Ações do documento">
        {can(env, "clinical.write") && !fixedDocId && (
          <button className="btn-sec" disabled={busy || !!mod.tabs.find((t) => t.template === tab)?.disabled} onClick={() => guard(pedirNovo)}><FilePlus2 className="h-4 w-4" /> Novo</button>
        )}
        <button className="btn-sec" disabled={busy || !editable || !dirty} onClick={() => save()}><Save className="h-4 w-4" /> Salvar</button>
        {can(env, "clinical.write") && (
          <button className="btn-sec" disabled={busy || !doc || doc.type === "RETIFICACAO" || doc.type === "ATENDIMENTO_AVULSO"} onClick={copiar}><Copy className="h-4 w-4" /> Copiar</button>
        )}
        {can(env, "clinical.write") && (
          <button className="btn-primary" disabled={busy || !doc || doc.status !== "RASCUNHO" || !canSign || !editable} onClick={() => setCloseOpen(true)} title={!canSign ? me.signBlockReason || "Seu papel não permite fechar e assinar." : undefined}>
            <FileSignature className="h-4 w-4" /> Fechar e assinar
          </button>
        )}
        {can(env, "clinical.sign") && (
          <>
            <button className="btn-sec" disabled={busy || !doc || doc.status !== "FECHADO"} onClick={retificar}><PenLine className="h-4 w-4" /> Retificar</button>
            <button className="btn-sec text-red-700" disabled={busy || !doc || doc.status !== "FECHADO"} onClick={() => setCancelOpen(true)}><XCircle className="h-4 w-4" /> Cancelar documento</button>
          </>
        )}
        <button className="btn-sec" disabled={busy || !doc} onClick={() => (isExam ? setPrintOpen(true) : imprimir())}><Printer className="h-4 w-4" /> Imprimir</button>
        {!canSign && can(env, "clinical.write") && (
          <span className="ml-1 text-[11px] text-slate-500">{me.signBlockReason || "Fechamento pelo profissional responsável."}</span>
        )}
        {busy && <span className="ml-auto text-xs text-slate-500">Processando...</span>}
      </div>

      {chooserOpen && (
        <Modal title={`Nova ${mod.label.toLowerCase()} — selecione o modelo`} onClose={() => setChooserOpen(false)} wide>
          <p className="mb-3 text-sm text-slate-600">
            {hasPriorConsult ? "Este paciente já tem consulta registrada: as consultas seguintes são feitas em folha em branco." : "Este paciente ainda não tem consulta registrada: o modelo indicado é a primeira consulta."}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {["CONSULTA_PRIMEIRA", "FOLHA_BRANCO"].map((t) => {
              const indicado = t === (hasPriorConsult ? "FOLHA_BRANCO" : "CONSULTA_PRIMEIRA");
              return (
              <button key={t} data-autofocus={indicado ? true : undefined} className={`rounded-lg border-2 p-4 text-left transition hover:border-mc-blue hover:bg-mc-sky ${indicado ? "border-mc-blue bg-sky-50" : "border-mc-line"}`} onClick={() => { setChooserOpen(false); setTab(t); novo(t); }} data-testid={`modelo-${t}`}>
                <div className="flex items-start gap-3">
                  {(() => { const I = t === "CONSULTA_PRIMEIRA" ? ClipboardCheck : FileText; return <I className="mt-0.5 h-7 w-7 shrink-0 text-mc-blue" />; })()}
                  <div>
                    <div className="text-base font-semibold text-mc-navy">{CHOICES[t].label}</div>
                    <div className="mt-0.5 text-sm text-slate-600">{CHOICES[t].desc}</div>
                  </div>
                </div>
              </button>
              );
            })}
          </div>
        </Modal>
      )}
      {askDiscard && <Confirm title="Excluir documento" text="Deseja realmente excluir este documento?" danger onNo={() => setAskDiscard(null)} onYes={() => descartar(askDiscard)} />}
      {closeOpen && doc && (
        <Confirm
          title="Fechar e assinar"
          text={
            <>
              <p>Após o fechamento o documento <b>não poderá ser editado</b>. Correções serão feitas por retificação; o cancelamento exige justificativa.</p>
              {doc.authorId !== me.id && <p className="mt-2 text-amber-800">Você está fechando um documento elaborado por <b>{doc.authorName}</b>, como profissional responsável.</p>}
              <p className="mt-2 text-xs text-slate-500">Fechamento eletrônico com identificação do profissional, data/hora e código de integridade (SHA-256). Não equivale a assinatura digital com certificado ICP-Brasil.</p>
            </>
          }
          yes="Fechar e assinar"
          no="Voltar"
          onNo={() => setCloseOpen(false)}
          onYes={fechar}
        />
      )}
      {cancelOpen && <CancelModal number={doc!.number} onClose={() => setCancelOpen(false)} onConfirm={cancelar} busy={busy} />}
      {printOpen && doc && <PrintExamsModal doc={doc} content={content} onClose={() => setPrintOpen(false)} onPrint={(items) => { setPrintOpen(false); imprimir(items); }} />}
      {leaveTo && (
        <Confirm
          title="Alterações não salvas"
          text="Há alterações não salvas neste documento. Deseja salvar antes de continuar?"
          yes="Salvar e continuar"
          no="Continuar sem salvar"
          onNo={() => { const f = leaveTo; setLeaveTo(null); setDirty(false); f(); }}
          onYes={async () => { const f = leaveTo; setLeaveTo(null); if (await save(true)) f(); }}
        />
      )}
    </div>
  );
}

function CancelModal({ number, onClose, onConfirm, busy }: { number: number; onClose: () => void; onConfirm: (r: string) => void; busy: boolean }) {
  const [reason, setReason] = useState("");
  return (
    <Modal
      title="Cancelar documento"
      onClose={onClose}
      footer={<><button className="btn-sec" onClick={onClose}>Voltar</button><button className="btn-danger" disabled={busy || reason.trim().length < 1} onClick={() => onConfirm(reason)}>Confirmar cancelamento</button></>}
    >
      <p className="mb-3 text-sm text-slate-700">Para cancelar um documento é preciso justificar. O documento permanece no histórico, marcado como cancelado.</p>
      <Field label="Código"><input className="inp" value={number} readOnly /></Field>
      <Field label="Justificativa *" className="mt-3">
        <textarea className="inp" rows={4} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={2000} placeholder="Motivo do cancelamento" />
      </Field>
    </Modal>
  );
}

function PrintExamsModal({ doc, content, onClose, onPrint }: { doc: Doc; content: any; onClose: () => void; onPrint: (items: number[]) => void }) {
  const items: any[] = content?.items ?? [];
  const [sel, setSel] = useState<boolean[]>(items.map(() => true));
  return (
    <Modal
      title="Imprimir solicitação"
      onClose={onClose}
      footer={<><button className="btn-sec" onClick={onClose}>Cancelar</button><button className="btn-primary" disabled={!sel.some(Boolean)} onClick={() => onPrint(sel.map((s, i) => (s ? i : -1)).filter((i) => i >= 0))}><Printer className="h-4 w-4" /> Imprimir selecionados</button></>}
    >
      <p className="mb-2 text-sm text-slate-600">Selecione os exames que devem constar na impressão ({doc.title}).</p>
      <label className="mb-1 flex items-center gap-2 border-b border-mc-line pb-1 text-xs font-semibold uppercase">
        <input type="checkbox" checked={sel.every(Boolean)} onChange={(e) => setSel(sel.map(() => e.target.checked))} /> Todos
      </label>
      {items.map((it, i) => (
        <label key={i} className="flex items-center gap-2 py-1 text-sm">
          <input type="checkbox" checked={sel[i]} onChange={(e) => setSel(sel.map((s, j) => (j === i ? e.target.checked : s)))} />
          {it.name} {it.urgent && <span className="text-xs font-semibold text-red-700">URGENTE</span>}
        </label>
      ))}
      {items.length === 0 && <Empty>Sem exames.</Empty>}
    </Modal>
  );
}

