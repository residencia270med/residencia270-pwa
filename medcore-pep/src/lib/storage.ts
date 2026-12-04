import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "./db";

// Armazenamento privado de arquivos: fora da pasta pública, cifrado em repouso (AES-256-GCM)
// e servido apenas por rota autenticada com verificação de permissão do ambiente.

const ROOT = path.resolve(process.env.STORAGE_DIR || "./storage-private");
// "disk" (padrão): pasta privada no servidor. "db": tabela StoredBlob (para hospedagem sem disco persistente).
const DRIVER = process.env.STORAGE_DRIVER === "db" ? "db" : "disk";

function key(): Buffer {
  const k = process.env.STORAGE_KEY;
  if (!k) throw new Error("STORAGE_KEY não configurada (32 bytes em base64). Veja .env.example.");
  const b = Buffer.from(k, "base64");
  if (b.length !== 32) throw new Error("STORAGE_KEY deve ter 32 bytes em base64.");
  return b;
}

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const SIGNATURES: { mime: string; test: (b: Buffer) => boolean }[] = [
  { mime: "application/pdf", test: (b) => b.subarray(0, 5).toString("latin1") === "%PDF-" },
  { mime: "image/png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/jpeg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
];

/** Identifica o tipo pelo conteúdo (não confia na extensão nem no tipo declarado). */
export function sniffMime(buf: Buffer): string | null {
  return SIGNATURES.find((s) => s.test(buf))?.mime ?? null;
}

export async function putEncrypted(buf: Buffer): Promise<{ storageKey: string; sha256: string }> {
  const sha256 = createHash("sha256").update(buf).digest("hex");
  const storageKey = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.bin`;
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  const out = Buffer.concat([Buffer.from("MCv1"), iv, c.getAuthTag(), enc]);
  if (DRIVER === "db") {
    await prisma.storedBlob.create({ data: { key: storageKey, data: out } });
    return { storageKey, sha256 };
  }
  const full = path.join(ROOT, storageKey);
  await mkdir(path.dirname(full), { recursive: true, mode: 0o700 });
  await writeFile(full, out, { mode: 0o600 });
  return { storageKey, sha256 };
}

export async function getDecrypted(storageKey: string): Promise<Buffer> {
  if (!/^\d{4}-\d{2}\/[0-9a-f-]{36}\.bin$/.test(storageKey)) throw new Error("Chave de armazenamento inválida");
  const raw =
    DRIVER === "db"
      ? Buffer.from((await prisma.storedBlob.findUniqueOrThrow({ where: { key: storageKey } })).data)
      : await readFile(path.join(ROOT, storageKey));
  if (raw.subarray(0, 4).toString() !== "MCv1") throw new Error("Formato de arquivo desconhecido");
  const iv = raw.subarray(4, 16);
  const tag = raw.subarray(16, 32);
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(raw.subarray(32)), d.final()]);
}
