import "server-only";
import type { Transaction, TxStatus } from "@/generated/prisma/client";
import { STELLAR } from "../stellar";

export const TAMANO_PAGINA = 10;

export type Mov = {
  id: string;
  tipo: "aporte" | "retiro";
  monto: number; // céntimos
  cobro?: number; // céntimos
  hash: string | null;
  estado: TxStatus;
  red: string;
  cuenta: string | null;
  ledger: number | null;
  verificadoEn: string | null;
  fecha: string; // ISO 8601
  /** Origen y destino del dinero en el contrato de ahorro. */
  origen: string | null;
  destino: string | null;
};

export function aMov(t: Transaction): Mov {
  const aporte = t.type === "aporte";
  return {
    id: t.id,
    tipo: aporte ? "aporte" : "retiro",
    monto: Number(t.amount),
    cobro: t.income === null ? undefined : Number(t.income),
    hash: t.stellarTxHash,
    estado: t.status,
    red: t.network,
    cuenta: t.stellarAddress,
    ledger: t.ledger,
    verificadoEn: t.verifiedAt?.toISOString() ?? null,
    fecha: t.createdAt.toISOString(),
    origen: aporte ? t.stellarAddress : STELLAR.contratoAhorro,
    destino: aporte ? STELLAR.contratoAhorro : t.stellarAddress,
  };
}

/** Las fechas de los filtros son días de Lima (UTC-5, sin horario de verano). */
export function rangoFechas(desde?: string, hasta?: string) {
  const r: { gte?: Date; lte?: Date } = {};
  if (desde) r.gte = new Date(`${desde}T00:00:00-05:00`);
  if (hasta) r.lte = new Date(`${hasta}T23:59:59.999-05:00`);
  return r.gte || r.lte ? r : undefined;
}

export const paginar = (pagina: number) => ({
  skip: (pagina - 1) * TAMANO_PAGINA,
  take: TAMANO_PAGINA,
});

export type Pagina<T> = {
  filas: T[];
  total: number;
  pagina: number;
  paginas: number;
};

export const armarPagina = <T>(filas: T[], total: number, pagina: number): Pagina<T> => ({
  filas,
  total,
  pagina,
  paginas: Math.max(1, Math.ceil(total / TAMANO_PAGINA)),
});

/** Escapa % y _ para usar un texto del usuario dentro de un ILIKE. */
export const comoLike = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Últimos `n` meses (YYYY-MM, hora de Lima), el más antiguo primero. */
export function ultimosMeses(n: number) {
  const ahora = new Date(Date.now() - 5 * 3600_000);
  let a = ahora.getUTCFullYear();
  let m = ahora.getUTCMonth();
  const lista: { clave: string; etiqueta: string }[] = [];
  for (let i = 0; i < n; i++) {
    lista.unshift({
      clave: `${a}-${String(m + 1).padStart(2, "0")}`,
      etiqueta: `${MESES[m]} ${String(a).slice(2)}`,
    });
    m -= 1;
    if (m < 0) {
      m = 11;
      a -= 1;
    }
  }
  return lista;
}
