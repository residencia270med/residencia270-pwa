"use client";
import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, AlertTriangle } from "lucide-react";
import { api } from "@/lib/client/api";
import { Highlight, type Subject } from "./common";
import { localAtestado } from "@/lib/atestado";
import { useEnv } from "../env/EnvContext";
import { Apac, ConsultaForm, Encaminhamento, FolhaBranco, ResultadoExame, TermoConsentimento } from "./editors2";

// Editores dos modelos de documento. Cada editor recebe o conteúdo (JSON) e devolve alterações.
// Em documento fechado/cancelado ou sem permissão, ficam somente leitura.

export const EVOLUCAO_LIVRE_MODELO = "# HD\n\n# EM USO\n\n# HDA\n\n# EVOLUÇÃO\n\n# EXAME FÍSICO\n\n# EXAMES LAB\n\n# EXAMES IMAGEM\n\n# CONDUTA\n";

export function emptyContent(template: string): any {
  const hoje = new Date().toISOString().slice(0, 10);
  switch (template) {
    case "CONSULTA_PRIMEIRA":
      return { qphda: "", medicacoes: "", antecedentes: "", historiaFamiliar: "", exameFisico: "", hd: "", conduta: "" };
    case "CONSULTA_RETORNO":
      return { motivo: "", evolucao: "", medicacoes: "", adesao: "", exameFisico: "", hd: "", avaliacao: "", conduta: "" };
    case "FOLHA_BRANCO":
      return { texto: "" };
    case "RESULTADO_LAB":
      return { dataExame: hoje, horaExame: "", texto: "" };
    case "RESULTADO_IMAGEM":
      return { dataExame: hoje, horaExame: "", exame: "", texto: "" };
    case "ENCAMINHAMENTO":
      return { destino: "", servico: "", prioridade: "", motivo: "", resumo: "", hd: "", cid: "", cidDescricao: "", exames: "", tratamento: "", observacoes: "" };
    case "APAC":
      return { estabelecimento: "", cnes: "", procedimentoCodigo: "", procedimentoNome: "", quantidade: "1", secundarios: "", diagnostico: "", cid: "", cidDescricao: "", cidSecundario: "", cidCausas: "", justificativa: "", observacoes: "" };
    case "TERMO_CONSENTIMENTO":
      return { termoId: "", versao: "", campos: {}, complemento: "", representante: { ativo: false, nome: "", vinculo: "", cpf: "" } };
    case "EVOLUCAO_LIVRE":
      return { texto: EVOLUCAO_LIVRE_MODELO };
    case "EVOLUCAO_ESTRUTURADA":
      return { hipoteses: "", medicacoesEmUso: "", dispositivos: "", enfermagem: { pas: null, pad: null, fc: null, fr: null, temp: null, spo2: null, diurese: "", glicemia: null }, evolucao: "", exameFisico: "", condutas: "" };
    case "ADMISSAO":
      return { qp: "", hda: "", antecedentes: "", alergias: "", medicamentos: "", historiaFamiliarSocial: "", exameFisico: "", sinaisVitais: "", hipoteses: "", avaliacao: "", conduta: "", orientacoes: "" };
    case "SOLICITACAO_LAB":
    case "SOLICITACAO_IMAGEM":
      return { items: [], indicacao: "", observacoes: "" };
    case "RECEITUARIO":
    case "RECEITUARIO_ESPECIAL":
      return { texto: "", items: [] };
    case "ATESTADO":
      return { dias: null, dataInicio: new Date().toISOString().slice(0, 10), texto: "", cid: "", cidAutorizado: false };
    case "DECLARACAO_COMPARECIMENTO":
      return { data: new Date().toISOString().slice(0, 10), horaInicio: "", horaFim: "", finalidade: "consulta médica", acompanhante: "" };
    case "DOCUMENTO_RAPIDO":
      return { titulo: "", texto: "" };
    default:
      return {};
  }
}

type EdProps = { c: any; set: (c: any) => void; ro: boolean; subject: Subject; envId: string };

/** Caixa com título (como os quadros da evolução estruturada). */
export function Box({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`sheet-box ${className || ""}`}>
      <h3 className="sheet-title">{title}</h3>
      {children}
    </section>
  );
}

/** Área de texto que cresce com o conteúdo. */
export function Area({ value, onChange, ro, rows = 3, label, testid }: { value: string; onChange: (v: string) => void; ro: boolean; rows?: number; label: string; testid?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, rows * 22)}px`;
  }, [value, rows]);
  return (
    <textarea
      ref={ref}
      aria-label={label}
      data-testid={testid}
      className="area"
      rows={rows}
      value={value ?? ""}
      readOnly={ro}
      spellCheck
      lang="pt-BR"
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function TextBox({ title, k, c, set, ro, rows }: { title: string; k: string; rows?: number } & Omit<EdProps, "subject" | "envId">) {
  return (
    <Box title={title}>
      <Area label={title} value={c[k] ?? ""} onChange={(v) => set({ ...c, [k]: v })} ro={ro} rows={rows} testid={`f-${k}`} />
    </Box>
  );
}

export function EvolucaoLivre({ c, set, ro }: EdProps) {
  return (
    <Box title="Evolução">
      <Area label="Texto da evolução" value={c.texto ?? ""} onChange={(v) => set({ ...c, texto: v })} ro={ro} rows={22} testid="f-texto" />
    </Box>
  );
}

const ENF: [string, string, string][] = [
  ["pas", "PAS", "mmHg"],
  ["pad", "PAD", "mmHg"],
  ["fc", "FC", "bpm"],
  ["fr", "FR", "irpm"],
  ["temp", "T", "°C"],
  ["spo2", "SpO₂", "%"],
  ["glicemia", "Glicemia capilar", "mg/dL"],
];

export function EvolucaoEstruturada({ c, set, ro }: EdProps) {
  const enf = c.enfermagem ?? {};
  const setEnf = (k: string, v: unknown) => set({ ...c, enfermagem: { ...enf, [k]: v } });
  return (
    <div className="space-y-2">
      <TextBox title="Hipóteses diagnósticas" k="hipoteses" c={c} set={set} ro={ro} />
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <TextBox title="Medicações em uso" k="medicacoesEmUso" c={c} set={set} ro={ro} />
        <TextBox title="Dispositivos" k="dispositivos" c={c} set={set} ro={ro} />
      </div>
      <Box title="Sinais vitais">
        <div className="grid grid-cols-2 gap-2 p-2 sm:grid-cols-4 lg:grid-cols-8">
          {ENF.map(([k, l, u]) => (
            <label key={k} className="text-[11px] font-semibold uppercase text-slate-600">
              {l}
              <div className="flex items-center gap-1">
                <input className="inp px-1.5 py-1" inputMode="decimal" value={enf[k] ?? ""} readOnly={ro} onChange={(e) => setEnf(k, e.target.value === "" ? null : e.target.value)} aria-label={l} />
                <span className="text-[10px] font-normal normal-case text-slate-500">{u}</span>
              </div>
            </label>
          ))}
          <label className="text-[11px] font-semibold uppercase text-slate-600">
            Diurese
            <input className="inp px-1.5 py-1" value={enf.diurese ?? ""} readOnly={ro} onChange={(e) => setEnf("diurese", e.target.value)} aria-label="Diurese" />
          </label>
        </div>
      </Box>
      <TextBox title="Evolução" k="evolucao" c={c} set={set} ro={ro} rows={6} />
      <TextBox title="Exame físico" k="exameFisico" c={c} set={set} ro={ro} rows={5} />
      <TextBox title="Condutas" k="condutas" c={c} set={set} ro={ro} rows={5} />
    </div>
  );
}

const ADM: [string, string, number][] = [
  ["qp", "Queixa principal", 2],
  ["hda", "História da doença atual", 6],
  ["antecedentes", "Antecedentes pessoais", 3],
  ["alergias", "Alergias", 2],
  ["medicamentos", "Medicamentos em uso", 3],
  ["historiaFamiliarSocial", "História familiar e social", 3],
  ["sinaisVitais", "Sinais vitais", 2],
  ["exameFisico", "Exame físico", 5],
  ["hipoteses", "Hipóteses diagnósticas", 3],
  ["avaliacao", "Avaliação", 3],
  ["conduta", "Conduta", 4],
  ["orientacoes", "Orientações", 3],
];

export function Admissao(p: EdProps) {
  return <div className="space-y-2">{ADM.map(([k, t, r]) => <TextBox key={k} title={t} k={k} rows={r} c={p.c} set={p.set} ro={p.ro} />)}</div>;
}

// ---------------- Solicitação de exames ----------------

type CatItem = { id: string; name: string; modality: string | null };
const MODALIDADE: Record<string, string> = { RX: "Raio-X", USG: "Ultrassom", TC: "Tomografia", RM: "Ressonância", ECO: "Ecocardiograma", MN: "Medicina nuclear", END: "Endoscopia", FUNC: "Exame funcional", CARDIO: "Cardiologia", DENS: "Densitometria" };

function ExamSearch({ category, onPick }: { category: "LABORATORIAL" | "IMAGEM"; onPick: (i: { catalogId: string | null; name: string; modality?: string }) => void }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<CatItem[]>([]);
  const [hi, setHi] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (q.trim().length < 2) return setOpts([]);
    const h = setTimeout(() => api<CatItem[]>(`/api/catalog/exams?category=${category}&q=${encodeURIComponent(q.normalize("NFC"))}`).then((r) => { setOpts(r); setHi(0); setOpen(true); }).catch(() => {}), 180);
    return () => clearTimeout(h);
  }, [q, category]);
  const pick = (o: CatItem | null) => {
    if (o) onPick({ catalogId: o.id, name: o.name, modality: o.modality ?? "" });
    else if (q.trim()) onPick({ catalogId: null, name: q.trim().normalize("NFC") });
    setQ("");
    setOpts([]);
    setOpen(false);
  };
  return (
    <div className="relative">
      <input
        className="inp"
        placeholder={category === "IMAGEM" ? "Digite o exame de imagem (ex.: ultrassonografia, tomografia)" : "Digite o exame (ex.: hemograma, creatinina)"}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, opts.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
          else if (e.key === "Enter") { e.preventDefault(); pick(opts[hi] ?? null); }
          else if (e.key === "Escape") setOpen(false);
        }}
        aria-label="Buscar exame"
        role="combobox"
        aria-expanded={open}
        data-testid="exam-search"
      />
      {open && q.trim().length >= 2 && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded border border-mc-line bg-white text-sm shadow-lg" role="listbox">
          {opts.map((o, i) => (
            <li key={o.id} role="option" aria-selected={i === hi}>
              <button type="button" className={`block w-full px-3 py-1.5 text-left ${i === hi ? "bg-mc-sel text-white" : "hover:bg-mc-sky"}`} onMouseDown={(e) => { e.preventDefault(); pick(o); }}>
                <Highlight text={o.name} q={q} />
                {o.modality && <span className={`ml-2 text-xs ${i === hi ? "text-sky-100" : "text-slate-500"}`}>{MODALIDADE[o.modality] ?? o.modality}</span>}
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="block w-full border-t border-mc-line px-3 py-1.5 text-left text-xs text-slate-600 hover:bg-mc-sky" onMouseDown={(e) => { e.preventDefault(); pick(null); }}>
              Incluir “{q.trim()}” como texto livre (fora do catálogo)
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

export function SolicitacaoExames({ c, set, ro, category }: EdProps & { category: "LABORATORIAL" | "IMAGEM" }) {
  const items: any[] = c.items ?? [];
  const upd = (i: number, k: string, v: unknown) => set({ ...c, items: items.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });
  const add = (it: { catalogId: string | null; name: string; modality?: string }) => {
    if (items.some((x) => x.name === it.name)) return;
    set({ ...c, items: [...items, { ...it, quantity: 1, urgent: false, observation: "", region: "", contrast: false, modality: it.modality ?? "" }] });
  };
  return (
    <div className="space-y-2">
      {!ro && <ExamSearch category={category} onPick={add} />}
      <Box title={`Exames solicitados (${items.length})`}>
        {items.length === 0 ? (
          <p className="p-3 text-sm text-slate-500">Nenhum exame incluído.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase text-slate-600">
                <tr>
                  <th className="px-2 py-1 w-8">Nº</th>
                  <th className="px-2 py-1">Exame</th>
                  <th className="px-2 py-1 w-16">Qtd.</th>
                  <th className="px-2 py-1 w-20">Urgente</th>
                  {category === "IMAGEM" && <th className="px-2 py-1">Região / contraste</th>}
                  <th className="px-2 py-1">Observação</th>
                  {!ro && <th className="w-8" />}
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i} className="border-t border-mc-line align-top" data-testid="exam-row">
                    <td className="px-2 py-1.5 text-slate-500">{i + 1}</td>
                    <td className="px-2 py-1.5 font-medium">
                      {it.name}
                      {!it.catalogId && <span className="ml-1 text-[10px] font-normal text-amber-700">(texto livre)</span>}
                    </td>
                    <td className="px-2 py-1"><input className="inp px-1 py-0.5" type="number" min={1} max={99} value={it.quantity} readOnly={ro} onChange={(e) => upd(i, "quantity", Number(e.target.value) || 1)} aria-label="Quantidade" /></td>
                    <td className="px-2 py-1.5"><input type="checkbox" checked={!!it.urgent} disabled={ro} onChange={(e) => upd(i, "urgent", e.target.checked)} aria-label="Urgente" /></td>
                    {category === "IMAGEM" && (
                      <td className="px-2 py-1">
                        <input className="inp mb-1 px-1 py-0.5" placeholder="Região / lateralidade" value={it.region ?? ""} readOnly={ro} onChange={(e) => upd(i, "region", e.target.value)} aria-label="Região" />
                        <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!!it.contrast} disabled={ro} onChange={(e) => upd(i, "contrast", e.target.checked)} /> Com contraste</label>
                      </td>
                    )}
                    <td className="px-2 py-1"><input className="inp px-1 py-0.5" value={it.observation ?? ""} readOnly={ro} onChange={(e) => upd(i, "observation", e.target.value)} aria-label="Observação" /></td>
                    {!ro && (
                      <td className="px-1 py-1">
                        <button type="button" className="rounded p-1 text-red-700 hover:bg-red-50" onClick={() => set({ ...c, items: items.filter((_, j) => j !== i) })} aria-label={`Remover ${it.name}`}><Trash2 className="h-4 w-4" /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Box>
      <TextBox title="Indicação clínica / justificativa" k="indicacao" c={c} set={set} ro={ro} rows={2} />
      <TextBox title="Observações" k="observacoes" c={c} set={set} ro={ro} rows={2} />
    </div>
  );
}

// ---------------- Receituário ----------------

export function Receituario({ c, set, ro, especial }: EdProps & { especial?: boolean }) {
  const items: any[] = c.items ?? [];
  return (
    <div className="space-y-3">
      {especial && (
        <div className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50 p-2 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <b>Receita de controle especial (receita branca, em 2 vias)</b> — Portaria SVS/MS 344/1998. Use para medicamentos das listas C1, C5 e adendos (ex.: antidepressivos, anticonvulsivantes) e, pela RDC 471/2021, para antimicrobianos. A impressão sai com 1ª via (farmácia) e 2ª via (paciente) e os quadros de identificação do comprador e do fornecedor.
            <br />Escreva a quantidade também <b>por extenso</b>. As notificações de receita <b>A (amarela)</b> e <b>B (azul)</b> e a de retinoides/talidomida usam talonário numerado fornecido pela Vigilância Sanitária e não podem ser emitidas pelo sistema.
          </div>
        </div>
      )}
      {items.length > 0 && (
        <section className="form-box">
          <h3 className="form-box-t">Itens de versão anterior do modelo</h3>
          <ol className="list-decimal space-y-1 p-2 pl-7 text-sm">{items.map((it, i) => <li key={i}><b>{it.medicamento}</b> {it.via} {it.quantidade} — {it.posologia}</li>)}</ol>
        </section>
      )}
      <section className="form-box">
        <h3 className="form-box-t">Prescrição</h3>
        <Area label="Prescrição" value={c.texto ?? ""} onChange={(v) => set({ ...c, texto: v })} ro={ro} rows={18} testid="f-texto" />
      </section>
    </div>
  );
}

// ---------------- Atestado / Declaração ----------------

type Cid = { code: string; description: string };

function CidPicker({ value, onChange, ro }: { value: string; onChange: (code: string, desc?: string) => void; ro: boolean }) {
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<Cid[]>([]);
  useEffect(() => {
    if (q.trim().length < 2) return setOpts([]);
    const h = setTimeout(() => api<Cid[]>(`/api/catalog/cid?q=${encodeURIComponent(q.normalize("NFC"))}`).then(setOpts).catch(() => {}), 200);
    return () => clearTimeout(h);
  }, [q]);
  if (ro) return <span className="font-semibold">{value || "—"}</span>;
  return (
    <div className="relative">
      <div className="flex gap-1">
        <input className="inp" placeholder="Buscar CID-10 por código ou descrição" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar CID" data-testid="cid-search" />
        {value && <span className="flex items-center whitespace-nowrap rounded bg-mc-sky px-2 text-sm font-semibold">{value} <button type="button" className="ml-1 text-red-700" onClick={() => onChange("")} aria-label="Remover CID">×</button></span>}
      </div>
      {opts.length > 0 && (
        <ul data-testid="cid-opcoes" className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded border border-mc-line bg-white text-sm shadow-lg">
          {opts.map((o) => (
            <li key={o.code}>
              <button type="button" className="block w-full px-3 py-1.5 text-left hover:bg-mc-sky" onClick={() => { onChange(o.code, o.description); setQ(""); setOpts([]); }}>
                <b>{o.code}</b> — <Highlight text={o.description} q={q} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export { CidPicker };

export function Atestado({ c, set, ro, subject }: EdProps) {
  const nome = subject.kind === "patient" ? subject.patient.fullName : subject.avulso.subjectName || "__________";
  const { env } = useEnv();
  const la = localAtestado(env);
  return (
    <div className="space-y-2">
      <Box title="Atestado médico">
        <div className="space-y-3 p-3 text-[15px] leading-8">
          <p>
            Atesto, para os devidos fins, que <b>{nome}</b> {la.antes}{la.local ? <> <b>{la.local}</b></> : null} nesta data, devendo permanecer afastado(a) de suas atividades por{" "}
            <input className="inp inline-block w-16 px-1 py-0.5 text-center" inputMode="numeric" value={c.dias ?? ""} readOnly={ro} onChange={(e) => set({ ...c, dias: e.target.value === "" ? null : e.target.value.replace(/\D/g, "") })} aria-label="Dias de afastamento" data-testid="f-dias" />{" "}
            dia(s), a partir de{" "}
            <input type="date" className="inp inline-block w-40 px-1 py-0.5" value={c.dataInicio ?? ""} readOnly={ro} onChange={(e) => set({ ...c, dataInicio: e.target.value })} aria-label="Data de início" />.
          </p>
          <div className="rounded border border-mc-line bg-slate-50 p-2 text-sm leading-normal">
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={!!c.cidAutorizado} disabled={ro} onChange={(e) => set({ ...c, cidAutorizado: e.target.checked, cid: e.target.checked ? c.cid : "" })} />
              <span>O(a) paciente autorizou expressamente a inclusão do diagnóstico (CID) no atestado.</span>
            </label>
            {c.cidAutorizado && <div className="mt-2"><CidPicker value={c.cid ?? ""} onChange={(code) => set({ ...c, cid: code })} ro={ro} /></div>}
          </div>
        </div>
      </Box>
      <TextBox title="Texto complementar (opcional)" k="texto" c={c} set={set} ro={ro} rows={3} />
    </div>
  );
}

export function Declaracao({ c, set, ro, subject }: EdProps) {
  const nome = subject.kind === "patient" ? subject.patient.fullName : subject.avulso.subjectName || "__________";
  const f = (k: string, type: string, w: string, label: string) => (
    <input type={type} className={`inp inline-block ${w} px-1 py-0.5`} value={c[k] ?? ""} readOnly={ro} onChange={(e) => set({ ...c, [k]: e.target.value })} aria-label={label} />
  );
  return (
    <Box title="Declaração de comparecimento">
      <div className="space-y-3 p-3 text-[15px] leading-9">
        <p>
          Declaro, para os devidos fins, que <b>{nome}</b> compareceu a este serviço no dia {f("data", "date", "w-40", "Data")} das {f("horaInicio", "time", "w-28", "Hora de início")} às {f("horaFim", "time", "w-28", "Hora de término")}, para {f("finalidade", "text", "w-64", "Finalidade")}.
        </p>
        <p className="text-sm">Acompanhante (opcional): {f("acompanhante", "text", "w-72", "Acompanhante")}</p>
      </div>
    </Box>
  );
}

export function DocumentoRapido({ c, set, ro }: EdProps) {
  return (
    <div className="space-y-2">
      <Box title="Título do documento">
        <input className="area font-semibold" value={c.titulo ?? ""} readOnly={ro} onChange={(e) => set({ ...c, titulo: e.target.value })} aria-label="Título" maxLength={200} placeholder="Ex.: Relatório médico, Encaminhamento..." />
      </Box>
      <TextBox title="Texto" k="texto" c={c} set={set} ro={ro} rows={16} />
    </div>
  );
}

export function AtendimentoAvulso({ c, set, ro }: EdProps) {
  const id = c.identificacao ?? { nome: "", cpf: "", nascimento: "" };
  const setId = (k: string, v: string) => set({ ...c, identificacao: { ...id, [k]: v } });
  return (
    <div className="space-y-2">
      <Box title="Identificação disponível">
        <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-[2fr_1fr_1fr]">
          <input className="inp" placeholder="Nome (como informado)" value={id.nome} readOnly={ro} onChange={(e) => setId("nome", e.target.value)} aria-label="Nome" data-testid="f-nome" />
          <input className="inp" placeholder="CPF (opcional)" value={id.cpf} readOnly={ro} onChange={(e) => setId("cpf", e.target.value)} aria-label="CPF" />
          <input className="inp" type="date" value={id.nascimento} readOnly={ro} onChange={(e) => setId("nascimento", e.target.value)} aria-label="Nascimento" />
        </div>
      </Box>
      {(
        [
          ["motivo", "Motivo do atendimento", 2],
          ["historia", "História", 4],
          ["avaliacao", "Avaliação / exame", 4],
          ["hipoteses", "Hipóteses", 2],
          ["conduta", "Conduta", 3],
          ["justificativas", "Justificativas", 2],
          ["orientacoes", "Orientações", 2],
          ["observacoes", "Observações", 2],
        ] as [string, string, number][]
      ).map(([k, t, r]) => <TextBox key={k} title={t} k={k} rows={r} c={c} set={set} ro={ro} />)}
    </div>
  );
}

export function Retificacao({ c, set, ro }: EdProps) {
  return <TextBox title="Texto da retificação (adendo ao documento original)" k="texto" c={c} set={set} ro={ro} rows={8} />;
}

export function Editor(props: EdProps & { template: string }) {
  switch (props.template) {
    case "CONSULTA_PRIMEIRA": return <ConsultaForm {...props} template="CONSULTA_PRIMEIRA" />;
    case "CONSULTA_RETORNO": return <ConsultaForm {...props} template="CONSULTA_RETORNO" />;
    case "FOLHA_BRANCO": return <FolhaBranco {...props} />;
    case "RESULTADO_LAB": return <ResultadoExame {...props} />;
    case "RESULTADO_IMAGEM": return <ResultadoExame {...props} imagem />;
    case "ENCAMINHAMENTO": return <Encaminhamento {...props} />;
    case "APAC": return <Apac {...props} />;
    case "TERMO_CONSENTIMENTO": return <TermoConsentimento {...props} />;
    case "EVOLUCAO_LIVRE": return <EvolucaoLivre {...props} />;
    case "EVOLUCAO_ESTRUTURADA": return <EvolucaoEstruturada {...props} />;
    case "ADMISSAO": return <Admissao {...props} />;
    case "SOLICITACAO_LAB": return <SolicitacaoExames {...props} category="LABORATORIAL" />;
    case "SOLICITACAO_IMAGEM": return <SolicitacaoExames {...props} category="IMAGEM" />;
    case "RECEITUARIO": return <Receituario {...props} />;
    case "RECEITUARIO_ESPECIAL": return <Receituario {...props} especial />;
    case "ATESTADO": return <Atestado {...props} />;
    case "DECLARACAO_COMPARECIMENTO": return <Declaracao {...props} />;
    case "DOCUMENTO_RAPIDO": return <DocumentoRapido {...props} />;
    case "ATENDIMENTO_AVULSO": return <AtendimentoAvulso {...props} />;
    case "RETIFICACAO": return <Retificacao {...props} />;
    default: return <p className="p-4 text-sm">Modelo desconhecido.</p>;
  }
}
