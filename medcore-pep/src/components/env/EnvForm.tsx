"use client";
import { useState } from "react";
import { Field } from "../ui";

export type EnvData = {
  name: string;
  type: string;
  institution?: string | null;
  municipality?: string | null;
  uf?: string | null;
  address?: string | null;
  phone?: string | null;
  specialty?: string | null;
  headerTitle?: string | null;
  headerSubtitle?: string | null;
  agendaEnabled?: boolean;
  controlledRxEnabled?: boolean;
};

export const ENV_TYPE_LABEL: Record<string, string> = { USF: "Unidade de Saúde da Família", CONSULTORIO: "Consultório", OUTRO: "Outro serviço", AVULSO: "Atendimento Avulso", TESTE: "Ambiente de teste" };

export function EnvForm({ value, onChange, isNew, avulso }: { value: EnvData; onChange: (v: EnvData) => void; isNew?: boolean; avulso?: boolean }) {
  const set = (k: keyof EnvData, v: unknown) => onChange({ ...value, [k]: v });
  const [adv] = useState(true);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {!avulso && (
        <Field label="Nome do ambiente *" className="sm:col-span-2">
          <input className="inp" value={value.name} onChange={(e) => set("name", e.target.value)} maxLength={120} required />
        </Field>
      )}
      {!avulso && (
        <Field label="Tipo *">
          <select className="inp" value={value.type} onChange={(e) => set("type", e.target.value)} disabled={!isNew && value.type === "TESTE"}>
            <option value="USF">Unidade de Saúde da Família</option>
            <option value="CONSULTORIO">Consultório</option>
            <option value="OUTRO">Outro serviço</option>
            {(isNew || value.type === "TESTE") && <option value="TESTE">Ambiente de teste (dados fictícios)</option>}
          </select>
        </Field>
      )}
      <Field label="Instituição / serviço">
        <input className="inp" value={value.institution ?? ""} onChange={(e) => set("institution", e.target.value)} maxLength={200} />
      </Field>
      <Field label="Município">
        <input className="inp" value={value.municipality ?? ""} onChange={(e) => set("municipality", e.target.value)} maxLength={120} />
      </Field>
      <Field label="UF">
        <input className="inp uppercase" value={value.uf ?? ""} onChange={(e) => set("uf", e.target.value.toUpperCase().slice(0, 2))} maxLength={2} />
      </Field>
      <Field label="Endereço (rodapé dos documentos)" className="sm:col-span-2">
        <input className="inp" value={value.address ?? ""} onChange={(e) => set("address", e.target.value)} maxLength={300} />
      </Field>
      <Field label="Telefone">
        <input className="inp" value={value.phone ?? ""} onChange={(e) => set("phone", e.target.value)} maxLength={40} />
      </Field>
      <Field label="Especialidade">
        <input className="inp" value={value.specialty ?? ""} onChange={(e) => set("specialty", e.target.value)} maxLength={120} />
      </Field>
      {adv && (
        <>
          <Field label="Cabeçalho impresso — título" className="sm:col-span-2">
            <input className="inp" value={value.headerTitle ?? ""} onChange={(e) => set("headerTitle", e.target.value)} maxLength={200} placeholder="Ex.: SECRETARIA MUNICIPAL DE SAÚDE" />
          </Field>
          <Field label="Cabeçalho impresso — subtítulo" className="sm:col-span-2">
            <input className="inp" value={value.headerSubtitle ?? ""} onChange={(e) => set("headerSubtitle", e.target.value)} maxLength={200} placeholder="Ex.: Unidade de Saúde da Família ..." />
          </Field>
        </>
      )}
      {!avulso && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={!!value.agendaEnabled} onChange={(e) => set("agendaEnabled", e.target.checked)} /> Habilitar agenda neste ambiente
        </label>
      )}
      <label className="flex items-start gap-2 text-sm sm:col-span-2">
        <input type="checkbox" className="mt-1" checked={!!value.controlledRxEnabled} onChange={(e) => set("controlledRxEnabled", e.target.checked)} />
        <span>
          Habilitar receituário de controle especial
          <span className="block text-xs text-slate-500">Somente após conferir os requisitos legais (Portaria SVS/MS 344/98 e normas vigentes) para o serviço e o prescritor.</span>
        </span>
      </label>
    </div>
  );
}
