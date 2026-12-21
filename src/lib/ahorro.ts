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

const formato = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
});

export const soles = (centimos: number) => formato.format(centimos / 100);

/** Muestra céntimos con más decimales, para ver crecer el rendimiento. */
export const solesFino = (centimos: number, decimales = 4) =>
  `S/ ${(centimos / 100).toFixed(decimales)}`;
