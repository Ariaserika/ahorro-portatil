"use client";

// Pasos de passkey que corren en el navegador: crear la cuenta Stellar, o firmar el
// reto del servidor. La passkey (clave privada) nunca sale del dispositivo.
import { pedirReto } from "@/app/(auth)/acciones";
import { enviar } from "@/app/enviar";
import { crearKit, registrarCreacion } from "./cadena";

const aB64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const deB64u = (s: string) => {
  const b = atob(s.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

/**
 * Traduce los errores de WebAuthn a algo que una persona pueda resolver. El navegador responde lo
 * mismo (NotAllowedError) si cancelas, si se acaba el tiempo o si el equipo no tiene con qué
 * verificarte; passkey-kit a veces lo envuelve en un Error común, por eso se mira también el texto.
 */
export function mensajeDePasskey(err: unknown): string {
  const nombre = err instanceof Error ? err.name : "";
  const texto = err instanceof Error ? err.message : "";
  if (nombre === "NotAllowedError" || /timed out or was not allowed|NotAllowedError/i.test(texto)) {
    return "No se completó la verificación. Al crear tu cuenta te pedimos dos confirmaciones seguidas con huella, Face ID o PIN: acepta las dos sin cancelar y sin dejar pasar mucho tiempo. En computadora, activa Windows Hello o un PIN del equipo (o usa tu celular) y vuelve a intentarlo.";
  }
  if (nombre === "InvalidStateError" || /already registered|InvalidStateError/i.test(texto)) {
    return "Este dispositivo ya tiene una passkey de Qolqe. Inicia sesión, o borra la passkey anterior y crea la cuenta de nuevo.";
  }
  if (nombre === "NotSupportedError" || nombre === "SecurityError") {
    return "Este navegador o dispositivo no permite crear passkeys aquí. Prueba con Chrome, Safari o Edge actualizados, o desde tu celular.";
  }
  return texto || "No se pudo crear la cuenta.";
}

export type AsercionNavegador = {
  credentialId: string;
  authenticatorData: string;
  clientDataJSON: string;
  signature: string;
};

/** Pide huella o Face ID y firma el reto del servidor. Sin `credentialId`, el usuario elige su passkey. */
export async function firmarReto(reto: string, credentialId?: string): Promise<AsercionNavegador> {
  const cred = (await navigator.credentials.get({
    publicKey: {
      challenge: deB64u(reto) as BufferSource,
      rpId: location.hostname,
      userVerification: "required",
      timeout: 60_000,
      allowCredentials: credentialId
        ? [{ type: "public-key", id: deB64u(credentialId) as BufferSource }]
        : [],
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error("No se pudo usar la passkey.");
  const r = cred.response as AuthenticatorAssertionResponse;
  return {
    credentialId: cred.id,
    authenticatorData: aB64u(r.authenticatorData),
    clientDataJSON: aB64u(r.clientDataJSON),
    signature: aB64u(r.signature),
  };
}

export type CuentaParaRegistrar = {
  stellarAddress: string;
  publicKey: string; // base64url, 65 bytes
  creationHash: string;
  reto: string;
  asercion: AsercionNavegador;
};

async function conReto(
  cuenta: { credentialId: string; stellarAddress: string; publicKey: Uint8Array; hash: string },
): Promise<CuentaParaRegistrar> {
  const r = await pedirReto("register");
  if (!r.ok) throw new Error(r.error);
  // Segundo toque: demuestra al servidor que tienes la passkey de esta cuenta.
  const asercion = await firmarReto(r.reto, cuenta.credentialId);
  return {
    stellarAddress: cuenta.stellarAddress,
    publicKey: aB64u(cuenta.publicKey),
    creationHash: cuenta.hash,
    reto: r.reto,
    asercion,
  };
}

/** Cuenta nueva: crea la passkey y la cuenta inteligente, y la despliega en testnet. */
export async function crearCuentaNueva(etiqueta: string): Promise<CuentaParaRegistrar> {
  const kit = await crearKit();
  const nueva = await kit.createWallet("Qolqe", etiqueta, {
    authenticatorSelection: { residentKey: "required" },
  });
  if (!nueva.relayerPayload) throw new Error("No se pudo preparar la cuenta.");
  const envio = await enviar(nueva.relayerPayload.func, nueva.relayerPayload.auth);
  if (!envio.ok) throw new Error(envio.error);
  await registrarCreacion(nueva.credentialId, envio.hash);
  return conReto({
    credentialId: nueva.credentialId,
    stellarAddress: nueva.contractId,
    publicKey: nueva.publicKey,
    hash: envio.hash,
  });
}

/** Cuenta creada con la versión anterior (sin registro): se reclama con su passkey. */
export async function reclamarCuentaExistente(): Promise<CuentaParaRegistrar> {
  const kit = await crearKit();
  const c = await kit.connectWallet({ prompt: true });
  const guardada = c?.credential;
  const hash = guardada?.creationTransactionHash ?? guardada?.deploymentTransactionHash;
  if (!c || !guardada || !hash) {
    throw new Error(
      "No encontramos esa cuenta en este dispositivo. Crea una cuenta nueva.",
    );
  }
  return conReto({
    credentialId: c.credentialId,
    stellarAddress: c.contractId,
    publicKey: guardada.publicKey,
    hash,
  });
}
