import { z } from "zod";
import type { DocumentType } from "@prisma/client";

// Modelos de documento: estrutura do conteúdo (JSON) e regras mínimas para fechamento.
// Rascunho aceita campos vazios; o fechamento exige o mínimo clínico de cada modelo.

const txt = (max = 20000) => z.string().max(max, "Texto muito longo.").optional().default("");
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

export const TEMPLATES = {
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
    schema: z.object({ items: z.array(examItem).max(200).default([]), indicacao: txt(2000), observacoes: txt(2000) }),
    check: (c: any) => (c.items.length ? null : "Inclua ao menos um exame."),
  },
  SOLICITACAO_IMAGEM: {
    type: "SOLICITACAO_IMAGEM",
    label: "Solicitação de exames de imagem",
    schema: z.object({ items: z.array(examItem).max(100).default([]), indicacao: txt(2000), observacoes: txt(2000) }),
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
  EVOLUCAO: "Evolução",
  SOLICITACAO_LAB: "Solicitação de exames laboratoriais",
  SOLICITACAO_IMAGEM: "Solicitação de exames de imagem",
  RECEITUARIO: "Receituário",
  RECEITUARIO_ESPECIAL: "Receituário de controle especial",
  ATESTADO: "Atestado",
  DECLARACAO_COMPARECIMENTO: "Declaração de comparecimento",
  DOCUMENTO_RAPIDO: "Documento rápido",
  ATENDIMENTO_AVULSO: "Atendimento avulso",
  RETIFICACAO: "Retificação",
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
