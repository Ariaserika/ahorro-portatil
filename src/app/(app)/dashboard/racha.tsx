"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icono, botonSec, etiqueta, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import { LECCIONES, type Leccion as DatosLeccion } from "@/lib/lecciones";
import { APORTES_POR_SEMANA, finDeSemanaLima } from "@/lib/qoli";
import { completarLeccion, usarEscudo } from "../acciones";

/** Racha semanal, escudos y lecciones (funcionalidad 4): todo lo que no viene de la cadena. */
export function RachaSemanal(p: {
  racha: number;
  aportesEstaSemana: number;
  cumplidaEstaSemana: boolean;
  anteriorProtegible: boolean;
  semanaActual: number;
  escudosDisponibles: number;
  leccionesCompletadas: string[];
}) {
  const router = useRouter();
  const avisar = useToast();
  const [guardando, setGuardando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const formatoDia = new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", timeZone: "America/Lima" });
  const semanaAnteriorTexto = `${formatoDia.format(finDeSemanaLima(p.semanaActual - 2).getTime() + 86_400_000)} al ${formatoDia.format(finDeSemanaLima(p.semanaActual - 1))}`;
  const limiteTexto = formatoDia.format(finDeSemanaLima(p.semanaActual));

  async function protegerAnterior() {
    setGuardando(true);
    const r = await usarEscudo(p.semanaActual - 1);
    setGuardando(false);
    setConfirmando(false);
    if (!r.ok) return avisar("error", r.error ?? "No se pudo usar el escudo.");
    avisar("ok", "Escudo usado: la semana pasada queda protegida.");
    router.refresh();
  }

  return (
    <section aria-label="Tu racha semanal" className={tarjeta}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-pulso-tertiary-container text-white">
            <Icono nombre="local_fire_department" className="[font-variation-settings:'FILL'_1] text-[20px]" />
          </span>
          <div>
            <p className={etiqueta}>{APORTES_POR_SEMANA} aportes o más por semana</p>
            <h2 className={titulo}>
              {p.racha > 0 ? `${p.racha} ${p.racha === 1 ? "semana seguida" : "semanas seguidas"}` : "Empieza tu racha"}
            </h2>
          </div>
        </div>
        <span className="cifras shrink-0 rounded-full bg-pulso-surface-high px-3 py-1 text-[13px] font-semibold text-pulso-on-surface-variant">
          {Math.min(p.aportesEstaSemana, APORTES_POR_SEMANA)} de {APORTES_POR_SEMANA}
        </span>
      </div>

      {p.cumplidaEstaSemana && (
        <p className="text-[13px] font-semibold text-pulso-secondary">¡Semana cumplida! Ya aseguraste tu racha.</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-pulso-outline-variant pt-3">
        <p className="text-[13px] text-pulso-on-surface-variant">
          Escudos disponibles:{" "}
          <span className="cifras font-semibold text-pulso-on-surface">{p.escudosDisponibles}</span>
        </p>
        {p.anteriorProtegible && p.escudosDisponibles > 0 && !confirmando && (
          <button type="button" className={botonSec} onClick={() => setConfirmando(true)}>
            <Icono nombre="shield" className="text-[18px]" /> Proteger la semana pasada
          </button>
        )}
      </div>
      {confirmando && (
        <div className="flex flex-col gap-2 rounded-2xl bg-pulso-surface-high p-3">
          <p className="text-[13px] text-pulso-on-surface">
            Vas a usar un escudo para proteger la semana del {semanaAnteriorTexto}. Tu racha no sube, pero tampoco se
            rompe.
          </p>
          <div className="flex gap-2">
            <button type="button" className={botonSec} disabled={guardando} onClick={protegerAnterior}>
              Confirmar
            </button>
            <button
              type="button"
              className="font-label text-[13px] font-semibold text-pulso-on-surface-variant underline"
              disabled={guardando}
              onClick={() => setConfirmando(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      {p.anteriorProtegible && !confirmando && (
        <p className="text-[12px] text-pulso-on-surface-variant">
          La semana pasada no llegó a {APORTES_POR_SEMANA} aportes.{" "}
          {p.escudosDisponibles > 0
            ? `Puedes protegerla con un escudo hasta el ${limiteTexto}.`
            : "Gana un escudo ahorrando seguido, o completando una lección, para poder protegerla."}
        </p>
      )}

      <div className="flex flex-col gap-2 border-t border-pulso-outline-variant pt-3">
        <p className={etiqueta}>Lecciones: gana un escudo con cada una</p>
        {LECCIONES.map((l) => (
          <Leccion key={l.id} leccion={l} completada={p.leccionesCompletadas.includes(l.id)} />
        ))}
      </div>
    </section>
  );
}

function Leccion({ leccion, completada }: { leccion: DatosLeccion; completada: boolean }) {
  const avisar = useToast();
  const router = useRouter();
  const [elegida, setElegida] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (completada) {
    return (
      <p className="flex items-center gap-2 text-[13px] text-pulso-on-surface-variant">
        <Icono nombre="check_circle" className="text-[16px] text-pulso-secondary" /> {leccion.titulo}
      </p>
    );
  }

  async function responder() {
    if (elegida === null) return avisar("error", "Elige una respuesta.");
    setEnviando(true);
    const r = await completarLeccion(leccion.id, elegida);
    setEnviando(false);
    if (!r.ok) return avisar("error", r.error ?? "Respuesta incorrecta. Vuelve a intentarlo.");
    avisar("ok", "¡Lección completada! Ganaste un escudo.");
    router.refresh();
  }

  return (
    <details className="rounded-2xl bg-pulso-surface-high p-3">
      <summary className="cursor-pointer list-none font-label text-[14px] font-semibold text-pulso-on-surface [&::-webkit-details-marker]:hidden">
        {leccion.titulo}
      </summary>
      <p className="mt-2 text-[13px] text-pulso-on-surface-variant">{leccion.texto}</p>
      <p className="mt-3 text-[13px] font-semibold text-pulso-on-surface">{leccion.pregunta}</p>
      <div className="mt-2 flex flex-col gap-1.5" role="radiogroup" aria-label={leccion.pregunta}>
        {leccion.opciones.map((o, i) => (
          <label key={i} className="flex items-center gap-2 text-[13px] text-pulso-on-surface">
            <input
              type="radio"
              name={leccion.id}
              className="accent-pulso-primary"
              checked={elegida === i}
              onChange={() => setElegida(i)}
            />
            {o}
          </label>
        ))}
      </div>
      <button type="button" className={`${botonSec} mt-3`} disabled={enviando} onClick={responder}>
        Responder
      </button>
    </details>
  );
}
