"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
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
    <div className="flex min-h-screen items-stretch bg-[#e9eef4]">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-stretch justify-center p-4 md:flex-row md:p-8">
        <form onSubmit={submit} className="z-10 flex w-full flex-col justify-center rounded-t-lg border border-mc-line bg-white p-6 shadow-xl md:w-[380px] md:rounded-l-lg md:rounded-tr-none md:p-8" aria-label="Acesso ao sistema">
          <Logo size={34} />
          <p className="mb-6 mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">Prontuário Eletrônico do Paciente</p>
          <label className="lbl" htmlFor="u">Usuário</label>
          <div className="relative mb-4">
            <User className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input id="u" name="username" className="inp pl-8" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
          </div>
          <label className="lbl" htmlFor="p">Senha</label>
          <div className="relative mb-2">
            <Lock className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input id="p" name="password" type={show ? "text" : "password"} className="inp px-8" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="absolute right-2 top-2 text-slate-400 hover:text-slate-700" onClick={() => setShow((s) => !s)} aria-label={show ? "Ocultar senha" : "Mostrar senha"}>
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {error && <div role="alert" className="mb-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</div>}
          <button className="btn-primary mt-4 w-full py-2" disabled={phase === "entrando"}>
            {phase === "entrando" ? <><Loader2 className="h-4 w-4 animate-spin" /> Entrando...</> : "Entrar"}
          </button>
          <a href="/recuperar-senha" className="mt-3 block text-center text-sm text-mc-blue hover:underline">Esqueci minha senha</a>
          <p className="mt-5 text-[11px] leading-relaxed text-slate-500">
            Acesso restrito a usuários autorizados. Todas as ações são registradas em trilha de auditoria.
          </p>
        </form>
        <div className="relative hidden flex-1 overflow-hidden rounded-r-lg bg-gradient-to-br from-mc-navy via-[#14406b] to-mc-teal md:block" aria-hidden="true">
          <svg className="absolute inset-0 h-full w-full opacity-25" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">
            <defs>
              <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" strokeWidth="0.6" /></pattern>
            </defs>
            <rect width="600" height="600" fill="url(#g)" />
            <polyline points="0,330 140,330 170,280 200,390 235,210 270,360 300,330 600,330" fill="none" stroke="#7ee3ea" strokeWidth="4" />
          </svg>
          <div className="absolute bottom-10 left-10 right-10 text-white">
            <div className="text-3xl font-light leading-tight">Registro clínico<br /><span className="font-semibold">seguro, organizado e contínuo.</span></div>
            <p className="mt-3 max-w-md text-sm text-sky-100/90">Ambientes independentes, documentos com fechamento e trilha de auditoria.</p>
          </div>
        </div>
      </div>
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
