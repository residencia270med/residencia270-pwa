"use client";
import { Field } from "./ui";

export type PatientData = { fullName: string; socialName?: string; birthDate: string; sex?: string; cpf?: string; municipality?: string; uf?: string; address?: string; phone?: string; notes?: string };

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
