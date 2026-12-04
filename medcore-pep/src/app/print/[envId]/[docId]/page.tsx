import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, resolveSession } from "@/lib/auth/session";
import { documentForPrint } from "@/lib/services/documents";
import { AppError } from "@/lib/errors";
import { formatAge, formatCpf, formatDateBR, formatDateTimeBR } from "@/lib/text";
import { PrintToolbar } from "@/components/PrintToolbar";
import "./print.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "MEDCORE — Impressão" };

type C = Record<string, any>;

function Sec({ t, v }: { t: string; v?: string | null }) {
  if (!v || !String(v).trim()) return null;
  return (
    <div className="p-sec">
      <div className="p-sec-t">{t}</div>
      <div className="p-text">{v}</div>
    </div>
  );
}

function Body({ template, c, subjectName, items }: { template: string; c: C; subjectName: string; items: number[] | null }) {
  switch (template) {
    case "EVOLUCAO_LIVRE":
    case "RETIFICACAO":
      return <div className="p-text">{c.texto}</div>;
    case "EVOLUCAO_ESTRUTURADA": {
      const e = c.enfermagem ?? {};
      const vit = [e.pas != null && `PAS ${e.pas}`, e.pad != null && `PAD ${e.pad}`, e.fc != null && `FC ${e.fc}`, e.fr != null && `FR ${e.fr}`, e.temp != null && `T ${e.temp}`, e.spo2 != null && `SpO₂ ${e.spo2}%`, e.diurese && `Diurese ${e.diurese}`, e.glicemia != null && `Glicemia capilar ${e.glicemia}`].filter(Boolean).join("   ");
      return (
        <>
          <Sec t="Hipóteses diagnósticas" v={c.hipoteses} />
          <div className="p-2col"><Sec t="Medicações em uso" v={c.medicacoesEmUso} /><Sec t="Dispositivos" v={c.dispositivos} /></div>
          <Sec t="Sinais vitais" v={vit} />
          <Sec t="Evolução" v={c.evolucao} />
          <Sec t="Exame físico" v={c.exameFisico} />
          <Sec t="Condutas" v={c.condutas} />
        </>
      );
    }
    case "ADMISSAO":
      return (
        <>
          {([["qp", "Queixa principal"], ["hda", "História da doença atual"], ["antecedentes", "Antecedentes pessoais"], ["alergias", "Alergias"], ["medicamentos", "Medicamentos em uso"], ["historiaFamiliarSocial", "História familiar e social"], ["sinaisVitais", "Sinais vitais"], ["exameFisico", "Exame físico"], ["hipoteses", "Hipóteses diagnósticas"], ["avaliacao", "Avaliação"], ["conduta", "Conduta"], ["orientacoes", "Orientações"]] as const).map(([k, t]) => <Sec key={k} t={t} v={c[k]} />)}
        </>
      );
    case "SOLICITACAO_LAB":
    case "SOLICITACAO_IMAGEM": {
      const all: C[] = c.items ?? [];
      const list = all.map((it, i) => ({ it, i })).filter(({ i }) => !items || items.includes(i));
      return (
        <>
          <table className="p-table">
            <thead><tr><th style={{ width: "8%" }}>Nº</th><th>Exame</th><th style={{ width: "8%" }}>Qtd.</th><th style={{ width: "30%" }}>Observação</th></tr></thead>
            <tbody>
              {list.map(({ it }, n) => (
                <tr key={n}>
                  <td>{n + 1}</td>
                  <td>
                    <b>{it.name}</b>{it.urgent ? <span className="p-urg"> URGENTE</span> : null}
                    {template === "SOLICITACAO_IMAGEM" && (it.region || it.contrast) ? <div className="p-small">{[it.region, it.contrast ? "com contraste" : ""].filter(Boolean).join(" · ")}</div> : null}
                  </td>
                  <td>{it.quantity}</td>
                  <td>{it.observation}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Sec t="Indicação clínica" v={c.indicacao} />
          <Sec t="Observações" v={c.observacoes} />
        </>
      );
    }
    case "RECEITUARIO":
    case "RECEITUARIO_ESPECIAL":
      return (
        <>
          {(c.items ?? []).map((it: C, i: number) => (
            <div key={i} className="p-rx">
              <div><b>{i + 1}. {it.medicamento}</b>{it.via ? ` — uso ${it.via}` : ""}<span className="p-rx-q">{it.quantidade}</span></div>
              {it.posologia && <div className="p-text p-indent">{it.posologia}</div>}
            </div>
          ))}
          {c.texto && <div className="p-text" style={{ marginTop: 10 }}>{c.texto}</div>}
        </>
      );
    case "ATESTADO":
      return (
        <div className="p-letter">
          <p>Atesto, para os devidos fins, que <b>{subjectName}</b> foi atendido(a) nesta data{c.dias ? <>, necessitando de <b>{c.dias} ({c.dias === 1 || c.dias === "1" ? "um" : c.dias}) dia(s)</b> de afastamento de suas atividades a partir de <b>{c.dataInicio ? formatDateBR(c.dataInicio) : "—"}</b></> : null}.</p>
          {c.cid && c.cidAutorizado && <p>CID-10: <b>{c.cid}</b> (incluído com autorização do(a) paciente).</p>}
          {c.texto && <p className="p-text">{c.texto}</p>}
        </div>
      );
    case "DECLARACAO_COMPARECIMENTO":
      return (
        <div className="p-letter">
          <p>Declaro, para os devidos fins, que <b>{subjectName}</b> compareceu a este serviço no dia <b>{c.data ? formatDateBR(c.data) : "—"}</b>{c.horaInicio ? <> das <b>{c.horaInicio}</b></> : null}{c.horaFim ? <> às <b>{c.horaFim}</b></> : null}{c.finalidade ? <>, para {c.finalidade}</> : null}.</p>
          {c.acompanhante && <p>Acompanhante: {c.acompanhante}.</p>}
        </div>
      );
    case "DOCUMENTO_RAPIDO":
      return <div className="p-text">{c.texto}</div>;
    case "ATENDIMENTO_AVULSO":
      return (
        <>
          {([["motivo", "Motivo do atendimento"], ["historia", "História"], ["avaliacao", "Avaliação / exame"], ["hipoteses", "Hipóteses"], ["conduta", "Conduta"], ["justificativas", "Justificativas"], ["orientacoes", "Orientações"], ["observacoes", "Observações"]] as const).map(([k, t]) => <Sec key={k} t={t} v={c[k]} />)}
        </>
      );
    default:
      return null;
  }
}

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
  const isLetter = ["ATESTADO", "DECLARACAO_COMPARECIMENTO", "RECEITUARIO", "RECEITUARIO_ESPECIAL"].includes(doc.type);
  const title = doc.type === "RECEITUARIO_ESPECIAL" ? "RECEITUÁRIO DE CONTROLE ESPECIAL" : doc.title.toUpperCase();
  const copies = doc.type === "RECEITUARIO_ESPECIAL" ? ["1ª via — Farmácia", "2ª via — Paciente"] : [null];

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
            <div className="p-head-r">MEDCORE PEP<br />Doc. nº {doc.number}{via ? <><br />{via}</> : null}</div>
          </header>
          <h1 className="p-title">{title}</h1>
          <table className="p-grid">
            <tbody>
              {patient ? (
                <>
                  <tr>
                    <td colSpan={3}><span>Paciente</span>{patient.fullName}{patient.socialName ? ` (${patient.socialName})` : ""}</td>
                    <td><span>Prontuário</span>{patient.id.slice(0, 8).toUpperCase()}</td>
                  </tr>
                  <tr>
                    <td><span>Nascimento</span>{formatDateBR(patient.birthDate)}</td>
                    <td><span>Idade</span>{formatAge(patient.birthDate, new Date(doc.clinicalDate))}</td>
                    <td><span>CPF</span>{formatCpf(patient.cpf) || "—"}</td>
                    <td><span>Data do atendimento</span>{formatDateTimeBR(doc.clinicalDate)}</td>
                  </tr>
                  {!isLetter && (
                    <tr><td colSpan={4}><span>Alergias</span>{allergies.length ? allergies.map((a) => a.substance).join(", ") : "Não registradas"}</td></tr>
                  )}
                  {(doc.type === "RECEITUARIO_ESPECIAL") && <tr><td colSpan={4}><span>Endereço</span>{[patient.address, patient.municipality, patient.uf].filter(Boolean).join(" — ") || "—"}</td></tr>}
                </>
              ) : (
                <>
                  <tr>
                    <td colSpan={3}><span>Nome (atendimento avulso)</span>{subjectName}</td>
                    <td><span>Data do atendimento</span>{formatDateTimeBR(doc.clinicalDate)}</td>
                  </tr>
                  {(idA.cpf || idA.nascimento) && <tr><td colSpan={2}><span>CPF</span>{idA.cpf || "—"}</td><td colSpan={2}><span>Nascimento</span>{idA.nascimento ? formatDateBR(idA.nascimento) : "—"}</td></tr>}
                </>
              )}
            </tbody>
          </table>
          {doc.status === "CANCELADO" && <div className="p-cancel">DOCUMENTO CANCELADO em {formatDateTimeBR(doc.canceledAt)} por {doc.canceledByName}. Justificativa: {doc.cancelReason}</div>}
          <main className="p-body">
            <Body template={doc.template} c={c} subjectName={subjectName} items={items} />
            {retificacoes.length > 0 && (
              <div className="p-retif">
                {retificacoes.map((r) => (
                  <div key={r.id} className="p-sec">
                    <div className="p-sec-t">Retificação — {formatDateTimeBR(r.finalizedAt)} — {r.finalizedByName} ({r.finalizedByCouncil})</div>
                    <div className="p-text">{(r.content as C).texto}</div>
                  </div>
                ))}
              </div>
            )}
          </main>
          <footer className="p-foot">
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
            <div className="p-meta">
              {doc.finalizedAt ? (
                <>Documento fechado eletronicamente no MEDCORE em {formatDateTimeBR(doc.finalizedAt)} por {doc.finalizedByName} ({doc.finalizedByCouncil}). Código de integridade: {doc.contentSha256?.slice(0, 16)}. </>
              ) : (
                <>Documento não finalizado (rascunho) — sem validade. </>
              )}
              {data.authorIsStudent && doc.authorName !== doc.finalizedByName ? <>Elaborado por {doc.authorName} (estudante/interno) sob supervisão. </> : doc.authorName !== doc.finalizedByName ? <>Elaborado por {doc.authorName}. </> : null}
              Impresso em {formatDateTimeBR(data.printedAt)} por {data.printedBy}.
            </div>
            {(env.address || env.phone) && <div className="p-addr">{[env.address, env.municipality && `${env.municipality}${env.uf ? `/${env.uf}` : ""}`, env.phone && `Tel.: ${env.phone}`].filter(Boolean).join(" — ")}</div>}
          </footer>
        </section>
      ))}
    </div>
  );
}
