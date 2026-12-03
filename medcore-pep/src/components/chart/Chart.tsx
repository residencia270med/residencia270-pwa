"use client";
import { useMemo, useState } from "react";
import { Activity, AlertOctagon, ClipboardList, FileHeart, FilePlus, FileText, FlaskConical, FolderTree, IdCard, LayoutDashboard, NotebookPen, Pill, Stethoscope } from "lucide-react";
import { can, useEnv } from "../env/EnvContext";
import { SubjectHeader, type Subject } from "./common";
import { DocWorkspace, type ModuleDef } from "./DocWorkspace";
import { Alergias, Cadastro, Historico, Problemas, Resultados, Resumo, SinaisVitais } from "./modules";

type Item = { key: string; label: string; icon: React.ComponentType<{ className?: string }>; doc?: ModuleDef; patientOnly?: boolean; avulsoOnly?: boolean; clinical?: boolean };

export function Chart({ subject, reload }: { subject: Subject; reload: () => void }) {
  const { env } = useEnv();
  const rxOff = env.controlledRxEnabled ? undefined : "Não habilitado neste ambiente (configure os requisitos legais).";
  const items: Item[] = useMemo(
    () => [
      { key: "atendimento", label: "Atendimento", icon: NotebookPen, avulsoOnly: true, clinical: true, doc: { key: "atendimento", label: "Atendimento", tabs: [{ template: "ATENDIMENTO_AVULSO", label: "Atendimento avulso" }], types: ["ATENDIMENTO_AVULSO"] } },
      { key: "resumo", label: "Resumo", icon: LayoutDashboard, patientOnly: true, clinical: true },
      { key: "evolucao", label: "Evolução", icon: Stethoscope, clinical: true, doc: { key: "evolucao", label: "Evolução", tabs: [{ template: "EVOLUCAO_LIVRE", label: "Texto livre" }, { template: "EVOLUCAO_ESTRUTURADA", label: "Estruturada" }, { template: "ADMISSAO", label: "1ª consulta / admissão" }], types: ["EVOLUCAO"] } },
      { key: "exames", label: "Solicitar exames", icon: FlaskConical, clinical: true, doc: { key: "exames", label: "Exames", tabs: [{ template: "SOLICITACAO_LAB", label: "Laboratoriais" }, { template: "SOLICITACAO_IMAGEM", label: "Imagem" }], types: ["SOLICITACAO_LAB", "SOLICITACAO_IMAGEM"] } },
      { key: "resultados", label: "Resultados", icon: ClipboardList, clinical: true },
      { key: "receita", label: "Receituário", icon: Pill, clinical: true, doc: { key: "receita", label: "Receituário", tabs: [{ template: "RECEITUARIO", label: "Simples" }, { template: "RECEITUARIO_ESPECIAL", label: "Controle especial", disabled: rxOff }], types: ["RECEITUARIO", "RECEITUARIO_ESPECIAL"] } },
      { key: "atestado", label: "Atestado", icon: FileHeart, clinical: true, doc: { key: "atestado", label: "Atestado", tabs: [{ template: "ATESTADO", label: "Atestado" }, { template: "DECLARACAO_COMPARECIMENTO", label: "Declaração de comparecimento" }], types: ["ATESTADO", "DECLARACAO_COMPARECIMENTO"] } },
      { key: "documentos", label: "Documentos", icon: FilePlus, clinical: true, doc: { key: "documentos", label: "Documentos", tabs: [{ template: "DOCUMENTO_RAPIDO", label: "Documento rápido" }], types: ["DOCUMENTO_RAPIDO"] } },
      { key: "sinais", label: "Sinais vitais", icon: Activity, clinical: true },
      { key: "problemas", label: "Problemas", icon: FileText, patientOnly: true, clinical: true },
      { key: "alergias", label: "Alergias", icon: AlertOctagon, patientOnly: true, clinical: true },
      { key: "historico", label: "Histórico", icon: FolderTree, clinical: true },
      { key: "cadastro", label: "Cadastro", icon: IdCard, patientOnly: true },
    ],
    [rxOff],
  );
  const visible = items.filter((i) => (subject.kind === "patient" ? !i.avulsoOnly : !i.patientOnly) && (!i.clinical || can(env, "clinical.read")));
  const [mod, setMod] = useState(visible[0]?.key ?? "cadastro");
  const cur = visible.find((i) => i.key === mod) ?? visible[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col" style={{ height: "calc(100dvh - 3rem)" }}>
      <SubjectHeader s={subject} />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav className="no-print flex shrink-0 overflow-x-auto bg-mc-navy md:w-[92px] md:flex-col md:overflow-y-auto" aria-label="Módulos do prontuário">
          {visible.map((i) => {
            const Icon = i.icon;
            const sel = cur?.key === i.key;
            return (
              <button
                key={i.key}
                onClick={() => setMod(i.key)}
                aria-current={sel ? "page" : undefined}
                className={`flex min-w-[78px] flex-col items-center gap-1 border-b-2 px-1 py-2.5 text-center text-[10px] font-semibold uppercase leading-tight tracking-wide md:min-w-0 md:border-b-0 md:border-l-4 ${sel ? "border-mc-teal bg-white/10 text-white" : "border-transparent text-sky-100/80 hover:bg-white/5 hover:text-white"}`}
              >
                <Icon className="h-5 w-5" />
                {i.label}
              </button>
            );
          })}
        </nav>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {!cur ? null : cur.doc ? (
            <DocWorkspace key={cur.key} mod={cur.doc} subject={subject} fixedDocId={cur.key === "atendimento" && subject.kind === "avulso" ? subject.avulso.id : undefined} onSubjectChanged={reload} />
          ) : cur.key === "resumo" && subject.kind === "patient" ? (
            <Resumo patient={subject.patient} go={setMod} />
          ) : cur.key === "resultados" ? (
            <Resultados subject={subject} />
          ) : cur.key === "sinais" ? (
            <SinaisVitais subject={subject} />
          ) : cur.key === "problemas" && subject.kind === "patient" ? (
            <Problemas patient={subject.patient} />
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
