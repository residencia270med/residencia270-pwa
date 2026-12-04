"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Plus, Search, Settings, UserRound } from "lucide-react";
import { api, ApiError, fmtCpf, fmtDate, fmtDateTime } from "@/lib/client/api";
import { can, useEnv } from "@/components/env/EnvContext";
import { Confirm, Empty, Modal, Spinner, useAction } from "@/components/ui";
import { PatientForm, cleanPatient, type PatientData } from "@/components/PatientForm";
import { StatusPill } from "@/components/chart/common";

type P = { id: string; prontuario?: string; fullName: string; socialName: string | null; birthDate: string; age: string; sex: string | null; cpf: string | null; municipality: string | null };
type Av = { id: string; number: number; subjectName: string | null; clinicalDate: string; status: string; authorName: string; content: any };

export default function EnvHome() {
  const { env, setCrumbs } = useEnv();
  useEffect(() => setCrumbs(null), [setCrumbs]);
  return env.type === "AVULSO" ? <AvulsoHome /> : <PatientsHome />;
}

function Tabs() {
  const { env } = useEnv();
  return (
    <div className="flex flex-wrap gap-2">
      {env.agendaEnabled && can(env, "agenda.read") && <Link href={`/a/${env.id}/agenda`} className="btn-sec"><CalendarDays className="h-4 w-4" /> Agenda</Link>}
      {env.role === "ADMIN" && <Link href={`/a/${env.id}/config`} className="btn-sec"><Settings className="h-4 w-4" /> Configurações</Link>}
    </div>
  );
}

function PatientsHome() {
  const { env } = useEnv();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<P[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [novo, setNovo] = useState<PatientData | null>(null);
  const [homonym, setHomonym] = useState(false);
  const { busy, run } = useAction();
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(t.current);
    if (q.trim().length < 2) {
      setRows(null);
      return;
    }
    t.current = setTimeout(async () => {
      setLoading(true);
      try {
        setRows(await api<P[]>(`/api/environments/${env.id}/patients?q=${encodeURIComponent(q.normalize("NFC"))}`));
      } finally {
        setLoading(false);
      }
    }, 250);
  }, [q, env.id]);

  async function salvar(confirmHomonym = false) {
    try {
      const p = await api<P>(`/api/environments/${env.id}/patients`, { body: { ...cleanPatient(novo!), confirmHomonym } });
      router.push(`/a/${env.id}/p/${p.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "HOMONIMO") setHomonym(true);
      else await run(() => Promise.reject(e));
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-mc-navy">{env.name}</h1>
          <p className="text-xs text-slate-500">{[env.institution, env.municipality && `${env.municipality}${env.uf ? `/${env.uf}` : ""}`].filter(Boolean).join(" · ")}</p>
        </div>
        <Tabs />
      </div>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-mc-line bg-slate-50 p-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input className="inp pl-8" placeholder="Buscar paciente por nome, CPF ou nº de prontuário" value={q} onChange={(e) => setQ(e.target.value)} autoFocus aria-label="Buscar paciente" />
          </div>
          {can(env, "patient.write") && (
            <button className="btn-primary" onClick={() => setNovo({ fullName: q && !/\d/.test(q) ? q : "", birthDate: "" })}><Plus className="h-4 w-4" /> Novo paciente</button>
          )}
        </div>
        {loading && <Spinner label="Buscando..." />}
        {!loading && rows === null && <Empty>Digite ao menos 2 letras do nome (com ou sem acento) ou os números do CPF.</Empty>}
        {!loading && rows?.length === 0 && <Empty>Nenhum paciente encontrado neste ambiente.</Empty>}
        {!loading && rows && rows.length > 0 && (
          <ul className="divide-y divide-mc-line" aria-label="Resultados">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/a/${env.id}/p/${p.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-mc-sky">
                  <span className="min-w-0 flex-1 font-medium text-mc-navy">{p.fullName}</span>
                  <span className="text-xs text-slate-600">Nasc. {fmtDate(p.birthDate)} · {p.age}</span>
                  {p.prontuario && <span className="text-xs text-slate-500">Pront. {p.prontuario}</span>}
                  {p.cpf && <span className="text-xs text-slate-500">CPF {fmtCpf(p.cpf)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {novo && (
        <Modal title="Cadastrar paciente" wide onClose={() => setNovo(null)} footer={<><button className="btn-sec" onClick={() => setNovo(null)}>Cancelar</button><button className="btn-primary" disabled={busy || novo.fullName.trim().length < 3 || !novo.birthDate} onClick={() => salvar()}>Salvar e abrir prontuário</button></>}>
          <PatientForm v={novo} onChange={setNovo} />
        </Modal>
      )}
      {homonym && (
        <Confirm title="Possível paciente duplicado" text="Já existe paciente com o mesmo nome e a mesma data de nascimento neste ambiente. Confirma que é outra pessoa e deseja cadastrar mesmo assim?" yes="Cadastrar mesmo assim" no="Voltar" onNo={() => setHomonym(false)} onYes={() => { setHomonym(false); salvar(true); }} />
      )}
    </main>
  );
}

function AvulsoHome() {
  const { env } = useEnv();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Av[] | null>(null);
  const { busy, run } = useAction();
  useEffect(() => {
    const h = setTimeout(() => api<Av[]>(`/api/environments/${env.id}/avulsos?q=${encodeURIComponent(q.normalize("NFC"))}`).then(setRows).catch(() => setRows([])), 250);
    return () => clearTimeout(h);
  }, [q, env.id]);
  async function novo() {
    const d = await run(() => api<{ id: string }>(`/api/environments/${env.id}/documents`, { body: { template: "ATENDIMENTO_AVULSO", content: {} } }));
    if (d) router.push(`/a/${env.id}/av/${d.id}`);
  }
  return (
    <main className="mx-auto w-full max-w-5xl p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-lg font-semibold text-mc-navy"><UserRound className="h-5 w-5 text-mc-teal" /> Atendimento Avulso</h1>
          <p className="text-xs text-slate-500">Espaço pessoal. Identificação mínima; o atendimento pode ser localizado depois pelo nome.</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/a/${env.id}/config`} className="btn-sec"><Settings className="h-4 w-4" /> Cabeçalho de impressão</Link>
          {can(env, "clinical.write") && <button className="btn-primary" disabled={busy} onClick={novo}><Plus className="h-4 w-4" /> Novo atendimento</button>}
        </div>
      </div>
      <div className="card overflow-hidden">
        <div className="border-b border-mc-line bg-slate-50 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input className="inp pl-8" placeholder="Buscar atendimento pelo nome informado" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar atendimento avulso" />
          </div>
        </div>
        {!rows ? <Spinner /> : rows.length === 0 ? <Empty>Nenhum atendimento avulso encontrado.</Empty> : (
          <ul className="divide-y divide-mc-line">
            {rows.map((a) => (
              <li key={a.id}>
                <Link href={`/a/${env.id}/av/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-mc-sky">
                  <span className="min-w-0 flex-1 font-medium text-mc-navy">{a.subjectName || <i className="text-slate-500">Sem identificação</i>}</span>
                  <span className="text-xs text-slate-600">{fmtDateTime(a.clinicalDate)}</span>
                  <StatusPill s={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
