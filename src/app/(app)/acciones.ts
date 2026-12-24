"use server";

import { prisma } from "@/lib/prisma";
import { exigirUsuario } from "@/lib/sesion";
import { metaSchema } from "@/lib/validacion";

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
