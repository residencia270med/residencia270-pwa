// Campos dos modelos de consulta (editor e impressão usam a mesma lista e numeração).

export type Campo = [string, string];

/** Primeira consulta (admissão do paciente). As consultas seguintes são feitas em folha em branco. */
export const CONSULTA_PRIMEIRA_CAMPOS: Campo[] = [
  ["qphda", "Queixa principal e história da doença atual (QP / HDA)"],
  ["medicacoes", "Medicações em uso"],
  ["antecedentes", "Antecedentes pessoais e comorbidades"],
  ["historiaFamiliar", "Antecedentes familiares"],
  ["exameFisico", "Exame físico"],
  ["hd", "Hipóteses diagnósticas"],
  ["conduta", "Conduta / plano terapêutico"],
];

/** Modelo antigo de retorno: não é mais oferecido, mas consultas já registradas continuam legíveis. */
export const CONSULTA_RETORNO_CAMPOS: Campo[] = [
  ["motivo", "Motivo do retorno"],
  ["evolucao", "Evolução desde a última consulta"],
  ["medicacoes", "Medicações em uso"],
  ["adesao", "Adesão e resposta ao tratamento"],
  ["exameFisico", "Exame físico"],
  ["hd", "Hipóteses diagnósticas / diagnóstico atual"],
  ["avaliacao", "Avaliação clínica"],
  ["conduta", "Conduta / plano terapêutico"],
];

const PRIMEIRA_LEGADO: Campo[] = [
  ["antecedentesCirurgicosAlergicos", "Antecedentes cirúrgicos e alérgicos"],
  ["avaliacao", "Avaliação clínica"],
  ["orientacoes", "Orientações e seguimento"],
];
const RETORNO_LEGADO: Campo[] = [["orientacoes", "Orientações e próximo retorno"]];

const tem = (c: Record<string, unknown>, k: string) => String(c?.[k] ?? "").trim() !== "";

/** Campos exibidos para um documento: o modelo atual e, ao fim, campos antigos que já estejam preenchidos. */
export function camposConsulta(template: string, c: Record<string, unknown>): Campo[] {
  if (template === "CONSULTA_RETORNO") return [...CONSULTA_RETORNO_CAMPOS, ...RETORNO_LEGADO.filter(([k]) => tem(c, k))];
  let base = CONSULTA_PRIMEIRA_CAMPOS;
  // Consultas antigas tinham QP e HDA em caixas separadas.
  if (!tem(c, "qphda") && (tem(c, "qp") || tem(c, "hda")))
    base = [["qp", "Queixa principal (QP)"], ["hda", "História da doença atual (HDA)"], ...CONSULTA_PRIMEIRA_CAMPOS.slice(1)];
  return [...base, ...PRIMEIRA_LEGADO.filter(([k]) => tem(c, k))];
}
