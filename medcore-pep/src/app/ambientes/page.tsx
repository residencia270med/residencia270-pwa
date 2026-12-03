"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Building2, FlaskConical, FolderInput, Plus, Settings, Trash2, UserRound, Users } from "lucide-react";
import { api } from "@/lib/client/api";
import { AppShell, Crumb, useMe } from "@/components/AppShell";
import { Confirm, Empty, Field, Modal, Spinner, useAction, useToast } from "@/components/ui";
import { ENV_TYPE_LABEL, EnvForm, type EnvData } from "@/components/env/EnvForm";

type Env = { id: string; name: string; type: string; status: string; institution: string | null; municipality: string | null; uf: string | null; isTest: boolean; role: string; patients: number };

const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrador", PROFISSIONAL: "Profissional", ESTUDANTE: "Estudante", SECRETARIA: "Secretaria", LEITURA: "Somente leitura" };

function Inner() {
  const me = useMe();
  const toast = useToast();
  const { busy, run } = useAction();
  const [envs, setEnvs] = useState<Env[] | null>(null);
  const [novo, setNovo] = useState<EnvData | null>(null);
  const [restore, setRestore] = useState(false);
  const [del, setDel] = useState<{ env: Env; step: 1 | 2 } | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const load = useCallback(() => api<Env[]>("/api/environments").then(setEnvs).catch((e) => toast("erro", e.message)), [toast]);
  useEffect(() => {
    load();
  }, [load]);

  if (!envs) return <Spinner label="Buscando serviços..." />;
  const avulso = envs.find((e) => e.type === "AVULSO");
  const ativos = envs.filter((e) => e.type !== "AVULSO" && e.status === "ATIVO");
  const arquivados = envs.filter((e) => e.status === "ARQUIVADO");

  async function criar() {
    const r = await run(() => api<{ id: string }>("/api/environments", { body: novo }), "Ambiente criado com sucesso.");
    if (r) {
      setNovo(null);
      load();
    }
  }
  async function arquivar(e: Env, archive: boolean) {
    if (await run(() => api(`/api/environments/${e.id}/archive`, { body: { archive } }), archive ? "Ambiente arquivado (somente consulta)." : "Ambiente reativado.")) load();
  }
  async function excluir(e: Env) {
    const r = await run(() => api(`/api/environments/${e.id}`, { method: "DELETE", body: { confirmacao1: true, confirmacao2: true } }), "Ambiente excluído.");
    setDel(null);
    if (r) load();
  }

  const Card = ({ e }: { e: Env }) => (
    <div className={`card flex flex-col p-4 ${e.status === "ARQUIVADO" ? "opacity-80" : ""}`} data-testid="env-card">
      <div className="flex items-start gap-3">
        <div className={`rounded-md p-2 ${e.isTest ? "bg-amber-100 text-amber-800" : "bg-mc-sky text-mc-blue"}`}>{e.isTest ? <FlaskConical className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}</div>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold text-mc-navy">{e.name}</div>
          <div className="text-xs text-slate-500">{ENV_TYPE_LABEL[e.type]}{e.municipality ? ` · ${e.municipality}${e.uf ? `/${e.uf}` : ""}` : ""}</div>
          <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{ROLE_LABEL[e.role]}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">{e.patients} paciente(s)</span>
            {e.status === "ARQUIVADO" && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">Arquivado — somente consulta</span>}
            {e.isTest && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">Teste</span>}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={`/a/${e.id}`} className="btn-primary flex-1">Entrar</Link>
        {e.role === "ADMIN" && (
          <>
            <Link href={`/a/${e.id}/config`} className="btn-sec" title="Configurar" aria-label={`Configurar ${e.name}`}><Settings className="h-4 w-4" /></Link>
            <button className="btn-sec" disabled={busy} onClick={() => arquivar(e, e.status !== "ARQUIVADO")} title={e.status === "ARQUIVADO" ? "Reativar" : "Arquivar"} aria-label={e.status === "ARQUIVADO" ? `Reativar ${e.name}` : `Arquivar ${e.name}`}>
              {e.status === "ARQUIVADO" ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
            </button>
            <button className="btn-sec text-red-700" disabled={busy} onClick={() => setDel({ env: e, step: 1 })} title="Excluir" aria-label={`Excluir ${e.name}`}>
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-6xl p-4 sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-mc-navy">Selecione o ambiente de trabalho</h1>
          <p className="text-sm text-slate-600">Cada ambiente tem pacientes, documentos e configurações independentes.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(me.professionalType !== "SECRETARIA" || me.isSystemAdmin) && (
            <>
              <button className="btn-sec" onClick={() => setRestore(true)}><FolderInput className="h-4 w-4" /> Restaurar exportação</button>
              <button className="btn-primary" onClick={() => setNovo({ name: "", type: "USF", agendaEnabled: false, controlledRxEnabled: false })}><Plus className="h-4 w-4" /> Novo ambiente</button>
            </>
          )}
        </div>
      </div>

      {avulso && (
        <Link href={`/a/${avulso.id}`} className="card mb-6 flex items-center gap-4 border-mc-teal/40 bg-gradient-to-r from-white to-teal-50 p-4 hover:shadow-md" data-testid="avulso-card">
          <div className="rounded-md bg-mc-teal p-2.5 text-white"><UserRound className="h-6 w-6" /></div>
          <div className="flex-1">
            <div className="font-semibold text-mc-navy">Atendimento Avulso</div>
            <div className="text-sm text-slate-600">Registro rápido sem cadastro completo, com documentos, resultados e busca posterior pelo nome.</div>
          </div>
          <span className="btn-sec hidden sm:inline-flex">Abrir</span>
        </Link>
      )}

      <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Ambientes</h2>
      {ativos.length === 0 ? (
        <div className="card"><Empty>Nenhum ambiente ativo. Crie um ambiente (USF, consultório ou teste) para começar.</Empty></div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{ativos.map((e) => <Card key={e.id} e={e} />)}</div>
      )}

      {arquivados.length > 0 && (
        <div className="mt-6">
          <button className="text-xs font-bold uppercase tracking-wider text-slate-500 hover:text-mc-navy" onClick={() => setShowArchived((s) => !s)}>
            {showArchived ? "▾" : "▸"} Arquivados ({arquivados.length})
          </button>
          {showArchived && <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{arquivados.map((e) => <Card key={e.id} e={e} />)}</div>}
        </div>
      )}

      {novo && (
        <Modal title="Novo ambiente" wide onClose={() => setNovo(null)} footer={<><button className="btn-sec" onClick={() => setNovo(null)}>Cancelar</button><button className="btn-primary" disabled={busy || novo.name.trim().length < 2} onClick={criar}>Criar ambiente</button></>}>
          <EnvForm value={novo} onChange={setNovo} isNew />
          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><Users className="h-3.5 w-3.5" /> Você será o administrador e poderá vincular outros usuários.</p>
        </Modal>
      )}
      {restore && <RestoreModal onClose={() => setRestore(false)} onDone={() => { setRestore(false); load(); }} />}
      {del?.step === 1 && (
        <Confirm title="Excluir ambiente" text={<>Tem certeza que deseja excluir o ambiente <b>{del.env.name}</b>?</>} yes="Continuar" no="Cancelar" danger onNo={() => setDel(null)} onYes={() => setDel({ env: del.env, step: 2 })} />
      )}
      {del?.step === 2 && (
        <Confirm
          title="Confirmação final"
          text={
            <>
              <p>Excluir definitivamente <b>{del.env.name}</b>?</p>
              {!del.env.isTest && <p className="mt-2 text-xs text-slate-500">Ambientes com registros clínicos não são excluídos (guarda legal). Nesses casos, utilize o arquivamento.</p>}
            </>
          }
          yes="Excluir definitivamente"
          no="Cancelar"
          danger
          onNo={() => setDel(null)}
          onYes={() => excluir(del.env)}
        />
      )}
    </main>
  );
}

function RestoreModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { busy, run } = useAction();
  const [file, setFile] = useState<File | null>(null);
  const [pass, setPass] = useState("");
  async function go() {
    const fd = new FormData();
    fd.append("file", file!);
    fd.append("passphrase", pass);
    if (await run(() => api("/api/environments/restore", { form: fd }), "Exportação restaurada em um novo ambiente.")) onDone();
  }
  return (
    <Modal title="Restaurar exportação" onClose={onClose} footer={<><button className="btn-sec" onClick={onClose}>Cancelar</button><button className="btn-primary" disabled={busy || !file || pass.length < 12} onClick={go}>{busy ? "Restaurando..." : "Restaurar"}</button></>}>
      <p className="mb-3 text-sm text-slate-600">A restauração cria um <b>novo ambiente</b> com os dados do arquivo. Nada existente é sobrescrito.</p>
      <Field label="Arquivo (.mcexp)"><input type="file" accept=".mcexp,application/octet-stream" className="inp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
      <Field label="Senha da exportação" className="mt-3"><input type="password" className="inp" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" /></Field>
    </Modal>
  );
}

export default function Page() {
  return (
    <AppShell crumbs={<Crumb last>Ambientes</Crumb>}>
      <Inner />
    </AppShell>
  );
}
