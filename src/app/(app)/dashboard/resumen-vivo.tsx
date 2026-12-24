"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Qoli } from "@/components/qoli";
import { Barra, Icono, Kpi, boton, campo, chip, etiqueta, tarjeta } from "@/components/ui";
import { useToast } from "@/components/toast";
import { aCentimos, soles, solesFino } from "@/lib/ahorro";
import { ETAPAS, indiceEtapa, progresoMeta, ultimoGanado } from "@/lib/qoli";
import { STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useQoli } from "@/lib/use-qoli";
import { useSaldo } from "@/lib/use-saldo";
import { guardarMeta } from "../acciones";

const MONTOS = [5, 10, 20];
const aCent = (s: bigint) => Number(s) / Number(STROOPS_POR_CENTIMO);
const textoBoton = "cursor-pointer font-label text-[14px] font-semibold text-pulso-primary underline";

/** Qoli, meta y rendimiento reales: se leen del contrato y se actualizan solos. */
export function ResumenVivo(p: {
  cuenta: string;
  aportado: number;
  retirado: number;
  meta: number | null;
}) {
  const { saldos, fallo } = useSaldo(p.cuenta);
  const router = useRouter();
  const avisar = useToast();
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(p.meta ? String(p.meta / 100) : "");
  const [guardando, setGuardando] = useState(false);
  const [monto, setMonto] = useState(10);

  const saldo = saldos ? aCent(saldos.ahorrado) : null;
  const rendimiento = saldo === null ? null : saldo - (p.aportado - p.retirado);
  const progreso = progresoMeta(saldo ?? 0, p.meta);
  const listo = !p.meta || saldo !== null;
  const { oficio, trajes, puestos } = useQoli(p.cuenta, progreso);
  const indice = indiceEtapa(progreso);
  const etapa = ETAPAS[indice];
  const ultimo = ultimoGanado(trajes, progreso);
  const siguiente = ETAPAS[indice + 1];

  async function guardar(centimos: number | null) {
    setGuardando(true);
    const r = await guardarMeta({ centimos });
    setGuardando(false);
    if (!r.ok) return avisar("error", r.error ?? "No se pudo guardar la meta.");
    avisar("ok", centimos ? "Meta guardada." : "Meta quitada.");
    setEditando(false);
    router.refresh();
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-label="Tu Qoli" className="hero flex flex-col items-center justify-center gap-2.5 rounded-3xl p-4 text-center shadow-lg shadow-pulso-primary-container/20">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary-container px-3.5 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            <Icono nombre="rocket_launch" className="!text-[15px]" />
            {listo ? `Etapa ${etapa.nombre} · ${oficio.lemas[indice]}` : "Leyendo tu ahorro…"}
          </span>
          <Qoli coleccion={oficio.coleccion} puestos={listo ? puestos : []} />
          <p className="text-[14px] leading-5">
            {!p.meta ? (
              "Define una meta y Qoli ganará trajes mientras ahorras."
            ) : (
              <>
                {oficio.frase}
                {listo && ultimo && <> Último traje: <strong>{ultimo.nombre}</strong>.</>}
              </>
            )}
          </p>
          <Link href="/qoli" className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 py-1.5 font-label text-[13px] font-semibold text-white hover:bg-white/25">
            <Icono nombre="checkroom" className="!text-[18px]" /> Abrir armario
          </Link>
        </section>

        <section aria-label="Tu meta de ahorro" className={`${tarjeta} justify-center`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-pulso-surface-high text-pulso-primary">
                <Icono nombre="savings" className="text-[20px]" />
              </span>
              <div>
                {p.meta && <p className={etiqueta}>{oficio.meta}</p>}
                <h2 className="font-headline text-[20px] leading-6 font-bold text-pulso-on-surface">
                  {p.meta ? "Mi meta de ahorro" : "Mi ahorro"}
                </h2>
              </div>
            </div>
            {!editando && (
              <button type="button" className={textoBoton} onClick={() => setEditando(true)}>
                {p.meta ? "Cambiar meta" : "Definir meta"}
              </button>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="flex flex-wrap items-baseline gap-x-2">
              <span className="cifras text-[32px] leading-[38px] font-semibold text-pulso-on-surface">
                {saldo === null ? (fallo ? "—" : "…") : soles(Math.round(saldo))}
              </span>
              {p.meta && <span className="text-[14px] text-pulso-on-surface-variant">de {soles(p.meta)}</span>}
            </span>
            {p.meta && saldo !== null && (
              <span className="cifras text-[14px] font-semibold text-pulso-primary">{Math.floor(progreso)}%</span>
            )}
          </div>
          {fallo && <p className="text-[12px] text-pulso-on-surface-variant">No pudimos leer la red; reintentamos solos.</p>}

          {editando ? (
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                const c = aCentimos(texto);
                if (c === null) return avisar("error", "Escribe un monto válido, por ejemplo 500.");
                guardar(c);
              }}
            >
              <label className={`${etiqueta} flex flex-col gap-1`}>
                Meta (S/)
                <input className={`${campo} cifras !w-36`} inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="500.00" />
              </label>
              <button className={`${boton} !px-5 !py-2.5 !text-[15px]`} disabled={guardando}>Guardar</button>
              {p.meta && (
                <button type="button" className={textoBoton} disabled={guardando} onClick={() => guardar(null)}>
                  Quitar meta
                </button>
              )}
              <button type="button" className={textoBoton} onClick={() => setEditando(false)}>
                Cancelar
              </button>
            </form>
          ) : p.meta ? (
            <>
              <Barra valor={progreso} etiqueta="Avance hacia tu meta" />
              {saldo !== null && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 font-label text-[12px]">
                  <span className="text-pulso-on-surface-variant">
                    {progreso >= 100 ? "¡Meta cumplida!" : `Te faltan ${soles(p.meta - Math.round(saldo))}`}
                  </span>
                  {siguiente && (
                    <span className="font-semibold text-pulso-tertiary">
                      Próximo: {siguiente.nombre} ({siguiente.desde}%)
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="text-[14px] text-pulso-on-surface-variant">
              Ponerte una meta ayuda a ahorrar con constancia. Defínela cuando quieras.
            </p>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1" role="group" aria-label="Monto del aporte rápido">
            {MONTOS.map((m) => (
              <button key={m} type="button" className={chip(m === monto)} aria-pressed={m === monto} onClick={() => setMonto(m)}>
                +S/ {m}
              </button>
            ))}
          </div>
          <Link href={`/savings?monto=${monto}`} className={`${boton} w-full`}>
            <Icono nombre="bolt" className="text-[22px]" /> Ahorrar S/ {monto} rápido
          </Link>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi
          icono="trending_up"
          etiqueta="Rendimiento acumulado"
          valor={rendimiento === null ? (fallo ? "—" : "…") : `${rendimiento >= 0 ? "+" : "−"}${solesFino(Math.abs(rendimiento), 4)}`}
          nota="Saldo menos lo que pusiste"
        />
        <Kpi icono="south_west" etiqueta="Total aportado" valor={soles(p.aportado)} nota="Aportes confirmados" />
        <Kpi icono="north_east" etiqueta="Total retirado" valor={soles(p.retirado)} nota="Retiros confirmados" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Kpi
          icono="emergency"
          etiqueta="Emergencia"
          valor={saldos ? solesFino(aCent(saldos.emergencia)) : fallo ? "—" : "…"}
          nota="Retiro inmediato (30% de cada aporte)"
        />
        <Kpi
          icono="lock_clock"
          etiqueta="Futuro"
          valor={saldos ? solesFino(aCent(saldos.futuro)) : fallo ? "—" : "…"}
          nota={
            saldos && saldos.solicitudMonto > BigInt(0)
              ? `Retiro de ${soles(aCent(saldos.solicitudMonto))} en espera`
              : "Retiro con 24 horas de espera (70% de cada aporte)"
          }
        />
      </div>
    </>
  );
}
