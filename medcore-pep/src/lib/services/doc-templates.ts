import { z } from "zod";
import type { DocumentType } from "@prisma/client";

// Modelos de documento: estrutura do conteúdo (JSON) e regras mínimas para fechamento.
// Rascunho aceita campos vazios; o fechamento exige o mínimo clínico de cada modelo.

const txt = (max = 100000) => z.string().max(max, "Texto muito longo.").optional().default("");
const num = z.union([z.number(), z.string()]).optional().nullable().transform((v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
});

const examItem = z.object({
  catalogId: z.string().uuid().optional().nullable(),
  name: z.string().trim().min(1).max(300),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  urgent: z.boolean().default(false),
  observation: z.string().max(1000).optional().default(""),
  modality: z.string().max(40).optional().default(""),
  region: z.string().max(200).optional().default(""),
  contrast: z.boolean().optional().default(false),
});

const rxItem = z.object({
  medicamento: z.string().trim().min(1).max(300),
  posologia: z.string().max(1000).optional().default(""),
  quantidade: z.string().max(100).optional().default(""),
  via: z.string().max(60).optional().default(""),
});

const s = (max = 300) => z.string().max(max).optional().default("");

export const TEMPLATES = {
  CONSULTA_PRIMEIRA: {
    type: "EVOLUCAO",
    label: "Consulta médica — primeiro atendimento",
    schema: z.object({
      qphda: txt(),
      qp: txt(),
      hda: txt(),
      hd: txt(),
      antecedentes: txt(),
      antecedentesCirurgicosAlergicos: txt(),
      medicacoes: txt(),
      historiaFamiliar: txt(),
      exameFisico: txt(),
      avaliacao: txt(),
      conduta: txt(),
      orientacoes: txt(),
    }),
    check: (c: any) => (c.qphda.trim() || c.qp.trim() || c.hda.trim() || c.conduta.trim() ? null : "Preencha ao menos a queixa principal / HDA ou a conduta."),
  },
  CONSULTA_RETORNO: {
    type: "EVOLUCAO",
    label: "Consulta médica — retorno",
    schema: z.object({
      motivo: txt(),
      evolucao: txt(),
      medicacoes: txt(),
      adesao: txt(),
      exameFisico: txt(),
      hd: txt(),
      avaliacao: txt(),
      conduta: txt(),
      orientacoes: txt(),
    }),
    check: (c: any) => (c.motivo.trim() || c.evolucao.trim() || c.conduta.trim() ? null : "Preencha ao menos o motivo do retorno, a evolução ou a conduta."),
  },
  FOLHA_BRANCO: {
    type: "EVOLUCAO",
    label: "Consulta médica — folha em branco",
    schema: z.object({ texto: txt() }),
    check: (c: any) => (c.texto.trim() ? null : "Escreva o texto do documento."),
  },
  RESULTADO_LAB: {
    type: "RESULTADO_LAB",
    label: "Resultado de exames laboratoriais",
    schema: z.object({ dataExame: s(10), horaExame: s(5), texto: txt() }),
    check: (c: any) => (!c.dataExame ? "Informe a data do exame." : c.texto.trim() ? null : "Digite ou cole o resultado."),
  },
  RESULTADO_IMAGEM: {
    type: "RESULTADO_IMAGEM",
    label: "Resultado de exames de imagem",
    schema: z.object({ dataExame: s(10), horaExame: s(5), exame: s(300), texto: txt() }),
    check: (c: any) => (!c.dataExame ? "Informe a data do exame." : c.texto.trim() ? null : "Digite ou cole o laudo."),
  },
  ENCAMINHAMENTO: {
    type: "ENCAMINHAMENTO",
    label: "Encaminhamento",
    schema: z.object({
      destino: s(300),
      servico: s(300),
      prioridade: s(40),
      motivo: txt(),
      resumo: txt(),
      hd: txt(),
      cid: s(10),
      cidDescricao: s(300),
      exames: txt(),
      tratamento: txt(),
      observacoes: txt(),
    }),
    check: (c: any) => (!c.destino.trim() ? "Informe a especialidade ou o serviço de destino." : c.motivo.trim() ? null : "Informe o motivo do encaminhamento."),
  },
  APAC: {
    type: "APAC",
    label: "Laudo para solicitação de APAC (SUS)",
    schema: z.object({
      estabelecimento: s(300),
      cnes: s(20),
      procedimentoCodigo: s(20),
      procedimentoNome: s(300),
      quantidade: s(10),
      secundarios: txt(),
      diagnostico: txt(),
      cid: s(10),
      cidDescricao: s(300),
      cidSecundario: s(10),
      cidCausas: s(10),
      justificativa: txt(),
      observacoes: txt(),
    }),
    check: (c: any) => (!c.procedimentoNome.trim() ? "Informe o procedimento solicitado." : !c.cid ? "Informe o CID-10 principal." : c.justificativa.trim() ? null : "Preencha a justificativa / observações clínicas."),
  },
  TERMO_CONSENTIMENTO: {
    type: "TERMO_CONSENTIMENTO",
    label: "Termo de consentimento",
    schema: z.object({
      termoId: s(80),
      versao: s(80),
      campos: z.record(z.string(), z.string().max(2000)).optional().default({}),
      complemento: txt(),
      /** Texto final preenchido (fica congelado no fechamento). */
      textoPreenchido: txt(),
      representante: z
        .object({ ativo: z.boolean().optional().default(false), nome: s(200), vinculo: s(60), cpf: s(20) })
        .optional()
        .default({ ativo: false, nome: "", vinculo: "", cpf: "" }),
    }),
    check: (c: any) => (c.termoId ? null : "Escolha o termo na biblioteca."),
  },
  EVOLUCAO_LIVRE: {
    type: "EVOLUCAO",
    label: "Evolução — texto livre",
    schema: z.object({ texto: txt(60000) }),
    check: (c: any) => (c.texto.trim() ? null : "Preencha o texto da evolução."),
  },
  EVOLUCAO_ESTRUTURADA: {
    type: "EVOLUCAO",
    label: "Evolução estruturada",
    schema: z.object({
      hipoteses: txt(),
      medicacoesEmUso: txt(),
      dispositivos: txt(),
      enfermagem: z
        .object({ pas: num, pad: num, fc: num, fr: num, temp: num, spo2: num, diurese: z.string().max(200).optional().default(""), glicemia: num })
        .optional()
        .default({ pas: null, pad: null, fc: null, fr: null, temp: null, spo2: null, diurese: "", glicemia: null }),
      evolucao: txt(),
      exameFisico: txt(),
      condutas: txt(),
    }),
    check: (c: any) => (c.evolucao.trim() || c.condutas.trim() ? null : "Preencha ao menos Evolução ou Condutas."),
  },
  ADMISSAO: {
    type: "EVOLUCAO",
    label: "Primeira consulta / admissão",
    schema: z.object({
      qp: txt(2000),
      hda: txt(),
      antecedentes: txt(),
      alergias: txt(2000),
      medicamentos: txt(),
      historiaFamiliarSocial: txt(),
      exameFisico: txt(),
      sinaisVitais: txt(2000),
      hipoteses: txt(),
      avaliacao: txt(),
      conduta: txt(),
      orientacoes: txt(),
    }),
    check: (c: any) => (c.qp.trim() || c.hda.trim() ? null : "Preencha a queixa principal ou a HDA."),
  },
  SOLICITACAO_LAB: {
    type: "SOLICITACAO_LAB",
    label: "Solicitação de exames laboratoriais",
    schema: z.object({ items: z.array(examItem).max(200).default([]), indicacao: txt(), observacoes: txt() }),
    check: (c: any) => (c.items.length ? null : "Inclua ao menos um exame."),
  },
  SOLICITACAO_IMAGEM: {
    type: "SOLICITACAO_IMAGEM",
    label: "Solicitação de exames de imagem",
    schema: z.object({ items: z.array(examItem).max(100).default([]), indicacao: txt(), observacoes: txt() }),
    check: (c: any) => (c.items.length ? null : "Inclua ao menos um exame."),
  },
  RECEITUARIO: {
    type: "RECEITUARIO",
    label: "Receituário simples",
    schema: z.object({ texto: txt(), items: z.array(rxItem).max(100).default([]) }),
    check: (c: any) => (c.texto.trim() || c.items.length ? null : "Inclua ao menos um medicamento ou o texto da receita."),
  },
  RECEITUARIO_ESPECIAL: {
    type: "RECEITUARIO_ESPECIAL",
    label: "Receituário de controle especial",
    schema: z.object({ texto: txt(), items: z.array(rxItem).max(50).default([]) }),
    check: (c: any) => (c.texto.trim() || c.items.length ? null : "Inclua ao menos um medicamento ou o texto da receita."),
  },
  ATESTADO: {
    type: "ATESTADO",
    label: "Atestado médico",
    schema: z.object({
      dias: num,
      dataInicio: z.string().max(10).optional().default(""),
      texto: txt(4000),
      cid: z.string().max(10).optional().default(""),
      cidAutorizado: z.boolean().optional().default(false),
    }),
    check: (c: any) => {
      if (!(c.dias && c.dias > 0) && !c.texto.trim()) return "Informe os dias de afastamento ou o texto do atestado.";
      if (c.cid && !c.cidAutorizado) return "O CID só pode constar no atestado com autorização expressa do paciente.";
      return null;
    },
  },
  DECLARACAO_COMPARECIMENTO: {
    type: "DECLARACAO_COMPARECIMENTO",
    label: "Declaração de comparecimento",
    schema: z.object({
      data: z.string().max(10).optional().default(""),
      horaInicio: z.string().max(5).optional().default(""),
      horaFim: z.string().max(5).optional().default(""),
      finalidade: txt(1000),
      acompanhante: z.string().max(200).optional().default(""),
    }),
    check: (c: any) => (c.data && c.horaInicio ? null : "Informe a data e o horário de comparecimento."),
  },
  DOCUMENTO_RAPIDO: {
    type: "DOCUMENTO_RAPIDO",
    label: "Documento rápido",
    schema: z.object({ titulo: z.string().max(200).optional().default(""), texto: txt() }),
    check: (c: any) => (c.texto.trim() ? null : "Preencha o texto do documento."),
  },
  ATENDIMENTO_AVULSO: {
    type: "ATENDIMENTO_AVULSO",
    label: "Atendimento avulso",
    schema: z.object({
      identificacao: z
        .object({ nome: z.string().max(200).optional().default(""), cpf: z.string().max(20).optional().default(""), nascimento: z.string().max(10).optional().default("") })
        .optional()
        .default({ nome: "", cpf: "", nascimento: "" }),
      motivo: txt(4000),
      historia: txt(),
      avaliacao: txt(),
      hipoteses: txt(),
      conduta: txt(),
      justificativas: txt(),
      orientacoes: txt(),
      observacoes: txt(),
    }),
    check: (c: any) => (c.motivo.trim() || c.avaliacao.trim() ? null : "Preencha o motivo do atendimento ou a avaliação."),
  },
  RETIFICACAO: {
    type: "RETIFICACAO",
    label: "Retificação",
    schema: z.object({ texto: txt() }),
    check: (c: any) => (c.texto.trim() ? null : "Descreva a retificação."),
  },
} as const satisfies Record<string, { type: DocumentType; label: string; schema: z.ZodTypeAny; check: (c: any) => string | null }>;

export type TemplateKey = keyof typeof TEMPLATES;

export const TYPE_LABEL: Record<DocumentType, string> = {
  EVOLUCAO: "Consulta médica",
  SOLICITACAO_LAB: "Solicitação de exames laboratoriais",
  SOLICITACAO_IMAGEM: "Solicitação de exames de imagem",
  RECEITUARIO: "Receituário",
  RECEITUARIO_ESPECIAL: "Receituário de controle especial",
  ATESTADO: "Atestado",
  DECLARACAO_COMPARECIMENTO: "Declaração de comparecimento",
  DOCUMENTO_RAPIDO: "Documento rápido",
  ATENDIMENTO_AVULSO: "Atendimento avulso",
  RETIFICACAO: "Retificação",
  RESULTADO_LAB: "Resultado de exames laboratoriais",
  RESULTADO_IMAGEM: "Resultado de exames de imagem",
  ENCAMINHAMENTO: "Encaminhamento",
  APAC: "Laudo APAC (SUS)",
  TERMO_CONSENTIMENTO: "Termo de consentimento",
};

export function isTemplateKey(k: string): k is TemplateKey {
  return Object.prototype.hasOwnProperty.call(TEMPLATES, k);
}

/** Serialização canônica (chaves ordenadas) para hash de integridade. */
export function canonicalJson(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`)
    .join(",")}}`;
}
