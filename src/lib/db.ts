import { neon } from "@neondatabase/serverless";
import type { Movimiento } from "./ahorro";

// Solo para el servidor. La conexión se crea al usarla, no al compilar.
const conectar = () => neon(process.env.DATABASE_URL!);

/** Historial de una cuenta: solo movimientos confirmados en la red, con su hash. */
export async function listar(cuenta: string): Promise<Movimiento[]> {
  const filas = await conectar()`
    select id, tipo, monto, cobro, hash, creado_en from movimientos
    where cuenta = ${cuenta} and hash is not null order by creado_en desc`;
  return filas.map((f) => ({
    id: f.id,
    tipo: f.tipo,
    monto: Number(f.monto),
    cobro: f.cobro === null ? undefined : Number(f.cobro),
    hash: f.hash,
    fecha: new Date(f.creado_en).toISOString(),
  }));
}

export async function registrar(
  cuenta: string,
  m: { tipo: "aporte" | "retiro"; monto: number; cobro?: number; hash: string },
) {
  await conectar()`
    insert into movimientos (cuenta, tipo, monto, cobro, hash)
    values (${cuenta}, ${m.tipo}, ${m.monto}, ${m.cobro ?? null}, ${m.hash})
    on conflict (hash) do nothing`;
}
