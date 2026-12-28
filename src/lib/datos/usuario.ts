import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { cache } from "react";
import { prisma } from "../prisma";
import { MAX_ESCUDOS, SEMANAS_POR_ESCUDO, calcularConstancia, calcularRachaSemanal, semanaLima, type EstadoRacha } from "../qoli";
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
  /** Ahorro neto por semana (hora de Lima), promediado sobre las últimas 8 semanas completas. */
  promedioSemanal: number;
  /** Semanas entre el primer movimiento confirmado y hoy; con menos de 2, no alcanza para estimar. */
  semanasHistorial: number;
};

/** Ritmo de ahorro reciente, para la fecha estimada de la funcionalidad 5. */
function ritmoSemanal(confirmados: { createdAt: Date; type: string; amount: bigint }[], hoy: Date) {
  if (confirmados.length === 0) return { promedioSemanal: 0, semanasHistorial: 0 };
  const semanaActual = semanaLima(hoy);
  const primera = confirmados.reduce((min, t) => Math.min(min, semanaLima(t.createdAt)), semanaActual);
  const semanasHistorial = semanaActual - primera + 1;

  // Últimas 8 semanas completas, sin contar la semana en curso.
  const desde = Math.max(primera, semanaActual - 8);
  let neto = 0;
  for (const t of confirmados) {
    const s = semanaLima(t.createdAt);
    if (s >= desde && s < semanaActual) neto += t.type === "aporte" ? Number(t.amount) : -Number(t.amount);
  }
  const semanasConsideradas = semanaActual - desde;
  const promedioSemanal = semanasConsideradas > 0 ? neto / semanasConsideradas : 0;
  return { promedioSemanal, semanasHistorial };
}

/** Rachas y número de aportes confirmados. La usan el encabezado y Mi ahorro. */
export const constanciaUsuario = cache(async () => {
  const u = await exigirUsuario();
  const aportes = await prisma.transaction.findMany({
    where: { userId: u.id, status: "CONFIRMED", type: "aporte" },
    select: { createdAt: true },
  });
  return calcularConstancia(aportes.map((t) => t.createdAt), new Date());
});

export type EstadoRachaUsuario = EstadoRacha & {
  escudosDisponibles: number;
  /** Ids de las lecciones (funcionalidad 4) ya completadas: cada una da su escudo una sola vez. */
  leccionesCompletadas: string[];
};

/**
 * Racha semanal y escudos (funcionalidad 4). Otorga el escudo por constancia (cada
 * `SEMANAS_POR_ESCUDO` semanas seguidas) si todavía hay sitio para guardarlo.
 */
export const rachaYEscudos = cache(async (): Promise<EstadoRachaUsuario> => {
  const u = await exigirUsuario();
  const [aportes, escudos] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId: u.id, status: "CONFIRMED", type: "aporte" },
      select: { createdAt: true },
    }),
    prisma.escudo.findMany({ where: { userId: u.id } }),
  ]);
  const protegidas = escudos.flatMap((e) => (e.semanaProtegida !== null ? [e.semanaProtegida] : []));
  const racha = calcularRachaSemanal(aportes.map((t) => t.createdAt), protegidas, new Date());

  let escudosDisponibles = escudos.filter((e) => e.semanaProtegida === null).length;
  const yaGanadosPorConstancia = escudos.filter((e) => e.origen === "constancia").length;
  const hitosAlcanzados = Math.floor(racha.racha / SEMANAS_POR_ESCUDO);
  if (hitosAlcanzados > yaGanadosPorConstancia && escudosDisponibles < MAX_ESCUDOS) {
    try {
      await prisma.escudo.create({
        data: { userId: u.id, origen: "constancia", referencia: `hito-${yaGanadosPorConstancia + 1}` },
      });
      escudosDisponibles++;
    } catch {
      // Dos solicitudes a la vez: el índice único (usuario, referencia) ya lo otorgó. Se ignora.
    }
  }

  return {
    ...racha,
    escudosDisponibles,
    leccionesCompletadas: escudos.filter((e) => e.origen === "educacion").map((e) => e.referencia),
  };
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
  const { promedioSemanal, semanasHistorial } = ritmoSemanal(confirmados, new Date());
  return {
    aportado,
    retirado,
    aportes,
    retiros,
    evolucion: [...porDia].map(([fecha, n]) => ({ fecha, neto: n })),
    recientes: recientes.map(aMov),
    pendientes,
    promedioSemanal,
    semanasHistorial,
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

/** Todos los movimientos que cumplen los filtros (sin paginar), para exportarlos a PDF. Tope de 1000. */
export async function movimientosParaPdf(f: z.infer<typeof filtroMovimientosSchema>, id?: string) {
  const u = await exigirUsuario();
  const where: Prisma.TransactionWhereInput = id
    ? { userId: u.id, id }
    : {
        userId: u.id,
        ...(f.tipo && { type: f.tipo }),
        ...(f.estado && { status: f.estado }),
        ...(rangoFechas(f.desde, f.hasta) && { createdAt: rangoFechas(f.desde, f.hasta) }),
        ...(f.q && { stellarTxHash: { contains: f.q.toLowerCase() } }),
      };
  const filas = await prisma.transaction.findMany({ where, orderBy: { createdAt: "desc" }, take: 1000 });
  return filas.map(aMov);
}
