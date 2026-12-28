"use client";

import { useState } from "react";
import Link from "next/link";
import { aCentimos, calcularAporte, proyectar, soles } from "@/lib/ahorro";
import { Icono } from "@/components/ui";

const TASA_ESTIMADA = 0.04; // mismo escenario "Estimado" que la proyección interna

const COBROS = [20, 30, 50, 80];
const PORCENTAJES = [5, 10, 15, 20];

const chipCalc = (activo: boolean) =>
  `cifras cursor-pointer rounded-full border px-5 py-2.5 text-[15px] font-semibold transition-colors ${
    activo
      ? "border-pulso-primary bg-pulso-primary text-pulso-on-primary shadow-sm"
      : "border-pulso-outline-variant bg-pulso-surface-lowest text-pulso-on-surface hover:border-pulso-primary hover:text-pulso-primary"
  }`;

export function CalculadoraLanding() {
  const [cobroTexto, setCobroTexto] = useState("30");
  const [porcentaje, setPorcentaje] = useState(10);

  const cobro = aCentimos(cobroTexto) ?? 0;
  const aporteDiario = calcularAporte(cobro, porcentaje);
  const aporteMensual = Math.round(aporteDiario * (365 / 12));
  const enUnAnio = proyectar(0, aporteMensual, TASA_ESTIMADA, 1);
  const hayDatos = aporteDiario > 0;

  return (
    <section id="calculadora" className="scroll-mt-24">
      <div className="max-w-2xl">
        <h2 className="font-headline text-[30px] leading-[36px] sm:text-[40px] sm:leading-[46px] font-bold text-pulso-on-surface">
          ¿Cuánto podrías ahorrar?
        </h2>
        <p className="mt-3 text-[18px] leading-7 text-pulso-on-surface-variant">
          Dinos cuánto cobras en un día bueno y qué porcentaje quieres apartar. Te mostramos
          cuánto tendrías en un año.
        </p>
      </div>

      <div className="mt-10 grid overflow-hidden rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta shadow-sm lg:grid-cols-[1.1fr_0.9fr]">
        <div className="flex flex-col gap-8 p-6 sm:p-10">
          <div className="flex flex-col gap-3">
            <label htmlFor="cobro-diario" className="font-label text-[16px] font-semibold text-pulso-on-surface">
              ¿Cuánto cobras en un día bueno?
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-pulso-outline-variant bg-pulso-surface-lowest px-5 py-3 focus-within:border-pulso-primary">
              <span className="cifras text-[24px] text-pulso-on-surface-variant">S/</span>
              <input
                id="cobro-diario"
                inputMode="decimal"
                value={cobroTexto}
                onChange={(e) => setCobroTexto(e.target.value)}
                className="cifras w-full bg-transparent text-[32px] font-semibold text-pulso-on-surface outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Montos sugeridos">
              {COBROS.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={chipCalc(cobroTexto === String(m))}
                  aria-pressed={cobroTexto === String(m)}
                  onClick={() => setCobroTexto(String(m))}
                >
                  S/ {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3">
              <label htmlFor="porcentaje" className="font-label text-[16px] font-semibold text-pulso-on-surface">
                ¿Qué porcentaje quieres ahorrar?
              </label>
              <span className="cifras text-[32px] leading-none font-semibold text-pulso-primary">{porcentaje}%</span>
            </div>
            <input
              id="porcentaje"
              type="range"
              min={1}
              max={30}
              value={porcentaje}
              onChange={(e) => setPorcentaje(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-pulso-primary"
              aria-valuetext={`${porcentaje} por ciento`}
            />
            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Porcentajes sugeridos">
              {PORCENTAJES.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={chipCalc(porcentaje === p)}
                  aria-pressed={porcentaje === p}
                  onClick={() => setPorcentaje(p)}
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="hero flex flex-col justify-between gap-6 p-6 sm:p-10">
          <div className="flex flex-col gap-5">
            <div>
              <p className="font-label text-[14px] font-semibold uppercase tracking-wide opacity-80">Cada día</p>
              <p className="cifras text-[28px] font-semibold">{soles(aporteDiario)}</p>
            </div>
            <div>
              <p className="font-label text-[14px] font-semibold uppercase tracking-wide opacity-80">Cada mes</p>
              <p className="cifras text-[28px] font-semibold">{soles(aporteMensual)}</p>
            </div>
            <div className="rounded-2xl bg-white/12 p-5">
              <p className="font-label text-[14px] font-semibold uppercase tracking-wide opacity-90">En un año, aproximadamente</p>
              <p className="cifras mt-1 text-[44px] leading-tight font-bold text-[#86f2e4]">
                {hayDatos ? soles(enUnAnio) : soles(0)}
              </p>
              <p className="mt-1 text-[13px] opacity-80">
                Con el rendimiento estimado de tu Bóveda: {Math.round(TASA_ESTIMADA * 100)}% anual, no garantizado.
              </p>
            </div>
          </div>
          <Link
            href="/register"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-4 font-label text-[17px] font-semibold text-[#2a14b4] shadow-lg shadow-black/20 hover:bg-white/90"
          >
            Quiero empezar a ahorrar así
            <Icono nombre="arrow_forward" className="text-[20px]" />
          </Link>
        </div>
      </div>
    </section>
  );
}
