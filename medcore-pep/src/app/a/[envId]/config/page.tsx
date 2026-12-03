"use client";
import { useEffect, useState } from "react";
import { Download, Trash2, UserPlus } from "lucide-react";
import { api, fmtDateTime } from "@/lib/client/api";
import { Crumb } from "@/components/AppShell";
import { useEnv } from "@/components/env/EnvContext";
import { EnvForm, type EnvData } from "@/components/env/EnvForm";
import { Confirm, Empty, Field, Spinner, useAction } from "@/components/ui";

const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrador", PROFISSIONAL: "Profissional", ESTUDANTE: "Estudante", SECRETARIA: "Secretaria", LEITURA: "Somente leitura" };

export default function Config() {
  const { env, reload, setCrumbs } = useEnv();
  const { busy, run } = useAction();
  const [v, setV] = useState<EnvData>({ ...env });
  const [members, setMembers] = useState<any[] | null>(null);
  const [nm, setNm] = useState({ username: "", role: "PROFISSIONAL" });
  const [rm, setRm] = useState<any>(null);
  const [pass, setPass] = useState({ a: "", b: "" });
  const [audit, setAudit] = useState<any[] | null>(null);
  const [busyExport, setBusyExport] = useState(false);
  const [exportMsg, setExportMsg] = useState("");
  const isAdmin = env.role === "ADMIN";
  const avulso = env.type === "AVULSO";

  useEffect(() => {
    setCrumbs(<Crumb last>Configurações</Crumb>);
    return () => setCrumbs(null);
  }, [setCrumbs]);
  const loadMembers = () => api<any[]>(`/api/environments/${env.id}/members`).then(setMembers).catch(() => setMembers([]));
  useEffect(() => {
    if (isAdmin) {
      loadMembers();
      api<any[]>(`/api/environments/${env.id}/audit`).then(setAudit).catch(() => setAudit([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [env.id, isAdmin]);

  if (!isAdmin) return <div className="m-6 card p-6 text-sm">Somente o administrador do ambiente acessa as configurações.</div>;

  async function exportar() {
    setBusyExport(true);
    try {
      const res = await fetch(`/api/environments/${env.id}/export`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passphrase: pass.a }) });
      if (!res.ok) throw new Error((await res.json()).error);
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") || "")?.[1] || "medcore.mcexp";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
      setPass({ a: "", b: "" });
      setExportMsg(`Exportação gerada (${(blob.size / 1024).toFixed(0)} KB). SHA-256: ${res.headers.get("x-content-sha256")}. Guarde o arquivo e a senha em locais separados.`);
    } catch (e) {
      setExportMsg(`Falha: ${(e as Error).message}`);
    } finally {
      setBusyExport(false);
    }
  }
  return (
    <main className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6">
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-bold uppercase text-mc-navy">{avulso ? "Cabeçalho de impressão do Atendimento Avulso" : "Dados do ambiente"}</h2>
        <EnvForm value={v} onChange={setV} avulso={avulso} />
        <div className="mt-4 flex justify-end">
          <button className="btn-primary" disabled={busy || env.status === "ARQUIVADO"} onClick={async () => { const { type: _t, ...rest } = v; if (await run(() => api(`/api/environments/${env.id}`, { method: "PATCH", body: avulso ? rest : v }), "OPERAÇÃO REALIZADA COM SUCESSO")) reload(); }}>Salvar configurações</button>
        </div>
      </section>

      {!avulso && (
        <section className="card p-4">
          <h2 className="mb-3 text-sm font-bold uppercase text-mc-navy">Usuários vinculados</h2>
          <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr_auto] sm:items-end">
            <Field label="Nome de usuário"><input className="inp" value={nm.username} onChange={(e) => setNm({ ...nm, username: e.target.value })} autoCapitalize="none" /></Field>
            <Field label="Papel"><select className="inp" value={nm.role} onChange={(e) => setNm({ ...nm, role: e.target.value })}>{Object.entries(ROLE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <button className="btn-primary" disabled={busy || !nm.username.trim()} onClick={async () => { if (await run(() => api(`/api/environments/${env.id}/members`, { body: nm }), "Usuário vinculado.")) { setNm({ username: "", role: "PROFISSIONAL" }); loadMembers(); } }}><UserPlus className="h-4 w-4" /> Vincular</button>
          </div>
          {!members ? <Spinner /> : (
            <ul className="divide-y divide-mc-line rounded border border-mc-line">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                  <span className="flex-1">{m.fullName} <span className="text-xs text-slate-500">({m.username})</span></span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{ROLE_LABEL[m.role]}</span>
                  <button className="rounded p-1 text-red-700 hover:bg-red-50" onClick={() => setRm(m)} aria-label={`Remover ${m.fullName}`}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section className="card p-4">
        <h2 className="mb-1 text-sm font-bold uppercase text-mc-navy">Exportação completa cifrada</h2>
        <p className="mb-3 text-xs text-slate-600">Gera um arquivo com todos os dados do ambiente (pacientes, documentos, resultados, anexos), cifrado com AES-256-GCM pela senha informada. Pode ser restaurado em um novo ambiente.</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Senha (mín. 12 caracteres)"><input type="password" className="inp" value={pass.a} onChange={(e) => setPass({ ...pass, a: e.target.value })} autoComplete="new-password" /></Field>
          <Field label="Repita a senha"><input type="password" className="inp" value={pass.b} onChange={(e) => setPass({ ...pass, b: e.target.value })} autoComplete="new-password" /></Field>
          <button className="btn-primary" disabled={busyExport || pass.a.length < 12 || pass.a !== pass.b} onClick={exportar}><Download className="h-4 w-4" /> {busyExport ? "Gerando..." : "Exportar"}</button>
        </div>
        {exportMsg && <p className="mt-2 break-all text-xs text-slate-700">{exportMsg}</p>}
      </section>

      <section className="card p-4">
        <h2 className="mb-3 text-sm font-bold uppercase text-mc-navy">Trilha de auditoria (últimos eventos)</h2>
        {!audit ? <Spinner /> : audit.length === 0 ? <Empty>Sem eventos.</Empty> : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-slate-50 text-left uppercase text-slate-600"><tr><th className="p-1.5">Data/hora</th><th>Usuário</th><th>Ação</th><th>Registro</th></tr></thead>
              <tbody>{audit.map((a) => <tr key={a.id} className="border-t border-mc-line"><td className="whitespace-nowrap p-1.5">{fmtDateTime(a.at)}</td><td>{a.userName}</td><td className="font-mono">{a.action}</td><td className="text-slate-500">{a.entityType} {a.entityId?.slice(0, 8)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
      {rm && <Confirm title="Remover vínculo" text={`Remover ${rm.fullName} deste ambiente? Os registros feitos por ele(a) permanecem.`} danger onNo={() => setRm(null)} onYes={async () => { const m = rm; setRm(null); if (await run(() => api(`/api/environments/${env.id}/members/${m.id}`, { method: "DELETE" }), "Vínculo removido.")) loadMembers(); }} />}
    </main>
  );
}
