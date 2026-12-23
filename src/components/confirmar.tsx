"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { boton, botonPeligro, botonSec } from "./ui";

/** Confirmación para operaciones sensibles (mover dinero, suspender cuentas). */
export function Confirmar(p: {
  abierto: boolean;
  titulo: string;
  children: ReactNode;
  confirmar: string;
  peligro?: boolean;
  ocupado?: boolean;
  alConfirmar: () => void;
  alCancelar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (p.abierto && !d.open) d.showModal();
    if (!p.abierto && d.open) d.close();
  }, [p.abierto]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!p.ocupado) p.alCancelar();
      }}
      className="m-auto w-[min(92vw,26rem)] rounded-3xl border border-pulso-outline-variant bg-pulso-surface-lowest p-0 text-pulso-on-surface backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 className="font-headline text-[22px] leading-7 font-semibold">{p.titulo}</h2>
        <div className="text-[14px] text-pulso-on-surface-variant">{p.children}</div>
        <div className="mt-1 flex justify-end gap-2">
          <button className={botonSec} onClick={p.alCancelar} disabled={p.ocupado}>
            Cancelar
          </button>
          <button
            className={p.peligro ? botonPeligro : `${boton} !px-5 !py-2`}
            onClick={p.alConfirmar}
            disabled={p.ocupado}
          >
            {p.ocupado ? "Procesando…" : p.confirmar}
          </button>
        </div>
      </div>
    </dialog>
  );
}
