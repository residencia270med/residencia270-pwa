"use client";
import { use, useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client/api";
import { Crumb } from "@/components/AppShell";
import { useEnv } from "@/components/env/EnvContext";
import { Chart } from "@/components/chart/Chart";
import type { Patient, Subject } from "@/components/chart/common";
import { Spinner } from "@/components/ui";

export default function PatientChart({ params }: { params: Promise<{ patientId: string }> }) {
  const { patientId } = use(params);
  const { env, setCrumbs } = useEnv();
  const [p, setP] = useState<Patient | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api<Patient>(`/api/environments/${env.id}/patients/${patientId}`).then(setP).catch((e) => setErr(e.message)), [env.id, patientId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    setCrumbs(p ? <Crumb last>Prontuário</Crumb> : null);
    if (p) document.title = `MEDCORE — Prontuário`;
    return () => setCrumbs(null);
  }, [p, setCrumbs]);
  // Mantém a identidade do objeto estável enquanto o paciente não muda.
  const subject = useMemo<Subject | null>(() => (p ? { kind: "patient", patient: p } : null), [p]);
  if (err) return <div className="m-6 card p-6 text-sm text-red-800">{err}</div>;
  if (!subject) return <Spinner />;
  return <Chart subject={subject} reload={load} />;
}
