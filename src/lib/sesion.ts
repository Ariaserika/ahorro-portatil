import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { AuditAction, AuditResult, Prisma, Role } from "@/generated/prisma/client";
import { prisma } from "./prisma";

// Sesiones del servidor. El navegador solo recibe un token aleatorio en una cookie
// httpOnly; en la base se guarda su hash, así que una fuga de la base no sirve para
// entrar. Suspender una cuenta borra sus sesiones: el efecto es inmediato.
export const COOKIE_SESION = "qolqe_sesion";
const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000;

const hashDe = (token: string) => createHash("sha256").update(token).digest("hex");

export type UsuarioSesion = {
  id: string;
  fullName: string;
  email: string;
  dni: string | null;
  role: Role;
  stellarAddress: string;
  createdAt: Date;
  savingsGoal: number | null;
  goalType: string | null;
  goalName: string | null;
};

export async function crearSesion(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expira = new Date(Date.now() + DURACION_SESION_MS);
  await prisma.session.create({
    data: { userId, tokenHash: hashDe(token), expiresAt: expira },
  });
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expira,
  });
}

export async function cerrarSesionActual() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESION)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashDe(token) } });
  }
  jar.delete(COOKIE_SESION);
}

/** Sesión válida del que hace la solicitud, o null. Se consulta una vez por solicitud. */
export const obtenerSesion = cache(async (): Promise<UsuarioSesion | null> => {
  // Nada que dependa de la sesión se prerenderiza ni se anticipa: se resuelve con la petición real.
  await connection();
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  const sesion = await prisma.session.findUnique({
    where: { tokenHash: hashDe(token) },
    include: { user: true },
  });
  if (!sesion || sesion.expiresAt <= new Date()) return null;
  // Se vuelve a comprobar en cada solicitud: una cuenta suspendida pierde el acceso al instante.
  if (sesion.user.accountStatus !== "ACTIVE") {
    await prisma.session.deleteMany({ where: { userId: sesion.userId } });
    return null;
  }
  const u = sesion.user;
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    dni: u.dni,
    role: u.role,
    stellarAddress: u.stellarAddress,
    createdAt: u.createdAt,
    savingsGoal: u.savingsGoal,
    goalType: u.goalType,
    goalName: u.goalName,
  };
});

/** A dónde va cada rol después de entrar. */
export const inicioDe = (rol: Role) => (rol === "ADMIN" ? "/admin" : "/dashboard");

/** Páginas y acciones del trabajador. Un administrador no entra: va a su panel. */
export async function exigirUsuario(): Promise<UsuarioSesion> {
  const u = await obtenerSesion();
  if (!u) redirect("/login");
  if (u.role !== "USER") redirect(inicioDe(u.role));
  return u;
}

// El layout y cada consulta vuelven a exigir admin (defensa en profundidad): sin esto, un solo
// intento dejaría varias filas. `cache` de React lo reduce a una por solicitud.
const registrarAccesoDenegado = cache(async (actorId: string) => {
  await auditar({
    actorId,
    action: "UNAUTHORIZED_ACCESS",
    result: "DENIED",
    details: { motivo: "no es administrador" },
  });
});

/**
 * Páginas y acciones del administrador. El intento de un usuario con sesión pero sin rol queda
 * en la auditoría. Los anónimos NO se registran: no son atribuibles y cualquiera podría llenar
 * la tabla; ya los frena el proxy y esta misma validación.
 */
export async function exigirAdmin(): Promise<UsuarioSesion> {
  const u = await obtenerSesion();
  if (!u) redirect("/login");
  if (u.role !== "ADMIN") {
    await registrarAccesoDenegado(u.id);
    redirect(inicioDe(u.role));
  }
  return u;
}

export async function auditar(e: {
  actorId?: string | null;
  action: AuditAction;
  targetUserId?: string | null;
  result: AuditResult;
  details?: Prisma.InputJsonValue;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: e.actorId ?? null,
        action: e.action,
        targetUserId: e.targetUserId ?? null,
        result: e.result,
        details: e.details,
      },
    });
  } catch (error) {
    // Auditar no debe tumbar la operación, pero sí quedar a la vista.
    console.error("No se pudo escribir en la auditoría:", error);
  }
}

/** Origen y dominio de la passkey, para validar lo que firmó el navegador. */
export async function origenDeLaSolicitud() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origen = process.env.APP_ORIGIN ?? `${proto}://${host}`;
  return { origen, rpId: new URL(origen).hostname };
}
