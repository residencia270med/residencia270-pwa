"use client";
import { createContext, useContext } from "react";

export type EnvInfo = {
  id: string;
  name: string;
  type: string;
  status: string;
  institution: string | null;
  municipality: string | null;
  uf: string | null;
  address: string | null;
  phone: string | null;
  specialty: string | null;
  headerTitle: string | null;
  headerSubtitle: string | null;
  agendaEnabled: boolean;
  controlledRxEnabled: boolean;
  isTest: boolean;
  role: string;
  caps: string[];
  retention: null | { patients: number; documents: number; hasRecords: boolean };
};

export const EnvCtx = createContext<{ env: EnvInfo; reload: () => void; setCrumbs: (c: React.ReactNode) => void } | null>(null);
export const useEnv = () => useContext(EnvCtx)!;
export const can = (env: EnvInfo, cap: string) => env.caps.includes(cap);
