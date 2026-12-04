"use client";
import { useEffect, useRef } from "react";
import { AlertTriangle, Heading1, Heading2, List, ListPlus, Info } from "lucide-react";
import { fmtCpf, fmtDate } from "@/lib/client/api";
import { useMe } from "../AppShell";
import { useEnv } from "../env/EnvContext";
import { CLASSIFICACAO_LABEL, PASTAS, TERMOS, preencherTermo, termoById } from "@/lib/termos";
import { Area, Box, CidPicker } from "./editors";
import type { Subject } from "./common";

type EdProps = { c: any; set: (c: any) => void; ro: boolean; subject: Subject; envId: string };

// ---------------- Consulta médica (modelos ambulatoriais) ----------------

export const CONSULTA_PRIMEIRA_CAMPOS: [string, string][] = [
  ["qp", "Queixa principal (QP)"],
  ["hda", "História da doença atual (HDA)"],
  ["hd", "Hipóteses diagnósticas (HD)"],
  ["antecedentes", "Antecedentes pessoais e comorbidades"],
  ["antecedentesCirurgicosAlergicos", "Antecedentes cirúrgicos e alérgicos"],
  ["medicacoes", "Medicações em uso"],
  ["historiaFamiliar", "História familiar"],
  ["exameFisico", "Exame físico"],
  ["avaliacao", "Avaliação clínica"],
  ["conduta", "Conduta / plano terapêutico"],
  ["orientacoes", "Orientações e seguimento"],
];

export const CONSULTA_RETORNO_CAMPOS: [string, string][] = [
  ["motivo", "Motivo do retorno"],
  ["evolucao", "Evolução desde a última consulta"],
  ["medicacoes", "Medicações em uso"],
  ["adesao", "Adesão e resposta ao tratamento"],
  ["exameFisico", "Exame físico"],
  ["hd", "Hipóteses diagnósticas / diagnóstico atual"],
  ["avaliacao", "Avaliação clínica"],
  ["conduta", "Conduta / plano terapêutico"],
];

/** Campo retirado do retorno: só reaparece (no fim) em consultas antigas que já o tinham preenchido. */
export const RETORNO_LEGADO: [string, string] = ["orientacoes", "Orientações e próximo retorno"];

// Altura inicial (linhas) de cada caixa; todas crescem com o texto. Retorno com o mesmo espaço da primeira consulta.
// Espaçamento escolhido pelo usuário: caixas grandes (≥ 6 linhas) na primeira consulta e no retorno.
const ROWS: Record<string, number> = { hda: 8, evolucao: 8 };

function FormBox({ n, title, k, c, set, ro }: { n: number; title: string; k: string } & Pick<EdProps, "c" | "set" | "ro">) {
  return (
    <section className="form-box">
      <h3 className="form-box-t">{String(n).padStart(2, "0")}. {title}</h3>
      <Area label={title} value={c[k] ?? ""} onChange={(v) => set({ ...c, [k]: v })} ro={ro} rows={ROWS[k] ?? 6} testid={`f-${k}`} />
    </section>
  );
}

export function ConsultaForm({ campos, ...p }: EdProps & { campos: [string, string][] }) {
  const lista = campos === CONSULTA_RETORNO_CAMPOS && String(p.c[RETORNO_LEGADO[0]] ?? "").trim() ? [...campos, RETORNO_LEGADO] : campos;
  return (
    <div className="space-y-3">
      {lista.map(([k, t], i) => <FormBox key={k} n={i + 1} title={t} k={k} c={p.c} set={p.set} ro={p.ro} />)}
    </div>
  );
}

// Roteiro opcional descrito pelo usuário. Os itens de exames aqui são só títulos de texto livre;
// os resultados continuam nos módulos próprios (Resultados / Solicitar exames).
export const ROTEIRO_LIVRE = "# HD\n\n# EM USO\n\n# HDA\n\n# EVOLUÇÃO\n\n# EXAME FÍSICO\n\n# EXAMES LABORATORIAIS\n\n# EXAMES DE IMAGEM\n\n# CONDUTA\n";

/** Folha em branco: texto livre com títulos (#), subtítulos (##) e listas (-). */
export function FolhaBranco({ c, set, ro }: EdProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const value: string = c.texto ?? "";
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(el.scrollHeight, 24 * 22)}px`;
  }, [value]);
  function insert(prefix: string, block = false) {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const next = block ? value.slice(0, start) + prefix + value.slice(start) : value.slice(0, lineStart) + prefix + value.slice(lineStart);
    set({ ...c, texto: next });
    requestAnimationFrame(() => {
      el.focus();
      const pos = (block ? start : start) + prefix.length;
      el.setSelectionRange(pos, pos);
    });
  }
  function negrito() {
    const el = ref.current;
    if (!el) return;
    const a = el.selectionStart ?? value.length;
    const b = el.selectionEnd ?? a;
    const sel = value.slice(a, b) || "texto";
    set({ ...c, texto: value.slice(0, a) + `**${sel}**` + value.slice(b) });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + 2, a + 2 + sel.length);
    });
  }
  return (
    <section className="form-box">
      {!ro && (
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-400 bg-slate-50 px-2 py-1.5">
          <button type="button" className="btn-sec px-2 py-1 text-xs font-bold" onClick={negrito} title="Negrito: selecione o texto e clique (fica **assim** no editor e em negrito na impressão)">N</button>
          <button type="button" className="btn-sec px-2 py-1 text-xs" onClick={() => insert("# ")} title="Transforma a linha em título"><Heading1 className="h-3.5 w-3.5" /> Título</button>
          <button type="button" className="btn-sec px-2 py-1 text-xs" onClick={() => insert("## ")} title="Transforma a linha em subtítulo"><Heading2 className="h-3.5 w-3.5" /> Subtítulo</button>
          <button type="button" className="btn-sec px-2 py-1 text-xs" onClick={() => insert("- ")} title="Item de lista"><List className="h-3.5 w-3.5" /> Lista</button>
          <button type="button" className="btn-sec px-2 py-1 text-xs" onClick={() => insert((value && !value.endsWith("\n") ? "\n" : "") + ROTEIRO_LIVRE, true)} title="Insere o roteiro # HD, # EM USO, # HDA..."><ListPlus className="h-3.5 w-3.5" /> Inserir roteiro (# HD, # HDA...)</button>
          <span className="ml-auto text-[11px] text-slate-500">Linhas com # viram título; ## subtítulo; - lista; **texto** negrito.</span>
        </div>
      )}
      <textarea
        ref={ref}
        aria-label="Texto do documento"
        data-testid="f-texto"
        className="area min-h-[60vh]"
        value={value}
        readOnly={ro}
        spellCheck
        lang="pt-BR"
        onChange={(e) => set({ ...c, texto: e.target.value })}
        placeholder={ro ? "" : "Escreva livremente. Use os botões acima para títulos, subtítulos e listas."}
      />
    </section>
  );
}

// ---------------- Resultados de exames ----------------

export function ResultadoExame({ c, set, ro, imagem }: EdProps & { imagem?: boolean }) {
  return (
    <div className="space-y-3">
      <section className="form-box">
        <h3 className="form-box-t">Data e horário do exame</h3>
        <div className="flex flex-wrap items-end gap-3 p-2">
          <label className="text-[11px] font-semibold uppercase text-slate-600">Data do exame *<input type="date" className="inp mt-0.5 w-44" value={c.dataExame ?? ""} readOnly={ro} onChange={(e) => set({ ...c, dataExame: e.target.value })} aria-label="Data do exame" /></label>
          <label className="text-[11px] font-semibold uppercase text-slate-600">Horário<input type="time" className="inp mt-0.5 w-32" value={c.horaExame ?? ""} readOnly={ro} onChange={(e) => set({ ...c, horaExame: e.target.value })} aria-label="Horário do exame" /></label>
          {imagem && <label className="min-w-[16rem] flex-1 text-[11px] font-semibold uppercase text-slate-600">Exame<input className="inp mt-0.5" value={c.exame ?? ""} readOnly={ro} onChange={(e) => set({ ...c, exame: e.target.value })} placeholder="Ex.: Tomografia de abdome total" aria-label="Exame" /></label>}
        </div>
      </section>
      <section className="form-box">
        <h3 className="form-box-t">{imagem ? "Laudo / resultado" : "Resultados"}</h3>
        <Area label="Resultados" value={c.texto ?? ""} onChange={(v) => set({ ...c, texto: v })} ro={ro} rows={14} testid="f-texto" />
      </section>
      {!ro && <p className="text-xs text-slate-500">Esqueceu algum resultado depois de fechar? Cancele o registro e use “Copiar para corrigir”: um novo rascunho idêntico é aberto para você completar e fechar de novo.</p>}
    </div>
  );
}

// ---------------- Encaminhamento ----------------

export function Encaminhamento({ c, set, ro }: EdProps) {
  const f = (k: string, label: string, ph?: string) => (
    <label className="text-[11px] font-semibold uppercase text-slate-600">{label}<input className="inp mt-0.5 normal-case" value={c[k] ?? ""} readOnly={ro} onChange={(e) => set({ ...c, [k]: e.target.value })} placeholder={ph} aria-label={label} /></label>
  );
  let n = 0;
  const box = (k: string, t: string, rows = 4) => (
    <section className="form-box" key={k}>
      <h3 className="form-box-t">{String(++n).padStart(2, "0")}. {t}</h3>
      <Area label={t} value={c[k] ?? ""} onChange={(v) => set({ ...c, [k]: v })} ro={ro} rows={rows} testid={`f-${k}`} />
    </section>
  );
  return (
    <div className="space-y-3">
      <section className="form-box">
        <h3 className="form-box-t">Destino do encaminhamento</h3>
        <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-[2fr_2fr_1fr]">
          {f("destino", "Especialidade / serviço *", "Ex.: Cardiologia")}
          {f("servico", "Unidade de destino (opcional)", "Ex.: Policlínica, CEM, hospital")}
          <label className="text-[11px] font-semibold uppercase text-slate-600">Prioridade
            <select className="inp mt-0.5" value={c.prioridade ?? ""} disabled={ro} onChange={(e) => set({ ...c, prioridade: e.target.value })} aria-label="Prioridade">
              <option value="">—</option><option value="Eletivo">Eletivo</option><option value="Prioritário">Prioritário</option><option value="Urgente">Urgente</option>
            </select>
          </label>
        </div>
      </section>
      {box("motivo", "Motivo do encaminhamento", 3)}
      {box("resumo", "Resumo clínico (história e exame físico)", 6)}
      <section className="form-box">
        <h3 className="form-box-t">{String(++n).padStart(2, "0")}. Hipóteses diagnósticas e CID-10</h3>
        <Area label="Hipóteses diagnósticas" value={c.hd ?? ""} onChange={(v) => set({ ...c, hd: v })} ro={ro} rows={3} testid="f-hd" />
        <div className="border-t border-slate-300 p-2"><span className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">CID-10</span><CidPicker value={c.cid ?? ""} onChange={(code, desc) => set({ ...c, cid: code, cidDescricao: desc ?? "" })} ro={ro} />{c.cidDescricao && <span className="mt-1 block text-xs text-slate-600">{c.cidDescricao}</span>}</div>
      </section>
      {box("exames", "Exames realizados (resultados relevantes)", 4)}
      {box("tratamento", "Tratamento em uso / realizado", 3)}
      {box("observacoes", "Observações", 2)}
    </div>
  );
}

// ---------------- Laudo APAC (SUS) ----------------

export function Apac({ c, set, ro, subject }: EdProps) {
  const { env } = useEnv();
  const p = subject.kind === "patient" ? subject.patient : null;
  const faltando = p ? [!p.cns && "Cartão Nacional de Saúde (CNS)", !p.motherName && "nome da mãe", !p.address && "endereço"].filter(Boolean) : [];
  const f = (k: string, label: string, ph?: string, cls = "") => (
    <label className={`text-[11px] font-semibold uppercase text-slate-600 ${cls}`}>{label}<input className="inp mt-0.5 normal-case" value={c[k] ?? ""} readOnly={ro} onChange={(e) => set({ ...c, [k]: e.target.value })} placeholder={ph} aria-label={label} /></label>
  );
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 rounded border border-sky-300 bg-sky-50 p-2 text-xs text-sky-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Campos do Laudo para Solicitação/Autorização de Procedimento Ambulatorial (APAC) do SUS. O código do procedimento é o da Tabela SIGTAP. Confira se a sua secretaria de saúde exige o formulário próprio impresso.</span>
      </div>
      {!ro && faltando.length > 0 && (
        <div className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Faltam no cadastro do paciente: {faltando.join(", ")}. Complete em “Cadastro” para que saiam no laudo.
        </div>
      )}
      <section className="form-box">
        <h3 className="form-box-t">Estabelecimento de saúde solicitante</h3>
        <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-[3fr_1fr]">
          {f("estabelecimento", "Nome do estabelecimento", env.institution || env.name)}
          {f("cnes", "CNES")}
        </div>
      </section>
      <section className="form-box">
        <h3 className="form-box-t">Procedimento solicitado</h3>
        <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-[1fr_3fr_0.7fr]">
          {f("procedimentoCodigo", "Código (SIGTAP)", "00.00.00.000-0")}
          {f("procedimentoNome", "Nome do procedimento principal *", "Ex.: Ressonância magnética de crânio")}
          {f("quantidade", "Qtde.", "1")}
        </div>
        <div className="border-t border-slate-300">
          <div className="px-2 pt-1 text-[11px] font-semibold uppercase text-slate-600">Procedimentos secundários (código, nome e quantidade)</div>
          <Area label="Procedimentos secundários" value={c.secundarios ?? ""} onChange={(v) => set({ ...c, secundarios: v })} ro={ro} rows={2} />
        </div>
      </section>
      <section className="form-box">
        <h3 className="form-box-t">Justificativa do(s) procedimento(s)</h3>
        <div className="p-2">
          <span className="text-[11px] font-semibold uppercase text-slate-600">Descrição do diagnóstico</span>
          <Area label="Descrição do diagnóstico" value={c.diagnostico ?? ""} onChange={(v) => set({ ...c, diagnostico: v })} ro={ro} rows={2} />
        </div>
        <div className="grid grid-cols-1 gap-2 border-t border-slate-300 p-2 sm:grid-cols-3">
          <div><span className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">CID-10 principal *</span><CidPicker value={c.cid ?? ""} onChange={(code, desc) => set({ ...c, cid: code, cidDescricao: desc ?? "" })} ro={ro} /></div>
          <div><span className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">CID-10 secundário</span><CidPicker value={c.cidSecundario ?? ""} onChange={(code) => set({ ...c, cidSecundario: code })} ro={ro} /></div>
          <div><span className="mb-1 block text-[11px] font-semibold uppercase text-slate-600">CID-10 causas associadas</span><CidPicker value={c.cidCausas ?? ""} onChange={(code) => set({ ...c, cidCausas: code })} ro={ro} /></div>
        </div>
        <div className="border-t border-slate-300">
          <div className="px-2 pt-1 text-[11px] font-semibold uppercase text-slate-600">Observações / justificativa clínica *</div>
          <Area label="Justificativa" value={c.justificativa ?? ""} onChange={(v) => set({ ...c, justificativa: v })} ro={ro} rows={6} testid="f-justificativa" />
        </div>
      </section>
    </div>
  );
}

// ---------------- Termo de consentimento ----------------

export function isMinor(birth: string) {
  const b = new Date(birth + "T12:00:00");
  const n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return age < 18;
}

export function dadosDoTermo(subject: Subject, me: { fullName: string; councilType?: string | null; councilNumber?: string | null; councilUf?: string | null }, campos: Record<string, string>, rep?: { ativo?: boolean; nome?: string }) {
  const p = subject.kind === "patient" ? subject.patient : null;
  const base = p ? p.fullName : subject.kind === "avulso" ? subject.avulso.subjectName ?? "" : "";
  return {
    nome: rep?.ativo && rep.nome ? `${rep.nome}, representante legal de ${base}` : base,
    cpf: p?.cpf ? fmtCpf(p.cpf) : "",
    nascimento: p ? fmtDate(p.birthDate) : "",
    idade: p?.age ?? "",
    endereco: p?.address ?? "",
    cidade: p?.municipality ?? "",
    uf: p?.uf ?? "",
    medico: me.fullName,
    crm: me.councilNumber ? `${me.councilType ?? "CRM"} ${me.councilNumber}${me.councilUf ? `/${me.councilUf}` : ""}` : "",
    campos,
  };
}

export function TermoConsentimento({ c, set, ro, subject }: EdProps) {
  const me = useMe();
  const t = c.termoId ? termoById(c.termoId) : null;
  const campos: Record<string, string> = c.campos ?? {};
  const rep = c.representante ?? { ativo: false, nome: "", vinculo: "", cpf: "" };
  const p = subject.kind === "patient" ? subject.patient : null;
  const menor = p ? isMinor(p.birthDate) : false;

  useEffect(() => {
    // Paciente menor de idade: sugere o representante legal do cadastro (sem presumir acompanhante).
    if (!ro && t && menor && !rep.ativo && !rep.nome && p?.legalRepName) {
      set({ ...c, representante: { ativo: true, nome: p.legalRepName, vinculo: p.legalRepRelation ?? "", cpf: p.legalRepCpf ?? "" } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.termoId]);

  if (!t) {
    if (ro) return <p className="p-4 text-sm">Termo não encontrado na biblioteca.</p>;
    return (
      <section className="form-box">
        <h3 className="form-box-t">Biblioteca de termos — escolha o termo</h3>
        <div className="space-y-3 p-2">
          {Object.entries(PASTAS).map(([pasta, nome]) => {
            const lista = TERMOS.filter((x) => x.pasta === pasta);
            if (!lista.length) return null;
            return (
              <div key={pasta}>
                <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">{nome}</div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {lista.map((x) => (
                    <button key={x.id} type="button" className="rounded border border-mc-line bg-white p-3 text-left hover:border-mc-blue hover:bg-mc-sky" onClick={() => set({ ...c, termoId: x.id, versao: x.versao, campos: {} })} data-testid="termo-opcao">
                      <div className="text-sm font-semibold text-mc-navy">{x.nome}</div>
                      <div className="mt-0.5 text-xs text-slate-600">{x.origem}</div>
                      <div className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${x.classificacao === "PENDENTE" ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-900"}`}>{CLASSIFICACAO_LABEL[x.classificacao]}</div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <p className="text-xs text-slate-500">Termos ainda não localizados em fonte confiável aparecem como pendentes no relatório da biblioteca e não são oferecidos como modelo.</p>
        </div>
      </section>
    );
  }

  const texto = preencherTermo(t.texto, dadosDoTermo(subject, me, campos, rep));
  return <TermoPreenchido c={c} set={set} ro={ro} t={t} texto={texto} campos={campos} rep={rep} />;
}

function TermoPreenchido({ c, set, ro, t, texto: vivo, campos, rep }: Pick<EdProps, "c" | "set" | "ro"> & { t: NonNullable<ReturnType<typeof termoById>>; texto: string; campos: Record<string, string>; rep: any }) {
  // Documento fechado mostra o texto congelado no fechamento; rascunho acompanha o cadastro.
  const texto = ro && c.textoPreenchido ? c.textoPreenchido : vivo;
  useEffect(() => {
    if (!ro && c.textoPreenchido !== vivo) set({ ...c, textoPreenchido: vivo });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vivo, ro]);
  return (
    <div className="space-y-3">
      <div className={`rounded border p-2 text-xs ${t.classificacao === "PENDENTE" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-emerald-300 bg-emerald-50 text-emerald-900"}`}>
        <div className="font-semibold">{t.nome}</div>
        <div>Origem: {t.origem} · Versão: {t.versao} · {CLASSIFICACAO_LABEL[t.classificacao]}</div>
        <div className="mt-1">{t.aviso}</div>
        <div className="mt-1 text-[11px] opacity-80">Situação: {t.situacao}{t.fonte ? <> Fonte: <a className="underline" href={t.fonte} target="_blank" rel="noreferrer noopener">{t.fonte}</a></> : null} (verificado em {fmtDate(t.dataVerificacao)})</div>
        {!ro && <button type="button" className="mt-1 underline" onClick={() => set({ ...c, termoId: "", campos: {} })}>Trocar de termo</button>}
      </div>
      {t.campos.length > 0 && (
        <section className="form-box">
          <h3 className="form-box-t">Informações a completar</h3>
          <div className="space-y-2 p-2">
            {t.campos.map((x) => (
              <label key={x.key} className="block text-[11px] font-semibold uppercase text-slate-600">
                {x.label}
                {x.multiline ? (
                  <textarea className="inp mt-0.5 normal-case" rows={3} value={campos[x.key] ?? ""} readOnly={ro} placeholder={x.placeholder} onChange={(e) => set({ ...c, campos: { ...campos, [x.key]: e.target.value } })} aria-label={x.label} />
                ) : (
                  <input className="inp mt-0.5 normal-case" value={campos[x.key] ?? ""} readOnly={ro} placeholder={x.placeholder} onChange={(e) => set({ ...c, campos: { ...campos, [x.key]: e.target.value } })} aria-label={x.label} />
                )}
              </label>
            ))}
          </div>
        </section>
      )}
      <section className="form-box">
        <h3 className="form-box-t">Representante legal (somente quando aplicável)</h3>
        <div className="space-y-2 p-2 text-sm">
          <label className="flex items-start gap-2">
            <input type="checkbox" className="mt-1" checked={!!rep.ativo} disabled={ro} onChange={(e) => set({ ...c, representante: { ...rep, ativo: e.target.checked } })} />
            <span>Quem assina é o representante legal (paciente menor de idade ou legalmente incapaz). Não presuma que um acompanhante seja representante legal.</span>
          </label>
          {rep.ativo && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_1fr]">
              <input className="inp" placeholder="Nome do representante legal" value={rep.nome ?? ""} readOnly={ro} onChange={(e) => set({ ...c, representante: { ...rep, nome: e.target.value } })} aria-label="Nome do representante" />
              <input className="inp" placeholder="Vínculo (mãe, pai, tutor...)" value={rep.vinculo ?? ""} readOnly={ro} onChange={(e) => set({ ...c, representante: { ...rep, vinculo: e.target.value } })} aria-label="Vínculo" />
              <input className="inp" placeholder="CPF do representante" value={rep.cpf ?? ""} readOnly={ro} onChange={(e) => set({ ...c, representante: { ...rep, cpf: e.target.value } })} aria-label="CPF do representante" />
            </div>
          )}
        </div>
      </section>
      <section className="form-box">
        <h3 className="form-box-t">Texto do termo (pré-visualização)</h3>
        <div className="whitespace-pre-wrap p-3 text-[14px] leading-relaxed text-slate-900" data-testid="termo-texto">{texto}</div>
      </section>
      <section className="form-box">
        <h3 className="form-box-t">Complemento (opcional — informações específicas do caso)</h3>
        <Area label="Complemento" value={c.complemento ?? ""} onChange={(v) => set({ ...c, complemento: v })} ro={ro} rows={3} />
      </section>
      <p className="text-xs text-slate-500">Gerar ou fechar o termo não significa consentimento: o termo só vale com as assinaturas do(a) paciente (ou representante legal) e do(a) médico(a) no papel impresso.</p>
    </div>
  );
}
