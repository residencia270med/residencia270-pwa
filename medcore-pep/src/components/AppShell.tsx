"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronDown, LogOut, Settings, Shield, UserCircle2, LayoutGrid } from "lucide-react";
import { api } from "@/lib/client/api";
import { Logo } from "./Logo";
import { Spinner, ToastProvider } from "./ui";

export type Me = {
  id: string;
  username: string;
  fullName: string;
  isSystemAdmin: boolean;
  professionalType: string;
  councilType: string | null;
  councilNumber: string | null;
  councilUf: string | null;
  canSign: boolean;
  signEligible: boolean;
  signBlockReason: string | null;
  mustChangePassword: boolean;
};

const MeCtx = createContext<Me | null>(null);
export const useMe = () => useContext(MeCtx)!;

export const PROF_LABEL: Record<string, string> = { MEDICO: "Médico(a)", ESTUDANTE: "Estudante/Interno(a)", ENFERMEIRO: "Enfermeiro(a)", SECRETARIA: "Secretaria", OUTRO: "Outro" };

// Última tela aberta (só o endereço da página, sem nenhum dado clínico), para o app voltar ao
// mesmo ponto quando o tablet/computador o reabre. Fica no próprio aparelho e vale por 12 horas.
const LAST_KEY = "medcore.ultimaTela";
const LAST_TTL = 12 * 60 * 60 * 1000;
function lembrarTela(userId: string) {
  const path = location.pathname + location.search;
  if (!/^\/(a|conta|admin)(\/|$|\?)/.test(path)) return;
  try { localStorage.setItem(LAST_KEY, JSON.stringify({ u: userId, path, t: Date.now() })); } catch {}
}
function telaSalva(userId: string): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(LAST_KEY) || "null");
    return v && v.u === userId && Date.now() - v.t < LAST_TTL && typeof v.path === "string" && v.path.startsWith("/") ? v.path : null;
  } catch { return null; }
}
/** Destino do botão Voltar quando não há página anterior no histórico. */
function telaAcima(path: string) {
  const m = path.match(/^\/a\/([^/]+)(\/.*)?$/);
  if (m && m[2] && m[2] !== "/") return `/a/${m[1]}`;
  return "/ambientes";
}

export function AppShell({ crumbs, children, envBadge }: { crumbs?: React.ReactNode; children: React.ReactNode; envBadge?: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    api<Me>("/api/auth/me").then((m) => {
      if (m.mustChangePassword && !location.pathname.startsWith("/conta")) { location.href = "/conta?troca=1"; return; }
      // Ao reabrir o app (nova sessão da aba) na tela inicial, volta para onde estava.
      let boot = true;
      try { boot = !sessionStorage.getItem("medcore.aberto"); sessionStorage.setItem("medcore.aberto", "1"); } catch {}
      const last = boot && location.pathname === "/ambientes" ? telaSalva(m.id) : null;
      if (last) { location.replace(last); return; }
      setMe(m);
    }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!me) return;
    lembrarTela(me.id);
    const h = () => lembrarTela(me.id);
    const vis = () => { if (document.visibilityState === "hidden") h(); };
    window.addEventListener("pagehide", h);
    window.addEventListener("popstate", h);
    document.addEventListener("visibilitychange", vis);
    const t = window.setInterval(h, 5000);
    return () => { window.removeEventListener("pagehide", h); window.removeEventListener("popstate", h); document.removeEventListener("visibilitychange", vis); window.clearInterval(t); };
  }, [me, pathname]);
  function voltar() {
    if (window.history.length > 1) window.history.back();
    else location.href = telaAcima(location.pathname);
  }
  async function sair() {
    try { localStorage.removeItem(LAST_KEY); } catch {}
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      location.href = "/login";
    }
  }
  if (!me) return <div className="flex min-h-screen items-center justify-center"><Spinner label="Buscando serviços..." /></div>;
  return (
    <MeCtx.Provider value={me}>
      <ToastProvider>
        <div className="flex min-h-screen flex-col">
          <header className="no-print sticky top-0 z-40 flex h-12 shrink-0 items-center gap-3 bg-mc-navy px-3 text-white shadow">
            {pathname !== "/ambientes" && (
              <button onClick={voltar} className="-ml-1 flex shrink-0 items-center gap-1 rounded px-2 py-1 text-sm font-semibold hover:bg-white/10" aria-label="Voltar" data-testid="btn-voltar">
                <ArrowLeft className="h-5 w-5" /><span className="hidden sm:inline">Voltar</span>
              </button>
            )}
            <Link href="/ambientes" aria-label="Início" className="shrink-0"><Logo light size={24} /></Link>
            <nav aria-label="Navegação" className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden text-xs uppercase tracking-wide text-sky-100">{crumbs}</nav>
            {envBadge}
            <div className="relative">
              <button className="flex items-center gap-1.5 rounded px-2 py-1 text-sm hover:bg-white/10" onClick={() => setMenu((s) => !s)} aria-haspopup="menu" aria-expanded={menu}>
                <UserCircle2 className="h-5 w-5" />
                <span className="hidden max-w-[180px] truncate sm:inline">{me.fullName}</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 top-9 z-50 w-60 overflow-hidden rounded-md border border-mc-line bg-white text-sm text-mc-navy shadow-xl" onMouseLeave={() => setMenu(false)}>
                  <div className="border-b border-mc-line bg-mc-sky px-3 py-2">
                    <div className="font-semibold">{me.fullName}</div>
                    <div className="text-xs text-slate-600">{PROF_LABEL[me.professionalType]}{me.councilNumber ? ` · ${me.councilType} ${me.councilNumber}/${me.councilUf ?? ""}` : ""}</div>
                  </div>
                  <Link role="menuitem" href="/ambientes" className="flex items-center gap-2 px-3 py-2 hover:bg-mc-sky"><LayoutGrid className="h-4 w-4" /> Trocar ambiente</Link>
                  <Link role="menuitem" href="/conta" className="flex items-center gap-2 px-3 py-2 hover:bg-mc-sky"><Settings className="h-4 w-4" /> Minha conta</Link>
                  {me.isSystemAdmin && <Link role="menuitem" href="/admin" className="flex items-center gap-2 px-3 py-2 hover:bg-mc-sky"><Shield className="h-4 w-4" /> Administração do sistema</Link>}
                  <button role="menuitem" onClick={sair} className="flex w-full items-center gap-2 border-t border-mc-line px-3 py-2 text-left text-red-700 hover:bg-red-50"><LogOut className="h-4 w-4" /> Sair</button>
                </div>
              )}
            </div>
          </header>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </div>
      </ToastProvider>
    </MeCtx.Provider>
  );
}

export function Crumb({ href, children, last }: { href?: string; children: React.ReactNode; last?: boolean }) {
  return (
    <>
      <span className="text-sky-300/70">›</span>
      {href && !last ? <Link href={href} className="truncate hover:text-white hover:underline">{children}</Link> : <span className="truncate font-semibold text-white">{children}</span>}
    </>
  );
}
