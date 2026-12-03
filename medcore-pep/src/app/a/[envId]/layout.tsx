"use client";
import { use, useCallback, useEffect, useState } from "react";
import { AppShell, Crumb } from "@/components/AppShell";
import { EnvCtx, type EnvInfo } from "@/components/env/EnvContext";
import { api } from "@/lib/client/api";
import { Spinner } from "@/components/ui";
import Link from "next/link";

export default function EnvLayout({ children, params }: { children: React.ReactNode; params: Promise<{ envId: string }> }) {
  const { envId } = use(params);
  const [env, setEnv] = useState<EnvInfo | null>(null);
  const [err, setErr] = useState("");
  const [crumbs, setCrumbs] = useState<React.ReactNode>(null);
  const reload = useCallback(() => {
    api<EnvInfo>(`/api/environments/${envId}`).then(setEnv).catch((e) => setErr(e.message));
  }, [envId]);
  useEffect(reload, [reload]);
  const badge = env && (env.isTest || env.status === "ARQUIVADO") && (
    <span className={`hidden rounded px-2 py-0.5 text-[11px] font-semibold uppercase sm:inline ${env.isTest ? "bg-amber-300 text-amber-950" : "bg-slate-300 text-slate-900"}`}>
      {env.status === "ARQUIVADO" ? "Arquivado · somente consulta" : "Ambiente de teste"}
    </span>
  );
  return (
    <AppShell
      envBadge={badge}
      crumbs={
        <>
          <Crumb href="/ambientes">Ambientes</Crumb>
          {env && <Crumb href={`/a/${env.id}`} last={!crumbs}>{env.name}</Crumb>}
          {crumbs}
        </>
      }
    >
      {err ? (
        <div className="m-6 card p-6 text-sm text-red-800">{err} <Link className="ml-2 underline" href="/ambientes">Voltar aos ambientes</Link></div>
      ) : !env ? (
        <Spinner />
      ) : (
        <EnvCtx.Provider value={{ env, reload, setCrumbs }}>{children}</EnvCtx.Provider>
      )}
    </AppShell>
  );
}
