"use client";
import { use, useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client/api";
import { Crumb } from "@/components/AppShell";
import { useEnv } from "@/components/env/EnvContext";
import { Chart } from "@/components/chart/Chart";
import type { Doc, Subject } from "@/components/chart/common";
import { Spinner } from "@/components/ui";

export default function AvulsoChart({ params }: { params: Promise<{ avulsoId: string }> }) {
  const { avulsoId } = use(params);
  const { env, setCrumbs } = useEnv();
  const [d, setD] = useState<Doc | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api<Doc>(`/api/environments/${env.id}/documents/${avulsoId}`).then(setD).catch((e) => setErr(e.message)), [env.id, avulsoId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    setCrumbs(<Crumb last>Atendimento avulso</Crumb>);
    return () => setCrumbs(null);
  }, [setCrumbs]);
  // Só recria o "sujeito" quando muda a identificação (evita recarregar módulos a cada salvamento).
  const key = d ? `${d.id}|${d.subjectName}|${JSON.stringify(d.content?.identificacao ?? {})}` : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const subject = useMemo<Subject | null>(() => (d ? { kind: "avulso", avulso: d } : null), [key]);
  if (err) return <div className="m-6 card p-6 text-sm text-red-800">{err}</div>;
  if (!subject) return <Spinner />;
  return <Chart subject={subject} reload={load} />;
}
