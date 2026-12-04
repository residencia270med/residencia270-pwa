"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertTriangle, X, Loader2 } from "lucide-react";

// ---------- Toast ----------
type Toast = { id: number; kind: "ok" | "erro" | "info"; text: string };
const ToastCtx = createContext<(kind: Toast["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, kind, text }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), kind === "erro" ? 9000 : 4000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="no-print pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            role={t.kind === "erro" ? "alert" : "status"}
            className={`pointer-events-auto flex max-w-xl items-start gap-2 rounded-md border px-4 py-2.5 text-sm shadow-lg ${
              t.kind === "ok" ? "border-emerald-300 bg-emerald-50 text-emerald-900" : t.kind === "erro" ? "border-red-300 bg-red-50 text-red-900" : "border-sky-300 bg-sky-50 text-sky-900"
            }`}
          >
            {t.kind === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="whitespace-pre-line">{t.text}</span>
            <button className="ml-2 opacity-60 hover:opacity-100" aria-label="Fechar aviso" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))}>
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Modal ----------
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // Foco inicial só ao abrir (antes reexecutava a cada digitação e devolvia o cursor ao 1º campo).
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("input,textarea,select,button[data-autofocus]")?.focus();
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  return (
    <div className="no-print fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/45 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={ref} className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-lg bg-white shadow-2xl sm:rounded-lg ${wide ? "sm:max-w-3xl" : "sm:max-w-lg"}`}>
        <div className="flex items-center justify-between border-b border-mc-line bg-mc-navy px-4 py-2.5 text-white">
          <h2 className="text-sm font-semibold uppercase tracking-wide">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="rounded p-1 hover:bg-white/10">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-mc-line bg-slate-50 px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/** Diálogo de confirmação simples (Sim/Não). */
export function Confirm({ title, text, yes = "Sim", no = "Não", danger, onYes, onNo }: { title: string; text: React.ReactNode; yes?: string; no?: string; danger?: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <Modal
      title={title}
      onClose={onNo}
      footer={
        <>
          <button className="btn-sec" onClick={onNo}>{no}</button>
          <button data-autofocus className={danger ? "btn-danger" : "btn-primary"} onClick={onYes}>{yes}</button>
        </>
      }
    >
      <div className="text-sm text-slate-700">{text}</div>
    </Modal>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 p-6 text-sm text-slate-500" role="status">
      <Loader2 className="h-5 w-5 animate-spin" /> {label || "Carregando..."}
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className || ""}`}>
      <span className="lbl">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="p-6 text-center text-sm text-slate-500">{children}</div>;
}

/** Executa ação assíncrona com estado de ocupado e mensagem de erro padronizada. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, okMsg?: string): Promise<T | undefined> => {
      setBusy(true);
      try {
        const r = await fn();
        if (okMsg) toast("ok", okMsg);
        return r;
      } catch (e) {
        toast("erro", e instanceof Error ? e.message : String(e));
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );
  return { busy, run };
}
