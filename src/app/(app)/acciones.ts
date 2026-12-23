"use server";

import { prisma } from "@/lib/prisma";
import { exigirUsuario } from "@/lib/sesion";
import { metaSchema } from "@/lib/validacion";

/** La meta es del usuario de la sesión: el servidor ignora cualquier id que mande el navegador. */
export async function guardarMeta(entrada: unknown): Promise<{ ok: boolean; error?: string }> {
  const u = await exigirUsuario();
  const d = metaSchema.safeParse(entrada);
  if (!d.success) return { ok: false, error: "La meta debe estar entre S/ 1 y S/ 10 000 000." };
  await prisma.user.update({ where: { id: u.id }, data: { savingsGoal: d.data.centimos } });
  return { ok: true };
}
