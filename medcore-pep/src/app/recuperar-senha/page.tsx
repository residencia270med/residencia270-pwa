"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, LifeBuoy } from "lucide-react";
import { api } from "@/lib/client/api";
import { Logo } from "@/components/Logo";

export default function RecuperarSenha() {
  const [modo, setModo] = useState<"codigo" | "admin">("codigo");
  const [f, setF] = useState({ username: "", code: "", password: "", again: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      if (modo === "codigo") {
        await api("/api/auth/recuperar/codigo", { body: { username: f.username, code: f.code, password: f.password } });
        setMsg({ ok: true, text: "Senha alterada com sucesso. O código usado deixou de valer — gere um novo em Minha conta depois de entrar." });
      } else {
        await api("/api/auth/recuperar/pedido", { body: { username: f.username } });
        setMsg({ ok: true, text: "Pedido registrado. Se o usuário existir, o administrador do sistema verá o pedido e lhe entregará uma senha provisória. No primeiro acesso, você criará uma nova senha." });
      }
      setF({ username: f.username, code: "", password: "", again: "" });
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const podeEnviar = modo === "admin" ? f.username.trim() : f.username.trim() && f.code.trim() && f.password.length >= 10 && f.password === f.again;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#e9eef4] p-4">
      <form onSubmit={enviar} className="w-full max-w-md rounded-lg border border-mc-line bg-white p-6 shadow-xl">
        <Logo size={30} />
        <h1 className="mb-1 mt-4 text-lg font-semibold text-mc-navy">Esqueci minha senha</h1>
        <p className="mb-4 text-sm text-slate-600">Escolha como deseja recuperar o acesso:</p>
        <div className="mb-4 grid grid-cols-2 gap-2" role="tablist">
          <button type="button" role="tab" aria-selected={modo === "codigo"} onClick={() => { setModo("codigo"); setMsg(null); }} className={`flex flex-col items-center gap-1 rounded border p-3 text-xs font-semibold ${modo === "codigo" ? "border-mc-blue bg-mc-sky text-mc-blue" : "border-mc-line text-slate-600"}`}>
            <KeyRound className="h-5 w-5" /> Tenho meu código de recuperação
          </button>
          <button type="button" role="tab" aria-selected={modo === "admin"} onClick={() => { setModo("admin"); setMsg(null); }} className={`flex flex-col items-center gap-1 rounded border p-3 text-xs font-semibold ${modo === "admin" ? "border-mc-blue bg-mc-sky text-mc-blue" : "border-mc-line text-slate-600"}`}>
            <LifeBuoy className="h-5 w-5" /> Pedir ao administrador
          </button>
        </div>
        <label className="lbl" htmlFor="ru">Usuário</label>
        <input id="ru" className="inp mb-3" autoCapitalize="none" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required />
        {modo === "codigo" && (
          <>
            <label className="lbl" htmlFor="rc">Código de recuperação</label>
            <input id="rc" className="inp mb-3 font-mono uppercase tracking-wider" placeholder="XXXX-XXXX-XXXX-XXXX" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} autoComplete="off" />
            <label className="lbl" htmlFor="rp">Nova senha (mín. 10 caracteres, letras e números)</label>
            <input id="rp" type="password" className="inp mb-3" autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <label className="lbl" htmlFor="ra">Repita a nova senha</label>
            <input id="ra" type="password" className="inp mb-1" autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} />
            {f.again && f.again !== f.password && <p className="text-xs text-red-700">As senhas não conferem.</p>}
            <p className="mt-2 text-xs text-slate-500">O código de recuperação é gerado por você em <b>Minha conta</b> e deve ser guardado em local seguro (por exemplo, anotado em papel).</p>
          </>
        )}
        {modo === "admin" && <p className="text-xs text-slate-500">O administrador do sistema verá seu pedido e lhe entregará pessoalmente uma senha provisória.</p>}
        {msg && (
          <div role={msg.ok ? "status" : "alert"} className={`mt-3 flex gap-2 rounded border px-3 py-2 text-sm ${msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}>
            {msg.ok && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />} {msg.text}
          </div>
        )}
        <button className="btn-primary mt-4 w-full py-2" disabled={busy || !podeEnviar}>{modo === "codigo" ? "Redefinir senha" : "Enviar pedido"}</button>
        <Link href="/login" className="mt-3 block text-center text-sm text-mc-blue hover:underline">Voltar para o login</Link>
      </form>
    </div>
  );
}
