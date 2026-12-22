"use server";

import type { Movimiento } from "@/lib/ahorro";
import { listar } from "@/lib/db";

// Es información pública: cada movimiento también está en la cadena.
export async function historial(cuenta: string): Promise<Movimiento[]> {
  if (!/^C[A-Z2-7]{55}$/.test(cuenta)) return [];
  return listar(cuenta);
}
