import assert from "node:assert/strict";
import { test } from "node:test";
import {
  aCentimos,
  calcularAporte,
  calcularCobro,
  calcularRedondeo,
  fechaEstimada,
  proyectar,
  netoAportado,
  semanasFaltantes,
  type Movimiento,
} from "./ahorro.ts";

const movimiento = (tipo: Movimiento["tipo"], monto: number): Movimiento => ({
  id: `${tipo}-${monto}`,
  tipo,
  monto,
  fecha: "2026-12-18T00:00:00.000Z",
});

test("convierte texto a céntimos", () => {
  assert.equal(aCentimos("12.5"), 1250);
  assert.equal(aCentimos("0,10"), 10);
  for (const malo of ["", "0", "-5", "abc", "1.234"]) {
    assert.equal(aCentimos(malo), null, malo);
  }
});

test("calcula el aporte sobre un cobro", () => {
  assert.equal(calcularAporte(2000, 10), 200);
  assert.equal(calcularAporte(999, 5), 50);
  assert.equal(calcularAporte(2000, 0), 0);
  assert.equal(calcularAporte(2000, 101), 0);
});

test("lo aportado resta los retiros", () => {
  const movimientos = [movimiento("aporte", 500), movimiento("retiro", 200)];
  assert.equal(netoAportado(movimientos), 300);
});

test("proyecta con y sin rendimiento", () => {
  assert.equal(proyectar(1000, 100, 0, 1), 2200);
  assert.equal(proyectar(100000, 0, 0.05, 1), 105000);
  assert.ok(proyectar(0, 10000, 0.05, 10) > 10000 * 120);
});

test("el redondeo completa el siguiente múltiplo de S/ 10", () => {
  assert.equal(calcularRedondeo(4700), 300);
  assert.equal(calcularRedondeo(5000), 0);
  assert.equal(calcularRedondeo(100), 900);
  assert.equal(calcularRedondeo(0), 0);
});

test("un cobro de S/ 47 al 10 % con redondeo aporta S/ 7.70", () => {
  const r = calcularCobro(4700, { porcentaje: 10, redondeo: true, diaBueno: false });
  assert.deepEqual(r, { porcentaje: 10, base: 470, extra: 300, total: 770 });
});

test("Día bueno duplica el porcentaje", () => {
  const r = calcularCobro(4700, { porcentaje: 15, redondeo: false, diaBueno: true });
  assert.equal(r.porcentaje, 30);
  assert.equal(r.total, 1410);
  const tope = calcularCobro(4700, { porcentaje: 60, redondeo: false, diaBueno: true });
  assert.equal(tope.total, 0);
});

test("con S/ 600 ahorrados, objetivo de S/ 1,500 y S/ 50 por semana, faltan 18 semanas", () => {
  assert.equal(semanasFaltantes(150000 - 60000, 5000), 18);
});

test("sin faltante no hacen falta semanas", () => {
  assert.equal(semanasFaltantes(0, 5000), 0);
  assert.equal(semanasFaltantes(-100, 5000), 0);
});

test("sin ritmo de ahorro no se inventa una fecha", () => {
  assert.equal(semanasFaltantes(90000, 0), null);
  assert.equal(semanasFaltantes(90000, -500), null);
});

test("la fecha estimada cae en el mes y año correctos", () => {
  assert.equal(fechaEstimada(new Date("2026-12-24T00:00:00.000Z"), 18), "abril de 2027");
  assert.equal(fechaEstimada(new Date("2026-12-24T00:00:00.000Z"), 0), "diciembre de 2026");
});
