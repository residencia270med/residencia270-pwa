"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { api, fmtDateTime } from "@/lib/client/api";
import { AppShell, Crumb, PROF_LABEL, useMe } from "@/components/AppShell";
import { Field, Modal, Spinner, useAction, useToast } from "@/components/ui";

type U = { id: string; username: string; fullName: string; email: string | null; isActive: boolean; isSystemAdmin: boolean; professionalType: string; councilType: string | null; councilNumber: string | null; councilUf: string | null; canSign: boolean };

function Inner() {
  const me = useMe();
  const { busy, run } = useAction();
  const toast = useToast();
  const [users, setUsers] = useState<U[] | null>(null);
  const [ed, setEd] = useState<any>(null);
  const [cat, setCat] = useState({ kind: "EXAMES", source: "", csv: "" });
  const [audit, setAudit] = useState<any[] | null>(null);
  const [resets, setResets] = useState<any[]>([]);
  const [temp, setTemp] = useState<{ name: string; pass: string } | null>(null);
  const loadResets = () => api<any[]>("/api/admin/reset-requests").then(setResets).catch(() => {});
  const load = () => api<U[]>("/api/admin/users").then(setUsers).catch(() => setUsers([]));
  useEffect(() => {
    if (me.isSystemAdmin) {
      load();
      loadResets();
      api<any[]>("/api/admin/audit").then(setAudit).catch(() => setAudit([]));
    }
  }, [me.isSystemAdmin]);
  if (!me.isSystemAdmin) return <div className="m-6 card p-6 text-sm">Acesso restrito ao administrador do sistema.</div>;
  async function salvar() {
    const body = { ...ed, councilType: ed.councilType || null, councilNumber: ed.councilNumber || null, councilUf: ed.councilUf || null, email: ed.email || null, password: ed.password || undefined };
    const ok = ed.id ? await run(() => api(`/api/admin/users/${ed.id}`, { method: "PATCH", body: (({ id: _i, username: _u, ...r }) => r)(body) }), "OPERAÇÃO REALIZADA COM SUCESSO") : await run(() => api("/api/admin/users", { body }), "Usuário criado. Ele deverá trocar a senha no primeiro acesso.");
    if (ok) {
      setEd(null);
      load();
    }
  }
  return (
    <main className="mx-auto w-full max-w-5xl space-y-4 p-4 sm:p-6">
      {(resets.length > 0 || temp) && (
        <section className="card border-amber-300 p-4">
          <h2 className="mb-2 text-sm font-bold uppercase text-amber-900">Pedidos de redefinição de senha</h2>
          {temp && (
            <div className="mb-3 rounded border-2 border-dashed border-amber-400 bg-amber-50 p-3 text-sm">
              Senha provisória de <b>{temp.name}</b>: <span className="font-mono text-lg font-bold" data-testid="temp-pass">{temp.pass}</span>
              <div className="text-xs text-slate-600">Entregue pessoalmente. No primeiro acesso o usuário criará nova senha. Ela não será mostrada novamente.</div>
              <button className="btn-sec mt-2" onClick={() => setTemp(null)}>Já entreguei</button>
            </div>
          )}
          {resets.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-2 border-t border-mc-line py-2 text-sm">
              <span className="flex-1">{r.fullName} <span className="text-xs text-slate-500">({r.username}) · pedido em {fmtDateTime(r.createdAt)}</span></span>
              <button className="btn-primary" disabled={busy} onClick={async () => { const x = await run(() => api<{ provisionalPassword: string }>(`/api/admin/reset-requests/${r.id}`, { method: "POST" })); if (x) { setTemp({ name: r.fullName, pass: x.provisionalPassword }); loadResets(); load(); } }}>Gerar senha provisória</button>
            </div>
          ))}
        </section>
      )}
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase text-mc-navy">Usuários</h2>
          <button className="btn-primary" onClick={() => setEd({ username: "", fullName: "", email: "", professionalType: "MEDICO", councilType: "CRM", councilNumber: "", councilUf: "", canSign: false, isSystemAdmin: false, password: "" })}><Plus className="h-4 w-4" /> Novo usuário</button>
        </div>
        {!users ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase text-slate-600"><tr><th className="p-2">Nome</th><th>Usuário</th><th>Tipo</th><th>Conselho</th><th>Assina</th><th>Situação</th><th /></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-mc-line">
                    <td className="p-2">{u.fullName}{u.isSystemAdmin && <span className="ml-1 rounded bg-mc-sky px-1 text-[10px]">ADMIN</span>}</td>
                    <td>{u.username}</td><td>{PROF_LABEL[u.professionalType]}</td><td>{u.councilNumber ? `${u.councilType} ${u.councilNumber}/${u.councilUf ?? ""}` : "—"}</td>
                    <td>{u.canSign ? "Sim" : "Não"}</td><td>{u.isActive ? "Ativo" : "Inativo"}</td>
                    <td><button className="btn-ghost px-2 py-1 text-xs" onClick={() => setEd({ ...u, password: "" })}>Editar</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="card p-4">
        <h2 className="mb-1 text-sm font-bold uppercase text-mc-navy">Importar catálogo</h2>
        <p className="mb-3 text-xs text-slate-600">Exames: <code>categoria;nome;modalidade;codigo</code> (categoria LABORATORIAL ou IMAGEM). CID-10: <code>codigo;descricao</code>. Informe a fonte oficial utilizada.</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_2fr]">
          <Field label="Tipo"><select className="inp" value={cat.kind} onChange={(e) => setCat({ ...cat, kind: e.target.value })}><option value="EXAMES">Catálogo de exames</option><option value="CID10">CID-10</option></select></Field>
          <Field label="Fonte"><input className="inp" value={cat.source} onChange={(e) => setCat({ ...cat, source: e.target.value })} placeholder="Ex.: SIGTAP competência 2026-11" /></Field>
          <Field label="Arquivo CSV (UTF-8)" className="sm:col-span-2"><input type="file" accept=".csv,text/csv,text/plain" className="inp" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCat({ ...cat, csv: await f.text() }); }} /></Field>
        </div>
        <div className="mt-3 flex justify-end"><button className="btn-primary" disabled={busy || !cat.csv || cat.source.trim().length < 3} onClick={async () => { const r = await run(() => api<{ imported: number }>("/api/admin/catalog", { body: cat })); if (r) { toast("ok", `${r.imported} itens importados.`); setCat({ ...cat, csv: "" }); } }}>Importar</button></div>
      </section>
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-bold uppercase text-mc-navy">Auditoria do sistema</h2>
        {!audit ? <Spinner /> : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-xs"><thead className="sticky top-0 bg-slate-50 text-left uppercase text-slate-600"><tr><th className="p-1.5">Data/hora</th><th>Usuário</th><th>Ação</th><th>IP</th></tr></thead>
              <tbody>{audit.map((a) => <tr key={a.id} className="border-t border-mc-line"><td className="whitespace-nowrap p-1.5">{fmtDateTime(a.at)}</td><td>{a.userName}</td><td className="font-mono">{a.action}</td><td>{a.ip}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </section>
      {ed && (
        <Modal title={ed.id ? "Editar usuário" : "Novo usuário"} wide onClose={() => setEd(null)} footer={<><button className="btn-sec" onClick={() => setEd(null)}>Cancelar</button><button className="btn-primary" disabled={busy} onClick={salvar}>Salvar</button></>}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Field label="Nome completo *" className="sm:col-span-4"><input className="inp" value={ed.fullName} onChange={(e) => setEd({ ...ed, fullName: e.target.value })} /></Field>
            <Field label="Usuário *" className="sm:col-span-2"><input className="inp" value={ed.username} disabled={!!ed.id} onChange={(e) => setEd({ ...ed, username: e.target.value.toLowerCase() })} autoCapitalize="none" /></Field>
            <Field label="E-mail" className="sm:col-span-2"><input className="inp" value={ed.email ?? ""} onChange={(e) => setEd({ ...ed, email: e.target.value })} /></Field>
            <Field label="Tipo profissional" className="sm:col-span-2"><select className="inp" value={ed.professionalType} onChange={(e) => setEd({ ...ed, professionalType: e.target.value })}>{Object.entries(PROF_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label="Conselho"><input className="inp" value={ed.councilType ?? ""} onChange={(e) => setEd({ ...ed, councilType: e.target.value.toUpperCase() })} /></Field>
            <Field label="UF"><input className="inp" maxLength={2} value={ed.councilUf ?? ""} onChange={(e) => setEd({ ...ed, councilUf: e.target.value.toUpperCase() })} /></Field>
            <Field label="Número do conselho" className="sm:col-span-2"><input className="inp" value={ed.councilNumber ?? ""} onChange={(e) => setEd({ ...ed, councilNumber: e.target.value })} /></Field>
            <Field label={ed.id ? "Redefinir senha (opcional)" : "Senha provisória *"} className="sm:col-span-2"><input type="password" className="inp" autoComplete="new-password" value={ed.password} onChange={(e) => setEd({ ...ed, password: e.target.value })} /></Field>
            <div className="space-y-1 text-sm sm:col-span-4">
              <label className="flex items-center gap-2"><input type="checkbox" checked={ed.canSign} disabled={ed.professionalType === "ESTUDANTE" || ed.professionalType === "SECRETARIA"} onChange={(e) => setEd({ ...ed, canSign: e.target.checked })} /> Habilitado para fechar e assinar (registro no conselho conferido)</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={ed.isSystemAdmin} onChange={(e) => setEd({ ...ed, isSystemAdmin: e.target.checked })} /> Administrador do sistema</label>
              {ed.id && <label className="flex items-center gap-2"><input type="checkbox" checked={ed.isActive} onChange={(e) => setEd({ ...ed, isActive: e.target.checked })} /> Ativo</label>}
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <AppShell crumbs={<Crumb last>Administração</Crumb>}>
      <Inner />
    </AppShell>
  );
}
