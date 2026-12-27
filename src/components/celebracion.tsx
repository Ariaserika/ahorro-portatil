"use client";

import { useEffect, useRef } from "react";
import { soles } from "@/lib/ahorro";
import { ETAPAS, atuendoInicial, textoCuenta, type Celebracion as Datos } from "@/lib/qoli";
import { trajesDe, type Oficio } from "@/lib/oficios";
import { Prenda } from "./prendas";
import { Qoli } from "./qoli";
import { Icono, boton } from "./ui";

const secundario =
  "inline-flex w-full cursor-pointer items-center justify-center rounded-full bg-pulso-surface-high px-6 py-3.5 font-label text-[15px] font-semibold text-pulso-on-surface hover:bg-pulso-surface";
const insignia =
  "inline-flex items-center gap-1.5 rounded-full bg-pulso-tertiary-container px-4 py-1.5 font-label text-[12px] font-semibold text-white";

/** Pantalla de logro tras un aporte confirmado: nueva etapa de Qoli o racha de meses. */
export function Celebracion(p: { oficio: Oficio; datos: Datos | null; alCerrar: () => void; alEquipar: (d: Extract<Datos, { tipo: "etapa" }>) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { datos, oficio } = p;
  const trajes = trajesDe(oficio);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (datos && !d.open) d.showModal();
    if (!datos && d.open) d.close();
  }, [datos]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="titulo-celebracion"
      onCancel={(e) => {
        e.preventDefault();
        p.alCerrar();
      }}
      className="m-auto max-h-[96dvh] w-[min(94vw,26rem)] overflow-y-auto rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-0 text-pulso-on-surface shadow-xl backdrop:bg-black/50"
    >
      {datos?.tipo === "semana" && (
        <div className="hero flex flex-col items-center gap-4 p-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary-container px-4 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            <Icono nombre="local_fire_department" className="[font-variation-settings:'FILL'_1] !text-[16px]" /> Racha semanal
          </span>
          <Qoli coleccion={oficio.coleccion} puestos={trajes.slice(0, 3).map((t) => t.id)} feliz className="h-44 w-56" />
          <h2 id="titulo-celebracion" className="font-headline text-[28px] leading-[34px] font-bold text-balance">
            ¡Cumpliste tu semana!
          </h2>
          <p className="text-[16px] opacity-90">
            Llevas {datos.aportes} aportes esta semana y {datos.racha} {datos.racha === 1 ? "semana seguida" : "semanas seguidas"}.
          </p>
          <button type="button" onClick={p.alCerrar} className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-label text-[16px] font-semibold text-[#2a14b4] shadow-lg hover:bg-[#f0f3ff]">
            Seguir <Icono nombre="arrow_forward" className="text-[22px]" />
          </button>
        </div>
      )}
      {datos?.tipo === "escudo" && (
        <div className="hero flex flex-col items-center gap-4 p-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary-container px-4 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            <Icono nombre="shield" className="[font-variation-settings:'FILL'_1] !text-[16px]" /> Escudo ganado
          </span>
          <h2 id="titulo-celebracion" className="font-headline text-[28px] leading-[34px] font-bold text-balance">
            ¡Ganaste un escudo!
          </h2>
          <p className="text-[16px] opacity-90">
            Te premiamos por tu constancia. Si una semana no llegas a 3 aportes, puedes usarlo para conservar tu racha. Tienes {datos.escudos}.
          </p>
          <button type="button" onClick={p.alCerrar} className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-label text-[16px] font-semibold text-[#2a14b4] shadow-lg hover:bg-[#f0f3ff]">
            Seguir <Icono nombre="arrow_forward" className="text-[22px]" />
          </button>
        </div>
      )}
      {datos?.tipo === "etapa" && (
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <span className={insignia}>
            <Icono nombre="auto_awesome" className="[font-variation-settings:'FILL'_1] !text-[16px]" /> Etapa {datos.etapa + 1}: {ETAPAS[datos.etapa].nombre}
          </span>
          <div className="hero flex aspect-square w-60 items-center justify-center rounded-full p-4 shadow-xl shadow-pulso-primary-container/25">
            <Qoli coleccion={oficio.coleccion} puestos={atuendoInicial(trajes, datos.traje.desde)} feliz className="h-44 w-52" />
          </div>
          <h2 id="titulo-celebracion" className="font-headline text-[32px] leading-tight font-bold">
            ¡Qoli llegó a {ETAPAS[datos.etapa].nombre}!
          </h2>
          <div className="flex w-full items-center gap-4 rounded-3xl border border-pulso-outline-variant bg-pulso-surface-low p-4 text-left">
            <Prenda coleccion={oficio.coleccion} id={datos.traje.id} className="h-14 w-14" />
            <span className="flex flex-col">
              <span className="font-headline text-[18px] font-bold">{datos.traje.nombre}</span>
              <span className="text-[14px] text-pulso-on-surface-variant">
                Colección {oficio.nombreColeccion} · {trajes.indexOf(datos.traje) + 1} de {trajes.length}
              </span>
            </span>
          </div>
          <div className="flex w-full flex-col gap-2.5">
            <button type="button" className={`${boton} w-full`} onClick={() => p.alEquipar(datos)}>
              <Icono nombre="checkroom" className="text-[22px]" /> ¡Equipar ahora!
            </button>
            <button type="button" className={secundario} onClick={p.alCerrar}>
              Seguir ahorrando
            </button>
          </div>
        </div>
      )}
      {datos?.tipo === "constancia" && (
        <div className="hero flex flex-col items-center gap-4 p-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary-container px-4 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            <Icono nombre={oficio.icono} className="[font-variation-settings:'FILL'_1] !text-[16px]" /> Constancia · {textoCuenta(datos.n, datos.ritmo)}
          </span>
          <Qoli coleccion={oficio.coleccion} puestos={trajes.slice(0, 3).map((t) => t.id)} feliz className="h-44 w-56" />
          <h2 id="titulo-celebracion" className="font-headline text-[28px] leading-[34px] font-bold text-balance">
            {datos.ritmo === "aportes" ? `Ya hiciste ${datos.n} aportes` : `Ahorraste ${textoCuenta(datos.n, datos.ritmo)} ${datos.ritmo === "semanas" ? "seguidas" : "seguidos"}`}
          </h2>
          <p className="text-[16px] opacity-90">
            {oficio.frase} Ya tienes <strong className="cifras">{soles(Math.round(datos.ahorrado))}</strong> en tu fondo personal.
          </p>
          <Hitos n={datos.n} cada={datos.cada} />
          <button type="button" onClick={p.alCerrar} className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-label text-[16px] font-semibold text-[#2a14b4] shadow-lg hover:bg-[#f0f3ff]">
            ¡Seguir {oficio.accion} y ahorrando! <Icono nombre="arrow_forward" className="text-[22px]" />
          </button>
        </div>
      )}
    </dialog>
  );
}

/** Los últimos `cada` pasos de la constancia, con el recién logrado resaltado. */
function Hitos({ n, cada }: { n: number; cada: number }) {
  const columnas = cada % 7 === 0 ? 7 : cada % 5 === 0 ? 5 : cada;
  return (
    <div className="grid w-full gap-1.5 rounded-2xl bg-pulso-tarjeta p-2.5" style={{ gridTemplateColumns: `repeat(${columnas}, 1fr)` }} aria-hidden="true">
      {Array.from({ length: cada }, (_, i) => n - cada + 1 + i).map((x) => (
        <span
          key={x}
          className={`inline-flex h-8 items-center justify-center rounded-full cifras text-[12px] font-semibold ${
            x === n ? "bg-pulso-tertiary-container text-white" : "bg-pulso-primary text-pulso-on-primary"
          }`}
        >
          {x}
        </span>
      ))}
    </div>
  );
}
