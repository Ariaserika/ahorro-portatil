"use client";

import { useState } from "react";
import { corta, Icono, urlCuenta } from "./ui";

/** Dirección Stellar abreviada, con copiar y enlace al explorador. */
export function Direccion({ valor, completa = false }: { valor: string; completa?: boolean }) {
  const [copiada, setCopiada] = useState(false);
  return (
    <span className="inline-flex items-center gap-1 cifras text-[13px]">
      <a
        href={urlCuenta(valor)}
        target="_blank"
        rel="noopener noreferrer"
        title={valor}
        className="text-pulso-primary underline break-all"
      >
        {completa ? valor : corta(valor)}
      </a>
      <button
        type="button"
        aria-label={copiada ? "Copiada" : "Copiar dirección"}
        className="cursor-pointer rounded p-0.5 text-pulso-on-surface-variant hover:bg-pulso-surface-high"
        onClick={async () => {
          await navigator.clipboard.writeText(valor);
          setCopiada(true);
          setTimeout(() => setCopiada(false), 1500);
        }}
      >
        <Icono nombre={copiada ? "check" : "content_copy"} className="text-[16px]" />
      </button>
    </span>
  );
}
