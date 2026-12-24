"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { buscarOficio, trajesDe, type IdOficio } from "./oficios";
import { alternarTraje, atuendoInicial, desbloqueados, leerAtuendo } from "./qoli";

// El oficio y lo que lleva puesto Qoli son preferencias visuales: se guardan en este
// dispositivo, por cuenta. No afectan al dinero ni salen del navegador.
const EVENTO = "qolqe:preferencia";
// Respaldo si el navegador no permite guardar (modo privado): dura lo que la pestaña.
const memoria = new Map<string, string>();

function leer(clave: string): string | null {
  const local = memoria.get(clave);
  if (local !== undefined) return local;
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribir(clave: string, texto: string) {
  try {
    localStorage.setItem(clave, texto);
    memoria.delete(clave);
  } catch {
    memoria.set(clave, texto);
  }
  window.dispatchEvent(new Event(EVENTO));
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

/** undefined mientras se hidrata (aún no se sabe); null si no hay nada guardado. */
const usePreferencia = (clave: string) =>
  useSyncExternalStore<string | null | undefined>(suscribir, () => leer(clave), () => undefined);

/** Oficio elegido. `elegido` es false solo cuando ya se sabe que falta elegirlo. */
export function useOficio(cuenta: string) {
  const clave = `qolqe:oficio:${cuenta}`;
  const guardado = usePreferencia(clave);
  const elegir = useCallback((id: IdOficio) => escribir(clave, id), [clave]);
  return { oficio: buscarOficio(guardado), cargado: guardado !== undefined, elegido: guardado !== null, elegir };
}

/** Oficio, trajes puestos y cómo cambiarlos. Nunca devuelve uno que aún no esté desbloqueado. */
export function useQoli(cuenta: string, progreso: number) {
  const { oficio, cargado, elegido } = useOficio(cuenta);
  const trajes = trajesDe(oficio);
  const clave = `qolqe:atuendo:${cuenta}:${oficio.coleccion}`;
  const crudo = usePreferencia(clave) ?? null;
  const puestos = useMemo(() => {
    const libres = new Set(desbloqueados(trajes, progreso).map((t) => t.id));
    return (leerAtuendo(trajes, crudo) ?? atuendoInicial(trajes, progreso)).filter((id) => libres.has(id));
  }, [crudo, progreso, trajes]);

  const alternar = useCallback(
    (id: string) => escribir(clave, JSON.stringify(alternarTraje(trajes, puestos, id))),
    [clave, puestos, trajes],
  );
  /** Pone un traje recién ganado, aunque el saldo en pantalla todavía no se haya actualizado. */
  const poner = useCallback(
    (id: string) => {
      if (!puestos.includes(id)) alternar(id);
    },
    [alternar, puestos],
  );
  return { oficio, trajes, cargado, elegido, puestos, alternar, poner };
}
