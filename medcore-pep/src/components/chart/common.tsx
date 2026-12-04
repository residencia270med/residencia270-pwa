"use client";
import { fmtCpf, fmtDate } from "@/lib/client/api";
import { formatProntuario } from "@/lib/text";

export type Doc = {
  id: string;
  number: number;
  patientId: string | null;
  avulsoId: string | null;
  type: string;
  typeLabel: string;
  template: string;
  status: "RASCUNHO" | "FECHADO" | "CANCELADO";
  title: string;
  content: any;
  clinicalDate: string;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  finalizedAt: string | null;
  finalizedByName: string | null;
  finalizedByCouncil: string | null;
  canceledAt: string | null;
  canceledByName: string | null;
  cancelReason: string | null;
  parentId: string | null;
  relation: string | null;
  contentSha256: string | null;
  subjectName: string | null;
  retificacoes?: Doc[];
};

export type Patient = {
  id: string;
  recordNumber?: number | null;
  prontuario?: string;
  fullName: string;
  socialName: string | null;
  birthDate: string;
  age: string;
  sex: string | null;
  cpf: string | null;
  municipality: string | null;
  uf: string | null;
  address: string | null;
  phone: string | null;
  notes: string | null;
  motherName?: string | null;
  cns?: string | null;
  legalRepName?: string | null;
  legalRepRelation?: string | null;
  legalRepCpf?: string | null;
  allergies: { id: string; substance: string; reaction: string | null; severity: string | null }[];
};

/** Quem o prontuário está mostrando: paciente cadastrado ou atendimento avulso. */
export type Subject = { kind: "patient"; patient: Patient } | { kind: "avulso"; avulso: Doc };

export function subjectQuery(s: Subject) {
  return s.kind === "patient" ? `patientId=${s.patient.id}` : `avulsoId=${s.avulso.id}`;
}
export function subjectBody(s: Subject) {
  return s.kind === "patient" ? { patientId: s.patient.id } : { avulsoId: s.avulso.id };
}

export function StatusPill({ s }: { s: string }) {
  const m: Record<string, string> = { RASCUNHO: "bg-amber-100 text-amber-900", FECHADO: "bg-emerald-100 text-emerald-900", CANCELADO: "bg-red-100 text-red-900" };
  const l: Record<string, string> = { RASCUNHO: "Rascunho", FECHADO: "Fechado", CANCELADO: "Cancelado" };
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${m[s] ?? "bg-slate-100"}`}>{l[s] ?? s}</span>;
}

const SEX: Record<string, string> = { F: "Feminino", M: "Masculino", I: "Não informado" };

/** Cabeçalho persistente do paciente em grade (como uma folha de prontuário). */
export function SubjectHeader({ s }: { s: Subject }) {
  const today = new Date().toLocaleDateString("pt-BR");
  if (s.kind === "avulso") {
    const id = s.avulso.content?.identificacao ?? {};
    return (
      <div className="grid grid-cols-2 border-b border-mc-line bg-white text-[12px] sm:grid-cols-[2fr_1fr_1fr_1fr_1fr]" data-testid="subject-header">
        <Cell l="Atendimento avulso" v={s.avulso.subjectName || "Sem identificação"} strong />
        <Cell l="Nº" v={String(s.avulso.number)} />
        <Cell l="Nascimento" v={id.nascimento ? fmtDate(id.nascimento) : "—"} />
        <Cell l="CPF" v={id.cpf || "—"} />
        <Cell l="Data" v={today} />
      </div>
    );
  }
  const p = s.patient;
  const allergy = p.allergies.length ? p.allergies.map((a) => a.substance).join(", ") : "Não registradas";
  return (
    <div className="grid grid-cols-2 border-b border-mc-line bg-white text-[12px] sm:grid-cols-4 lg:grid-cols-[2.4fr_1fr_1fr_1fr_1fr_1.6fr_0.8fr]" data-testid="subject-header">
      <Cell l="Paciente" v={p.fullName} strong />
      <Cell l="Prontuário" v={formatProntuario(p)} />
      <Cell l="Nascimento" v={fmtDate(p.birthDate)} />
      <Cell l="Idade" v={p.age} />
      <Cell l="Sexo / CPF" v={`${p.sex ? SEX[p.sex] : "—"}${p.cpf ? ` · ${fmtCpf(p.cpf)}` : ""}`} />
      <Cell l="Alergias" v={allergy} alert={p.allergies.length > 0} />
      <Cell l="Data" v={today} />
    </div>
  );
}

function Cell({ l, v, strong, alert }: { l: string; v: string; strong?: boolean; alert?: boolean }) {
  return (
    <div className={`min-w-0 border-r border-t border-mc-line px-2 py-1 sm:border-t-0 ${alert ? "bg-red-50" : ""}`}>
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{l}</div>
      <div className={`truncate ${strong ? "font-semibold text-mc-navy" : "text-slate-800"} ${alert ? "font-semibold text-red-700" : ""}`} title={v}>{v}</div>
    </div>
  );
}

/** Texto com destaque da parte digitada (autocomplete). */
export function Highlight({ text, q }: { text: string; q: string }) {
  const strip = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const terms = strip(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return <>{text}</>;
  const base = strip(text);
  const marks = new Array(text.length).fill(false);
  for (const t of terms) {
    let i = base.indexOf(t);
    while (i >= 0) {
      for (let k = i; k < i + t.length; k++) marks[k] = true;
      i = base.indexOf(t, i + t.length);
    }
  }
  const out: React.ReactNode[] = [];
  let cur = "", on = marks[0];
  text.split("").forEach((ch, i) => {
    if (marks[i] !== on) {
      out.push(on ? <b key={i}>{cur}</b> : cur);
      cur = "";
      on = marks[i];
    }
    cur += ch;
  });
  out.push(on ? <b key="end">{cur}</b> : cur);
  return <>{out}</>;
}
