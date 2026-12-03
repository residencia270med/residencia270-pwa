import { z } from "zod";
import { prisma } from "../db";
import { audit } from "../audit";
import { badRequest, notFound } from "../errors";
import type { Actor } from "../auth/session";
import { requireCap } from "../authz";
import { nfc } from "../text";

const apptInput = z.object({
  patientId: z.string().uuid().optional().nullable(),
  patientName: z.string().trim().max(200).optional(),
  startsAt: z.string().datetime({ offset: true }),
  durationMin: z.coerce.number().int().min(5).max(480).default(30),
  type: z.enum(["CONSULTA", "RETORNO"]).default("CONSULTA"),
  notes: z.string().max(1000).optional().nullable(),
});

export async function listAppointments(actor: Actor, envId: string, from: string, to: string) {
  await requireCap(actor, envId, "agenda.read");
  const f = new Date(from), t = new Date(to);
  if (Number.isNaN(f.getTime()) || Number.isNaN(t.getTime())) throw badRequest("Período inválido.");
  return prisma.appointment.findMany({ where: { environmentId: envId, startsAt: { gte: f, lt: t } }, orderBy: { startsAt: "asc" } });
}

export async function createAppointment(actor: Actor, envId: string, raw: unknown) {
  await requireCap(actor, envId, "agenda.write");
  const d = apptInput.parse(raw);
  let name = d.patientName ? nfc(d.patientName) : "";
  if (d.patientId) {
    const p = await prisma.patient.findFirst({ where: { id: d.patientId, environmentId: envId } });
    if (!p) throw notFound("Paciente não encontrado.");
    name = p.fullName;
  }
  if (!name) throw badRequest("Selecione o paciente ou informe o nome.");
  const a = await prisma.appointment.create({
    data: { environmentId: envId, patientId: d.patientId ?? null, patientName: name, startsAt: new Date(d.startsAt), durationMin: d.durationMin, type: d.type, notes: d.notes ? nfc(d.notes) : null, createdById: actor.user.id },
  });
  await audit({ action: "AGENDAMENTO_CRIADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Appointment", entityId: a.id, ip: actor.ip });
  return a;
}

export async function updateAppointment(actor: Actor, envId: string, id: string, raw: unknown) {
  await requireCap(actor, envId, "agenda.write");
  const e = await prisma.appointment.findFirst({ where: { id, environmentId: envId } });
  if (!e) throw notFound();
  const d = apptInput.partial().extend({ status: z.enum(["AGENDADO", "COMPARECEU", "FALTOU", "CANCELOU"]).optional() }).parse(raw);
  const a = await prisma.appointment.update({
    where: { id },
    data: {
      ...(d.startsAt ? { startsAt: new Date(d.startsAt) } : {}),
      ...(d.durationMin ? { durationMin: d.durationMin } : {}),
      ...(d.type ? { type: d.type } : {}),
      ...(d.status ? { status: d.status } : {}),
      ...(d.notes !== undefined ? { notes: d.notes ? nfc(d.notes) : null } : {}),
    },
  });
  await audit({ action: "AGENDAMENTO_ATUALIZADO", userId: actor.user.id, userName: actor.user.fullName, environmentId: envId, entityType: "Appointment", entityId: id, ip: actor.ip, details: { campos: Object.keys(d) } });
  return a;
}
