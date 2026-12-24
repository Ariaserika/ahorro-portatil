"use client";

import Link from "next/link";
import { Prenda } from "@/components/prendas";
import { Qoli } from "@/components/qoli";
import { Icono } from "@/components/ui";
import { ETAPAS, desbloqueados, indiceEtapa, progresoMeta, trajesDeEtapa, type Traje } from "@/lib/qoli";
import type { Coleccion } from "@/lib/trajes";
import { STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useQoli } from "@/lib/use-qoli";
import { useSaldo } from "@/lib/use-saldo";

export function Armario({ cuenta, meta }: { cuenta: string; meta: number | null }) {
  const { saldos, fallo } = useSaldo(cuenta);
  const saldo = saldos ? Number(saldos.ahorrado) / Number(STROOPS_POR_CENTIMO) : null;
  // Sin meta el avance es 0 y no hace falta esperar a la red.
  const listo = !meta || saldo !== null;
  const progreso = progresoMeta(saldo ?? 0, meta);
  const { oficio, trajes: coleccion, elegido, puestos, alternar } = useQoli(cuenta, progreso);
  const libres = desbloqueados(coleccion, progreso).length;

  const ayuda = !meta
    ? "Define tu meta de ahorro para que Qoli gane trajes mientras avanzas."
    : listo
      ? "Toca una prenda para ponérsela o quitársela a Qoli."
      : fallo
        ? "No pudimos leer tu saldo en la red; reintentamos solos."
        : "Leyendo tu saldo para abrir el armario…";

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-headline text-[28px] leading-[34px] font-bold text-pulso-on-surface">Armario de Qoli</h1>
        <span className="shrink-0 rounded-full bg-pulso-secondary-container px-3 py-1 cifras text-[12px] font-semibold text-pulso-on-secondary-container">
          {listo ? libres : "…"} / {coleccion.length} trajes
        </span>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[22rem_1fr]">
        <section aria-label="Vista previa de Qoli" className="hero flex flex-col items-center gap-2 rounded-3xl p-4 text-center shadow-lg shadow-pulso-primary-container/20 lg:sticky lg:top-6">
          <Link href="/qoli/oficio" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-label text-[12px] font-semibold text-white hover:bg-white/25">
            <Icono nombre={oficio.icono} className="!text-[16px]" />
            {elegido ? oficio.nombre : "Elige tu oficio"}
            <Icono nombre={elegido ? "edit" : "arrow_forward"} className="!text-[14px]" />
            {elegido && <span className="sr-only">(cambiar oficio)</span>}
          </Link>
          <span className="rounded-full bg-pulso-secondary-container px-3.5 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            {listo ? `Etapa ${ETAPAS[indiceEtapa(progreso)].nombre} · ${Math.floor(progreso)}%` : "Cargando…"}
          </span>
          <Qoli coleccion={oficio.coleccion} puestos={listo ? puestos : []} />
          <p className="text-[14px] opacity-90">{ayuda}</p>
          {!meta && (
            <Link href="/dashboard" className="mt-1 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-label text-[14px] font-semibold text-[#2a14b4]">
              Definir mi meta
            </Link>
          )}
        </section>

        <div className="flex flex-col gap-6">
          {ETAPAS.map((etapa, i) => {
            const trajes = trajesDeEtapa(coleccion, i);
            const abiertos = listo ? trajes.filter((t) => progreso >= t.desde).length : 0;
            const hasta = ETAPAS[i + 1]?.desde;
            return (
              <section key={etapa.nombre} className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline text-[18px] font-bold text-pulso-on-surface">
                    {i + 1}. {etapa.nombre}{" "}
                    <span className="font-semibold text-pulso-on-surface-variant">
                      ({hasta ? `${etapa.desde}–${hasta}%` : "100%"} · {oficio.lemas[i]})
                    </span>
                  </h2>
                  <span className="shrink-0 rounded-full bg-pulso-surface px-2.5 py-0.5 cifras text-[12px] font-semibold text-pulso-primary">
                    {abiertos}/{trajes.length}
                  </span>
                </div>
                <div className={`grid gap-2.5 ${trajes.length === 1 ? "" : "grid-cols-2 sm:grid-cols-3"}`}>
                  {trajes.map((t) => (
                    <TarjetaTraje
                      key={t.id}
                      coleccion={oficio.coleccion}
                      traje={t}
                      libre={listo && progreso >= t.desde}
                      puesto={puestos.includes(t.id)}
                      alTocar={() => alternar(t.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

function TarjetaTraje(p: { coleccion: Coleccion; traje: Traje; libre: boolean; puesto: boolean; alTocar: () => void }) {
  const base = "flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center";
  const nombre = "font-headline text-[16px] leading-5 font-semibold";

  if (!p.libre) {
    const legendario = p.traje.desde === 100;
    return (
      <div className={`${base} border bg-pulso-surface-low ${legendario ? "border-pulso-tertiary-container/40" : "border-pulso-outline-variant"}`}>
        <span className="relative">
          <Prenda coleccion={p.coleccion} id={p.traje.id} bloqueada />
          <span className="absolute -right-1 -bottom-1 inline-flex h-5 w-5 items-center justify-center rounded-full border border-pulso-outline-variant bg-pulso-surface-high text-pulso-on-surface-variant">
            <Icono nombre="lock" className="!text-[12px]" />
          </span>
        </span>
        <span className={`${nombre} text-pulso-on-surface-variant`}>{p.traje.nombre}</span>
        <span className={`mt-auto rounded-full px-2.5 py-0.5 cifras text-[12px] font-semibold ${legendario ? "bg-pulso-tertiary-container text-white" : "bg-pulso-surface-high text-pulso-on-surface-variant"}`}>
          Meta {p.traje.desde}%
        </span>
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={p.puesto}
      onClick={p.alTocar}
      className={`${base} cursor-pointer bg-pulso-tarjeta ring-inset transition-shadow ${
        p.puesto ? "shadow-sm ring-2 shadow-pulso-primary/15 ring-pulso-primary" : "ring-1 ring-pulso-outline-variant hover:ring-pulso-primary/50"
      }`}
    >
      <Prenda coleccion={p.coleccion} id={p.traje.id} />
      <span className={`${nombre} text-pulso-on-surface`}>{p.traje.nombre}</span>
      <span className={`mt-auto rounded-full px-3 py-0.5 font-label text-[12px] font-semibold ${p.puesto ? "bg-pulso-primary text-pulso-on-primary" : "bg-pulso-surface-high text-pulso-on-surface-variant"}`}>
        {p.puesto ? "Equipado" : "Equipar"}
      </span>
    </button>
  );
}
