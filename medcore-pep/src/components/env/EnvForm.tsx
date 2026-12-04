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
  logoDataUrl?: string | null;
  logoPosition?: string;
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
      <Field label="Instituição / unidade (nome usado no texto do atestado)">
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
          <Field label="Logotipo do cabeçalho (opcional)" className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-3">
              {value.logoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={value.logoDataUrl} alt="Logotipo atual" className="h-14 max-w-[260px] rounded border border-mc-line bg-white object-contain p-1" data-testid="logo-preview" />
              ) : (
                <span className="text-xs text-slate-500">Sem logotipo: o cabeçalho usa o título em texto.</span>
              )}
              <label className="btn-sec cursor-pointer text-xs">
                {value.logoDataUrl ? "Trocar imagem" : "Enviar imagem"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" aria-label="Enviar logotipo" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) set("logoDataUrl", await reduzirLogo(f)); }} />
              </label>
              {value.logoDataUrl && <button type="button" className="btn-ghost text-xs text-red-700" onClick={() => set("logoDataUrl", null)}>Remover</button>}
              {value.logoDataUrl && (
                <select className="inp w-auto text-sm" aria-label="Posição do logotipo" value={value.logoPosition ?? "CENTRO"} onChange={(e) => set("logoPosition", e.target.value)}>
                  <option value="ESQUERDA">Logotipo à esquerda (menor)</option>
                  <option value="CENTRO">Logotipo centralizado</option>
                  <option value="DIREITA">Logotipo à direita (menor)</option>
                </select>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">Quando houver logotipo, ele substitui o título em texto no topo dos documentos impressos.</p>
          </Field>
        </>
      )}
      {!avulso && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={!!value.agendaEnabled} onChange={(e) => set("agendaEnabled", e.target.checked)} /> Habilitar agenda neste ambiente
        </label>
      )}
    </div>
  );
}

/** Reduz a imagem no navegador (máx. 1400 px de largura) para caber no cadastro do ambiente. */
async function reduzirLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => { const i = new Image(); i.onload = () => ok(i); i.onerror = err; i.src = url; });
    const scale = Math.min(1, 1400 / img.naturalWidth);
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    let out = c.toDataURL("image/png");
    if (out.length > 750_000) out = c.toDataURL("image/jpeg", 0.88);
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
