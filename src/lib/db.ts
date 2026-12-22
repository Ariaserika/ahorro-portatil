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

export type ResumenAdmin = {
  cuentas: number;
  aportes: number;
  retiros: number;
  aportado: number; // céntimos
  retirado: number; // céntimos
  netoPorCuenta: { cuenta: string; neto: number }[]; // aportes menos retiros, céntimos
  recientes: (Movimiento & { cuenta: string })[];
};

/** Totales e historial de todas las cuentas, para el panel de administración. */
export async function resumenAdmin(): Promise<ResumenAdmin> {
  const sql = conectar();
  const [[t], filas, porCuenta] = await Promise.all([
    sql`
      select
        count(distinct cuenta)::int as cuentas,
        count(*) filter (where tipo = 'aporte')::int as aportes,
        count(*) filter (where tipo = 'retiro')::int as retiros,
        coalesce(sum(monto) filter (where tipo = 'aporte'), 0) as aportado,
        coalesce(sum(monto) filter (where tipo = 'retiro'), 0) as retirado
      from movimientos where hash is not null and cuenta is not null`,
    sql`
      select id, cuenta, tipo, monto, cobro, hash, creado_en from movimientos
      where hash is not null and cuenta is not null
      order by creado_en desc limit 50`,
    sql`
      select cuenta,
        sum(case when tipo = 'aporte' then monto else -monto end) as neto
      from movimientos where hash is not null and cuenta is not null
      group by cuenta order by max(creado_en) desc limit 50`,
  ]);
  return {
    cuentas: t.cuentas,
    aportes: t.aportes,
    retiros: t.retiros,
    aportado: Number(t.aportado),
    retirado: Number(t.retirado),
    netoPorCuenta: porCuenta.map((f) => ({ cuenta: f.cuenta, neto: Number(f.neto) })),
    recientes: filas.map((f) => ({
      id: f.id,
      cuenta: f.cuenta,
      tipo: f.tipo,
      monto: Number(f.monto),
      cobro: f.cobro === null ? undefined : Number(f.cobro),
      hash: f.hash,
      fecha: new Date(f.creado_en).toISOString(),
    })),
  };
}
