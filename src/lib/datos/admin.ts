import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { z } from "zod";
import { leerCadena, rendimientoRegistradas, saldoDe } from "../admin";
import { prisma } from "../prisma";
import { estadoEnRed } from "../red";
import { auditar, exigirAdmin } from "../sesion";
import { STELLAR } from "../stellar";
import type {
  cambioEstadoSchema,
  filtroAuditoriaSchema,
  filtroMovimientosSchema,
  filtroUsuariosSchema,
} from "../validacion";
import {
  aMov,
  armarPagina,
  comoLike,
  paginar,
  rangoFechas,
  TAMANO_PAGINA,
  ultimosMeses,
  type Mov,
} from "./comun";

// Cada función empieza por `exigirAdmin()`: aunque una página olvide protegerse,
// los datos no se entregan a quien no es administrador.

export async function resumenGeneral() {
  await exigirAdmin();
  const hace30 = new Date(Date.now() - 30 * 24 * 3600_000);
  const [usuarios, activos, conActividad, sumas, porCuenta, recientes] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.user.count({ where: { role: "USER", accountStatus: "ACTIVE" } }),
    prisma.transaction.findMany({
      where: { createdAt: { gte: hace30 }, status: "CONFIRMED", userId: { not: null } },
      distinct: ["userId"],
      select: { userId: true },
    }),
    prisma.transaction.groupBy({
      by: ["type"],
      where: { status: "CONFIRMED", contrato: STELLAR.contratoAhorro },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.$queryRaw<{ cuenta: string; neto: number }[]>`
      SELECT cuenta, SUM(CASE WHEN tipo = 'aporte' THEN monto ELSE -monto END)::float8 AS neto
      FROM movimientos
      WHERE status = 'CONFIRMED' AND contrato = ${STELLAR.contratoAhorro} AND cuenta IS NOT NULL
      GROUP BY cuenta LIMIT 200`,
    prisma.transaction.findMany({
      where: { stellarTxHash: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { fullName: true } } },
    }),
  ]);
  const suma = (t: string) => Number(sumas.find((s) => s.type === t)?._sum.amount ?? 0);
  const cuenta = (t: string) => sumas.find((s) => s.type === t)?._count ?? 0;

  const [cadena, rendimiento] = await Promise.all([
    leerCadena().catch((e) => {
      console.error("No se pudo leer la cadena:", e);
      return null;
    }),
    rendimientoRegistradas(porCuenta).catch((e) => {
      console.error("No se pudo calcular el rendimiento:", e);
      return null;
    }),
  ]);
  return {
    usuarios,
    activos,
    conActividad: conActividad.length,
    depositos: suma("aporte"),
    retiros: suma("retiro"),
    nDepositos: cuenta("aporte"),
    nRetiros: cuenta("retiro"),
    saldoAdministrado: cadena?.fondoCentimos ?? null,
    rendimiento,
    cadena,
    recientes: recientes.map((t) => ({ ...aMov(t), usuario: t.user?.fullName ?? null })),
  };
}

export async function seriesMensuales(meses = 12) {
  await exigirAdmin();
  const lista = ultimosMeses(meses);
  const inicio = new Date(`${lista[0].clave}-01T00:00:00-05:00`);
  const [altas, antes, movs] = await Promise.all([
    prisma.$queryRaw<{ mes: string; n: number }[]>`
      SELECT to_char(created_at AT TIME ZONE 'America/Lima', 'YYYY-MM') AS mes, COUNT(*)::int AS n
      FROM users WHERE role = 'USER' AND created_at >= ${inicio} GROUP BY 1`,
    prisma.user.count({ where: { role: "USER", createdAt: { lt: inicio } } }),
    prisma.$queryRaw<{ mes: string; tipo: string; monto: number; n: number }[]>`
      SELECT to_char(creado_en AT TIME ZONE 'America/Lima', 'YYYY-MM') AS mes, tipo,
             SUM(monto)::float8 AS monto, COUNT(*)::int AS n
      FROM movimientos WHERE status = 'CONFIRMED' AND creado_en >= ${inicio} GROUP BY 1, 2`,
  ]);
  let acumulado = antes;
  return lista.map(({ clave, etiqueta }) => {
    const nuevos = altas.find((a) => a.mes === clave)?.n ?? 0;
    acumulado += nuevos;
    const dep = movs.find((m) => m.mes === clave && m.tipo === "aporte");
    const ret = movs.find((m) => m.mes === clave && m.tipo === "retiro");
    return {
      mes: etiqueta,
      nuevos,
      usuarios: acumulado,
      depositos: (dep?.monto ?? 0) / 100,
      retiros: (ret?.monto ?? 0) / 100,
      operaciones: (dep?.n ?? 0) + (ret?.n ?? 0),
    };
  });
}

export async function distribucion() {
  await exigirAdmin();
  const [estado, tramos, promedio] = await Promise.all([
    prisma.user.groupBy({ by: ["accountStatus"], where: { role: "USER" }, _count: true }),
    prisma.$queryRaw<{ tramo: string; n: number }[]>`
      SELECT tramo, COUNT(*)::int AS n FROM (
        SELECT u.id,
          CASE
            WHEN COALESCE(SUM(CASE WHEN m.tipo = 'aporte' THEN m.monto ELSE -m.monto END), 0) <= 0 THEN 'Sin ahorro'
            WHEN SUM(CASE WHEN m.tipo = 'aporte' THEN m.monto ELSE -m.monto END) < 10000 THEN 'Menos de S/ 100'
            WHEN SUM(CASE WHEN m.tipo = 'aporte' THEN m.monto ELSE -m.monto END) < 50000 THEN 'S/ 100 – 500'
            WHEN SUM(CASE WHEN m.tipo = 'aporte' THEN m.monto ELSE -m.monto END) < 100000 THEN 'S/ 500 – 1000'
            ELSE 'Más de S/ 1000'
          END AS tramo
        FROM users u LEFT JOIN movimientos m ON m.user_id = u.id AND m.status = 'CONFIRMED'
          AND m.contrato = ${STELLAR.contratoAhorro}
        WHERE u.role = 'USER' GROUP BY u.id
      ) t GROUP BY tramo`,
    prisma.$queryRaw<{ promedio: number | null }[]>`
      SELECT AVG(neto)::float8 AS promedio FROM (
        SELECT SUM(CASE WHEN tipo = 'aporte' THEN monto ELSE -monto END) AS neto
        FROM movimientos
        WHERE status = 'CONFIRMED' AND contrato = ${STELLAR.contratoAhorro} AND user_id IS NOT NULL
        GROUP BY user_id
      ) t WHERE neto > 0`,
  ]);
  const orden = ["Sin ahorro", "Menos de S/ 100", "S/ 100 – 500", "S/ 500 – 1000", "Más de S/ 1000"];
  return {
    porEstado: estado.map((e) => ({
      nombre: e.accountStatus === "ACTIVE" ? "Activas" : "Suspendidas",
      valor: e._count,
    })),
    porTramo: orden.map((nombre) => ({ nombre, valor: tramos.find((t) => t.tramo === nombre)?.n ?? 0 })),
    ahorroPromedio: promedio[0]?.promedio ?? null, // céntimos
  };
}

// ── Usuarios ────────────────────────────────────────────────────────────────

// Los nombres de columna salen de esta lista cerrada, nunca del texto del navegador.
const COLUMNAS_ORDEN = {
  nombre: Prisma.raw("u.full_name"),
  correo: Prisma.raw("u.email"),
  registro: Prisma.raw("u.created_at"),
  aportado: Prisma.raw("aportado"),
  estado: Prisma.raw("u.account_status"),
} as const;

export type FilaUsuario = {
  id: string;
  fullName: string;
  email: string;
  dni: string | null;
  createdAt: string;
  stellarAddress: string;
  role: "ADMIN" | "USER";
  accountStatus: "ACTIVE" | "SUSPENDED";
  aportado: number;
  retirado: number;
  /** Del contrato; null si la red no respondió. */
  saldo: number | null;
};

export async function listarUsuarios(f: z.infer<typeof filtroUsuariosSchema>) {
  await exigirAdmin();
  const like = f.q ? comoLike(f.q) : null;
  const donde = Prisma.sql`WHERE (${like}::text IS NULL
      OR u.full_name ILIKE ${like} OR u.email ILIKE ${like}
      OR u.dni ILIKE ${like} OR u.stellar_address ILIKE ${like})
    AND (${f.estado ?? null}::"AccountStatus" IS NULL OR u.account_status = ${f.estado ?? null}::"AccountStatus")`;
  const dir = f.dir === "asc" ? Prisma.raw("ASC") : Prisma.raw("DESC");
  const { skip, take } = paginar(f.pagina);

  const [filas, [{ total }]] = await Promise.all([
    prisma.$queryRaw<Omit<FilaUsuario, "saldo">[]>`
      SELECT u.id, u.full_name AS "fullName", u.email, u.dni,
             u.created_at AS "createdAt", u.stellar_address AS "stellarAddress",
             u.role::text AS role, u.account_status::text AS "accountStatus",
             COALESCE(SUM(m.monto) FILTER (WHERE m.tipo = 'aporte'), 0)::float8 AS aportado,
             COALESCE(SUM(m.monto) FILTER (WHERE m.tipo = 'retiro'), 0)::float8 AS retirado
      FROM users u
      LEFT JOIN movimientos m ON m.user_id = u.id AND m.status = 'CONFIRMED'
        AND m.contrato = ${STELLAR.contratoAhorro}
      ${donde}
      GROUP BY u.id
      ORDER BY ${COLUMNAS_ORDEN[f.orden]} ${dir}, u.id
      LIMIT ${take} OFFSET ${skip}`,
    prisma.$queryRaw<{ total: number }[]>`SELECT COUNT(*)::int AS total FROM users u ${donde}`,
  ]);
  const saldos = await Promise.all(filas.map((u) => saldoDe(u.stellarAddress)));
  return armarPagina(
    filas.map((u, i) => ({ ...u, createdAt: new Date(u.createdAt).toISOString(), saldo: saldos[i] })),
    total,
    f.pagina,
  );
}

export async function detalleUsuario(id: string) {
  await exigirAdmin();
  const u = await prisma.user.findUnique({
    where: { id },
    include: { passkeys: { select: { createdAt: true, lastUsedAt: true } } },
  });
  if (!u) return null;
  const [movs, auditoria, saldo] = await Promise.all([
    prisma.transaction.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.auditLog.findMany({
      where: { targetUserId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { actor: { select: { fullName: true } } },
    }),
    saldoDe(u.stellarAddress),
  ]);
  const confirmados = movs.filter(
    (m) => m.status === "CONFIRMED" && m.contrato === STELLAR.contratoAhorro,
  );
  const suma = (t: string) =>
    confirmados.filter((m) => m.type === t).reduce((a, m) => a + Number(m.amount), 0);
  return {
    usuario: {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      dni: u.dni,
      role: u.role,
      accountStatus: u.accountStatus,
      stellarAddress: u.stellarAddress,
      createdAt: u.createdAt.toISOString(),
      ultimoAcceso: u.passkeys
        .map((p) => p.lastUsedAt)
        .filter((d): d is Date => d !== null)
        .sort((a, b) => b.getTime() - a.getTime())[0]
        ?.toISOString() ?? null,
    },
    aportado: suma("aporte"),
    retirado: suma("retiro"),
    saldo,
    movimientos: movs.map(aMov),
    auditoria: auditoria.map((a) => ({
      id: a.id,
      accion: a.action,
      resultado: a.result,
      fecha: a.createdAt.toISOString(),
      admin: a.actor?.fullName ?? null,
      detalles: a.details as Record<string, unknown> | null,
    })),
  };
}

export async function cambiarEstadoCuenta(
  entrada: z.infer<typeof cambioEstadoSchema>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await exigirAdmin();
  const accion = entrada.estado === "SUSPENDED" ? "USER_SUSPENDED" : "USER_REACTIVATED";
  const rechazar = async (error: string) => {
    await auditar({
      actorId: admin.id,
      action: accion,
      targetUserId: entrada.userId,
      result: "DENIED",
      details: { motivo: error },
    });
    return { ok: false as const, error };
  };

  if (entrada.userId === admin.id) return rechazar("No puedes cambiar el estado de tu propia cuenta.");
  const objetivo = await prisma.user.findUnique({ where: { id: entrada.userId } });
  if (!objetivo) return { ok: false, error: "No existe esa cuenta." };
  // Evita dejar la plataforma sin administradores o que un admin bloquee a otro.
  if (objetivo.role === "ADMIN") return rechazar("Las cuentas de administrador no se suspenden desde el panel.");
  if (objetivo.accountStatus === entrada.estado) return { ok: true };

  await prisma.$transaction([
    prisma.user.update({ where: { id: objetivo.id }, data: { accountStatus: entrada.estado } }),
    // Al suspender se cierran sus sesiones: pierde el acceso en el acto.
    ...(entrada.estado === "SUSPENDED" ? [prisma.session.deleteMany({ where: { userId: objetivo.id } })] : []),
    prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: accion,
        targetUserId: objetivo.id,
        result: "SUCCESS",
        details: { de: objetivo.accountStatus, a: entrada.estado, motivo: entrada.motivo ?? null },
      },
    }),
  ]);
  return { ok: true };
}

// ── Transacciones ───────────────────────────────────────────────────────────

export async function listarMovimientosAdmin(f: z.infer<typeof filtroMovimientosSchema>) {
  await exigirAdmin();
  const q = f.q?.trim();
  const where: Prisma.TransactionWhereInput = {
    stellarTxHash: { not: null },
    ...(f.tipo && { type: f.tipo }),
    ...(f.estado && { status: f.estado }),
    ...(rangoFechas(f.desde, f.hasta) && { createdAt: rangoFechas(f.desde, f.hasta) }),
    ...(q && {
      OR: [
        { user: { fullName: { contains: q, mode: "insensitive" } } },
        { user: { email: { contains: q, mode: "insensitive" } } },
        { stellarAddress: { contains: q, mode: "insensitive" } },
        { stellarTxHash: { contains: q.toLowerCase() } },
      ],
    }),
  };
  const [filas, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...paginar(f.pagina),
      include: { user: { select: { id: true, fullName: true, email: true } } },
    }),
    prisma.transaction.count({ where }),
  ]);
  return armarPagina(
    filas.map((t) => ({
      ...aMov(t),
      usuario: t.user ? { id: t.user.id, nombre: t.user.fullName, correo: t.user.email } : null,
    })),
    total,
    f.pagina,
  );
}
export type FilaMovimientoAdmin = Awaited<ReturnType<typeof listarMovimientosAdmin>>["filas"][number];

/** Contrasta una transacción con la red y deja constancia en la auditoría. */
export async function verificarMovimiento(
  id: string,
): Promise<{ ok: true; estado: string; ledger?: number } | { ok: false; error: string }> {
  const admin = await exigirAdmin();
  const t = await prisma.transaction.findUnique({ where: { id } });
  if (!t?.stellarTxHash) return { ok: false, error: "El movimiento no tiene hash." };
  try {
    const r = await estadoEnRed(t.stellarTxHash);
    if (r.estado !== "NOT_FOUND") {
      await prisma.transaction.update({
        where: { id },
        data: { status: r.estado, ledger: r.ledger, verifiedAt: new Date() },
      });
    }
    await auditar({
      actorId: admin.id,
      action: "TX_VERIFIED",
      targetUserId: t.userId,
      result: r.estado === "NOT_FOUND" ? "FAILURE" : "SUCCESS",
      details: { hash: t.stellarTxHash, red: r.estado, antes: t.status },
    });
    return r.estado === "NOT_FOUND"
      ? { ok: false, error: "La red no encuentra esta transacción (puede ser antigua: el RPC solo conserva unos días)." }
      : { ok: true, estado: r.estado, ledger: r.ledger };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "No se pudo consultar la red." };
  }
}

// ── Auditoría ───────────────────────────────────────────────────────────────

export async function listarAuditoria(f: z.infer<typeof filtroAuditoriaSchema>) {
  await exigirAdmin();
  const where: Prisma.AuditLogWhereInput = {
    ...(f.accion && { action: f.accion }),
    ...(f.resultado && { result: f.resultado }),
  };
  const [filas, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      ...paginar(f.pagina),
      include: {
        actor: { select: { fullName: true, email: true } },
        target: { select: { id: true, fullName: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);
  return armarPagina(
    filas.map((a) => ({
      id: a.id,
      fecha: a.createdAt.toISOString(),
      accion: a.action,
      resultado: a.result,
      admin: a.actor ? `${a.actor.fullName} (${a.actor.email})` : null,
      objetivo: a.target ? { id: a.target.id, nombre: a.target.fullName } : null,
      detalles: a.details as Record<string, unknown> | null,
    })),
    total,
    f.pagina,
  );
}

/** Altas y acciones recientes, mezcladas, para el tablero. */
export async function actividadReciente() {
  await exigirAdmin();
  const [altas, acciones] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER" },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, fullName: true, createdAt: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { actor: { select: { fullName: true } } },
    }),
  ]);
  return [
    ...altas.map((u) => ({
      id: `u-${u.id}`,
      fecha: u.createdAt.toISOString(),
      texto: `${u.fullName} creó su cuenta`,
      enlace: `/admin/users/${u.id}`,
    })),
    ...acciones.map((a) => ({
      id: `a-${a.id}`,
      fecha: a.createdAt.toISOString(),
      texto: `${a.actor?.fullName ?? "Sistema"}: ${a.action} (${a.result})`,
      enlace: "/admin/audit",
    })),
  ]
    .sort((x, y) => y.fecha.localeCompare(x.fecha))
    .slice(0, 8);
}

export { TAMANO_PAGINA };
export type { Mov };
