"use client";

import { useEffect, useState } from "react";
import { Qoli } from "@/components/qoli";
import { Icono } from "@/components/ui";
import { ChatAsesor } from "./chat";

/**
 * Burbuja flotante del Asesor, abajo a la derecha, con la cara de Qoli. Abre el chat en un panel.
 * Vive en el layout de la app, así que la conversación se conserva al cambiar de página.
 */
export function BurbujaAsesor() {
  const [abierta, setAbierta] = useState(false);

  useEffect(() => {
    if (!abierta) return;
    const cerrar = (e: KeyboardEvent) => e.key === "Escape" && setAbierta(false);
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [abierta]);

  return (
    // En móvil se sube para no tapar la barra de pestañas inferior.
    <div className="fixed right-4 bottom-20 z-40 flex flex-col items-end gap-3 lg:right-6 lg:bottom-6">
      {/* Siempre montado (oculto al cerrar) para no perder la conversación. */}
      <section
        role="dialog"
        aria-label="Tu Asesor"
        hidden={!abierta}
        className="flex h-[min(70vh,540px)] w-[min(92vw,390px)] flex-col gap-2 rounded-3xl border border-pulso-outline-variant bg-pulso-surface-lowest p-3 shadow-2xl"
      >
        <header className="flex items-center justify-between px-1">
          <h2 className="font-headline text-[17px] font-semibold text-pulso-on-surface">Tu Asesor</h2>
          <button
            type="button"
            aria-label="Cerrar el asesor"
            onClick={() => setAbierta(false)}
            className="cursor-pointer rounded-full p-1.5 text-pulso-on-surface-variant hover:bg-pulso-surface-high"
          >
            <Icono nombre="close" className="text-[20px]" />
          </button>
        </header>
        <ChatAsesor className="min-h-0 flex-1 !border-0 !bg-transparent !p-0 !shadow-none" />
      </section>

      <button
        type="button"
        aria-label={abierta ? "Cerrar el asesor" : "Abrir tu asesor"}
        aria-expanded={abierta}
        onClick={() => setAbierta((a) => !a)}
        className="flex h-16 w-16 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-pulso-primary bg-gradient-to-br from-indigo-600 to-indigo-900 shadow-lg shadow-black/40 transition-transform hover:scale-105"
      >
        {abierta ? (
          <Icono nombre="close" className="text-[28px] text-white" />
        ) : (
          <Qoli viewBox="78 40 124 124" feliz className="h-14 w-14" />
        )}
      </button>
    </div>
  );
}
