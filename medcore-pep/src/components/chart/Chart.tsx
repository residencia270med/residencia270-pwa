"use client";
import { useEffect, useMemo, useState } from "react";
import { AlertOctagon, ClipboardList, FileHeart, FileSignature, FlaskConical, FolderTree, IdCard, NotebookPen, Pill, Send, Stethoscope } from "lucide-react";
import { can, useEnv } from "../env/EnvContext";
import { SubjectHeader, type Subject } from "./common";
import { DocWorkspace, type ModuleDef } from "./DocWorkspace";
import { Alergias, Cadastro, Historico, ResultadosAnteriores } from "./modules";

type Item = { key: string; label: string; icon: React.ComponentType<{ className?: string }>; doc?: ModuleDef; patientOnly?: boolean; avulsoOnly?: boolean; clinical?: boolean };

export function Chart({ subject, reload }: { subject: Subject; reload: () => void }) {
  const { env } = useEnv();
  const items: Item[] = useMemo(
    () => [
      { key: "atendimento", label: "Atendimento", icon: NotebookPen, avulsoOnly: true, clinical: true, doc: { key: "atendimento", label: "Atendimento", tabs: [{ template: "ATENDIMENTO_AVULSO", label: "Atendimento avulso" }], types: ["ATENDIMENTO_AVULSO"] } },
      { key: "consulta", label: "Consulta médica", icon: Stethoscope, clinical: true, doc: { key: "consulta", label: "Consulta médica", chooser: true, tabs: [{ template: "CONSULTA_PRIMEIRA", label: "Primeira consulta" }, { template: "CONSULTA_RETORNO", label: "Retorno" }, { template: "FOLHA_BRANCO", label: "Folha em branco" }], types: ["EVOLUCAO"] } },
      { key: "exames", label: "Solicitar exames", icon: FlaskConical, clinical: true, doc: { key: "exames", label: "Exames", tabs: [{ template: "SOLICITACAO_LAB", label: "Laboratoriais" }, { template: "SOLICITACAO_IMAGEM", label: "Imagem" }, { template: "APAC", label: "Laudo APAC (SUS)" }], types: ["SOLICITACAO_LAB", "SOLICITACAO_IMAGEM", "APAC"] } },
      { key: "resultados", label: "Resultados", icon: ClipboardList, clinical: true, doc: { key: "resultados", label: "Resultados", tabs: [{ template: "RESULTADO_LAB", label: "Laboratoriais" }, { template: "RESULTADO_IMAGEM", label: "Imagem" }], types: ["RESULTADO_LAB", "RESULTADO_IMAGEM"], listByTab: true } },
      { key: "receita", label: "Receituário", icon: Pill, clinical: true, doc: { key: "receita", label: "Receituário", tabs: [{ template: "RECEITUARIO", label: "Receituário simples" }, { template: "RECEITUARIO_ESPECIAL", label: "Controle especial" }], types: ["RECEITUARIO", "RECEITUARIO_ESPECIAL"] } },
      { key: "atestado", label: "Atestado", icon: FileHeart, clinical: true, doc: { key: "atestado", label: "Atestado", tabs: [{ template: "ATESTADO", label: "Atestado médico" }, { template: "DECLARACAO_COMPARECIMENTO", label: "Declaração de comparecimento" }, { template: "DOCUMENTO_RAPIDO", label: "Relatório / outro documento" }], types: ["ATESTADO", "DECLARACAO_COMPARECIMENTO", "DOCUMENTO_RAPIDO"] } },
      { key: "encaminhamento", label: "Encaminhamento", icon: Send, clinical: true, doc: { key: "encaminhamento", label: "Encaminhamento", tabs: [{ template: "ENCAMINHAMENTO", label: "Encaminhamento" }, { template: "APAC", label: "Laudo APAC (SUS)" }], types: ["ENCAMINHAMENTO", "APAC"] } },
      { key: "termos", label: "Termo de consentimento", icon: FileSignature, clinical: true, doc: { key: "termos", label: "Termo de consentimento", tabs: [{ template: "TERMO_CONSENTIMENTO", label: "Termo de consentimento" }], types: ["TERMO_CONSENTIMENTO"] } },
      { key: "alergias", label: "Alergias", icon: AlertOctagon, patientOnly: true, clinical: true },
      { key: "historico", label: "Histórico", icon: FolderTree, clinical: true },
      { key: "cadastro", label: "Cadastro", icon: IdCard, patientOnly: true },
    ],
    [],
  );
  const visible = items.filter((i) => (subject.kind === "patient" ? !i.avulsoOnly : !i.patientOnly) && (!i.clinical || can(env, "clinical.read")));
  // O módulo aberto fica no endereço (?m=...): "Voltar" e a reabertura do app voltam ao mesmo ponto.
  const fromUrl = () => new URLSearchParams(window.location.search).get("m");
  const [mod, setModState] = useState(() => fromUrl() ?? visible[0]?.key ?? "cadastro");
  function setMod(k: string) {
    if (k === mod) return;
    const u = new URL(window.location.href);
    u.searchParams.set("m", k);
    u.searchParams.delete("d");
    window.history.pushState(window.history.state, "", u);
    setModState(k);
  }
  useEffect(() => {
    const h = () => setModState(fromUrl() ?? visible[0]?.key ?? "cadastro");
    window.addEventListener("popstate", h);
    return () => window.removeEventListener("popstate", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const cur = visible.find((i) => i.key === mod) ?? visible[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ height: "calc(100dvh - 3rem)" }}>
      <SubjectHeader s={subject} />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav className="no-print flex shrink-0 overflow-x-auto bg-mc-navy md:w-[116px] md:flex-col md:overflow-y-auto" aria-label="Módulos do prontuário">
          {visible.map((i) => {
            const Icon = i.icon;
            const sel = cur?.key === i.key;
            return (
              <button
                key={i.key}
                onClick={() => setMod(i.key)}
                aria-current={sel ? "page" : undefined}
                className={`flex min-w-[78px] flex-col items-center gap-1 border-b-2 px-1 py-2.5 text-center text-[10px] font-semibold uppercase leading-tight tracking-normal break-words md:min-w-0 md:border-b-0 md:border-l-4 ${sel ? "border-mc-teal bg-white/10 text-white" : "border-transparent text-sky-100/80 hover:bg-white/5 hover:text-white"}`}
              >
                <Icon className="h-5 w-5" />
                {i.label}
              </button>
            );
          })}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {!cur ? null : cur.doc ? (
            <>
              <DocWorkspace key={cur.key} mod={cur.doc} subject={subject} fixedDocId={cur.key === "atendimento" && subject.kind === "avulso" ? subject.avulso.id : undefined} onSubjectChanged={reload} />
              {cur.key === "resultados" && <ResultadosAnteriores subject={subject} />}
            </>
          ) : cur.key === "alergias" && subject.kind === "patient" ? (
            <Alergias patient={subject.patient} onChanged={reload} />
          ) : cur.key === "historico" ? (
            <Historico subject={subject} />
          ) : cur.key === "cadastro" && subject.kind === "patient" ? (
            <Cadastro patient={subject.patient} onChanged={reload} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
