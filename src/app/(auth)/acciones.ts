"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { verificarCreacion } from "@/lib/red";
import {
  auditar,
  cerrarSesionActual,
  crearSesion,
  inicioDe,
  origenDeLaSolicitud,
} from "@/lib/sesion";
import { hashClave, verificarClave } from "@/lib/clave";
import { VENTANA_MS, evaluarIntentos, minutosDeEspera } from "@/lib/limite";
import { loginSchema, registroSchema } from "@/lib/validacion";
import { b64u, verificarAsercion } from "@/lib/webauthn";

const RETO_VIGENCIA_MS = 5 * 60 * 1000;

export type Respuesta<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Reto aleatorio de un solo uso. Se descarta a los 5 minutos o al usarse. */
export async function pedirReto(proposito: "register"): Promise<Respuesta<{ reto: string }>> {
  if (proposito !== "register") return { ok: false, error: "Solicitud no válida." };
  const reto = randomBytes(32).toString("base64url");
  await prisma.authChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.authChallenge.create({
    data: { challenge: reto, purpose: proposito, expiresAt: new Date(Date.now() + RETO_VIGENCIA_MS) },
  });
  return { ok: true, reto };
}

/** Consumo atómico: si dos solicitudes usan el mismo reto, solo una lo consigue. */
async function consumirReto(reto: string, proposito: "register") {
  const { count } = await prisma.authChallenge.deleteMany({
    where: { challenge: reto, purpose: proposito, expiresAt: { gt: new Date() } },
  });
  return count === 1;
}

const FALLO_LOGIN = "Correo o contraseña incorrectos.";

export async function iniciarSesion(entrada: unknown): Promise<Respuesta<{ destino: string }>> {
  const datos = loginSchema.safeParse(entrada);
  if (!datos.success) return { ok: false, error: FALLO_LOGIN };
  const { email, password } = datos.data;

  // Límite de intentos: se cuenta por correo, exista o no, para no delatar qué correos hay.
  // Se revisa antes de verificar la clave: durante el bloqueo ni la correcta sirve.
  const desde = new Date(Date.now() - VENTANA_MS);
  const fallos = await prisma.loginAttempt.findMany({
    where: { email, createdAt: { gt: desde } },
    select: { createdAt: true },
  });
  const estado = evaluarIntentos(fallos.map((f) => f.createdAt), new Date());
  if (estado.bloqueado) {
    return {
      ok: false,
      error: `Demasiados intentos fallidos. Vuelve a intentarlo en ${minutosDeEspera(estado.esperaMs)} min.`,
    };
  }

  const usuario = await prisma.user.findUnique({ where: { email } });
  // Se verifica siempre (aunque el correo no exista) y se responde lo mismo en cada fallo.
  const valida = await verificarClave(password, usuario?.passwordHash ?? null);
  if (!usuario || !valida) {
    await prisma.loginAttempt.create({ data: { email } });
    // De paso se limpian los intentos viejos, para que la tabla no crezca.
    await prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 3600_000) } } });
    const restantes = estado.restantes - 1;
    return {
      ok: false,
      error:
        restantes > 0
          ? `${FALLO_LOGIN} Te ${restantes === 1 ? "queda 1 intento" : `quedan ${restantes} intentos`}.`
          : `${FALLO_LOGIN} Superaste el límite: espera ${minutosDeEspera(VENTANA_MS)} min para volver a intentarlo.`,
    };
  }
  await prisma.loginAttempt.deleteMany({ where: { email } });

  if (usuario.accountStatus !== "ACTIVE") {
    return { ok: false, error: "Tu cuenta está suspendida. Contacta a soporte." };
  }

  await crearSesion(usuario.id);
  if (usuario.role === "ADMIN") {
    await auditar({ actorId: usuario.id, action: "ADMIN_LOGIN", result: "SUCCESS" });
  }
  return { ok: true, destino: inicioDe(usuario.role) };
}

const FALLO_REGISTRO = "No se pudo crear la cuenta. Revisa los datos o inicia sesión si ya tienes una.";

export async function registrarCuenta(entrada: unknown): Promise<Respuesta<{ destino: string }>> {
  const datos = registroSchema.safeParse(entrada);
  if (!datos.success) {
    // Solo se muestran los mensajes que escribimos para el formulario; el resto es ruido técnico.
    const campo = datos.error.issues.find((i) => ["fullName", "email", "dni", "password"].includes(String(i.path[0])));
    return { ok: false, error: campo?.message ?? FALLO_REGISTRO };
  }
  const d = datos.data;
  const publicKey = b64u.decode(d.publicKey);
  if (publicKey.length !== 65 || publicKey[0] !== 0x04) return { ok: false, error: FALLO_REGISTRO };

  if (!(await consumirReto(d.reto, "register"))) {
    return { ok: false, error: "La solicitud venció. Inténtalo de nuevo." };
  }

  // 1. Quien registra tiene la passkey: firmó el reto de este servidor.
  const { origen, rpId } = await origenDeLaSolicitud();
  if (!verificarAsercion({ asercion: d.asercion, publicKey, reto: d.reto, origen, rpId })) {
    return { ok: false, error: FALLO_REGISTRO };
  }
  // 2. La cuenta Stellar es la de esa passkey, según la propia red.
  if (!(await verificarCreacion({ hash: d.creationHash, direccion: d.stellarAddress, publicKey }))) {
    return { ok: false, error: "No pudimos confirmar tu cuenta en la red Stellar." };
  }

  try {
    // El rol NO viene del navegador: todo registro público es USER.
    const usuario = await prisma.$transaction(async (tx) => {
      const nuevo = await tx.user.create({
        data: {
          fullName: d.fullName,
          email: d.email,
          dni: d.dni,
          role: "USER",
          stellarAddress: d.stellarAddress,
          passwordHash: await hashClave(d.password),
          passkeys: { create: { id: d.asercion.credentialId, publicKey: Buffer.from(publicKey) } },
        },
      });
      // Movimientos que esta cuenta ya tenía en la cadena antes de existir el registro.
      await tx.transaction.updateMany({
        where: { stellarAddress: d.stellarAddress, userId: null },
        data: { userId: nuevo.id },
      });
      return nuevo;
    });
    await crearSesion(usuario.id);
    return { ok: true, destino: inicioDe(usuario.role) };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: FALLO_REGISTRO };
    }
    console.error("Registro:", error);
    return { ok: false, error: FALLO_REGISTRO };
  }
}

export async function cerrarSesion() {
  await cerrarSesionActual();
  redirect("/login");
}
