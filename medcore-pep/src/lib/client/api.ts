"use client";
// Cliente HTTP do MEDCORE: sempre fala com o servidor (sem banco local no navegador).

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

export async function api<T = any>(url: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method || (opts.body !== undefined || opts.form ? "POST" : "GET"),
      headers: opts.form ? undefined : opts.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Verifique a internet; nada foi salvo nesta tentativa.", "OFFLINE");
  }
  if (res.status === 401 && !url.startsWith("/api/auth/login")) {
    if (typeof window !== "undefined") {
      const back = encodeURIComponent(location.pathname + location.search);
      location.href = `/login?expirada=1&voltar=${back}`;
    }
    throw new ApiError(401, "Sessão expirada.");
  }
  const ct = res.headers.get("content-type") || "";
  const data = ct.includes("application/json") ? await res.json() : null;
  if (!res.ok) {
    if (data?.code === "TROCA_SENHA" && typeof window !== "undefined" && !location.pathname.startsWith("/conta")) location.href = "/conta?troca=1";
    throw new ApiError(res.status, data?.error || `Erro ${res.status}`, data?.code);
  }
  return data as T;
}

export function fmtDate(d?: string | Date | null) {
  if (!d) return "";
  const s = typeof d === "string" ? d : d.toISOString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
  return new Date(s).toLocaleDateString("pt-BR");
}

export function fmtDateTime(d?: string | Date | null) {
  if (!d) return "";
  return new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function fmtCpf(c?: string | null) {
  if (!c || c.length !== 11) return c || "";
  return `${c.slice(0, 3)}.${c.slice(3, 6)}.${c.slice(6, 9)}-${c.slice(9)}`;
}

/** Valor para <input type="datetime-local"> no fuso do navegador. */
export function toLocalInput(d: string | Date) {
  const x = new Date(d);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
}

export function todayIso() {
  const x = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}
