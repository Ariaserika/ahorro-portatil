import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { OFICIOS, buscarOficio, trajesDe } from "./oficios.ts";
import {
  alternarTraje,
  atuendoInicial,
  calcularConstancia,
  celebracionesDe,
  desbloqueados,
  indiceEtapa,
  leerAtuendo,
  progresoMeta,
  textoCuenta,
  trajesDeEtapa,
  ultimoGanado,
} from "./qoli.ts";
import { TRAJES } from "./trajes.ts";

const hogar = TRAJES.hogar;

test("el progreso va de 0 a 100 y sin meta es 0", () => {
  assert.equal(progresoMeta(40_000, 80_000), 50);
  assert.equal(progresoMeta(39_999.99, 80_000), 50); // redondeo mínimo de Blend
  assert.equal(progresoMeta(90_000, 80_000), 100);
  assert.equal(progresoMeta(500, null), 0);
});

test("las etapas cambian justo en su porcentaje", () => {
  assert.deepEqual([0, 24.9, 25, 50, 75, 99.9, 100].map(indiceEtapa), [0, 0, 1, 2, 3, 3, 4]);
});

test("cada colección tiene 20 trajes en orden, con sus dibujos", () => {
  for (const [nombre, trajes] of Object.entries(TRAJES)) {
    assert.equal(new Set(trajes.map((t) => t.id)).size, 20, nombre);
    assert.equal(trajes[0].desde, 0, nombre);
    assert.deepEqual(trajes.map((t) => t.desde), trajes.map((t) => t.desde).toSorted((a, b) => a - b), nombre);
    for (const i of [0, 1, 2, 3, 4]) assert.ok(trajesDeEtapa(trajes, i).length > 0, `${nombre}, etapa ${i}`);
    const svg = readFileSync(new URL(`../../public/trajes/${nombre}.svg`, import.meta.url), "utf8");
    for (const t of trajes) {
      assert.ok(svg.includes(`id="i-${t.id}"`) && svg.includes(`id="p-${t.id}"`), `${nombre}: falta el dibujo de ${t.id}`);
    }
  }
});

test("todo oficio tiene colección y uno desconocido cae en «otro»", () => {
  assert.equal(OFICIOS.length, 11);
  for (const o of OFICIOS) assert.equal(trajesDe(o).length, 20);
  assert.equal(buscarOficio(null).id, "otro");
  assert.equal(buscarOficio("inventado").id, "otro");
  assert.equal(buscarOficio("comida").id, "comida");
});

test("solo cabe un traje por espacio", () => {
  assert.deepEqual(alternarTraje(hogar, ["mandil-casa", "plumero"], "termo-te"), ["mandil-casa", "termo-te"]);
  assert.deepEqual(alternarTraje(hogar, ["mandil-casa"], "mandil-casa"), []);
  for (const trajes of Object.values(TRAJES)) {
    const espacios = atuendoInicial(trajes, 100).map((id) => trajes.find((t) => t.id === id)!.espacio);
    assert.equal(new Set(espacios).size, espacios.length);
  }
});

test("se desbloquea por avance; si hay empate, se anuncia el primero", () => {
  assert.equal(desbloqueados(hogar, 40).length, 8);
  assert.equal(ultimoGanado(hogar, 50)?.id, "traje-guardiana");
  assert.equal(ultimoGanado(TRAJES.agricultor, 100)?.id, "corona");
});

test("ignora un atuendo guardado inválido", () => {
  assert.equal(leerAtuendo(hogar, null), null);
  assert.equal(leerAtuendo(hogar, "{roto"), null);
  assert.deepEqual(leerAtuendo(hogar, '["plumero","inventado"]'), ["plumero"]);
  assert.deepEqual(leerAtuendo(hogar, "[]"), []);
});

test("cuenta días, semanas y meses seguidos en hora de Lima", () => {
  const hoy = new Date("2026-12-23T12:00:00Z"); // miércoles
  const c = (...x: string[]) => calcularConstancia(x.map((d) => new Date(d)), hoy);
  const nada = { n: 0, actual: false };
  assert.deepEqual(c(), { dias: nada, semanas: nada, meses: nada, aportes: 0 });
  assert.deepEqual(c("2026-10-05T12:00:00Z", "2026-11-05T12:00:00Z").meses, { n: 2, actual: false });
  // 1 dic 03:00 UTC todavía es 30 nov en Lima.
  assert.deepEqual(c("2026-12-01T03:00:00Z").meses, { n: 1, actual: false });
  // Dos aportes el mismo día cuentan una vez en la racha y dos en el total.
  const d = c("2026-12-21T12:00:00Z", "2026-12-22T12:00:00Z", "2026-12-22T20:00:00Z");
  assert.deepEqual([d.dias, d.aportes], [{ n: 2, actual: false }, 3]);
  // La semana va de lunes a domingo: el 20 es domingo, el 21 lunes.
  assert.deepEqual(c("2026-12-20T12:00:00Z").semanas, { n: 1, actual: false });
  assert.deepEqual(c("2026-12-20T12:00:00Z", "2026-12-21T12:00:00Z").semanas, { n: 2, actual: true });
});

test("celebra el cambio de etapa y la constancia de cada oficio", () => {
  const constancia = { dias: { n: 6, actual: false }, semanas: { n: 6, actual: true }, meses: { n: 2, actual: false }, aportes: 9 };
  const tipos = (regla: Parameters<typeof celebracionesDe>[0]["regla"], antes = 40_000) =>
    celebracionesDe({ trajes: hogar, antes, despues: antes + 1_000, meta: 80_000, constancia, regla }).map((c) => c.tipo);
  assert.deepEqual(tipos({ ritmo: "meses", cada: 3 }, 39_000), ["etapa", "constancia"]);
  assert.deepEqual(tipos({ ritmo: "dias", cada: 7 }), ["constancia"]);
  assert.deepEqual(tipos({ ritmo: "aportes", cada: 10 }), ["constancia"]);
  assert.deepEqual(tipos({ ritmo: "semanas", cada: 6 }), []); // esa semana ya contaba
  assert.deepEqual(tipos({ ritmo: "dias", cada: 14 }), []);
  assert.equal(textoCuenta(1, "meses"), "1 mes");
});
