import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, resolveSession } from "@/lib/auth/session";
import { documentForPrint } from "@/lib/services/documents";
import { AppError } from "@/lib/errors";
import { formatAge, formatCpf, formatDateBR, formatDateTimeBR } from "@/lib/text";
import { preencherTermo, termoById } from "@/lib/termos";
import { PrintToolbar } from "@/components/PrintToolbar";
import "./print.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "MEDCORE — Impressão" };

type C = Record<string, any>;
const TZ = process.env.APP_TZ || "America/Recife";

function dataBR(d: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d));
}
function horaBR(d: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(d));
}
function dataExtenso(d: Date | string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
}

const UNID = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const DEZ = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
function extenso(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999) return String(n);
  if (n < 20) return UNID[n];
  if (n < 100) return DEZ[Math.floor(n / 10)] + (n % 10 ? ` e ${UNID[n % 10]}` : "");
  if (n === 100) return "cem";
  const C = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];
  return C[Math.floor(n / 100)] + (n % 100 ? ` e ${extenso(n % 100)}` : "");
}

/** Bloco retangular com título (formulário institucional). Só aparece se tiver conteúdo. */
function Box({ t, v, n, always }: { t: string; v?: string | null; n?: number; always?: boolean }) {
  if (!always && (!v || !String(v).trim())) return null;
  return (
    <section className="p-box">
      <div className="p-box-t">{n ? `${String(n).padStart(2, "0")}. ` : ""}{t}</div>
      <div className="p-box-c p-text">{v}</div>
    </section>
  );
}

/** Negrito inline: **texto**. */
function Inline({ s }: { s: string }) {
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((x, i) => (/^\*\*[^*]+\*\*$/.test(x) ? <b key={i}>{x.slice(2, -2)}</b> : x))}</>;
}

/** Folha em branco: "# " título, "## " subtítulo, "- " lista, **negrito**. */
function Livre({ texto }: { texto: string }) {
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flushList = () => {
    if (list.length) out.push(<ul key={`l${out.length}`} className="p-ul">{list.map((x, i) => <li key={i}><Inline s={x} /></li>)}</ul>);
    list = [];
  };
  const flushPara = () => {
    if (para.length) out.push(<p key={`p${out.length}`} className="p-text p-para"><Inline s={para.join("\n")} /></p>);
    para = [];
  };
  for (const line of (texto ?? "").split("\n")) {
    if (/^##\s+/.test(line)) { flushList(); flushPara(); out.push(<h3 key={`h${out.length}`} className="p-h2">{line.replace(/^##\s+/, "")}</h3>); }
    else if (/^#\s+/.test(line)) { flushList(); flushPara(); out.push(<h2 key={`h${out.length}`} className="p-h1">{line.replace(/^#\s+/, "")}</h2>); }
    else if (/^[-•]\s+/.test(line)) { flushPara(); list.push(line.replace(/^[-•]\s+/, "")); }
    else if (!line.trim()) { flushList(); flushPara(); }
    else { flushList(); para.push(line); }
  }
  flushList();
  flushPara();
  return <div className="p-livre">{out}</div>;
}

const CONSULTA: Record<string, [string, string][]> = {
  CONSULTA_PRIMEIRA: [["qp", "Queixa principal (QP)"], ["hda", "História da doença atual (HDA)"], ["hd", "Hipóteses diagnósticas (HD)"], ["antecedentes", "Antecedentes pessoais e comorbidades"], ["antecedentesCirurgicosAlergicos", "Antecedentes cirúrgicos e alérgicos"], ["medicacoes", "Medicações em uso"], ["historiaFamiliar", "História familiar"], ["exameFisico", "Exame físico"], ["avaliacao", "Avaliação clínica"], ["conduta", "Conduta / plano terapêutico"], ["orientacoes", "Orientações e seguimento"]],
  CONSULTA_RETORNO: [["motivo", "Motivo do retorno"], ["evolucao", "Evolução desde a última consulta"], ["medicacoes", "Medicações em uso"], ["adesao", "Adesão e resposta ao tratamento"], ["exameFisico", "Exame físico"], ["hd", "Hipóteses diagnósticas / diagnóstico atual"], ["avaliacao", "Avaliação clínica"], ["conduta", "Conduta / plano terapêutico"], ["orientacoes", "Orientações e próximo retorno"]],
};

type Ctx = { c: C; template: string; subjectName: string; cpf: string; items: number[] | null; municipio: string; clinicalDate: Date | string; patient: any; env: any; profissional: string; council: string };

function Body(x: Ctx) {
  const { c, template, subjectName, items } = x;
  switch (template) {
    case "CONSULTA_PRIMEIRA":
    case "CONSULTA_RETORNO": {
      // Formulário institucional: todos os blocos, na ordem e numeração oficiais do modelo.
      return <>{CONSULTA[template].map(([k, t], i) => <Box key={k} n={i + 1} t={t} v={c[k]} always />)}</>;
    }
    case "FOLHA_BRANCO":
      return <Livre texto={c.texto} />;
    case "EVOLUCAO_LIVRE":
    case "RETIFICACAO":
      return <div className="p-text">{c.texto}</div>;
    case "EVOLUCAO_ESTRUTURADA":
      return (
        <>
          <Box t="Hipóteses diagnósticas" v={c.hipoteses} />
          <Box t="Medicações em uso" v={c.medicacoesEmUso} />
          <Box t="Evolução" v={c.evolucao} />
          <Box t="Exame físico" v={c.exameFisico} />
          <Box t="Condutas" v={c.condutas} />
        </>
      );
    case "ADMISSAO":
      return <>{([["qp", "Queixa principal"], ["hda", "História da doença atual"], ["antecedentes", "Antecedentes pessoais"], ["alergias", "Alergias"], ["medicamentos", "Medicamentos em uso"], ["historiaFamiliarSocial", "História familiar e social"], ["exameFisico", "Exame físico"], ["hipoteses", "Hipóteses diagnósticas"], ["avaliacao", "Avaliação"], ["conduta", "Conduta"], ["orientacoes", "Orientações"]] as const).map(([k, t]) => <Box key={k} t={t} v={c[k]} />)}</>;
    case "SOLICITACAO_LAB":
    case "SOLICITACAO_IMAGEM": {
      const all: C[] = c.items ?? [];
      const list = all.map((it, i) => ({ it, i })).filter(({ i }) => !items || items.includes(i));
      const hasObs = list.some(({ it }) => it.observation && String(it.observation).trim());
      return (
        <>
          <table className="p-table">
            <thead><tr><th style={{ width: "7%" }}>Nº</th><th>Exame</th><th style={{ width: "8%" }}>Qtd.</th>{hasObs && <th style={{ width: "30%" }}>Observação</th>}</tr></thead>
            <tbody>
              {list.map(({ it }, n) => (
                <tr key={n}>
                  <td>{n + 1}</td>
                  <td>
                    <b>{it.name}</b>{it.urgent ? <span className="p-urg"> URGENTE</span> : null}
                    {template === "SOLICITACAO_IMAGEM" && (it.region || it.contrast) ? <div className="p-small">{[it.region, it.contrast ? "com contraste" : ""].filter(Boolean).join(" · ")}</div> : null}
                  </td>
                  <td>{it.quantity}</td>
                  {hasObs && <td>{it.observation}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          <Box t="Indicação clínica" v={c.indicacao} />
          <Box t="Observações" v={c.observacoes} />
        </>
      );
    }
    case "RESULTADO_LAB":
    case "RESULTADO_IMAGEM":
      return (
        <>
          <table className="p-grid p-mb">
            <tbody>
              <tr>
                {c.exame ? <td><span>Exame</span>{c.exame}</td> : null}
                <td style={{ width: "22%" }}><span>Data do exame</span>{c.dataExame ? formatDateBR(c.dataExame) : "—"}</td>
                <td style={{ width: "16%" }}><span>Horário</span>{c.horaExame || "—"}</td>
              </tr>
            </tbody>
          </table>
          <Box t={template === "RESULTADO_IMAGEM" ? "Laudo / resultado" : "Resultados"} v={c.texto} />
        </>
      );
    case "RECEITUARIO":
    case "RECEITUARIO_ESPECIAL":
      return (
        <div className="p-rxbody">
          <div className="p-rx-uso">Prescrição</div>
          {(c.items ?? []).map((it: C, i: number) => (
            <div key={i} className="p-rx">
              <div><b>{i + 1}. {it.medicamento}</b>{it.via ? ` — uso ${it.via}` : ""}<span className="p-rx-q">{it.quantidade}</span></div>
              {it.posologia && <div className="p-text p-indent">{it.posologia}</div>}
            </div>
          ))}
          {c.texto && <div className="p-text p-rx-texto">{c.texto}</div>}
        </div>
      );
    case "ATESTADO": {
      const dias = c.dias ? Number(c.dias) : null;
      return (
        <div className="p-letter">
          <p>
            Atesto, para os devidos fins, que <b>{subjectName}</b>{x.cpf ? <>, inscrito(a) no CPF sob o nº <b>{x.cpf}</b>,</> : ""} esteve sob meus cuidados médicos em <b>{dataBR(x.clinicalDate)}</b>
            {dias ? <>, devendo permanecer afastado(a) de suas atividades por <b>{dias} ({extenso(dias)}) {dias === 1 ? "dia" : "dias"}</b>, a partir de <b>{c.dataInicio ? formatDateBR(c.dataInicio) : dataBR(x.clinicalDate)}</b></> : null}.
          </p>
          {c.cid && c.cidAutorizado && <p>CID-10: <b>{c.cid}</b></p>}
          {c.texto && <p className="p-text">{c.texto}</p>}
          <p className="p-place">{x.municipio ? `${x.municipio}, ` : ""}{dataExtenso(x.clinicalDate)}.</p>
        </div>
      );
    }
    case "DECLARACAO_COMPARECIMENTO":
      return (
        <div className="p-letter">
          <p>Declaro, para os devidos fins, que <b>{subjectName}</b>{x.cpf ? <>, inscrito(a) no CPF sob o nº <b>{x.cpf}</b>,</> : ""} compareceu a este serviço no dia <b>{c.data ? formatDateBR(c.data) : "—"}</b>{c.horaInicio ? <>, das <b>{c.horaInicio}</b></> : null}{c.horaFim ? <> às <b>{c.horaFim}</b></> : null}{c.finalidade ? <>, para {c.finalidade}</> : null}.</p>
          {c.acompanhante && <p>Acompanhante: {c.acompanhante}.</p>}
          <p className="p-place">{x.municipio ? `${x.municipio}, ` : ""}{dataExtenso(x.clinicalDate)}.</p>
        </div>
      );
    case "DOCUMENTO_RAPIDO":
      return <Livre texto={c.texto} />;
    case "ENCAMINHAMENTO": {
      let n = 0;
      return (
        <>
          <p className="p-enc">
            Ao(À) <b>{c.destino || "________________"}</b>{c.servico ? <> — {c.servico}</> : null}
            {c.prioridade ? <span className="p-prio">Prioridade: {c.prioridade}</span> : null}
          </p>
          <p className="p-enc-intro">Encaminho o(a) paciente acima identificado(a) para avaliação e conduta, conforme as informações abaixo.</p>
          <Box n={++n} t="Motivo do encaminhamento" v={c.motivo} />
          {c.resumo?.trim() ? <Box n={++n} t="Resumo clínico" v={c.resumo} /> : null}
          {c.hd?.trim() || c.cid ? <Box n={++n} t="Hipóteses diagnósticas" v={[c.hd, c.cid ? `CID-10: ${c.cid}${c.cidDescricao ? ` — ${c.cidDescricao}` : ""}` : ""].filter(Boolean).join("\n")} /> : null}
          {c.exames?.trim() ? <Box n={++n} t="Exames realizados" v={c.exames} /> : null}
          {c.tratamento?.trim() ? <Box n={++n} t="Tratamento em uso / realizado" v={c.tratamento} /> : null}
          {c.observacoes?.trim() ? <Box n={++n} t="Observações" v={c.observacoes} /> : null}
          <p className="p-enc-fim">Agradeço a atenção e coloco-me à disposição para contato.</p>
        </>
      );
    }
    case "APAC": {
      const p = x.patient;
      const sexo = p?.sex === "F" ? "Feminino" : p?.sex === "M" ? "Masculino" : "";
      return (
        <div className="p-apac">
          <div className="p-apac-sec">Identificação do estabelecimento de saúde (solicitante)</div>
          <table className="p-grid"><tbody><tr><td><span>Nome do estabelecimento de saúde solicitante</span>{c.estabelecimento || x.env.institution || x.env.name}</td><td style={{ width: "24%" }}><span>CNES</span>{c.cnes || " "}</td></tr></tbody></table>
          <div className="p-apac-sec">Identificação do paciente</div>
          <table className="p-grid">
            <tbody>
              <tr><td colSpan={3}><span>Nome do paciente</span>{subjectName}</td><td><span>Cartão Nacional de Saúde (CNS)</span>{p?.cns || " "}</td></tr>
              <tr><td><span>Data de nascimento</span>{p ? formatDateBR(p.birthDate) : " "}</td><td><span>Sexo</span>{sexo || " "}</td><td colSpan={2}><span>Nome da mãe</span>{p?.motherName || " "}</td></tr>
              <tr><td colSpan={2}><span>Endereço</span>{p?.address || " "}</td><td><span>Município</span>{p?.municipality || " "}</td><td><span>UF</span>{p?.uf || " "}</td></tr>
            </tbody>
          </table>
          <div className="p-apac-sec">Procedimento solicitado</div>
          <table className="p-table">
            <thead><tr><th style={{ width: "24%" }}>Código do procedimento principal</th><th>Nome do procedimento principal</th><th style={{ width: "10%" }}>Qtde.</th></tr></thead>
            <tbody><tr><td>{c.procedimentoCodigo || " "}</td><td><b>{c.procedimentoNome}</b></td><td>{c.quantidade || "1"}</td></tr></tbody>
          </table>
          {c.secundarios?.trim() ? <Box t="Procedimentos secundários" v={c.secundarios} /> : null}
          <div className="p-apac-sec">Justificativa do(s) procedimento(s) solicitado(s)</div>
          <table className="p-grid">
            <tbody>
              <tr><td colSpan={3}><span>Descrição do diagnóstico</span>{c.diagnostico || c.cidDescricao || " "}</td></tr>
              <tr><td><span>CID-10 principal</span>{c.cid || " "}</td><td><span>CID-10 secundário</span>{c.cidSecundario || " "}</td><td><span>CID-10 causas associadas</span>{c.cidCausas || " "}</td></tr>
            </tbody>
          </table>
          <Box t="Observações / justificativa clínica" v={c.justificativa} />
          <div className="p-apac-sec">Profissional solicitante</div>
          <table className="p-grid"><tbody><tr><td><span>Nome do profissional solicitante</span>{x.profissional}</td><td style={{ width: "26%" }}><span>Registro no conselho</span>{x.council || " "}</td><td style={{ width: "20%" }}><span>Data da solicitação</span>{dataBR(x.clinicalDate)}</td></tr></tbody></table>
        </div>
      );
    }
    case "TERMO_CONSENTIMENTO":
      return null; // renderizado à parte (texto + assinaturas)
    case "ATENDIMENTO_AVULSO":
      return <>{([["motivo", "Motivo do atendimento"], ["historia", "História"], ["avaliacao", "Avaliação / exame"], ["hipoteses", "Hipóteses"], ["conduta", "Conduta"], ["justificativas", "Justificativas"], ["orientacoes", "Orientações"], ["observacoes", "Observações"]] as const).map(([k, t]) => <Box key={k} t={t} v={c[k]} />)}</>;
    default:
      return null;
  }
}

const TITLES: Record<string, string> = {
  CONSULTA_PRIMEIRA: "CONSULTA MÉDICA — PRIMEIRO ATENDIMENTO",
  CONSULTA_RETORNO: "CONSULTA MÉDICA — RETORNO",
  FOLHA_BRANCO: "CONSULTA MÉDICA",
  RECEITUARIO: "RECEITUÁRIO MÉDICO",
  RECEITUARIO_ESPECIAL: "RECEITUÁRIO DE CONTROLE ESPECIAL",
  ATESTADO: "ATESTADO MÉDICO",
  APAC: "LAUDO PARA SOLICITAÇÃO / AUTORIZAÇÃO DE PROCEDIMENTO AMBULATORIAL",
  ENCAMINHAMENTO: "ENCAMINHAMENTO",
};
const SUBTITLES: Record<string, string> = {
  CONSULTA_PRIMEIRA: "Avaliação clínica inicial",
  CONSULTA_RETORNO: "Reavaliação clínica",
  APAC: "APAC — Sistema Único de Saúde",
};

export default async function PrintPage({ params, searchParams }: { params: Promise<{ envId: string; docId: string }>; searchParams: Promise<{ itens?: string }> }) {
  const { envId, docId } = await params;
  const sp = await searchParams;
  const h = await headers();
  const actor = await resolveSession((await cookies()).get(SESSION_COOKIE)?.value, h.get("x-forwarded-for"));
  if (!actor) redirect(`/login?expirada=1&voltar=${encodeURIComponent(`/print/${envId}/${docId}`)}`);
  let data;
  try {
    data = await documentForPrint(actor, envId, docId);
  } catch (e) {
    return <div style={{ padding: 32, fontFamily: "system-ui" }}>{e instanceof AppError ? e.message : "Não foi possível gerar a impressão."}</div>;
  }
  const { env, doc, patient, avulso, allergies, retificacoes } = data;
  const c = doc.content as C;
  const items = sp.itens ? sp.itens.split(",").map(Number).filter((n) => Number.isInteger(n)) : null;
  const subjectName = patient ? patient.fullName : avulso?.subjectName || "__________________";
  const idA = (avulso?.content as C | undefined)?.identificacao ?? {};
  const watermark = doc.status === "RASCUNHO" ? "RASCUNHO" : doc.status === "CANCELADO" ? "CANCELADO" : null;
  const t = doc.template;
  const isLetter = ["ATESTADO", "DECLARACAO_COMPARECIMENTO", "RECEITUARIO", "RECEITUARIO_ESPECIAL", "TERMO_CONSENTIMENTO", "APAC"].includes(t);
  const isTermo = t === "TERMO_CONSENTIMENTO";
  const termo = isTermo ? termoById(c.termoId) : null;
  const title = TITLES[t] ?? (isTermo && termo ? termo.nome.toUpperCase() : doc.title.toUpperCase());
  const copies = t === "RECEITUARIO_ESPECIAL" ? ["1ª VIA — FARMÁCIA", "2ª VIA — PACIENTE"] : [null];
  const profissional = doc.finalizedByName || doc.authorName;
  const council = doc.finalizedByCouncil || data.authorCouncil || "";
  const showProf = ["CONSULTA_PRIMEIRA", "CONSULTA_RETORNO", "FOLHA_BRANCO", "ENCAMINHAMENTO"].includes(t);
  const cpf = patient?.cpf ? formatCpf(patient.cpf) : idA.cpf || "";
  const municipio = env.municipality || "";
  const termoTexto = isTermo && termo ? c.textoPreenchido || preencherTermo(termo.texto, { nome: subjectName, cpf, nascimento: patient ? formatDateBR(patient.birthDate) : "", idade: patient ? formatAge(patient.birthDate) : "", endereco: patient?.address ?? "", cidade: patient?.municipality ?? "", uf: patient?.uf ?? "", medico: profissional, crm: council, campos: c.campos ?? {} }) : "";
  const rep = c.representante ?? {};

  return (
    <div className="p-root">
      <PrintToolbar />
      {copies.map((via, vi) => (
        <section key={vi} className="p-page">
          {watermark && <div className="p-wm" aria-hidden="true">{watermark}</div>}
          <header className="p-head">
            <div className="p-head-l">
              <div className="p-inst">{env.headerTitle || env.institution || env.name}</div>
              {env.headerSubtitle && <div className="p-inst2">{env.headerSubtitle}</div>}
              {env.headerTitle && env.institution && <div className="p-inst2">{env.institution}</div>}
            </div>
            {via && <div className="p-via">{via}</div>}
            {!via && ["CONSULTA_PRIMEIRA", "CONSULTA_RETORNO", "FOLHA_BRANCO"].includes(t) && (
              <div className="p-brand"><b>MEDCORE PEP</b><span>Prontuário Eletrônico Ambulatorial</span></div>
            )}
          </header>
          <h1 className="p-title">{title}</h1>
          {SUBTITLES[t] && <div className="p-subtitle">{SUBTITLES[t]}</div>}
          {t !== "APAC" && (
            <table className="p-grid">
              <tbody>
                {patient ? (
                  <>
                    <tr>
                      <td colSpan={isTermo ? 5 : 4}><span>Paciente</span>{patient.fullName}</td>
                      {!isTermo && <td><span>Prontuário</span>{patient.id.slice(0, 8).toUpperCase()}</td>}
                    </tr>
                    <tr>
                      <td><span>Nascimento</span>{formatDateBR(patient.birthDate)}</td>
                      <td><span>Idade</span>{formatAge(patient.birthDate, new Date(doc.clinicalDate))}</td>
                      <td><span>CPF</span>{cpf || "—"}</td>
                      <td><span>Data do atendimento</span>{dataBR(doc.clinicalDate)}</td>
                      <td><span>Horário</span>{horaBR(doc.clinicalDate)}</td>
                    </tr>
                    {showProf && (
                      <tr><td colSpan={3}><span>Profissional responsável</span>{profissional}</td><td colSpan={2}><span>Registro no conselho</span>{council || "—"}</td></tr>
                    )}
                    {!isLetter && allergies.length > 0 && (
                      <tr><td colSpan={5}><span>Alergias</span>{allergies.map((a) => a.substance).join(", ")}</td></tr>
                    )}
                    {t === "RECEITUARIO_ESPECIAL" && <tr><td colSpan={5}><span>Endereço do paciente</span>{[patient.address, patient.municipality, patient.uf].filter(Boolean).join(" — ") || "—"}</td></tr>}
                  </>
                ) : (
                  <>
                    <tr>
                      <td colSpan={3}><span>Nome (atendimento avulso)</span>{subjectName}</td>
                      <td><span>Data do atendimento</span>{dataBR(doc.clinicalDate)}</td>
                      <td><span>Horário</span>{horaBR(doc.clinicalDate)}</td>
                    </tr>
                    {(idA.cpf || idA.nascimento) && <tr><td colSpan={3}><span>CPF</span>{idA.cpf || "—"}</td><td colSpan={2}><span>Nascimento</span>{idA.nascimento ? formatDateBR(idA.nascimento) : "—"}</td></tr>}
                  </>
                )}
              </tbody>
            </table>
          )}
          {t === "RECEITUARIO_ESPECIAL" && (
            <table className="p-grid p-mt">
              <tbody><tr><td colSpan={2}><span>Identificação do emitente</span>{profissional} — {council || "Registro: ________"}</td><td><span>Endereço do emitente</span>{[env.address, env.municipality && `${env.municipality}${env.uf ? `/${env.uf}` : ""}`].filter(Boolean).join(" — ") || "—"}</td></tr></tbody>
            </table>
          )}
          {doc.status === "CANCELADO" && <div className="p-cancel">DOCUMENTO CANCELADO em {formatDateTimeBR(doc.canceledAt)} por {doc.canceledByName}. Justificativa: {doc.cancelReason}</div>}
          <main className="p-body">
            {isTermo ? (
              <div className="p-termo">
                <div className="p-text">{termoTexto}</div>
                {c.complemento?.trim() ? <div className="p-text p-termo-comp">{c.complemento}</div> : null}
                {rep.ativo && rep.nome ? <div className="p-small p-mt">Representante legal: {rep.nome}{rep.vinculo ? ` (${rep.vinculo})` : ""}{rep.cpf ? ` — CPF ${rep.cpf}` : ""}</div> : null}
                <p className="p-place">{municipio ? `${municipio}, ` : ""}{dataExtenso(doc.clinicalDate)}, às {horaBR(doc.clinicalDate)}.</p>
                <div className="p-signs">
                  <div className="p-signbox"><div className="p-line" />{rep.ativo ? "Representante legal" : "Paciente"}<div className="p-small">Nome: {rep.ativo && rep.nome ? rep.nome : subjectName}</div><div className="p-small">Documento: ____________________</div></div>
                  <div className="p-signbox"><div className="p-line" />Médico(a)<div className="p-small">{profissional}</div><div className="p-small">{council}</div></div>
                  {termo?.assinaturas.includes("testemunha") && <div className="p-signbox"><div className="p-line" />Testemunha<div className="p-small">Nome: ____________________</div><div className="p-small">Documento: ____________________</div></div>}
                </div>
                {termo?.rodape && <div className="p-small p-mt">{termo.rodape}</div>}
                {termo && <div className="p-fonte">Fonte do modelo: {termo.origem} — versão {termo.versao}.</div>}
              </div>
            ) : (
              <Body c={c} template={t} subjectName={subjectName} cpf={cpf} items={items} municipio={municipio} clinicalDate={doc.clinicalDate} patient={patient} env={env} profissional={profissional} council={council} />
            )}
            {retificacoes.length > 0 && (
              <div className="p-retif">
                {retificacoes.map((r) => (
                  <div key={r.id} className="p-box">
                    <div className="p-box-t">Retificação — {formatDateTimeBR(r.finalizedAt)} — {r.finalizedByName} ({r.finalizedByCouncil})</div>
                    <div className="p-box-c p-text">{(r.content as C).texto}</div>
                  </div>
                ))}
              </div>
            )}
          </main>
          {t === "RECEITUARIO_ESPECIAL" && (
            <table className="p-grid p-rxid">
              <tbody>
                <tr><th colSpan={2}>Identificação do comprador</th><th>Identificação do fornecedor</th></tr>
                <tr><td colSpan={2}><span>Nome</span>&nbsp;</td><td rowSpan={4} className="p-forn"><div className="p-line p-mt-big" />Assinatura do farmacêutico<div className="p-small p-mt">Data: ____/____/______</div></td></tr>
                <tr><td><span>RG</span>&nbsp;</td><td><span>Órgão emissor</span>&nbsp;</td></tr>
                <tr><td colSpan={2}><span>Endereço</span>&nbsp;</td></tr>
                <tr><td><span>Cidade / UF</span>&nbsp;</td><td><span>Telefone</span>&nbsp;</td></tr>
              </tbody>
            </table>
          )}
          {!isTermo && (
            <footer className="p-foot">
              <div className="p-footrow">
                <div className="p-when">{municipio && <div>Local: {municipio}{env.uf ? `/${env.uf}` : ""}</div>}Data: {dataBR(doc.finalizedAt || doc.clinicalDate)} - {horaBR(doc.finalizedAt || doc.clinicalDate)}</div>
                <div className="p-sign">
                  <div className="p-line" />
                  {doc.finalizedAt ? (
                    <div className="p-stamp">
                      <b>{doc.finalizedByName}</b>
                      <div>{doc.finalizedByCouncil?.startsWith("CRM") ? "Médico(a)" : doc.finalizedByCouncil?.startsWith("COREN") ? "Enfermeiro(a)" : "Profissional de saúde"}</div>
                      <div>{doc.finalizedByCouncil}</div>
                    </div>
                  ) : (
                    <div>Assinatura e carimbo do profissional</div>
                  )}
                </div>
              </div>
            </footer>
          )}
          <div className="p-meta">
            {doc.finalizedAt ? (
              <>Documento nº {doc.number}, fechado eletronicamente no MEDCORE em {formatDateTimeBR(doc.finalizedAt)} por {doc.finalizedByName} ({doc.finalizedByCouncil}). Código de integridade: {doc.contentSha256?.slice(0, 16)}. </>
            ) : (
              <>Documento nº {doc.number} não finalizado (rascunho) — sem validade. </>
            )}
            {data.authorIsStudent && doc.authorName !== doc.finalizedByName ? <>Elaborado por {doc.authorName} (estudante/interno) sob supervisão. </> : null}
            Impresso em {formatDateTimeBR(data.printedAt)}.
          </div>
          {(env.address || env.phone) && <div className="p-addr">{[env.address, env.municipality && `${env.municipality}${env.uf ? `/${env.uf}` : ""}`, env.phone && `Tel.: ${env.phone}`].filter(Boolean).join(" — ")}</div>}
        </section>
      ))}
    </div>
  );
}
