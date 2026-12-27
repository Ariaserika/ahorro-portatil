// Reglas de Qoli, la mascota: etapas, trajes y constancia. Todo sale de datos reales
// (saldo frente a la meta y aportes confirmados). Aquí no hay nada visual.

/** Sitio del cuerpo que ocupa un traje: solo cabe uno por espacio. En orden de dibujo, de atrás hacia delante. */
export const ESPACIOS = [
  "aura",
  "flotante",
  "companero",
  "espalda",
  "cuerpo",
  "hombro",
  "cintura",
  "pies",
  "cara",
  "cabeza",
  "casco",
  "manos",
  "izquierda",
  "derecha",
] as const;
export type Espacio = (typeof ESPACIOS)[number];

export type Traje = { id: string; nombre: string; desde: number; espacio: Espacio };
export type Trajes = readonly Traje[];

export const ETAPAS = [
  { nombre: "Terrícola", desde: 0 },
  { nombre: "Cadete", desde: 25 },
  { nombre: "Órbita", desde: 50 },
  { nombre: "Estelar", desde: 75 },
  { nombre: "Qoyllur", desde: 100 },
] as const;

/** Avance hacia la meta, de 0 a 100. El saldo se redondea al céntimo, como se muestra. */
export function progresoMeta(saldo: number, meta: number | null): number {
  if (!meta || meta <= 0) return 0;
  return Math.min(100, Math.max(0, (Math.round(saldo) / meta) * 100));
}

export function indiceEtapa(progreso: number): number {
  return ETAPAS.findLastIndex((e) => progreso >= e.desde);
}

export const trajesDeEtapa = (trajes: Trajes, indice: number): Traje[] =>
  trajes.filter((t) => indiceEtapa(t.desde) === indice);

export const desbloqueados = (trajes: Trajes, progreso: number): Traje[] =>
  trajes.filter((t) => progreso >= t.desde);

/** El traje más avanzado que ya se ganó; si varios se ganan a la vez, el primero de ellos. */
export function ultimoGanado(trajes: Trajes, progreso: number): Traje | undefined {
  const ultimo = desbloqueados(trajes, progreso).at(-1);
  return trajes.find((t) => t.desde === ultimo?.desde);
}

/** Lo que Qoli lleva puesto si el usuario no ha elegido: lo último de cada espacio. */
export function atuendoInicial(trajes: Trajes, progreso: number): string[] {
  const porEspacio = new Map<Espacio, string>();
  for (const t of desbloqueados(trajes, progreso)) porEspacio.set(t.espacio, t.id);
  return [...porEspacio.values()];
}

/** Pone o quita un traje. Solo cabe uno por espacio, así que reemplaza al anterior. */
export function alternarTraje(trajes: Trajes, puestos: string[], id: string): string[] {
  if (puestos.includes(id)) return puestos.filter((x) => x !== id);
  const espacio = (x: string) => trajes.find((t) => t.id === x)?.espacio;
  return [...puestos.filter((x) => espacio(x) !== espacio(id)), id];
}

/** Interpreta lo guardado en el navegador; null si no hay nada válido. */
export function leerAtuendo(trajes: Trajes, crudo: string | null): string[] | null {
  if (crudo === null) return null;
  try {
    const lista: unknown = JSON.parse(crudo);
    if (!Array.isArray(lista)) return null;
    return trajes.filter((t) => lista.includes(t.id)).map((t) => t.id);
  } catch {
    return null;
  }
}

export type Ritmo = "dias" | "semanas" | "meses" | "aportes";
/** `n`: periodos seguidos con aportes. `actual`: ya se aportó en el periodo en curso. */
export type Racha = { n: number; actual: boolean };
export type Constancia = Record<Exclude<Ritmo, "aportes">, Racha> & { aportes: number };

/** Número de día en hora de Lima (UTC-5, sin horario de verano). */
const diaLima = (f: Date) => Math.floor((f.getTime() - 5 * 3600_000) / 86_400_000);
/** Las semanas empiezan en lunes; el día 0 (1 ene 1970) fue jueves. */
export const semanaLima = (f: Date) => Math.floor((diaLima(f) + 3) / 7);
/** Domingo (00:00 hora de Lima) con el que cierra una semana de `semanaLima`. */
export const finDeSemanaLima = (semana: number) => new Date((semana * 7 + 3) * 86_400_000 + 5 * 3600_000);
const mesLima = (f: Date) => {
  const l = new Date(f.getTime() - 5 * 3600_000);
  return l.getUTCFullYear() * 12 + l.getUTCMonth();
};

/** Periodos seguidos con aportes. El periodo en curso aún no rompe la racha si falta aportar. */
function racha(aportes: Date[], hoy: Date, periodo: (f: Date) => number): Racha {
  const conAporte = new Set(aportes.map(periodo));
  const ahora = periodo(hoy);
  const actual = conAporte.has(ahora);
  let n = 0;
  for (let x = actual ? ahora : ahora - 1; conAporte.has(x); x--) n++;
  return { n, actual };
}

export const calcularConstancia = (aportes: Date[], hoy: Date): Constancia => ({
  dias: racha(aportes, hoy, diaLima),
  semanas: racha(aportes, hoy, semanaLima),
  meses: racha(aportes, hoy, mesLima),
  aportes: aportes.length,
});

export const cuentaDe = (c: Constancia, ritmo: Ritmo): number => (ritmo === "aportes" ? c.aportes : c[ritmo].n);

/** Aportes confirmados por semana para cumplirla (funcionalidad 4: racha semanal inteligente). */
export const APORTES_POR_SEMANA = 3;
/** Semanas cumplidas seguidas que ganan un escudo por constancia. */
export const SEMANAS_POR_ESCUDO = 4;
/** Escudos sin usar que se pueden guardar a la vez. */
export const MAX_ESCUDOS = 2;

export type EstadoRacha = {
  /** Semanas cumplidas o protegidas, seguidas hasta hoy. */
  racha: number;
  /** Número de semana (hora de Lima) en curso. */
  semanaActual: number;
  /** Aportes confirmados en la semana en curso. */
  aportesEstaSemana: number;
  /** La semana en curso ya llegó a los 3 aportes. */
  cumplidaEstaSemana: boolean;
  /** La semana inmediatamente anterior no llegó a 3 aportes y todavía no tiene escudo: se puede proteger. */
  anteriorProtegible: boolean;
};

/**
 * Racha semanal: cuenta semanas seguidas con 3+ aportes confirmados o con escudo, terminando hoy.
 * La semana en curso no rompe la racha mientras no termine (se evalúa aparte, no al hacer el conteo).
 */
export function calcularRachaSemanal(aportes: Date[], semanasProtegidas: number[], hoy: Date): EstadoRacha {
  const semanaActual = semanaLima(hoy);
  const protegidas = new Set(semanasProtegidas);
  const conteos = new Map<number, number>();
  for (const f of aportes) {
    const s = semanaLima(f);
    conteos.set(s, (conteos.get(s) ?? 0) + 1);
  }
  const cumple = (s: number) => (conteos.get(s) ?? 0) >= APORTES_POR_SEMANA;

  const aportesEstaSemana = conteos.get(semanaActual) ?? 0;
  const cumplidaEstaSemana = aportesEstaSemana >= APORTES_POR_SEMANA;

  let racha = 0;
  let s = semanaActual;
  if (cumplidaEstaSemana) racha++;
  s--;
  while (cumple(s) || protegidas.has(s)) {
    racha++;
    s--;
  }

  const anterior = semanaActual - 1;
  const anteriorProtegible = !cumple(anterior) && !protegidas.has(anterior);

  return { racha, semanaActual, aportesEstaSemana, cumplidaEstaSemana, anteriorProtegible };
}

const UNIDADES: Record<Ritmo, [string, string]> = {
  dias: ["día", "días"],
  semanas: ["semana", "semanas"],
  meses: ["mes", "meses"],
  aportes: ["aporte", "aportes"],
};
/** «1 día», «6 semanas», «10 aportes». */
export const textoCuenta = (n: number, ritmo: Ritmo) => `${n} ${UNIDADES[ritmo][n === 1 ? 0 : 1]}`;

/** Lo que la pantalla de ahorro necesita saber de la racha semanal para celebrarla. */
export type ResumenRacha = Pick<EstadoRacha, "racha" | "aportesEstaSemana" | "cumplidaEstaSemana"> & {
  escudosDisponibles: number;
};

/** Qué celebrar al comparar la racha antes y después de un aporte confirmado. */
export function celebracionesDeRacha(antes: ResumenRacha, despues: ResumenRacha): Celebracion[] {
  const lista: Celebracion[] = [];
  if (!antes.cumplidaEstaSemana && despues.cumplidaEstaSemana) {
    lista.push({ tipo: "semana", racha: despues.racha, aportes: despues.aportesEstaSemana });
  }
  if (despues.escudosDisponibles > antes.escudosDisponibles) {
    lista.push({ tipo: "escudo", escudos: despues.escudosDisponibles });
  }
  return lista;
}

export type Celebracion =
  | { tipo: "semana"; racha: number; aportes: number }
  | { tipo: "escudo"; escudos: number }
  | { tipo: "etapa"; etapa: number; traje: Traje }
  | { tipo: "constancia"; ritmo: Ritmo; n: number; cada: number; ahorrado: number };

/** Qué celebrar tras un aporte confirmado: cambio de etapa y la constancia propia del oficio. */
export function celebracionesDe(p: {
  trajes: Trajes;
  antes: number;
  despues: number;
  meta: number | null;
  /** La constancia ANTES de este aporte. */
  constancia: Constancia;
  regla: { ritmo: Ritmo; cada: number };
}): Celebracion[] {
  const lista: Celebracion[] = [];
  const previo = progresoMeta(p.antes, p.meta);
  const nuevo = progresoMeta(p.despues, p.meta);
  const traje = ultimoGanado(p.trajes, nuevo);
  if (traje && indiceEtapa(nuevo) > indiceEtapa(previo)) {
    lista.push({ tipo: "etapa", etapa: indiceEtapa(nuevo), traje });
  }
  const { ritmo, cada } = p.regla;
  const n = cuentaDe(p.constancia, ritmo) + 1;
  const yaContaba = ritmo !== "aportes" && p.constancia[ritmo].actual;
  if (!yaContaba && n % cada === 0) {
    lista.push({ tipo: "constancia", ritmo, n, cada, ahorrado: p.despues });
  }
  return lista;
}
