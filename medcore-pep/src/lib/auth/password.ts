import { hash, verify } from "@node-rs/argon2";

// Argon2id com parâmetros OWASP (m=19MiB, t=2, p=1).
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, OPTS);
}

export async function verifyPassword(hashStr: string, plain: string): Promise<boolean> {
  try {
    return await verify(hashStr, plain);
  } catch {
    return false;
  }
}

export function passwordPolicyError(p: string): string | null {
  if (p.length < 10) return "A senha deve ter pelo menos 10 caracteres.";
  if (!/[A-Za-zÀ-ÿ]/.test(p) || !/\d/.test(p)) return "A senha deve conter letras e números.";
  return null;
}
