"use client";
import { Field } from "./ui";

export type PatientData = {
  fullName: string; socialName?: string; birthDate: string; sex?: string; cpf?: string; municipality?: string; uf?: string; address?: string; phone?: string; notes?: string;
  motherName?: string; cns?: string; legalRepName?: string; legalRepRelation?: string; legalRepCpf?: string;
};

function menorDeIdade(birth: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth)) return false;
  const b = new Date(birth + "T12:00:00");
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a < 18;
}

export function PatientForm({ v, onChange }: { v: PatientData; onChange: (v: PatientData) => void }) {
  const set = (k: keyof PatientData, x: string) => onChange({ ...v, [k]: x });
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
      <Field label="Nome completo *" className="sm:col-span-6"><input className="inp" value={v.fullName} onChange={(e) => set("fullName", e.target.value)} maxLength={200} autoComplete="off" /></Field>
      <Field label="Nome social" className="sm:col-span-3"><input className="inp" value={v.socialName ?? ""} onChange={(e) => set("socialName", e.target.value)} maxLength={200} /></Field>
      <Field label="Nascimento *" className="sm:col-span-2"><input type="date" className="inp" value={v.birthDate} onChange={(e) => set("birthDate", e.target.value)} max={new Date().toISOString().slice(0, 10)} /></Field>
      <Field label="Sexo" className="sm:col-span-1">
        <select className="inp" value={v.sex ?? ""} onChange={(e) => set("sex", e.target.value)}>
          <option value="">—</option><option value="F">Feminino</option><option value="M">Masculino</option><option value="I">Não informado</option>
        </select>
      </Field>
      <Field label="CPF (opcional)" className="sm:col-span-2"><input className="inp" inputMode="numeric" value={v.cpf ?? ""} onChange={(e) => set("cpf", e.target.value)} maxLength={14} placeholder="000.000.000-00" /></Field>
      <Field label="Telefone" className="sm:col-span-2"><input className="inp" value={v.phone ?? ""} onChange={(e) => set("phone", e.target.value)} maxLength={40} /></Field>
      <Field label="Município" className="sm:col-span-1"><input className="inp" value={v.municipality ?? ""} onChange={(e) => set("municipality", e.target.value)} maxLength={120} /></Field>
      <Field label="UF" className="sm:col-span-1"><input className="inp uppercase" value={v.uf ?? ""} onChange={(e) => set("uf", e.target.value.toUpperCase().slice(0, 2))} /></Field>
      <Field label="Endereço" className="sm:col-span-6"><input className="inp" value={v.address ?? ""} onChange={(e) => set("address", e.target.value)} maxLength={300} /></Field>
      <Field label="Nome da mãe" className="sm:col-span-4"><input className="inp" value={v.motherName ?? ""} onChange={(e) => set("motherName", e.target.value)} maxLength={200} /></Field>
      <Field label="Cartão Nacional de Saúde (CNS)" className="sm:col-span-2"><input className="inp" inputMode="numeric" value={v.cns ?? ""} onChange={(e) => set("cns", e.target.value)} maxLength={18} /></Field>
      <fieldset className={`rounded border p-3 sm:col-span-6 ${menorDeIdade(v.birthDate) ? "border-amber-400 bg-amber-50" : "border-mc-line"}`}>
        <legend className="px-1 text-xs font-semibold uppercase text-slate-600">Representante legal {menorDeIdade(v.birthDate) ? "— paciente menor de idade: informe o pai, a mãe ou o responsável legal" : "(quando aplicável)"}</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
          <Field label="Nome do representante legal" className="sm:col-span-3"><input className="inp" value={v.legalRepName ?? ""} onChange={(e) => set("legalRepName", e.target.value)} maxLength={200} /></Field>
          <Field label="Vínculo" className="sm:col-span-1">
            <select className="inp" value={v.legalRepRelation ?? ""} onChange={(e) => set("legalRepRelation", e.target.value)}>
              <option value="">—</option><option>Mãe</option><option>Pai</option><option>Tutor(a)</option><option>Curador(a)</option><option>Guardião(ã)</option><option>Outro</option>
            </select>
          </Field>
          <Field label="CPF do representante" className="sm:col-span-2"><input className="inp" inputMode="numeric" value={v.legalRepCpf ?? ""} onChange={(e) => set("legalRepCpf", e.target.value)} maxLength={14} /></Field>
        </div>
      </fieldset>
      <Field label="Observações cadastrais" className="sm:col-span-6"><textarea className="inp" rows={2} value={v.notes ?? ""} onChange={(e) => set("notes", e.target.value)} maxLength={2000} /></Field>
    </div>
  );
}

export function cleanPatient(v: PatientData) {
  const o: Record<string, string | null> = {};
  for (const [k, x] of Object.entries(v)) o[k] = typeof x === "string" && x.trim() === "" ? null : (x as string);
  o.fullName = v.fullName;
  o.birthDate = v.birthDate;
  return o;
}
