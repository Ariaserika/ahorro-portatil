import { neon } from "@neondatabase/serverless";
import type { Movimiento } from "./ahorro";

// Solo para el servidor. La conexión se crea al usarla, no al compilar.
const conectar = () => neon(process.env.DATABASE_URL!);

/** Historial: solo movimientos confirmados en la red, cada uno con su hash. */
export async function listar(usuarioId: string): Promise<Movimiento[]> {
  const filas = await conectar()`
    select id, tipo, monto, cobro, hash, creado_en from movimientos
    where usuario_id = ${usuarioId} and hash is not null order by creado_en desc`;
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
  usuarioId: string,
  m: { tipo: "aporte" | "retiro"; monto: number; cobro?: number; hash: string },
) {
  await conectar()`
    insert into movimientos (usuario_id, tipo, monto, cobro, hash)
    values (${usuarioId}, ${m.tipo}, ${m.monto}, ${m.cobro ?? null}, ${m.hash})
    on conflict (hash) do nothing`;
}

export async function obtenerCuenta(usuarioId: string): Promise<string | null> {
  const filas = await conectar()`
    select contrato from cuentas where usuario_id = ${usuarioId}`;
  return filas[0]?.contrato ?? null;
}

export async function guardarCuenta(usuarioId: string, contrato: string) {
  await conectar()`
    insert into cuentas (usuario_id, contrato) values (${usuarioId}, ${contrato})
    on conflict (usuario_id) do update set contrato = excluded.contrato`;
}
