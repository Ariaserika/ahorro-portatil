import Link from "next/link";
import type { ReactNode } from "react";
import { Icono } from "./ui";

type Params = Record<string, string | undefined>;

/** Arma una URL conservando los filtros y cambiando solo lo indicado. */
export function enlace(ruta: string, params: Params, cambios: Params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...cambios })) {
    if (v !== undefined && v !== "") q.set(k, v);
  }
  const s = q.toString();
  return s ? `${ruta}?${s}` : ruta;
}

/** Encabezado de columna que ordena al hacer clic (alterna asc/desc). */
export function Ordenable(p: {
  ruta: string;
  params: Params;
  columna: string;
  actual: string;
  dir: string;
  children: ReactNode;
  alineado?: "right";
}) {
  const activa = p.actual === p.columna;
  const siguiente = activa && p.dir === "asc" ? "desc" : "asc";
  return (
    <th
      scope="col"
      aria-sort={activa ? (p.dir === "asc" ? "ascending" : "descending") : "none"}
      className={`py-2 pr-4 font-semibold ${p.alineado === "right" ? "text-right" : ""}`}
    >
      <Link
        href={enlace(p.ruta, p.params, { orden: p.columna, dir: siguiente, pagina: undefined })}
        className="inline-flex items-center gap-1 hover:text-pulso-on-surface"
      >
        {p.children}
        <Icono nombre={activa ? (p.dir === "asc" ? "arrow_upward" : "arrow_downward") : "unfold_more"} className="text-[14px]" />
      </Link>
    </th>
  );
}

export function Paginacion(p: { ruta: string; params: Params; pagina: number; paginas: number; total: number }) {
  const ir = (n: number) => enlace(p.ruta, p.params, { pagina: n === 1 ? undefined : String(n) });
  const base =
    "inline-flex items-center gap-1 rounded-full border border-pulso-outline-variant px-3 py-1.5 font-label text-[13px] font-semibold";
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[13px] text-pulso-on-surface-variant">
      <span>
        {p.total} {p.total === 1 ? "resultado" : "resultados"} · página {p.pagina} de {p.paginas}
      </span>
      <span className="flex gap-2">
        {p.pagina > 1 ? (
          <Link href={ir(p.pagina - 1)} className={`${base} text-pulso-on-surface hover:bg-pulso-surface-high`}>
            <Icono nombre="chevron_left" className="text-[18px]" /> Anterior
          </Link>
        ) : (
          <span className={`${base} opacity-40`}>Anterior</span>
        )}
        {p.pagina < p.paginas ? (
          <Link href={ir(p.pagina + 1)} className={`${base} text-pulso-on-surface hover:bg-pulso-surface-high`}>
            Siguiente <Icono nombre="chevron_right" className="text-[18px]" />
          </Link>
        ) : (
          <span className={`${base} opacity-40`}>Siguiente</span>
        )}
      </span>
    </nav>
  );
}

export const entrada =
  "rounded-lg border border-pulso-outline-variant bg-pulso-surface-lowest px-3 py-2 text-[14px] text-pulso-on-surface placeholder:text-pulso-outline";

/** Filtros como formulario GET: funcionan sin JavaScript y quedan en la URL. */
export function FormularioFiltros(p: {
  ruta: string;
  limpiar?: boolean;
  children: ReactNode;
}) {
  return (
    <form action={p.ruta} method="get" className="flex flex-wrap items-end gap-3">
      {p.children}
      <button className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-pulso-primary px-4 py-2 font-label text-[14px] font-semibold text-pulso-on-primary">
        <Icono nombre="search" className="text-[18px]" /> Filtrar
      </button>
      {p.limpiar && (
        <Link href={p.ruta} className="font-label text-[14px] font-semibold text-pulso-primary underline">
          Limpiar
        </Link>
      )}
    </form>
  );
}

export function CampoFiltro(p: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 font-label text-[12px] font-semibold text-pulso-on-surface-variant">
      {p.etiqueta}
      {p.children}
    </label>
  );
}
