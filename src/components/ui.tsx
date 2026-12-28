import type { ReactNode } from "react";

// Piezas visuales compartidas (sistema Índigo Pulso). Sin estado: sirven en servidor y cliente.
export const tarjeta =
  "rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-4 flex flex-col gap-3 shadow-sm";
export const titulo = "font-headline text-[22px] leading-7 font-semibold text-pulso-on-surface";
export const etiqueta = "font-label text-[12px] font-semibold text-pulso-on-surface-variant";
export const campo =
  "w-full rounded-lg border border-pulso-outline-variant bg-pulso-surface-lowest px-3 py-2.5 text-[15px] text-pulso-on-surface placeholder:text-pulso-outline";
export const boton =
  "inline-flex items-center justify-center gap-2 rounded-full bg-pulso-primary px-6 py-3.5 font-label text-[16px] font-semibold text-pulso-on-primary shadow-lg shadow-pulso-primary/25 cursor-pointer transition-opacity hover:opacity-90 disabled:!bg-pulso-surface-highest disabled:text-pulso-on-surface disabled:border disabled:border-pulso-outline disabled:opacity-100 disabled:shadow-none disabled:cursor-not-allowed";
export const botonSec =
  "inline-flex items-center justify-center gap-2 rounded-full border border-pulso-outline-variant bg-pulso-surface-lowest px-4 py-2 font-label text-[14px] font-semibold text-pulso-on-surface cursor-pointer hover:bg-pulso-surface-high disabled:!bg-pulso-surface-high disabled:text-pulso-on-surface disabled:opacity-100 disabled:cursor-not-allowed";
export const botonPeligro =
  "inline-flex items-center justify-center gap-2 rounded-full bg-pulso-error px-4 py-2 font-label text-[14px] font-semibold text-pulso-on-error cursor-pointer disabled:!bg-pulso-surface-highest disabled:text-pulso-on-surface disabled:border disabled:border-pulso-outline disabled:opacity-100 disabled:cursor-not-allowed";

/** Recuadro de ícono con el índigo de la marca. */
export const iconoMarca =
  "inline-flex shrink-0 items-center justify-center rounded-md bg-pulso-primary text-pulso-on-primary shadow-sm shadow-pulso-primary/25";
/** Chip de selección rápida (montos y porcentajes). */
export const chip = (activo: boolean) =>
  `rounded-full border py-2 cifras text-[13px] font-semibold cursor-pointer transition-colors ${
    activo
      ? "border-pulso-primary/40 bg-pulso-surface text-pulso-primary"
      : "border-transparent bg-pulso-surface-high text-pulso-on-surface hover:bg-pulso-surface"
  }`;

export const urlTx = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const urlCuenta = (a: string) => `https://stellar.expert/explorer/testnet/contract/${a}`;
export const corta = (t: string, n = 6) => `${t.slice(0, n)}…${t.slice(-4)}`;
export const fechaLima = (iso: string, conHora = true) =>
  new Date(iso).toLocaleString("es-PE", {
    timeZone: "America/Lima",
    dateStyle: "medium",
    ...(conHora && { timeStyle: "short" }),
  });

export function Icono({ nombre, className = "" }: { nombre: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {nombre}
    </span>
  );
}

type Tono = "neutro" | "ok" | "aviso" | "error" | "info";
const TONOS: Record<Tono, string> = {
  neutro: "bg-pulso-surface-high text-pulso-on-surface-variant",
  ok: "bg-pulso-secondary-container text-pulso-on-secondary-container",
  aviso: "bg-pulso-tertiary-container text-white",
  error: "bg-pulso-error-container text-pulso-on-error-container",
  info: "bg-pulso-primary-container text-pulso-on-primary-container",
};

export function Badge({ tono = "neutro", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 font-label text-[12px] font-semibold ${TONOS[tono]}`}
    >
      {children}
    </span>
  );
}

export const estadoTx = (e: "PENDING" | "CONFIRMED" | "FAILED") =>
  e === "CONFIRMED" ? (
    <Badge tono="ok">Confirmada</Badge>
  ) : e === "PENDING" ? (
    <Badge tono="aviso">Pendiente</Badge>
  ) : (
    <Badge tono="error">Fallida</Badge>
  );

export function Kpi(p: {
  etiqueta: string;
  valor: ReactNode;
  nota?: ReactNode;
  icono?: string;
}) {
  return (
    <div className="rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-4 flex flex-col gap-1 shadow-sm">
      <span className="flex items-center gap-2.5">
        {p.icono && (
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-pulso-surface-high text-pulso-primary">
            <Icono nombre={p.icono} className="text-[20px]" />
          </span>
        )}
        <span className={etiqueta}>{p.etiqueta}</span>
      </span>
      <span className="cifras mt-1 text-[24px] leading-[32px] font-semibold text-pulso-on-surface">
        {p.valor}
      </span>
      {p.nota && <span className="text-[12px] text-pulso-on-surface-variant">{p.nota}</span>}
    </div>
  );
}

export function CabeceraPagina(p: { titulo: string; descripcion?: string; acciones?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-headline text-[28px] leading-[34px] font-bold text-pulso-on-surface">
          {p.titulo}
        </h1>
        {p.descripcion && (
          <p className="mt-1 text-[14px] text-pulso-on-surface-variant">{p.descripcion}</p>
        )}
      </div>
      {p.acciones}
    </div>
  );
}

/** Barra de avance (0 a 100). */
export function Barra({ valor, etiqueta: texto }: { valor: number; etiqueta: string }) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.floor(valor)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={texto}
      className="h-3.5 w-full overflow-hidden rounded-full border border-pulso-outline-variant bg-pulso-surface-low"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-pulso-primary to-pulso-secondary transition-[width]"
        style={{ width: `${valor}%` }}
      />
    </div>
  );
}

export function EstadoVacio(p: { icono: string; titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pulso-surface-high text-pulso-on-surface-variant">
        <Icono nombre={p.icono} className="text-[26px]" />
      </span>
      <p className="font-headline text-[20px] font-semibold text-pulso-on-surface">{p.titulo}</p>
      {p.texto && <p className="max-w-sm text-[14px] text-pulso-on-surface-variant">{p.texto}</p>}
      {p.accion}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-pulso-surface-high ${className}`}
    />
  );
}

export function EsqueletoPagina({ tarjetas = 4 }: { tarjetas?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="flex flex-col gap-4">
      <Skeleton className="h-9 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: tarjetas }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-3xl" />
    </div>
  );
}

export function Aviso({ tono = "info", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-pulso-surface-high px-4 py-2.5 text-[14px] text-pulso-on-surface-variant">
      <span className="shrink-0">
        <Badge tono={tono}>
          {tono === "aviso" ? "Importante" : tono === "error" ? "Error" : "Nota"}
        </Badge>
      </span>
      <span>{children}</span>
    </p>
  );
}
