// Reglas de ahorro. Los montos son enteros en céntimos para evitar errores de redondeo.
// El saldo se calcula a partir de los movimientos, igual que se reconstruirá
// desde los eventos del contrato Soroban.

export type Movimiento = {
  id: string;
  tipo: "aporte" | "retiro";
  monto: number; // céntimos
  fecha: string; // ISO 8601
  cobro?: number; // céntimos del cobro que originó el aporte
  hash?: string; // transacción en Stellar
};

export function aCentimos(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const centimos = Math.round(Number(limpio) * 100);
  return centimos > 0 && Number.isSafeInteger(centimos) ? centimos : null;
}

export function calcularAporte(cobro: number, porcentaje: number): number {
  if (!(porcentaje > 0 && porcentaje <= 100)) return 0;
  return Math.round((cobro * porcentaje) / 100);
}

export const MULTIPLO_REDONDEO = 1000; // S/ 10, en céntimos
export const MINIMO_MONTO_FIJO = 100; // S/ 1, en céntimos

/** Lo que falta para el siguiente múltiplo de S/ 10 (0 si ya es múltiplo). */
export function calcularRedondeo(cobro: number): number {
  if (!(cobro > 0)) return 0;
  return (MULTIPLO_REDONDEO - (cobro % MULTIPLO_REDONDEO)) % MULTIPLO_REDONDEO;
}

export type OpcionesCobro = { porcentaje: number; redondeo: boolean; diaBueno: boolean };

/**
 * Parámetros de `deposit_split` para un cobro. "Día bueno" duplica el porcentaje;
 * el redondeo se suma aparte. `total` es lo que depositará el contrato, con la
 * misma fórmula: cobro * porcentaje / 100 + extra.
 */
export function calcularCobro(cobro: number, o: OpcionesCobro) {
  const porcentaje = o.diaBueno ? o.porcentaje * 2 : o.porcentaje;
  const valido = cobro > 0 && porcentaje >= 1 && porcentaje <= 100;
  const extra = valido && o.redondeo ? calcularRedondeo(cobro) : 0;
  const base = valido ? calcularAporte(cobro, porcentaje) : 0;
  return { porcentaje, base, extra, total: base + extra };
}

/** Aportes menos retiros: lo que el trabajador puso, sin rendimiento. */
export function netoAportado(movimientos: Movimiento[]): number {
  return movimientos.reduce(
    (total, m) => total + (m.tipo === "aporte" ? m.monto : -m.monto),
    0,
  );
}

/** Valor futuro con aportes al final de cada mes y una tasa efectiva anual. */
export function proyectar(
  saldoActual: number,
  aporteMensual: number,
  tasaAnual: number,
  anios: number,
): number {
  const meses = Math.round(anios * 12);
  const tasaMensual = Math.pow(1 + tasaAnual, 1 / 12) - 1;
  if (tasaMensual === 0) return saldoActual + aporteMensual * meses;
  const factor = Math.pow(1 + tasaMensual, meses);
  return Math.round(
    saldoActual * factor + (aporteMensual * (factor - 1)) / tasaMensual,
  );
}

/**
 * Semanas para alcanzar un objetivo al ritmo actual (funcionalidad 5).
 * `null` cuando el ahorro neto semanal no alcanza (cero o negativo): no se inventa una fecha.
 */
export function semanasFaltantes(faltante: number, promedioSemanal: number): number | null {
  if (faltante <= 0) return 0;
  if (promedioSemanal <= 0) return null;
  return Math.ceil(faltante / promedioSemanal);
}

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** «marzo de 2027», la cantidad de semanas después de `desde`. */
export function fechaEstimada(desde: Date, semanas: number): string {
  const fecha = new Date(desde.getTime() + semanas * 7 * 86_400_000);
  return `${MESES[fecha.getUTCMonth()]} de ${fecha.getUTCFullYear()}`;
}

const formato = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

export const soles = (centimos: number) => formato.format(centimos / 100);

/** Muestra céntimos con más decimales, para ver crecer el rendimiento. */
export const solesFino = (centimos: number, decimales = 4) =>
  `S/ ${(centimos / 100).toFixed(decimales)}`;
