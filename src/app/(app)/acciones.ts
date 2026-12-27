"use server";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { buscarLeccion, referenciaLeccion } from "@/lib/lecciones";
import { semanaLima } from "@/lib/qoli";
import { rachaYEscudos } from "@/lib/datos/usuario";
import type { ResumenRacha } from "@/lib/qoli";
import { exigirUsuario } from "@/lib/sesion";
import { metaSchema } from "@/lib/validacion";

/** Racha y escudos al día, para celebrar justo después de un aporte confirmado. */
export async function leerRacha(): Promise<ResumenRacha> {
  const r = await rachaYEscudos();
  return {
    racha: r.racha,
    aportesEstaSemana: r.aportesEstaSemana,
    cumplidaEstaSemana: r.cumplidaEstaSemana,
    escudosDisponibles: r.escudosDisponibles,
  };
}

/** El objetivo es del usuario de la sesión: el servidor ignora cualquier id que mande el navegador. */
export async function guardarMeta(entrada: unknown): Promise<{ ok: boolean; error?: string }> {
  const u = await exigirUsuario();
  if (entrada === null) {
    await prisma.user.update({
      where: { id: u.id },
      data: { savingsGoal: null, goalType: null, goalName: null },
    });
    return { ok: true };
  }
  const d = metaSchema.safeParse(entrada);
  if (!d.success) return { ok: false, error: "Revisa el tipo, el nombre y el monto de tu objetivo." };
  await prisma.user.update({
    where: { id: u.id },
    data: { savingsGoal: d.data.centimos, goalType: d.data.tipo, goalName: d.data.nombre },
  });
  return { ok: true };
}

/**
 * Gasta un escudo disponible para proteger la semana en curso o la inmediatamente anterior
 * (funcionalidad 4). El contrato no interviene: los escudos no son dinero.
 */
export async function usarEscudo(semana: number): Promise<{ ok: boolean; error?: string }> {
  const u = await exigirUsuario();
  const semanaActual = semanaLima(new Date());
  if (!Number.isInteger(semana) || (semana !== semanaActual && semana !== semanaActual - 1)) {
    return { ok: false, error: "Solo puedes proteger la semana en curso o la anterior." };
  }
  const disponible = await prisma.escudo.findFirst({
    where: { userId: u.id, semanaProtegida: null },
    orderBy: { createdAt: "asc" },
  });
  if (!disponible) return { ok: false, error: "No tienes escudos disponibles." };
  try {
    // updateMany, no update: así el filtro extra (semanaProtegida: null) sí se aplica,
    // y una carrera que ya lo gastó se detecta por count 0 en vez de pisarlo.
    const { count } = await prisma.escudo.updateMany({
      where: { id: disponible.id, semanaProtegida: null },
      data: { semanaProtegida: semana },
    });
    if (count === 0) return { ok: false, error: "No tienes escudos disponibles." };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "Esa semana ya tiene un escudo." };
    }
    throw error;
  }
  return { ok: true };
}

/** Comprueba la respuesta en el servidor: si es correcta, entrega el escudo de esa lección (una sola vez). */
export async function completarLeccion(leccionId: string, opcion: number): Promise<{ ok: boolean; error?: string }> {
  const u = await exigirUsuario();
  const leccion = buscarLeccion(leccionId);
  if (!leccion) return { ok: false, error: "Lección no encontrada." };
  if (opcion !== leccion.correcta) return { ok: false, error: "Esa no es la respuesta correcta." };
  try {
    await prisma.escudo.create({
      data: { userId: u.id, origen: "educacion", referencia: referenciaLeccion(leccionId) },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "Ya completaste esta lección." };
    }
    throw error;
  }
  return { ok: true };
}
