"use client";
import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Settings, Shield, UserCircle2, LayoutGrid } from "lucide-react";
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

export function AppShell({ crumbs, children, envBadge }: { crumbs?: React.ReactNode; children: React.ReactNode; envBadge?: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    api<Me>("/api/auth/me").then((m) => {
      if (m.mustChangePassword && !location.pathname.startsWith("/conta")) location.href = "/conta?troca=1";
      else setMe(m);
    }).catch(() => {});
  }, []);
  async function sair() {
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
