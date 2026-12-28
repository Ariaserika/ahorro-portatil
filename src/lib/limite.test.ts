import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_INTENTOS, VENTANA_MS, evaluarIntentos, minutosDeEspera } from "./limite.ts";

const ahora = new Date("2026-12-27T12:00:00.000Z");
const hace = (ms: number) => new Date(ahora.getTime() - ms);

test("sin fallos quedan los tres intentos", () => {
  assert.deepEqual(evaluarIntentos([], ahora), { bloqueado: false, restantes: MAX_INTENTOS });
});

test("cada fallo resta un intento y el tercero bloquea", () => {
  assert.deepEqual(evaluarIntentos([hace(1000)], ahora), { bloqueado: false, restantes: 2 });
  assert.deepEqual(evaluarIntentos([hace(2000), hace(1000)], ahora), { bloqueado: false, restantes: 1 });
  const r = evaluarIntentos([hace(3000), hace(2000), hace(1000)], ahora);
  assert.equal(r.bloqueado, true);
});

test("el bloqueo dura hasta que sale de la ventana el intento más antiguo", () => {
  const r = evaluarIntentos([hace(60_000), hace(30_000), hace(10_000)], ahora);
  assert.deepEqual(r, { bloqueado: true, esperaMs: VENTANA_MS - 60_000 });
  assert.equal(minutosDeEspera(VENTANA_MS - 60_000), 14);
});

test("los fallos fuera de la ventana no cuentan", () => {
  const viejos = [hace(VENTANA_MS + 1), hace(VENTANA_MS + 5000), hace(VENTANA_MS + 9000)];
  assert.deepEqual(evaluarIntentos(viejos, ahora), { bloqueado: false, restantes: MAX_INTENTOS });
  // Justo en el borde, un fallo de hace exactamente la ventana ya expiró.
  assert.deepEqual(evaluarIntentos([hace(VENTANA_MS)], ahora), { bloqueado: false, restantes: MAX_INTENTOS });
});

test("el tiempo de espera nunca baja de un minuto", () => {
  assert.equal(minutosDeEspera(1), 1);
  assert.equal(minutosDeEspera(0), 1);
});
