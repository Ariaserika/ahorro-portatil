"use client";

import { useCallback, useEffect, useState } from "react";
import { leerSaldos } from "./cadena";

export type Saldos = { disponible: bigint; ahorrado: bigint };

/** Saldo real de la cuenta, leído del contrato y refrescado solo cada 15 s. */
export function useSaldo(cuenta: string) {
  const [saldos, setSaldos] = useState<Saldos>();
  const [fallo, setFallo] = useState(false);

  const refrescar = useCallback(async () => {
    try {
      setSaldos(await leerSaldos(cuenta));
      setFallo(false);
    } catch {
      setFallo(true);
    }
  }, [cuenta]);

  useEffect(() => {
    let activo = true;
    const leer = () =>
      leerSaldos(cuenta)
        .then((s) => {
          if (activo) {
            setSaldos(s);
            setFallo(false);
          }
        })
        .catch(() => activo && setFallo(true));
    leer();
    const reloj = setInterval(leer, 15_000);
    return () => {
      activo = false;
      clearInterval(reloj);
    };
  }, [cuenta]);

  return { saldos, fallo, refrescar };
}
