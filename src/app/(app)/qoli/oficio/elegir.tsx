"use client";

import Link from "next/link";
import { useState } from "react";
import { Prenda } from "@/components/prendas";
import { Qoli } from "@/components/qoli";
import { Icono, boton, botonSec, tarjeta } from "@/components/ui";
import { OFICIOS, buscarOficio, trajesDe, type IdOficio } from "@/lib/oficios";
import { ETAPAS } from "@/lib/qoli";
import { useOficio } from "@/lib/use-qoli";

const paso = "shrink-0 rounded-full border border-pulso-outline-variant bg-pulso-surface-low px-3 py-1 font-label text-[12px] font-semibold text-pulso-on-surface-variant";

export function ElegirOficio({ cuenta }: { cuenta: string }) {
  const { oficio, cargado, elegido, elegir } = useOficio(cuenta);
  const [marcado, setMarcado] = useState<IdOficio | null>(null);
  const [listo, setListo] = useState(false);
  const actual = marcado ?? (cargado && elegido ? oficio.id : null);

  if (listo && actual) return <Presentacion id={actual} alCambiar={() => setListo(false)} />;

  return (
    <form
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!actual) return;
        elegir(actual);
        setListo(true);
        window.scrollTo(0, 0);
      }}
    >
      <section className="hero flex items-center gap-3 rounded-3xl p-4 shadow-lg shadow-pulso-primary-container/20 sm:gap-6 sm:p-6">
        <Qoli className="h-28 w-32 shrink-0 sm:h-36 sm:w-44" />
        <div className="flex flex-col items-start gap-1">
          <span className="rounded-full bg-pulso-secondary-container px-2.5 py-0.5 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            ¡Hola! Soy Qoli
          </span>
          <h1 className="font-headline text-[28px] leading-[32px] font-bold">¿A qué te dedicas?</h1>
          <p className="text-[14px] opacity-90">Elige tu oficio para crear los 20 trajes de tu chanchito.</p>
        </div>
      </section>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="sr-only">Tu oficio</legend>
        <div className="flex items-center justify-between gap-2">
          <span className="font-headline text-[18px] font-bold text-pulso-on-surface">Tu oficio</span>
          <span className={paso}>Paso 1 de 2</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {OFICIOS.map((o) => {
            const activo = o.id === actual;
            const ancho = o.id === "otro";
            return (
              <label
                key={o.id}
                className={`flex cursor-pointer items-center justify-center gap-2.5 rounded-2xl p-4 text-center ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pulso-primary ${
                  ancho ? "col-span-2" : "flex-col"
                } ${activo ? "bg-pulso-surface-low ring-2 ring-pulso-primary" : "bg-pulso-tarjeta shadow-sm ring-1 ring-pulso-outline-variant hover:ring-pulso-primary/50"}`}
              >
                <input type="radio" name="oficio" value={o.id} checked={activo} onChange={() => setMarcado(o.id)} className="sr-only" />
                <span className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${activo ? "bg-pulso-primary text-pulso-on-primary" : "bg-pulso-surface-high text-pulso-primary"}`}>
                  <Icono nombre={o.icono} className="text-[30px]" />
                </span>
                <span className="font-headline text-[17px] leading-5 font-semibold text-pulso-on-surface">{o.nombre}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="sticky bottom-24 z-10 lg:bottom-4">
        <button className={`${boton} w-full disabled:!bg-pulso-surface-highest disabled:text-pulso-on-surface-variant disabled:!opacity-100 disabled:shadow-none`} disabled={!actual}>
          {actual ? "Continuar" : "Elige tu oficio para continuar"}
          {actual && <Icono nombre="arrow_forward" className="text-[24px]" />}
        </button>
      </div>
    </form>
  );
}

function Presentacion({ id, alCambiar }: { id: IdOficio; alCambiar: () => void }) {
  const oficio = buscarOficio(id);
  const primero = trajesDe(oficio)[0];
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-headline text-[20px] font-bold text-pulso-on-surface">Tu compañero</span>
        <span className={paso}>Paso 2 de 2</span>
      </div>
      <section className="hero flex flex-col items-center gap-3 rounded-3xl p-5 text-center shadow-lg shadow-pulso-primary-container/20">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-tertiary-container px-3.5 py-1 font-label text-[12px] font-semibold text-white">
          <Icono nombre={oficio.icono} className="!text-[16px]" /> {oficio.nombre}
        </span>
        <Qoli coleccion={oficio.coleccion} puestos={[primero.id]} />
        <h1 className="font-headline text-[32px] leading-[38px] font-bold">¡Este es tu Qoli!</h1>
        <p className="text-[16px] opacity-90">
          Cuando avanzas hacia tu meta, Qoli desbloquea trajes nuevos hasta llegar a <strong className="text-[#86f2e4]">Qoyllur</strong>.
        </p>
        <div className="flex w-full items-center gap-3 rounded-2xl border border-white/25 bg-white/15 p-2.5 text-left">
          <Prenda coleccion={oficio.coleccion} id={primero.id} className="h-12 w-12" />
          <span className="flex flex-col">
            <span className="font-headline text-[17px] font-bold">1/20 · {primero.nombre}</span>
            <span className="text-[14px] opacity-90">Etapa 1: Terrícola (0–25%)</span>
          </span>
        </div>
      </section>
      <section className={tarjeta}>
        <h2 className="font-headline text-[18px] font-bold text-pulso-on-surface">Las 5 etapas de tu ahorro</h2>
        <ol className="grid grid-cols-5 gap-1.5 text-center">
          {ETAPAS.map((e, i) => (
            <li key={e.nombre} className={`rounded-lg px-0.5 py-2 ${i === 0 ? "bg-pulso-primary text-pulso-on-primary" : "bg-pulso-surface-high text-pulso-on-surface-variant"}`}>
              <span className="block font-label text-[11px] font-semibold sm:text-[12px]">{e.nombre}</span>
              <span className="block cifras text-[10px] sm:text-[11px]">{ETAPAS[i + 1] ? `${e.desde}–${ETAPAS[i + 1].desde}%` : "100%"}</span>
            </li>
          ))}
        </ol>
      </section>
      <Link href="/dashboard" className={`${boton} w-full`}>
        <Icono nombre="savings" className="text-[24px]" /> ¡Empezar a ahorrar!
      </Link>
      <button type="button" className={`${botonSec} w-full !py-3`} onClick={alCambiar}>
        Cambiar mi oficio
      </button>
    </div>
  );
}
