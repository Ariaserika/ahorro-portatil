"use client";

import { useState } from "react";
import { GraficoBarras } from "@/components/graficos";
import { Aviso, EstadoVacio, campo, etiqueta, tarjeta, titulo } from "@/components/ui";
import { aCentimos, proyectar, soles } from "@/lib/ahorro";
import { STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useSaldo } from "@/lib/use-saldo";

const DIAS_POR_MES = 365 / 12;
type Escenario = { nombre: string; tasa: number };

export function Calculadora({
  cuenta,
  meta,
  nombreObjetivo,
}: {
  cuenta: string;
  meta: number | null;
  nombreObjetivo?: string | null;
}) {
  const nombre = nombreObjetivo ? `«${nombreObjetivo}»` : "tu meta";
  const { saldos } = useSaldo(cuenta);
  const [frecuencia, setFrecuencia] = useState<"diario" | "mensual">("mensual");
  const [monto, setMonto] = useState("100");
  const [anios, setAnios] = useState(10);
  const [incluirSaldo, setIncluirSaldo] = useState(true);
  const [escenarios, setEscenarios] = useState<Escenario[]>([
    { nombre: "Conservador", tasa: 2 },
    { nombre: "Estimado", tasa: 4 },
    { nombre: "Optimista", tasa: 8 },
  ]);

  const aporte = aCentimos(monto) ?? 0;
  const mensual = frecuencia === "diario" ? Math.round(aporte * DIAS_POR_MES) : aporte;
  const inicial =
    incluirSaldo && saldos ? Math.round(Number(saldos.ahorrado) / Number(STROOPS_POR_CENTIMO)) : 0;
  const meses = anios * 12;
  const aportado = inicial + mensual * meses;

  const filas = escenarios.map((e) => {
    const total = proyectar(inicial, mensual, e.tasa / 100, anios);
    return { ...e, total, rendimiento: total - aportado };
  });
  const sinDatos = mensual <= 0 && inicial <= 0;

  return (
    <>
      <Aviso tono="aviso">
        Es una estimación, no una promesa: el rendimiento proyectado <strong>no está garantizado</strong> y
        puede ser menor, o incluso nulo. El pool de prueba de Blend rinde cifras irreales; no las uses de referencia.
      </Aviso>

      <section className={tarjeta}>
        <h2 className={titulo}>Tus supuestos</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`${etiqueta} flex flex-col gap-1`}>
            Aporte
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-pulso-surface-high p-1" role="group" aria-label="Frecuencia del aporte">
              {(["diario", "mensual"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={frecuencia === f}
                  onClick={() => setFrecuencia(f)}
                  className={`cursor-pointer rounded-md py-1.5 text-[13px] ${frecuencia === f ? "bg-pulso-surface-lowest text-pulso-primary shadow" : "text-pulso-on-surface-variant"}`}
                >
                  {f === "diario" ? "Diario" : "Mensual"}
                </button>
              ))}
            </div>
          </div>
          <label className={`${etiqueta} flex flex-col gap-1`}>
            Monto {frecuencia === "diario" ? "por día" : "por mes"} (S/)
            <input className={`${campo} cifras`} inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} />
          </label>
          <label className={`${etiqueta} flex flex-col gap-1`}>
            <span>Años de ahorro <span className="cifras text-pulso-on-surface">{anios}</span></span>
            <input className="w-full accent-pulso-primary" type="range" min={1} max={40} value={anios} onChange={(e) => setAnios(Number(e.target.value))} />
          </label>
          <label className="flex items-center gap-2 pt-5 text-[14px] text-pulso-on-surface">
            <input type="checkbox" className="accent-pulso-primary" checked={incluirSaldo} onChange={(e) => setIncluirSaldo(e.target.checked)} />
            Sumar mi saldo actual {saldos ? `(${soles(inicial)})` : ""}
          </label>
        </div>
        {frecuencia === "diario" && mensual > 0 && (
          <p className="text-[13px] text-pulso-on-surface-variant">
            Equivale a unos <span className="cifras">{soles(mensual)}</span> al mes (≈ {DIAS_POR_MES.toFixed(1)} días por mes).
          </p>
        )}
      </section>

      <section className={tarjeta}>
        <h2 className={titulo}>Escenarios de rendimiento anual</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {escenarios.map((e, i) => (
            <label key={i} className={`${etiqueta} flex flex-col gap-1`}>
              <span>{e.nombre} <span className="cifras text-pulso-on-surface">{e.tasa}%</span></span>
              <input
                className="w-full accent-pulso-primary"
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={e.tasa}
                onChange={(ev) =>
                  setEscenarios((lista) => lista.map((x, j) => (j === i ? { ...x, tasa: Number(ev.target.value) } : x)))
                }
              />
            </label>
          ))}
        </div>
      </section>

      {sinDatos ? (
        <section className={tarjeta}>
          <EstadoVacio icono="calculate" titulo="Escribe un aporte" texto="Indica cuánto podrías ahorrar para ver la proyección." />
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-3">
            {filas.map((f) => (
              <div key={f.nombre} className="flex flex-col gap-1 rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-4 shadow-sm">
                <span className={etiqueta}>{f.nombre} · {f.tasa}% anual</span>
                <span className="cifras text-[26px] leading-[32px] font-semibold text-pulso-on-surface">{soles(f.total)}</span>
                <span className="text-[13px] text-pulso-on-surface-variant">
                  Aportado <span className="cifras">{soles(aportado)}</span> · Rendimiento{" "}
                  <span className="cifras text-pulso-secondary">+{soles(Math.max(f.rendimiento, 0))}</span>
                </span>
                {meta && (
                  <span className="text-[12px] text-pulso-on-surface-variant">
                    {f.total >= meta ? `Alcanzas ${nombre}` : `Te faltarían ${soles(meta - f.total)} para ${nombre}`}
                  </span>
                )}
              </div>
            ))}
          </section>

          <section className={tarjeta}>
            <h2 className={titulo}>Capital aportado frente a rendimiento proyectado</h2>
            <GraficoBarras
              etiqueta="Capital aportado y rendimiento proyectado por escenario"
              datos={filas.map((f) => ({
                x: `${f.nombre} ${f.tasa}%`,
                aportado: aportado / 100,
                rendimiento: Math.max(f.rendimiento, 0) / 100,
              }))}
              series={[
                { clave: "aportado", nombre: "Capital aportado", color: "var(--pulso-primary)" },
                { clave: "rendimiento", nombre: "Rendimiento proyectado", color: "var(--pulso-secondary)" },
              ]}
              formato="soles"
            />
          </section>
        </>
      )}
    </>
  );
}
