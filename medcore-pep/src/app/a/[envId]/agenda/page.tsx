"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { api, todayIso } from "@/lib/client/api";
import { Crumb } from "@/components/AppShell";
import { can, useEnv } from "@/components/env/EnvContext";
import { Empty, Field, Modal, Spinner, useAction } from "@/components/ui";

const ST: Record<string, string> = { AGENDADO: "Agendado", COMPARECEU: "Compareceu", FALTOU: "Faltou", CANCELOU: "Cancelou" };

export default function Agenda() {
  const { env, setCrumbs } = useEnv();
  const { busy, run } = useAction();
  const [day, setDay] = useState(todayIso());
  const [rows, setRows] = useState<any[] | null>(null);
  const [novo, setNovo] = useState<any>(null);
  const [pq, setPq] = useState("");
  const [pOpts, setPOpts] = useState<any[]>([]);
  useEffect(() => {
    setCrumbs(<Crumb last>Agenda</Crumb>);
    return () => setCrumbs(null);
  }, [setCrumbs]);
  const load = useCallback(() => {
    const from = new Date(`${day}T00:00:00`), to = new Date(from.getTime() + 86400000);
    setRows(null);
    api<any[]>(`/api/environments/${env.id}/appointments?from=${from.toISOString()}&to=${to.toISOString()}`).then(setRows).catch(() => setRows([]));
  }, [env.id, day]);
  useEffect(load, [load]);
  useEffect(() => {
    if (pq.trim().length < 2) return setPOpts([]);
    const h = setTimeout(() => api<any[]>(`/api/environments/${env.id}/patients?q=${encodeURIComponent(pq)}`).then(setPOpts).catch(() => {}), 250);
    return () => clearTimeout(h);
  }, [pq, env.id]);
  const shift = (n: number) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + n); setDay(d.toISOString().slice(0, 10)); };
  if (!env.agendaEnabled || !can(env, "agenda.read")) return <div className="m-6 card p-6 text-sm">Agenda não habilitada neste ambiente.</div>;
  const w = can(env, "agenda.write");
  return (
    <main className="mx-auto w-full max-w-4xl p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button className="btn-sec" onClick={() => shift(-1)} aria-label="Dia anterior"><ChevronLeft className="h-4 w-4" /></button>
        <input type="date" className="inp w-44" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Dia" />
        <button className="btn-sec" onClick={() => shift(1)} aria-label="Próximo dia"><ChevronRight className="h-4 w-4" /></button>
        <button className="btn-ghost" onClick={() => setDay(todayIso())}>Hoje</button>
        {w && <button className="btn-primary ml-auto" onClick={() => { setNovo({ time: "08:00", durationMin: 30, type: "CONSULTA", patientId: null, patientName: "", notes: "" }); setPq(""); }}><Plus className="h-4 w-4" /> Agendar</button>}
      </div>
      <div className="card divide-y divide-mc-line">
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty>Nenhum agendamento neste dia.</Empty> : rows.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
            <b className="w-14">{new Date(a.startsAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</b>
            <span className="min-w-0 flex-1">{a.patientId ? <Link className="text-mc-blue hover:underline" href={`/a/${env.id}/p/${a.patientId}`}>{a.patientName}</Link> : a.patientName} <span className="text-xs text-slate-500">({a.type === "RETORNO" ? "retorno" : "consulta"}, {a.durationMin} min)</span>{a.notes && <div className="text-xs text-slate-500">{a.notes}</div>}</span>
            <select className="inp w-36 py-1 text-xs" value={a.status} disabled={!w || busy} onChange={async (e) => { if (await run(() => api(`/api/environments/${env.id}/appointments/${a.id}`, { method: "PATCH", body: { status: e.target.value } }), "OPERAÇÃO REALIZADA COM SUCESSO")) load(); }} aria-label="Situação">
              {Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
        ))}
      </div>
      {novo && (
        <Modal title="Novo agendamento" onClose={() => setNovo(null)} footer={<><button className="btn-sec" onClick={() => setNovo(null)}>Cancelar</button><button className="btn-primary" disabled={busy || (!novo.patientId && !novo.patientName.trim())} onClick={async () => { const startsAt = new Date(`${day}T${novo.time}:00`).toISOString(); if (await run(() => api(`/api/environments/${env.id}/appointments`, { body: { patientId: novo.patientId, patientName: novo.patientName, startsAt, durationMin: novo.durationMin, type: novo.type, notes: novo.notes || null } }), "OPERAÇÃO REALIZADA COM SUCESSO")) { setNovo(null); load(); } }}>Agendar</button></>}>
          <Field label="Paciente (busca no cadastro)">
            <input className="inp" value={novo.patientId ? novo.patientName : pq} onChange={(e) => { setPq(e.target.value); setNovo({ ...novo, patientId: null, patientName: e.target.value }); }} />
          </Field>
          {!novo.patientId && pOpts.length > 0 && <ul className="mt-1 max-h-40 overflow-auto rounded border border-mc-line text-sm">{pOpts.map((p) => <li key={p.id}><button className="block w-full px-2 py-1 text-left hover:bg-mc-sky" onClick={() => { setNovo({ ...novo, patientId: p.id, patientName: p.fullName }); setPOpts([]); }}>{p.fullName} <span className="text-xs text-slate-500">{p.age}</span></button></li>)}</ul>}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Field label="Horário"><input type="time" className="inp" value={novo.time} onChange={(e) => setNovo({ ...novo, time: e.target.value })} /></Field>
            <Field label="Duração (min)"><input type="number" className="inp" min={5} max={480} value={novo.durationMin} onChange={(e) => setNovo({ ...novo, durationMin: Number(e.target.value) })} /></Field>
            <Field label="Tipo"><select className="inp" value={novo.type} onChange={(e) => setNovo({ ...novo, type: e.target.value })}><option value="CONSULTA">Consulta</option><option value="RETORNO">Retorno</option></select></Field>
          </div>
          <Field label="Observação" className="mt-3"><input className="inp" value={novo.notes} onChange={(e) => setNovo({ ...novo, notes: e.target.value })} /></Field>
        </Modal>
      )}
    </main>
  );
}
