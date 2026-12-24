import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { cache } from "react";
import { prisma } from "../prisma";
import { calcularConstancia } from "../qoli";
import { estadoEnRed } from "../red";
import { STELLAR } from "../stellar";
import { exigirUsuario } from "../sesion";
import { aMov, armarPagina, paginar, rangoFechas, type Mov } from "./comun";
import type { z } from "zod";
import type { filtroMovimientosSchema } from "../validacion";

// Todo lo de este archivo se acota por la sesión del servidor. Ninguna función recibe
// un id de usuario desde el navegador, así que no hay forma de pedir lo de otra persona.

export type ResumenUsuario = {
  aportado: number;
  retirado: number;
  aportes: number;
  retiros: number;
  /** Aportes menos retiros, acumulado a lo largo del tiempo (solo movimientos confirmados). */
  evolucion: { fecha: string; neto: number }[];
  recientes: Mov[];
  pendientes: number;
};

/** Rachas y número de aportes confirmados. La usan el encabezado y Mi ahorro. */
export const constanciaUsuario = cache(async () => {
  const u = await exigirUsuario();
  const aportes = await prisma.transaction.findMany({
    where: { userId: u.id, status: "CONFIRMED", type: "aporte" },
    select: { createdAt: true },
  });
  return calcularConstancia(aportes.map((t) => t.createdAt), new Date());
});

/** Lo que la red ya resolvió pero quedó marcado PENDING (por ejemplo, si se cortó la espera). */
async function reconciliarPendientes(userId: string) {
  const viejos = await prisma.transaction.findMany({
    where: { userId, status: "PENDING", createdAt: { lt: new Date(Date.now() - 60_000) } },
    take: 10,
  });
  await Promise.all(
    viejos.map(async (t) => {
      if (!t.stellarTxHash) return;
      try {
        const r = await estadoEnRed(t.stellarTxHash);
        if (r.estado === "NOT_FOUND") {
          // La red conserva las transacciones unos días: si ya no aparece y pasó mucho tiempo, no se concretó.
          if (Date.now() - t.createdAt.getTime() > 60 * 60_000) {
            await prisma.transaction.update({ where: { id: t.id }, data: { status: "FAILED" } });
          }
          return;
        }
        await prisma.transaction.update({
          where: { id: t.id },
          data: { status: r.estado, ledger: r.ledger },
        });
      } catch (e) {
        console.error("No se pudo reconciliar", t.id, e);
      }
    }),
  );
}

export async function resumenUsuario(): Promise<ResumenUsuario> {
  const u = await exigirUsuario();
  await reconciliarPendientes(u.id);
  const confirmados = await prisma.transaction.findMany({
    where: { userId: u.id, status: "CONFIRMED", contrato: STELLAR.contratoAhorro },
    orderBy: { createdAt: "asc" },
  });
  let aportado = 0;
  let retirado = 0;
  let aportes = 0;
  let retiros = 0;
  const porDia = new Map<string, number>();
  let neto = 0;
  for (const t of confirmados) {
    const monto = Number(t.amount);
    if (t.type === "aporte") {
      aportado += monto;
      aportes++;
      neto += monto;
    } else {
      retirado += monto;
      retiros++;
      neto -= monto;
    }
    porDia.set(t.createdAt.toISOString().slice(0, 10), neto);
  }
  const [recientes, pendientes] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId: u.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.transaction.count({ where: { userId: u.id, status: "PENDING" } }),
  ]);
  return {
    aportado,
    retirado,
    aportes,
    retiros,
    evolucion: [...porDia].map(([fecha, n]) => ({ fecha, neto: n })),
    recientes: recientes.map(aMov),
    pendientes,
  };
}

export async function movimientosUsuario(f: z.infer<typeof filtroMovimientosSchema>) {
  const u = await exigirUsuario();
  await reconciliarPendientes(u.id);
  const where: Prisma.TransactionWhereInput = {
    userId: u.id,
    ...(f.tipo && { type: f.tipo }),
    ...(f.estado && { status: f.estado }),
    ...(rangoFechas(f.desde, f.hasta) && { createdAt: rangoFechas(f.desde, f.hasta) }),
    ...(f.q && { stellarTxHash: { contains: f.q.toLowerCase() } }),
  };
  const [filas, total] = await Promise.all([
    prisma.transaction.findMany({ where, orderBy: { createdAt: "desc" }, ...paginar(f.pagina) }),
    prisma.transaction.count({ where }),
  ]);
  return armarPagina(filas.map(aMov), total, f.pagina);
}
