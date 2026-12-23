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
import { loginSchema, registroSchema } from "@/lib/validacion";
import { b64u, verificarAsercion } from "@/lib/webauthn";

const RETO_VIGENCIA_MS = 5 * 60 * 1000;

export type Respuesta<T = object> = ({ ok: true } & T) | { ok: false; error: string };

/** Reto aleatorio de un solo uso. Se descarta a los 5 minutos o al usarse. */
export async function pedirReto(proposito: "login" | "register"): Promise<Respuesta<{ reto: string }>> {
  if (proposito !== "login" && proposito !== "register") return { ok: false, error: "Solicitud no válida." };
  const reto = randomBytes(32).toString("base64url");
  await prisma.authChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.authChallenge.create({
    data: { challenge: reto, purpose: proposito, expiresAt: new Date(Date.now() + RETO_VIGENCIA_MS) },
  });
  return { ok: true, reto };
}

/** Consumo atómico: si dos solicitudes usan el mismo reto, solo una lo consigue. */
async function consumirReto(reto: string, proposito: "login" | "register") {
  const { count } = await prisma.authChallenge.deleteMany({
    where: { challenge: reto, purpose: proposito, expiresAt: { gt: new Date() } },
  });
  return count === 1;
}

const FALLO_LOGIN = "No pudimos verificar tu passkey. Inténtalo de nuevo.";

export async function iniciarSesion(entrada: unknown): Promise<Respuesta<{ destino: string }>> {
  const datos = loginSchema.safeParse(entrada);
  if (!datos.success) return { ok: false, error: FALLO_LOGIN };
  const { reto, asercion } = datos.data;

  if (!(await consumirReto(reto, "login"))) return { ok: false, error: FALLO_LOGIN };

  const passkey = await prisma.passkey.findUnique({
    where: { id: asercion.credentialId },
    include: { user: true },
  });
  if (!passkey) return { ok: false, error: FALLO_LOGIN };

  const { origen, rpId } = await origenDeLaSolicitud();
  const valida = verificarAsercion({ asercion, publicKey: passkey.publicKey, reto, origen, rpId });
  if (!valida) return { ok: false, error: FALLO_LOGIN };

  if (passkey.user.accountStatus !== "ACTIVE") {
    return { ok: false, error: "Tu cuenta está suspendida. Contacta a soporte." };
  }

  await prisma.passkey.update({ where: { id: passkey.id }, data: { lastUsedAt: new Date() } });
  await crearSesion(passkey.userId);
  if (passkey.user.role === "ADMIN") {
    await auditar({ actorId: passkey.userId, action: "ADMIN_LOGIN", result: "SUCCESS" });
  }
  return { ok: true, destino: inicioDe(passkey.user.role) };
}

const FALLO_REGISTRO = "No se pudo crear la cuenta. Revisa los datos o inicia sesión si ya tienes una.";

export async function registrarCuenta(entrada: unknown): Promise<Respuesta<{ destino: string }>> {
  const datos = registroSchema.safeParse(entrada);
  if (!datos.success) {
    // Solo se muestran los mensajes que escribimos para el formulario; el resto es ruido técnico.
    const campo = datos.error.issues.find((i) => ["fullName", "email", "dni"].includes(String(i.path[0])));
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
