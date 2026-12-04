"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, ShieldCheck, User } from "lucide-react";
import { api } from "@/lib/client/api";
import { Logo } from "@/components/Logo";

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(sp.get("expirada") ? "Sua sessão expirou por inatividade. Entre novamente." : "");
  const [phase, setPhase] = useState<"form" | "entrando" | "servicos">("form");

  useEffect(() => {
    document.title = "MEDCORE PEP — Entrar";
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setPhase("entrando");
    try {
      const r = await api<{ user: { mustChangePassword: boolean } }>("/api/auth/login", { body: { username, password } });
      setPhase("servicos");
      const voltar = sp.get("voltar");
      const dest = r.user.mustChangePassword ? "/conta?troca=1" : voltar && voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/ambientes";
      router.replace(dest);
    } catch (err) {
      setPhase("form");
      setPassword("");
      setError(err instanceof Error ? err.message : "Falha ao entrar.");
    }
  }

  if (phase === "servicos")
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-mc-navy text-white" role="status">
        <Logo light size={44} />
        <div className="flex items-center gap-3 text-sm text-sky-100">
          <Loader2 className="h-5 w-5 animate-spin" /> Buscando serviços...
        </div>
      </div>
    );

  return (
    <div className="flex min-h-screen bg-white">
      <aside className="relative hidden w-[52%] overflow-hidden bg-gradient-to-br from-mc-navy via-[#123a63] to-[#0d6e74] text-white lg:flex lg:flex-col" aria-hidden="true">
        <svg className="absolute inset-0 h-full w-full opacity-[0.18]" viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="g" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0V48" fill="none" stroke="#fff" strokeWidth="0.5" /></pattern>
            <radialGradient id="r" cx="80%" cy="10%" r="70%"><stop offset="0" stopColor="#7ee3ea" stopOpacity=".55" /><stop offset="1" stopColor="#7ee3ea" stopOpacity="0" /></radialGradient>
          </defs>
          <rect width="800" height="800" fill="url(#g)" />
          <rect width="800" height="800" fill="url(#r)" />
        </svg>
        <svg className="absolute left-0 right-0 top-[38%] h-40 w-full" viewBox="0 0 800 160" preserveAspectRatio="none">
          <polyline points="0,90 260,90 300,40 340,140 385,10 425,120 455,90 800,90" fill="none" stroke="#7ee3ea" strokeOpacity=".55" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <div className="relative z-10 p-12"><Logo light size={36} /></div>
        <div className="relative z-10 mt-auto p-12">
          <div className="text-4xl font-extralight leading-tight tracking-tight">Registro clínico<br /><span className="font-semibold">seguro, organizado e contínuo.</span></div>
          <ul className="mt-8 grid max-w-lg grid-cols-1 gap-3 text-sm text-sky-50/90">
            {["Documentos com fechamento, cancelamento e cópia — nada é apagado", "Ambientes independentes por serviço ou consultório", "Trilha de auditoria de cada acesso e alteração"].map((t) => (
              <li key={t} className="flex items-start gap-3"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7ee3ea]" />{t}</li>
            ))}
          </ul>
          <p className="mt-10 text-[11px] uppercase tracking-[0.2em] text-sky-100/50">Prontuário Eletrônico do Paciente · Ambulatorial</p>
        </div>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="bg-gradient-to-r from-mc-navy to-[#0d6e74] px-6 py-5 lg:hidden"><Logo light size={30} /></div>
        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <form onSubmit={submit} className="w-full max-w-[380px]" aria-label="Acesso ao sistema">
            <div className="hidden lg:block"><Logo size={30} /></div>
            <h1 className="mt-0 text-2xl font-semibold tracking-tight text-mc-navy lg:mt-10">Acesse sua conta</h1>
            <p className="mb-8 mt-1 text-sm text-slate-500">Entre com o usuário e a senha fornecidos pelo administrador.</p>
            <label className="lbl" htmlFor="u">Usuário</label>
            <div className="relative mb-5">
              <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input id="u" name="username" className="inp h-11 pl-9" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
            </div>
            <div className="flex items-baseline justify-between">
              <label className="lbl" htmlFor="p">Senha</label>
              <a href="/recuperar-senha" className="text-xs font-medium text-mc-blue hover:underline">Esqueci minha senha</a>
            </div>
            <div className="relative mb-2">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input id="p" name="password" type={show ? "text" : "password"} className="inp h-11 px-9" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="absolute right-3 top-3 text-slate-400 hover:text-slate-700" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar senha" : "Mostrar senha"}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {error && <div role="alert" className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>}
            <button className="btn-primary mt-6 h-11 w-full text-[15px]" disabled={phase === "entrando"}>
              {phase === "entrando" ? <><Loader2 className="h-4 w-4 animate-spin" /> Entrando...</> : "Entrar"}
            </button>
            <div className="mt-10 flex items-start gap-2 border-t border-mc-line pt-5 text-[11px] leading-relaxed text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mc-teal" />
              <span>Acesso restrito a usuários autorizados. Todas as ações são registradas em trilha de auditoria.</span>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
