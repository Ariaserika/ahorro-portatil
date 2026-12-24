"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Kpi, boton, campo, etiqueta, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import { aCentimos, soles, solesFino } from "@/lib/ahorro";
import { STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useSaldo } from "@/lib/use-saldo";
import { guardarMeta } from "../acciones";

const aCent = (s: bigint) => Number(s) / Number(STROOPS_POR_CENTIMO);

/** Saldo y rendimiento reales: se leen del contrato y se actualizan solos. */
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

  const saldo = saldos ? aCent(saldos.ahorrado) : null;
  const rendimiento = saldo === null ? null : saldo - (p.aportado - p.retirado);
  const progreso = saldo !== null && p.meta ? Math.min(100, Math.max(0, (saldo / p.meta) * 100)) : 0;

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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          icono="savings"
          etiqueta="Saldo ahorrado"
          valor={saldo === null ? (fallo ? "—" : "…") : solesFino(saldo)}
          nota={fallo ? "No pudimos leer la red; reintentamos solos." : "Leído del contrato, con rendimiento"}
        />
        <Kpi icono="south_west" etiqueta="Total aportado" valor={soles(p.aportado)} nota="Aportes confirmados" />
        <Kpi
          icono="trending_up"
          etiqueta="Rendimiento acumulado"
          valor={rendimiento === null ? "…" : `${rendimiento >= 0 ? "+" : "−"}${solesFino(Math.abs(rendimiento), 4)}`}
          nota="Saldo menos lo que pusiste"
        />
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

      <section className={tarjeta}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={titulo}>Mi meta de ahorro</h2>
          {!editando && (
            <button
              className="cursor-pointer font-label text-[14px] font-semibold text-pulso-primary underline"
              onClick={() => setEditando(true)}
            >
              {p.meta ? "Cambiar meta" : "Definir meta"}
            </button>
          )}
        </div>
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
              <input className={`${campo} cifras w-40`} inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="500.00" />
            </label>
            <button className={`${boton} !py-2.5`} disabled={guardando}>Guardar</button>
            {p.meta && (
              <button type="button" className="cursor-pointer font-label text-[14px] font-semibold underline" disabled={guardando} onClick={() => guardar(null)}>
                Quitar meta
              </button>
            )}
            <button type="button" className="cursor-pointer font-label text-[14px] font-semibold underline" onClick={() => setEditando(false)}>
              Cancelar
            </button>
          </form>
        ) : p.meta ? (
          <>
            <div
              role="progressbar"
              aria-valuenow={Math.round(progreso)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Avance hacia tu meta"
              className="h-3 overflow-hidden rounded-full bg-pulso-surface-high"
            >
              <div className="h-full rounded-full bg-pulso-secondary transition-[width]" style={{ width: `${progreso}%` }} />
            </div>
            <p className="text-[14px] text-pulso-on-surface-variant">
              <span className="cifras font-semibold text-pulso-on-surface">{saldo === null ? "…" : soles(Math.round(saldo))}</span> de{" "}
              <span className="cifras font-semibold text-pulso-on-surface">{soles(p.meta)}</span> · {Math.round(progreso)}%
            </p>
          </>
        ) : (
          <p className="text-[14px] text-pulso-on-surface-variant">
            Ponerte una meta ayuda a ahorrar con constancia. Defínela cuando quieras.
          </p>
        )}
      </section>
    </>
  );
}
