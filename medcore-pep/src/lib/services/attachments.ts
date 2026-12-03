import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { requireCap } from "../authz";
import { MAX_UPLOAD_BYTES, getDecrypted, putEncrypted, sniffMime } from "../storage";
import { nfc } from "../text";

/** Anexa PDF/imagem a uma ficha de resultado de exame. */
export async function uploadResultAttachment(actor: Actor, envId: string, resultId: string, fileName: string, buf: Buffer) {
  await requireCap(actor, envId, "clinical.write");
  const entry = await prisma.examResultEntry.findFirst({ where: { id: resultId, environmentId: envId, deletedAt: null } });
  if (!entry) throw notFound("Ficha de resultado não encontrada.");
  if (!buf.length) throw badRequest("Arquivo vazio.");
  if (buf.length > MAX_UPLOAD_BYTES) throw badRequest("Arquivo acima de 15 MB.");
  const mime = sniffMime(buf);
  if (!mime) throw badRequest("Formato não aceito. Envie PDF, PNG ou JPEG.");
  const safeName = nfc(fileName).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").slice(0, 180) || "arquivo";
  const { storageKey, sha256 } = await putEncrypted(buf);
  const a = await prisma.attachment.create({
    data: {
      environmentId: envId,
      patientId: entry.patientId,
      ownerType: "EXAM_RESULT",
      ownerId: entry.id,
      fileName: safeName,
      mimeType: mime,
      sizeBytes: buf.length,
      sha256,
      storageKey,
      uploadedById: actor.user.id,
    },
  });
  await audit({ action: "ANEXO_ENVIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Attachment", entityId: a.id, ip: actor.ip, details: { tamanho: buf.length, tipo: mime } });
  return { id: a.id, fileName: a.fileName, mimeType: a.mimeType, sizeBytes: a.sizeBytes };
}

export async function readAttachment(actor: Actor, envId: string, id: string) {
  await requireCap(actor, envId, "clinical.read");
  const a = await prisma.attachment.findFirst({ where: { id, environmentId: envId, deletedAt: null } });
  if (!a) throw notFound("Arquivo não encontrado.");
  const buf = await getDecrypted(a.storageKey);
  await audit({ action: "ANEXO_ACESSADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Attachment", entityId: a.id, ip: actor.ip });
  return { buf, mimeType: a.mimeType, fileName: a.fileName };
}

export async function removeAttachment(actor: Actor, envId: string, id: string) {
  await requireCap(actor, envId, "clinical.write");
  const a = await prisma.attachment.findFirst({ where: { id, environmentId: envId, deletedAt: null } });
  if (!a) throw notFound();
  // Inativação lógica: o arquivo cifrado permanece para guarda legal.
  await prisma.attachment.update({ where: { id }, data: { deletedAt: new Date() } });
  await audit({ action: "ANEXO_INATIVADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Attachment", entityId: id, ip: actor.ip });
  return { ok: true };
}
