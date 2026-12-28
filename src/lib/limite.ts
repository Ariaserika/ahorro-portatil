// Límite de intentos fallidos de inicio de sesión. Lógica pura: la base guarda los
// intentos (tabla login_intentos) y esta función decide si hay que bloquear.
export const MAX_INTENTOS = 3;
export const VENTANA_MS = 15 * 60_000;

export type EstadoIntentos =
  | { bloqueado: false; restantes: number }
  | { bloqueado: true; esperaMs: number };

/** `fallos`: fechas de los intentos fallidos de un correo (cualquier orden). */
export function evaluarIntentos(fallos: Date[], ahora: Date): EstadoIntentos {
  const desde = ahora.getTime() - VENTANA_MS;
  const vigentes = fallos.map((f) => f.getTime()).filter((t) => t > desde).sort((a, b) => a - b);
  if (vigentes.length < MAX_INTENTOS) return { bloqueado: false, restantes: MAX_INTENTOS - vigentes.length };
  // Se desbloquea cuando el intento más antiguo de los que cuentan sale de la ventana.
  const esperaMs = vigentes[vigentes.length - MAX_INTENTOS] + VENTANA_MS - ahora.getTime();
  return { bloqueado: true, esperaMs };
}

export const minutosDeEspera = (esperaMs: number) => Math.max(1, Math.ceil(esperaMs / 60_000));
