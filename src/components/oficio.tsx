"use client";

import Link from "next/link";
import { APORTES_POR_SEMANA, cuentaDe, textoCuenta, type Constancia, type EstadoRacha } from "@/lib/qoli";
import { useOficio } from "@/lib/use-qoli";
import { Icono, botonSec, iconoMarca, tarjeta, titulo } from "./ui";

/** Marca del encabezado con el oficio: «Puesto de Carmen». */
export function MarcaOficio({ cuenta, nombre }: { cuenta: string; nombre: string }) {
  const { oficio, elegido } = useOficio(cuenta);
  return (
    <>
      <span className={`${iconoMarca} h-9 w-9`}>
        <Icono nombre={elegido ? oficio.icono : "savings"} className="text-[20px]" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="font-headline text-[19px] font-bold leading-tight text-pulso-on-surface">Qolqe</span>
        <span className="truncate font-label text-[12px] font-semibold leading-tight text-pulso-on-surface-variant">
          {oficio.lugar} {nombre.split(" ")[0]}
        </span>
      </span>
    </>
  );
}

/**
 * Insignia del encabezado: la racha semanal (3+ aportes por semana, con escudos) manda
 * siempre que exista; si todavía no hay ninguna, se conserva el logro por aportes del oficio.
 */
export function InsigniaConstancia({
  cuenta,
  constancia,
  racha,
}: {
  cuenta: string;
  constancia: Constancia;
  racha: EstadoRacha;
}) {
  const { oficio, cargado } = useOficio(cuenta);
  if (!cargado) return null;
  if (racha.racha > 0) {
    return (
      <span
        title={`${APORTES_POR_SEMANA} aportes o más por semana`}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-pulso-tertiary-container px-3 py-1 font-label text-[12px] font-semibold text-white"
      >
        <Icono nombre="local_fire_department" className="[font-variation-settings:'FILL'_1] !text-[16px]" />
        {textoCuenta(racha.racha, "semanas")}
        <span className="sr-only">. {APORTES_POR_SEMANA} aportes o más por semana</span>
      </span>
    );
  }
  if (oficio.constancia.ritmo !== "aportes") return null;
  const n = cuentaDe(constancia, "aportes");
  if (n === 0) return null;
  return (
    <span
      title="Aportes confirmados"
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-pulso-tertiary-container px-3 py-1 font-label text-[12px] font-semibold text-white"
    >
      <Icono nombre="local_fire_department" className="[font-variation-settings:'FILL'_1] !text-[16px]" />
      {textoCuenta(n, "aportes")}
      <span className="sr-only">. Aportes confirmados</span>
    </span>
  );
}

/** Invitación a elegir oficio. Solo aparece si todavía no se eligió. */
export function InvitacionOficio({ cuenta }: { cuenta: string }) {
  const { elegido } = useOficio(cuenta);
  if (elegido) return null;
  return (
    <Link href="/qoli/oficio" className="flex items-center gap-3 rounded-3xl border-2 border-pulso-primary bg-pulso-surface-low p-4 hover:bg-pulso-surface">
      <span className={`${iconoMarca} h-11 w-11`}>
        <Icono nombre="work" className="text-[24px]" />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-headline text-[18px] leading-6 font-bold text-pulso-on-surface">¿A qué te dedicas?</span>
        <span className="text-[14px] text-pulso-on-surface-variant">Elige tu oficio y Qoli tendrá sus propios trajes.</span>
      </span>
      <Icono nombre="arrow_forward" className="text-[22px] text-pulso-primary" />
    </Link>
  );
}

/** Oficio actual en Perfil, con el acceso para cambiarlo. */
export function OficioPerfil({ cuenta }: { cuenta: string }) {
  const { oficio, cargado, elegido } = useOficio(cuenta);
  return (
    <section className={tarjeta}>
      <h2 className={titulo}>Tu oficio</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-pulso-surface-high text-pulso-primary">
            <Icono nombre={oficio.icono} className="text-[24px]" />
          </span>
          <span className="text-[15px] text-pulso-on-surface">{!cargado ? "…" : elegido ? oficio.nombre : "Todavía no lo eliges"}</span>
        </span>
        <Link href="/qoli/oficio" className={botonSec}>{elegido ? "Cambiar oficio" : "Elegir oficio"}</Link>
      </div>
      <p className="text-[13px] text-pulso-on-surface-variant">
        Define los trajes de Qoli. Se guarda solo en este dispositivo y no cambia tu ahorro.
      </p>
    </section>
  );
}
