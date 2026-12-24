"use client";

import { useState } from "react";
import Link from "next/link";
import { aCentimos, calcularAporte, proyectar, soles } from "@/lib/ahorro";
import { boton, chip } from "@/components/ui";

const TASA_ESTIMADA = 0.04; // mismo escenario "Estimado" que la proyección interna

const COBROS = [20, 30, 50, 80];
const PORCENTAJES = [5, 10, 15, 20];

export function CalculadoraLanding() {
  const [cobroTexto, setCobroTexto] = useState("30");
  const [porcentaje, setPorcentaje] = useState(10);

  const cobro = aCentimos(cobroTexto) ?? 0;
  const aporteDiario = calcularAporte(cobro, porcentaje);
  const aporteMensual = Math.round(aporteDiario * (365 / 12));
  const enUnAnio = proyectar(0, aporteMensual, TASA_ESTIMADA, 1);
  const hayDatos = aporteDiario > 0;

  return (
    <section className="rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-6 sm:p-8 flex flex-col gap-6 shadow-sm">
      <div>
        <h2 className="font-headline text-[24px] leading-7 font-semibold text-pulso-on-surface">
          Calcula cuánto podrías ahorrar
        </h2>
        <p className="mt-1 text-[14px] text-pulso-on-surface-variant">
          Mueve el control y elige tu porcentaje.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="cobro-diario" className="font-label text-[12px] font-semibold text-pulso-on-surface-variant">
            ¿Cuánto cobras en un día bueno?
          </label>
          <div className="flex items-center gap-2">
            <span className="cifras text-[15px] text-pulso-on-surface-variant">S/</span>
            <input
              id="cobro-diario"
              inputMode="decimal"
              value={cobroTexto}
              onChange={(e) => setCobroTexto(e.target.value)}
              className="cifras w-24 rounded-lg border border-pulso-outline-variant bg-pulso-surface-lowest px-3 py-2 text-[18px] font-semibold text-pulso-on-surface"
            />
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Montos sugeridos">
            {COBROS.map((m) => (
              <button key={m} type="button" className={chip(cobroTexto === String(m))} onClick={() => setCobroTexto(String(m))}>
                S/ {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="porcentaje" className="font-label text-[12px] font-semibold text-pulso-on-surface-variant">
            ¿Qué porcentaje quieres ahorrar?
          </label>
          <div className="flex items-center gap-3">
            <input
              id="porcentaje"
              type="range"
              min={1}
              max={30}
              value={porcentaje}
              onChange={(e) => setPorcentaje(Number(e.target.value))}
              className="w-full accent-pulso-primary"
              aria-valuetext={`${porcentaje} por ciento`}
            />
            <span className="cifras w-12 shrink-0 text-right text-[18px] font-semibold text-pulso-on-surface">
              {porcentaje}%
            </span>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Porcentajes sugeridos">
            {PORCENTAJES.map((p) => (
              <button key={p} type="button" className={chip(porcentaje === p)} onClick={() => setPorcentaje(p)}>
                {p}%
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1 rounded-2xl bg-pulso-surface-high p-4">
        <p className="text-[14px] text-pulso-on-surface-variant">
          Ahorrando <span className="cifras font-semibold text-pulso-on-surface">{soles(aporteDiario)}</span> al día, serían{" "}
          <span className="cifras font-semibold text-pulso-on-surface">{soles(aporteMensual)}</span> al mes.
        </p>
        <p className="text-[14px] text-pulso-on-surface-variant">
          Con el rendimiento estimado de tu Bóveda, en un año serían aproximadamente{" "}
          <span className="cifras text-[18px] font-semibold text-pulso-secondary">
            {hayDatos ? soles(enUnAnio) : soles(0)}
          </span>
          .
        </p>
        <p className="text-[12px] text-pulso-on-surface-variant/80">
          Estimación con un escenario de {Math.round(TASA_ESTIMADA * 100)}% anual, no garantizada.
        </p>
      </div>

      <Link href="/register" className={`${boton} w-full sm:w-auto`}>
        Quiero empezar a ahorrar así
      </Link>
    </section>
  );
}
