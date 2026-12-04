"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import { AppShell, Crumb, PROF_LABEL, useMe } from "@/components/AppShell";
import { Field, useAction } from "@/components/ui";

function Inner() {
  const me = useMe();
  const sp = useSearchParams();
  const { busy, run } = useAction();
  const [p, setP] = useState({ current: "", next: "", again: "" });
  const [prof, setProf] = useState({ fullName: me.fullName, councilType: me.councilType ?? "", councilNumber: me.councilNumber ?? "", councilUf: me.councilUf ?? "" });
  const forced = sp.get("troca") || me.mustChangePassword;
  const [rc, setRc] = useState({ password: "", code: "" });
  const [lg, setLg] = useState({ username: "", password: "" });
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-4 sm:p-6">
      {forced && <div role="alert" className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">Defina uma nova senha pessoal para continuar usando o sistema.</div>}
      <section className="card p-4">
        <h2 className="mb-3 text-sm font-bold uppercase text-mc-navy">Alterar senha</h2>
        <div className="grid gap-3">
          <Field label="Senha atual"><input type="password" className="inp" autoComplete="current-password" value={p.current} onChange={(e) => setP({ ...p, current: e.target.value })} /></Field>
          <Field label="Nova senha (mín. 10 caracteres, letras e números)"><input type="password" className="inp" autoComplete="new-password" value={p.next} onChange={(e) => setP({ ...p, next: e.target.value })} /></Field>
          <Field label="Repita a nova senha"><input type="password" className="inp" autoComplete="new-password" value={p.again} onChange={(e) => setP({ ...p, again: e.target.value })} /></Field>
          {p.again && p.next !== p.again && <p className="text-xs text-red-700">As senhas não conferem.</p>}
        </div>
        <div className="mt-3 flex justify-end">
          <button className="btn-primary" disabled={busy || !p.current || p.next.length < 10 || p.next !== p.again} onClick={async () => { if (await run(() => api("/api/me/password", { body: { current: p.current, next: p.next } }), "Senha alterada.")) { setP({ current: "", next: "", again: "" }); if (forced) location.href = "/ambientes"; } }}>Alterar senha</button>
        </div>
      </section>
      {!me.mustChangePassword && (
        <section className="card p-4">
          <h2 className="mb-1 text-sm font-bold uppercase text-mc-navy">Alterar login (nome de usuário)</h2>
          <p className="mb-3 text-xs text-slate-600">Login atual: <b>{me.username}</b>. Use esta opção para transformar o usuário de teste no seu usuário principal: escolha o novo login aqui, troque a senha acima e corrija nome e CRM em “Dados profissionais”. Ambientes, pacientes e documentos continuam vinculados à mesma conta.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label="Novo login"><input className="inp lowercase" autoComplete="username" value={lg.username} onChange={(e) => setLg({ ...lg, username: e.target.value.toLowerCase().replace(/\s/g, "") })} maxLength={40} data-testid="novo-login" /></Field>
            <Field label="Sua senha (para confirmar)"><input type="password" className="inp" autoComplete="current-password" value={lg.password} onChange={(e) => setLg({ ...lg, password: e.target.value })} /></Field>
            <button className="btn-primary" disabled={busy || lg.username.length < 3 || !lg.password} onClick={async () => { if (await run(() => api("/api/me/usuario", { body: lg }), `Login alterado. Nas próximas entradas use: ${lg.username}`)) setTimeout(() => location.reload(), 1200); }}>Alterar login</button>
          </div>
          <p className="mt-2 text-xs text-slate-500">3 a 40 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.</p>
        </section>
      )}
      {!me.mustChangePassword && (
        <section className="card p-4">
          <h2 className="mb-1 text-sm font-bold uppercase text-mc-navy">Código de recuperação de senha</h2>
          <p className="mb-3 text-xs text-slate-600">Se você esquecer a senha, use este código na tela “Esqueci minha senha”. Ele vale uma única vez; gerar um novo invalida o anterior. Anote e guarde em local seguro.</p>
          {rc.code ? (
            <div className="rounded border-2 border-dashed border-mc-blue bg-mc-sky p-4 text-center">
              <div className="font-mono text-2xl font-bold tracking-widest text-mc-navy" data-testid="recovery-code">{rc.code}</div>
              <p className="mt-2 text-xs text-slate-600">Este código não será mostrado novamente.</p>
              <button className="btn-sec mt-2" onClick={() => setRc({ password: "", code: "" })}>Já anotei</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
              <Field label="Confirme sua senha atual"><input type="password" className="inp" value={rc.password} onChange={(e) => setRc({ ...rc, password: e.target.value })} autoComplete="current-password" /></Field>
              <button className="btn-primary" disabled={busy || !rc.password} onClick={async () => { const r = await run(() => api<{ code: string }>("/api/me/codigo-recuperacao", { body: { password: rc.password } })); if (r) setRc({ password: "", code: r.code }); }}>Gerar código</button>
            </div>
          )}
        </section>
      )}
      {!me.mustChangePassword && (
        <section className="card p-4">
          <h2 className="mb-1 text-sm font-bold uppercase text-mc-navy">Dados profissionais</h2>
          <p className="mb-3 text-xs text-slate-600">{PROF_LABEL[me.professionalType]} · Usuário: {me.username} · Fechar e assinar: {me.signEligible ? "habilitado" : me.signBlockReason}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Field label="Nome completo" className="sm:col-span-4"><input className="inp" value={prof.fullName} onChange={(e) => setProf({ ...prof, fullName: e.target.value })} /></Field>
            <Field label="Conselho"><input className="inp" placeholder="CRM" value={prof.councilType} onChange={(e) => setProf({ ...prof, councilType: e.target.value.toUpperCase() })} /></Field>
            <Field label="Número" className="sm:col-span-2"><input className="inp" value={prof.councilNumber} onChange={(e) => setProf({ ...prof, councilNumber: e.target.value })} /></Field>
            <Field label="UF"><input className="inp" maxLength={2} value={prof.councilUf} onChange={(e) => setProf({ ...prof, councilUf: e.target.value.toUpperCase() })} /></Field>
          </div>
          <p className="mt-2 text-xs text-slate-500">Alterar o número ou a UF do conselho suspende a habilitação para assinar até nova conferência pelo administrador.</p>
          <div className="mt-3 flex justify-end"><button className="btn-primary" disabled={busy} onClick={async () => { if (await run(() => api("/api/me", { method: "PATCH", body: { ...prof, councilType: prof.councilType || null, councilNumber: prof.councilNumber || null, councilUf: prof.councilUf || null } }), "OPERAÇÃO REALIZADA COM SUCESSO")) location.reload(); }}>Salvar</button></div>
        </section>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <AppShell crumbs={<Crumb last>Minha conta</Crumb>}>
      <Suspense><Inner /></Suspense>
    </AppShell>
  );
}
