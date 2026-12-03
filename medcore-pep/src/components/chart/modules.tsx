"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, FileText, Folder, Paperclip, Pencil, Plus, Printer, Trash2, History as HistIcon, Star } from "lucide-react";
import { api, fmtDate, fmtDateTime, todayIso } from "@/lib/client/api";
import { can, useEnv } from "../env/EnvContext";
import { Confirm, Empty, Field, Modal, Spinner, useAction } from "../ui";
import { PatientForm, cleanPatient, type PatientData } from "../PatientForm";
import { StatusPill, subjectBody, subjectQuery, type Doc, type Patient, type Subject } from "./common";
import { Box, CidPicker, Editor } from "./editors";

function Panel({ title, children, actions }: { title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#dfe5ec] p-2 sm:p-4">
      <div className="mx-auto max-w-5xl">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-mc-navy">{title}</h2>
          <div className="flex flex-wrap gap-2">{actions}</div>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---------------- Resumo ----------------

export function Resumo({ patient, go }: { patient: Patient; go: (m: string) => void }) {
  const { env } = useEnv();
  const [s, setS] = useState<any>(null);
  useEffect(() => {
    api(`/api/environments/${env.id}/patients/${patient.id}/summary`).then(setS).catch(() => setS({ error: true }));
  }, [env.id, patient.id]);
  if (!s) return <Spinner />;
  if (s.error) return <Empty>Não foi possível carregar o resumo.</Empty>;
  const v = s.lastVitals;
  return (
    <Panel title="Resumo clínico">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Box title="Problemas / diagnósticos ativos" className="bg-white">
          {s.diagnoses.length === 0 ? <p className="p-2 text-sm text-slate-500">Nenhum registrado.</p> : (
            <ul className="p-2 text-sm">{s.diagnoses.map((d: any) => <li key={d.id} className="py-0.5">{d.isImportant && <Star className="mr-1 inline h-3 w-3 fill-amber-400 text-amber-500" />}{d.code && <b>{d.code} </b>}{d.description} <span className="text-xs text-slate-500">({d.certainty === "CONFIRMADO" ? "confirmado" : "hipótese"})</span></li>)}</ul>
          )}
          <button className="btn-ghost m-1 px-2 py-1 text-xs" onClick={() => go("problemas")}>Gerenciar problemas</button>
        </Box>
        <Box title="Alergias" className="bg-white">
          {s.allergies.length === 0 ? <p className="p-2 text-sm text-slate-500">Não registradas.</p> : <ul className="p-2 text-sm text-red-800">{s.allergies.map((a: any) => <li key={a.id}><b>{a.substance}</b>{a.reaction ? ` — ${a.reaction}` : ""}</li>)}</ul>}
          <button className="btn-ghost m-1 px-2 py-1 text-xs" onClick={() => go("alergias")}>Gerenciar alergias</button>
        </Box>
        <Box title="Últimos sinais vitais" className="bg-white">
          {!v ? <p className="p-2 text-sm text-slate-500">Nenhum registro.</p> : (
            <div className="p-2 text-sm">
              <div className="text-xs text-slate-500">{fmtDateTime(v.measuredAt)}</div>
              {[v.pas && `PA ${v.pas}/${v.pad ?? "?"} mmHg`, v.fc && `FC ${v.fc} bpm`, v.fr && `FR ${v.fr} irpm`, v.temperature && `T ${v.temperature} °C`, v.spo2 && `SpO₂ ${v.spo2}%`, v.weightKg && `Peso ${v.weightKg} kg`, v.bmi && `IMC ${v.bmi}`, v.capillaryGlucose && `Glicemia ${v.capillaryGlucose} mg/dL`].filter(Boolean).join(" · ")}
            </div>
          )}
        </Box>
        <Box title="Documentos" className="bg-white">
          <div className="p-2 text-sm">
            {s.draftCount > 0 && <p className="mb-1 font-semibold text-amber-800">{s.draftCount} rascunho(s) pendente(s) de fechamento.</p>}
            {s.lastDocuments.length === 0 ? <p className="text-slate-500">Nenhum documento fechado.</p> : s.lastDocuments.map((d: Doc) => <div key={d.id} className="truncate">{fmtDateTime(d.clinicalDate)} — {d.title} <span className="text-xs text-slate-500">({d.authorName})</span></div>)}
          </div>
          <button className="btn-ghost m-1 px-2 py-1 text-xs" onClick={() => go("historico")}>Histórico completo</button>
        </Box>
        <Box title="Últimos resultados de exames" className="bg-white md:col-span-2">
          {s.lastResults.length === 0 ? <p className="p-2 text-sm text-slate-500">Nenhum resultado registrado.</p> : s.lastResults.map((r: any) => (
            <div key={r.id} className="border-b border-mc-line p-2 text-sm last:border-0"><b>{fmtDate(r.examDate)}</b> <span className="text-xs text-slate-500">({r.category === "IMAGEM" ? "imagem" : "laboratorial"})</span><div className="whitespace-pre-wrap text-slate-700">{r.text}</div></div>
          ))}
        </Box>
      </div>
    </Panel>
  );
}

// ---------------- Resultados (fichas livres) ----------------

type Result = { id: string; category: string; examDate: string; text: string; authorName: string; createdAt: string; updatedAt: string; revisions: number; attachments: { id: string; fileName: string; sizeBytes: number }[] };

export function Resultados({ subject }: { subject: Subject }) {
  const { env } = useEnv();
  const { busy, run } = useAction();
  const [cat, setCat] = useState<"LABORATORIAL" | "IMAGEM">("LABORATORIAL");
  const [rows, setRows] = useState<Result[] | null>(null);
  const [edit, setEdit] = useState<{ id?: string; examDate: string; text: string } | null>(null);
  const [revs, setRevs] = useState<any[] | null>(null);
  const [del, setDel] = useState<Result | null>(null);
  const w = can(env, "clinical.write");
  const load = useCallback(() => api<Result[]>(`/api/environments/${env.id}/results?${subjectQuery(subject)}&category=${cat}`).then(setRows), [env.id, subject, cat]);
  useEffect(() => {
    setRows(null);
    load().catch(() => setRows([]));
  }, [load]);

  async function salvar() {
    const r = edit!.id
      ? await run(() => api(`/api/environments/${env.id}/results/${edit!.id}`, { method: "PUT", body: { examDate: edit!.examDate, text: edit!.text } }), "OPERAÇÃO REALIZADA COM SUCESSO")
      : await run(() => api(`/api/environments/${env.id}/results`, { body: { ...subjectBody(subject), category: cat, examDate: edit!.examDate, text: edit!.text } }), "OPERAÇÃO REALIZADA COM SUCESSO");
    if (r) {
      setEdit(null);
      load();
    }
  }
  async function upload(id: string, f: File) {
    const fd = new FormData();
    fd.append("file", f);
    if (await run(() => api(`/api/environments/${env.id}/results/${id}/attachments`, { form: fd }), "Arquivo anexado.")) load();
  }

  return (
    <Panel title="Resultados de exames" actions={w && <button className="btn-primary" onClick={() => setEdit({ examDate: todayIso(), text: "" })}><Plus className="h-4 w-4" /> Nova ficha</button>}>
      <div className="mb-2 flex gap-1" role="tablist">
        {(["LABORATORIAL", "IMAGEM"] as const).map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} className={`rounded px-3 py-1.5 text-xs font-semibold uppercase ${cat === c ? "bg-mc-blue text-white" : "bg-white text-slate-700"}`} onClick={() => setCat(c)}>
            {c === "LABORATORIAL" ? "Laboratoriais" : "Imagem"}
          </button>
        ))}
      </div>
      <p className="mb-2 text-xs text-slate-600">Ficha livre: digite ou cole o resultado e informe a data do exame. Cada edição preserva a versão anterior.</p>
      {!rows ? <Spinner /> : rows.length === 0 ? <div className="card"><Empty>Nenhuma ficha de resultado.</Empty></div> : (
        <div className="space-y-2">
          {rows.map((r) => (
            <div key={r.id} className="card" data-testid="result-card">
              <div className="flex flex-wrap items-center gap-2 border-b border-mc-line bg-slate-50 px-3 py-1.5">
                <b className="text-sm text-mc-navy">Data do exame: {fmtDate(r.examDate)}</b>
                <span className="text-xs text-slate-500">registrado por {r.authorName} em {fmtDateTime(r.createdAt)}{r.revisions > 0 ? ` · editado (${r.revisions} versão(ões) anterior(es))` : ""}</span>
                <div className="ml-auto flex gap-1">
                  {r.revisions > 0 && <button className="btn-ghost px-2 py-1 text-xs" onClick={() => api<any[]>(`/api/environments/${env.id}/results/${r.id}/revisions`).then(setRevs)}><HistIcon className="h-3.5 w-3.5" /> Versões</button>}
                  {w && <button className="btn-ghost px-2 py-1 text-xs" onClick={() => setEdit({ id: r.id, examDate: r.examDate, text: r.text })}><Pencil className="h-3.5 w-3.5" /> Editar</button>}
                  {w && (
                    <label className="btn-ghost cursor-pointer px-2 py-1 text-xs"><Paperclip className="h-3.5 w-3.5" /> Anexar PDF/imagem
                      <input type="file" className="hidden" accept="application/pdf,image/png,image/jpeg" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(r.id, f); e.target.value = ""; }} />
                    </label>
                  )}
                  {w && <button className="btn-ghost px-2 py-1 text-xs text-red-700" onClick={() => setDel(r)} aria-label="Inativar ficha"><Trash2 className="h-3.5 w-3.5" /></button>}
                </div>
              </div>
              <pre className="whitespace-pre-wrap break-words p-3 font-sans text-sm text-slate-800">{r.text}</pre>
              {r.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-mc-line px-3 py-2">
                  {r.attachments.map((a) => (
                    <a key={a.id} className="inline-flex items-center gap-1 rounded bg-mc-sky px-2 py-1 text-xs text-mc-blue hover:underline" href={`/api/environments/${env.id}/attachments/${a.id}`} target="_blank" rel="noopener">
                      <Paperclip className="h-3 w-3" /> {a.fileName} ({Math.ceil(a.sizeBytes / 1024)} KB)
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {edit && (
        <Modal title={edit.id ? "Editar ficha de resultado" : `Nova ficha — ${cat === "IMAGEM" ? "imagem" : "laboratorial"}`} wide onClose={() => setEdit(null)} footer={<><button className="btn-sec" onClick={() => setEdit(null)}>Cancelar</button><button className="btn-primary" disabled={busy || !edit.text.trim() || !edit.examDate} onClick={salvar}>Salvar</button></>}>
          <Field label="Data do exame *"><input type="date" className="inp w-48" value={edit.examDate} max={todayIso()} onChange={(e) => setEdit({ ...edit, examDate: e.target.value })} /></Field>
          <Field label="Resultado *" className="mt-3"><textarea className="inp font-mono text-[13px]" rows={14} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} placeholder="Ex.: Hb 13,2 | Ht 40% | Leuco 7.800 | Plaq 250.000 ..." data-testid="result-text" /></Field>
        </Modal>
      )}
      {revs && (
        <Modal title="Versões anteriores" wide onClose={() => setRevs(null)}>
          {revs.map((v) => <div key={v.id} className="mb-2 rounded border border-mc-line p-2 text-sm"><div className="text-xs text-slate-500">Substituída em {fmtDateTime(v.editedAt)} · data do exame {fmtDate(v.examDate)}</div><pre className="whitespace-pre-wrap font-sans">{v.text}</pre></div>)}
        </Modal>
      )}
      {del && <Confirm title="Inativar ficha" text="Deseja inativar esta ficha de resultado? Ela deixa de aparecer, mas permanece guardada para auditoria." danger onNo={() => setDel(null)} onYes={async () => { const r = del; setDel(null); if (await run(() => api(`/api/environments/${env.id}/results/${r.id}`, { method: "DELETE" }), "Ficha inativada.")) load(); }} />}
    </Panel>
  );
}

// ---------------- Sinais vitais ----------------

const VS: [string, string][] = [["pas", "PAS (mmHg)"], ["pad", "PAD (mmHg)"], ["fc", "FC (bpm)"], ["fr", "FR (irpm)"], ["temperature", "Temp. (°C)"], ["spo2", "SpO₂ (%)"], ["weightKg", "Peso (kg)"], ["heightCm", "Altura (cm)"], ["capillaryGlucose", "Glicemia cap. (mg/dL)"]];

export function SinaisVitais({ subject }: { subject: Subject }) {
  const { env } = useEnv();
  const { busy, run } = useAction();
  const [rows, setRows] = useState<any[] | null>(null);
  const [f, setF] = useState<Record<string, string>>({});
  const load = useCallback(() => api<any[]>(`/api/environments/${env.id}/vitals?${subjectQuery(subject)}`).then(setRows), [env.id, subject]);
  useEffect(() => {
    load().catch(() => setRows([]));
  }, [load]);
  async function salvar() {
    const body: Record<string, unknown> = { ...subjectBody(subject), notes: f.notes || null };
    for (const [k] of VS) if (f[k]?.trim()) body[k] = f[k].replace(",", ".");
    if (await run(() => api(`/api/environments/${env.id}/vitals`, { body }), "OPERAÇÃO REALIZADA COM SUCESSO")) {
      setF({});
      load();
    }
  }
  return (
    <Panel title="Sinais vitais e medidas">
      {can(env, "clinical.write") && (
        <div className="card mb-3 p-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {VS.map(([k, l]) => <Field key={k} label={l}><input className="inp" inputMode="decimal" value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
            <Field label="Observação" className="col-span-2 sm:col-span-3 lg:col-span-5"><input className="inp" value={f.notes ?? ""} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          </div>
          <div className="mt-3 flex justify-end"><button className="btn-primary" disabled={busy || !VS.some(([k]) => f[k]?.trim())} onClick={salvar}>Registrar</button></div>
        </div>
      )}
      {!rows ? <Spinner /> : rows.length === 0 ? <div className="card"><Empty>Nenhum registro.</Empty></div> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-slate-50 text-left text-[11px] uppercase text-slate-600"><tr><th className="px-2 py-1.5">Data/hora</th><th>PA</th><th>FC</th><th>FR</th><th>T</th><th>SpO₂</th><th>Peso</th><th>Altura</th><th>IMC</th><th>Glic.</th><th>Registrado por</th></tr></thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id} className="border-t border-mc-line">
                  <td className="px-2 py-1.5">{fmtDateTime(v.measuredAt)}</td>
                  <td>{v.pas ? `${v.pas}/${v.pad ?? "?"}` : ""}</td><td>{v.fc ?? ""}</td><td>{v.fr ?? ""}</td><td>{v.temperature ?? ""}</td><td>{v.spo2 ?? ""}</td><td>{v.weightKg ?? ""}</td><td>{v.heightCm ?? ""}</td><td>{v.bmi ?? ""}</td><td>{v.capillaryGlucose ?? ""}</td>
                  <td className="text-xs text-slate-500">{v.authorName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

// ---------------- Problemas / diagnósticos ----------------

export function Problemas({ patient }: { patient: Patient }) {
  const { env } = useEnv();
  const { busy, run } = useAction();
  const [rows, setRows] = useState<any[] | null>(null);
  const [f, setF] = useState<{ code: string; description: string; certainty: string; isComorbidity: boolean; isImportant: boolean } | null>(null);
  const load = useCallback(() => api<any[]>(`/api/environments/${env.id}/patients/${patient.id}/diagnoses`).then(setRows), [env.id, patient.id]);
  useEffect(() => {
    load().catch(() => setRows([]));
  }, [load]);
  const w = can(env, "clinical.write");
  async function upd(id: string, data: Record<string, unknown>) {
    if (await run(() => api(`/api/environments/${env.id}/diagnoses/${id}`, { method: "PATCH", body: data }), "OPERAÇÃO REALIZADA COM SUCESSO")) load();
  }
  return (
    <Panel title="Problemas e diagnósticos" actions={w && <button className="btn-primary" onClick={() => setF({ code: "", description: "", certainty: "HIPOTESE", isComorbidity: false, isImportant: false })}><Plus className="h-4 w-4" /> Adicionar</button>}>
      {!rows ? <Spinner /> : rows.length === 0 ? <div className="card"><Empty>Nenhum problema registrado.</Empty></div> : (
        <div className="card divide-y divide-mc-line">
          {rows.map((d) => (
            <div key={d.id} className={`flex flex-wrap items-center gap-2 px-3 py-2 text-sm ${d.certainty === "DESCARTADO" ? "text-slate-400 line-through" : ""}`}>
              <button disabled={!w} onClick={() => upd(d.id, { isImportant: !d.isImportant })} aria-label="Marcar como importante" title="Importante"><Star className={`h-4 w-4 ${d.isImportant ? "fill-amber-400 text-amber-500" : "text-slate-300"}`} /></button>
              <span className="flex-1">{d.code && <b>{d.code} — </b>}{d.description}{d.isComorbidity && <span className="ml-2 rounded bg-slate-100 px-1 text-[10px] uppercase">comorbidade</span>}</span>
              <span className="text-xs text-slate-500">{fmtDate(d.notedAt)} · {d.authorName}</span>
              <select className="inp w-36 py-1 text-xs" value={d.certainty} disabled={!w} onChange={(e) => upd(d.id, { certainty: e.target.value })} aria-label="Situação">
                <option value="HIPOTESE">Hipótese</option><option value="CONFIRMADO">Confirmado</option><option value="DESCARTADO">Descartado</option>
              </select>
            </div>
          ))}
        </div>
      )}
      {f && (
        <Modal title="Adicionar problema / diagnóstico" onClose={() => setF(null)} footer={<><button className="btn-sec" onClick={() => setF(null)}>Cancelar</button><button className="btn-primary" disabled={busy || f.description.trim().length < 2} onClick={async () => { if (await run(() => api(`/api/environments/${env.id}/patients/${patient.id}/diagnoses`, { body: { ...f, cidVersion: f.code ? 10 : null, code: f.code || null } }), "OPERAÇÃO REALIZADA COM SUCESSO")) { setF(null); load(); } }}>Salvar</button></>}>
          <Field label="CID-10 (opcional)"><CidPicker value={f.code} onChange={(code, desc) => setF({ ...f, code, description: f.description || desc || "" })} ro={false} /></Field>
          <Field label="Descrição *" className="mt-3"><input className="inp" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
          <Field label="Situação" className="mt-3"><select className="inp" value={f.certainty} onChange={(e) => setF({ ...f, certainty: e.target.value })}><option value="HIPOTESE">Hipótese</option><option value="CONFIRMADO">Confirmado</option></select></Field>
          <div className="mt-3 flex gap-4 text-sm">
            <label className="flex items-center gap-1"><input type="checkbox" checked={f.isComorbidity} onChange={(e) => setF({ ...f, isComorbidity: e.target.checked })} /> Comorbidade</label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={f.isImportant} onChange={(e) => setF({ ...f, isImportant: e.target.checked })} /> Importante</label>
          </div>
        </Modal>
      )}
    </Panel>
  );
}

// ---------------- Alergias ----------------

export function Alergias({ patient, onChanged }: { patient: Patient; onChanged: () => void }) {
  const { env } = useEnv();
  const { busy, run } = useAction();
  const [f, setF] = useState({ substance: "", reaction: "", severity: "" });
  const [del, setDel] = useState<string | null>(null);
  const w = can(env, "clinical.write");
  return (
    <Panel title="Alergias">
      {w && (
        <div className="card mb-3 grid grid-cols-1 gap-2 p-3 sm:grid-cols-[2fr_2fr_1fr_auto] sm:items-end">
          <Field label="Substância *"><input className="inp" value={f.substance} onChange={(e) => setF({ ...f, substance: e.target.value })} /></Field>
          <Field label="Reação"><input className="inp" value={f.reaction} onChange={(e) => setF({ ...f, reaction: e.target.value })} /></Field>
          <Field label="Gravidade"><select className="inp" value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value })}><option value="">—</option><option>Leve</option><option>Moderada</option><option>Grave</option></select></Field>
          <button className="btn-primary" disabled={busy || f.substance.trim().length < 2} onClick={async () => { if (await run(() => api(`/api/environments/${env.id}/patients/${patient.id}/allergies`, { body: { substance: f.substance, reaction: f.reaction || null, severity: f.severity || null } }), "OPERAÇÃO REALIZADA COM SUCESSO")) { setF({ substance: "", reaction: "", severity: "" }); onChanged(); } }}>Registrar</button>
        </div>
      )}
      <div className="card divide-y divide-mc-line">
        {patient.allergies.length === 0 && <Empty>Nenhuma alergia registrada.</Empty>}
        {patient.allergies.map((a) => (
          <div key={a.id} className="flex items-center gap-2 px-3 py-2 text-sm">
            <span className="flex-1"><b className="text-red-800">{a.substance}</b>{a.reaction ? ` — ${a.reaction}` : ""}{a.severity ? ` (${a.severity})` : ""}</span>
            {w && <button className="btn-ghost px-2 py-1 text-xs text-red-700" onClick={() => setDel(a.id)}>Inativar</button>}
          </div>
        ))}
      </div>
      {del && <Confirm title="Inativar alergia" text="Inativar este registro de alergia? O histórico é preservado." onNo={() => setDel(null)} onYes={async () => { const id = del; setDel(null); if (await run(() => api(`/api/environments/${env.id}/patients/${patient.id}/allergies/${id}`, { method: "DELETE" }), "Alergia inativada.")) onChanged(); }} />}
    </Panel>
  );
}

// ---------------- Histórico do prontuário ----------------

export function Historico({ subject }: { subject: Subject }) {
  const { env } = useEnv();
  const [f, setF] = useState({ from: "", to: "", status: "", q: "" });
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [openTypes, setOpenTypes] = useState<Record<string, boolean>>({});
  const [view, setView] = useState<Doc | null>(null);
  const load = useCallback(() => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
    setDocs(null);
    api<Doc[]>(`/api/environments/${env.id}/documents?${subjectQuery(subject)}&${p}`).then(setDocs).catch(() => setDocs([]));
  }, [env.id, subject, f]);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const groups = (docs ?? []).reduce<Record<string, Doc[]>>((acc, d) => ((acc[d.typeLabel] ||= []).push(d), acc), {});
  return (
    <Panel title="Histórico de prontuário">
      <div className="card mb-3 grid grid-cols-2 gap-2 p-3 sm:grid-cols-5 sm:items-end">
        <Field label="De"><input type="date" className="inp" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
        <Field label="Até"><input type="date" className="inp" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
        <Field label="Situação"><select className="inp" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">Todas</option><option value="FECHADO">Fechados</option><option value="RASCUNHO">Rascunhos</option><option value="CANCELADO">Cancelados</option></select></Field>
        <Field label="Texto"><input className="inp" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} onKeyDown={(e) => e.key === "Enter" && load()} /></Field>
        <button className="btn-primary" onClick={load}>Pesquisar</button>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[320px_1fr]">
        <div className="card max-h-[70vh] overflow-y-auto p-1 text-sm" role="tree">
          {!docs ? <Spinner /> : docs.length === 0 ? <Empty>Nenhum documento.</Empty> : Object.entries(groups).map(([t, ds]) => (
            <div key={t} role="treeitem" aria-expanded={!!openTypes[t]}>
              <button className="flex w-full items-center gap-1.5 rounded px-2 py-1.5 text-left font-semibold text-mc-navy hover:bg-mc-sky" onClick={() => setOpenTypes({ ...openTypes, [t]: !openTypes[t] })}>
                {openTypes[t] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}<Folder className="h-4 w-4 text-amber-500" /> {t} <span className="ml-auto rounded bg-slate-100 px-1.5 text-xs">{ds.length}</span>
              </button>
              {openTypes[t] && ds.map((d) => (
                <button key={d.id} className={`ml-6 flex w-[calc(100%-1.5rem)] items-center gap-1.5 rounded px-2 py-1 text-left text-xs ${view?.id === d.id ? "bg-mc-sel text-white" : "hover:bg-mc-sky"}`} onClick={() => api<Doc>(`/api/environments/${env.id}/documents/${d.id}`).then(setView)}>
                  <FileText className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{fmtDateTime(d.clinicalDate)} - {d.authorName}</span> <span className="ml-auto"><StatusPill s={d.status} /></span>
                </button>
              ))}
            </div>
          ))}
        </div>
        <div className="min-w-0">
          {!view ? <div className="card"><Empty>Selecione um documento na árvore para visualizar.</Empty></div> : (
            <article className="bg-white shadow ring-1 ring-slate-300">
              <header className="flex flex-wrap items-center gap-2 border-b border-slate-400 px-3 py-2">
                <h3 className="text-sm font-bold uppercase text-mc-navy">{view.title}</h3><StatusPill s={view.status} /><span className="text-xs text-slate-500">Nº {view.number} · {fmtDateTime(view.clinicalDate)} · {view.authorName}</span>
                <a className="btn-sec ml-auto px-2 py-1 text-xs" href={`/print/${env.id}/${view.id}`} target="_blank" rel="noopener"><Printer className="h-3.5 w-3.5" /> Imprimir</a>
              </header>
              {view.status === "CANCELADO" && <div className="bg-red-50 px-3 py-1.5 text-xs text-red-900">Cancelado: {view.cancelReason}</div>}
              <div className="space-y-2 p-3"><Editor template={view.template} c={view.content} set={() => {}} ro subject={subject} envId={env.id} /></div>
              {view.finalizedAt && <footer className="border-t border-slate-300 px-3 py-2 text-xs text-emerald-800">Fechado por {view.finalizedByName} ({view.finalizedByCouncil}) em {fmtDateTime(view.finalizedAt)}</footer>}
            </article>
          )}
        </div>
      </div>
    </Panel>
  );
}

// ---------------- Cadastro ----------------

export function Cadastro({ patient, onChanged }: { patient: Patient; onChanged: () => void }) {
  const { env } = useEnv();
  const { busy, run } = useAction();
  const [v, setV] = useState<PatientData>({
    fullName: patient.fullName,
    socialName: patient.socialName ?? "",
    birthDate: patient.birthDate,
    sex: patient.sex ?? "",
    cpf: patient.cpf ?? "",
    municipality: patient.municipality ?? "",
    uf: patient.uf ?? "",
    address: patient.address ?? "",
    phone: patient.phone ?? "",
    notes: patient.notes ?? "",
  });
  const w = can(env, "patient.write");
  const { confirmHomonym: _c, ...body } = { ...cleanPatient(v), confirmHomonym: undefined };
  return (
    <Panel title="Dados cadastrais" actions={w && <button className="btn-primary" disabled={busy} onClick={async () => { if (await run(() => api(`/api/environments/${env.id}/patients/${patient.id}`, { method: "PATCH", body }), "OPERAÇÃO REALIZADA COM SUCESSO")) onChanged(); }}>Salvar</button>}>
      <div className="card p-4">
        <fieldset disabled={!w}><PatientForm v={v} onChange={setV} /></fieldset>
      </div>
    </Panel>
  );
}
