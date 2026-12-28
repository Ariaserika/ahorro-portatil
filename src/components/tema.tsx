"use client";

import { useSyncExternalStore } from "react";
import { Icono } from "./ui";

type Tema = "light" | "dark";
const CLAVE = "tema";
const EVENTO = "tema-cambiado";

/**
 * Script que corre antes de pintar (va en el <head>) para aplicar la preferencia guardada y
 * evitar el destello del tema equivocado. Sin preferencia guardada manda el sistema (globals.css).
 */
export const SCRIPT_TEMA = `try{var t=localStorage.getItem("${CLAVE}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

function actual(): Tema {
  const forzado = document.documentElement.dataset.theme;
  if (forzado === "light" || forzado === "dark") return forzado;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function suscribir(avisar: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener(EVENTO, avisar);
  mq.addEventListener("change", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    mq.removeEventListener("change", avisar);
  };
}

function alternar(actualTema: Tema) {
  const nuevo: Tema = actualTema === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nuevo;
  try {
    localStorage.setItem(CLAVE, nuevo);
  } catch {
    // Sin almacenamiento (modo privado): el cambio vale solo para esta visita.
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** Botón claro/oscuro. `conTexto` añade el rótulo (barra lateral); sin él es solo un ícono. */
export function BotonTema({ conTexto = false, className = "" }: { conTexto?: boolean; className?: string }) {
  const tema = useSyncExternalStore(suscribir, actual, () => "dark" as Tema);
  const aClaro = tema === "dark";
  const texto = aClaro ? "Modo claro" : "Modo oscuro";
  return (
    <button
      type="button"
      onClick={() => alternar(tema)}
      aria-label={`Cambiar a ${texto.toLowerCase()}`}
      title={texto}
      className={`flex cursor-pointer items-center gap-3 rounded-full font-label text-[14px] font-semibold text-pulso-on-surface-variant hover:bg-pulso-surface-high ${
        conTexto ? "w-full px-4 py-2.5" : "p-2"
      } ${className}`}
    >
      <Icono nombre={aClaro ? "light_mode" : "dark_mode"} className="text-[20px]" />
      {conTexto && texto}
    </button>
  );
}
