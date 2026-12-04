// Utilitários de texto, Unicode e identificação.
// Todo texto clínico é normalizado para NFC: teclas mortas (Mac/Windows/ABNT2/US-Intl)
// podem produzir formas decompostas (e + ´); NFC garante armazenamento e busca consistentes.

export function nfc(s: string): string {
  return s.normalize("NFC");
}

/** Normaliza recursivamente todas as strings de um objeto JSON para NFC. */
export function deepNfc<T>(value: T): T {
  if (typeof value === "string") return nfc(value) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => deepNfc(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = deepNfc(v);
    return out as T;
  }
  return value;
}

/** Chave de busca: sem acentos, minúscula, espaços colapsados. */
export function searchKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function onlyDigits(s: string): string {
  return s.replace(/\D+/g, "");
}

export function isValidCpf(raw: string): boolean {
  const cpf = onlyDigits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(cpf[9]) && calc(10) === Number(cpf[10]);
}

export function formatCpf(cpf?: string | null): string {
  if (!cpf) return "";
  const d = onlyDigits(cpf);
  if (d.length !== 11) return cpf;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** Idade calculada a partir da data de nascimento (datas tratadas em UTC, campo DATE). */
export function ageParts(birth: Date, ref: Date = new Date()) {
  const by = birth.getUTCFullYear(), bm = birth.getUTCMonth(), bd = birth.getUTCDate();
  const ry = ref.getFullYear(), rm = ref.getMonth(), rd = ref.getDate();
  let years = ry - by;
  let months = rm - bm;
  let days = rd - bd;
  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(ry, rm, 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

export function formatAge(birth: Date, ref: Date = new Date()): string {
  const { years, months, days } = ageParts(birth, ref);
  if (years >= 2) return `${years} anos`;
  if (years === 1) return months ? `1 ano e ${months} ${months === 1 ? "mês" : "meses"}` : "1 ano";
  if (months >= 1) return `${months} ${months === 1 ? "mês" : "meses"} e ${days} ${days === 1 ? "dia" : "dias"}`;
  return `${days} ${days === 1 ? "dia" : "dias"}`;
}

export function formatDateBR(d?: Date | string | null): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

export function formatDateTimeBR(d?: Date | string | null, tz = process.env.APP_TZ || "America/Recife"): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Converte "AAAA-MM-DD" em Date UTC à meia-noite (campos DATE). */
export function parseDateOnly(s: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("Data inválida");
  const d = new Date(`${s}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) throw new Error("Data inválida");
  return d;
}

export function bmi(weightKg?: number | null, heightCm?: number | null): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 100) / 100;
}

/** Número de prontuário exibido (000001). Sem número (registro antigo), usa o início do identificador. */
export function formatProntuario(p: { recordNumber?: number | null; id: string }): string {
  return typeof p.recordNumber === "number" ? String(p.recordNumber).padStart(6, "0") : p.id.slice(0, 8).toUpperCase();
}
