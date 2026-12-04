// Texto do local de atendimento no atestado, conforme o tipo de ambiente.
// - Atendimento avulso: "esteve sob meus cuidados médicos";
// - Unidade de saúde (USF): "foi atendido(a) na unidade de saúde <nome>";
// - Clínica/consultório e demais: "foi atendido(a) na/em <nome da clínica>".
// O nome vem do campo "Instituição / unidade" do ambiente (não precisa aparecer no cabeçalho).

export type LocalAtestado = { antes: string; local: string | null };

export function localAtestado(env: { type: string; institution?: string | null }): LocalAtestado {
  const inst = (env.institution || "").trim();
  if (env.type === "AVULSO") return { antes: "esteve sob meus cuidados médicos", local: null };
  if (env.type === "USF") {
    if (!inst) return { antes: "foi atendido(a) nesta unidade de saúde", local: null };
    return { antes: /^(unidade|usf|ubs|posto)\b/i.test(inst) ? "foi atendido(a) na" : "foi atendido(a) na unidade de saúde", local: inst };
  }
  if (!inst) return { antes: "foi atendido(a) em consulta médica", local: null };
  return { antes: /^(cl[ií]nica|unidade|policl[ií]nica)\b/i.test(inst) ? "foi atendido(a) em consulta médica na" : "foi atendido(a) em consulta médica em", local: inst };
}
