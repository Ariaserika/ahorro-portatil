import type { CSSProperties } from "react";
import type { Coleccion } from "@/lib/trajes";

// Sobre fondo claro, los trazos blancos de la ilustración pasan a índigo para que se lean.
const TRAZOS = { "--b1": "#2a14b4", "--b2": "#4338ca", "--hueco": "#f0f3ff" } as CSSProperties;

/** Recuadro con el ícono de un traje. El fondo es siempre claro, en ambos modos. */
export function Prenda({ coleccion, id, bloqueada = false, className = "h-16 w-16" }: { coleccion: Coleccion; id: string; bloqueada?: boolean; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-md bg-[#f0f3ff] ${className}`}>
      <svg viewBox="0 0 64 64" style={TRAZOS} className={`h-[86%] w-[86%] ${bloqueada ? "opacity-45 grayscale" : ""}`} aria-hidden="true">
        <use href={`/trajes/${coleccion}.svg#i-${id}`} />
      </svg>
    </span>
  );
}
