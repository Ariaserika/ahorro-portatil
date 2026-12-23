"use server";

import { revalidatePath } from "next/cache";
import { cambiarEstadoCuenta, verificarMovimiento } from "@/lib/datos/admin";
import { exigirAdmin } from "@/lib/sesion";
import { cambioEstadoSchema, idSchema } from "@/lib/validacion";

// El rol se vuelve a comprobar en el servidor en CADA acción: ocultar el botón en la
// interfaz no protege nada.
export async function cambiarEstado(entrada: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  await exigirAdmin();
  const d = cambioEstadoSchema.safeParse(entrada);
  if (!d.success) return { ok: false, error: "Datos no válidos." };
  const r = await cambiarEstadoCuenta(d.data);
  if (r.ok) {
    revalidatePath("/admin", "layout");
  }
  return r;
}

export async function verificarTransaccion(id: unknown) {
  await exigirAdmin();
  const d = idSchema.safeParse(id);
  if (!d.success) return { ok: false as const, error: "Movimiento no válido." };
  const r = await verificarMovimiento(d.data);
  revalidatePath("/admin/transactions");
  return r;
}
