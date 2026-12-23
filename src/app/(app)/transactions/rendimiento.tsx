"use client";

import { Kpi } from "@/components/ui";
import { solesFino } from "@/lib/ahorro";
import { STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useSaldo } from "@/lib/use-saldo";

/** Rendimiento acumulado de la cuenta (saldo en el contrato). Se calcula en la página de Mi ahorro con los totales. */
export function RendimientoCuenta({ cuenta, neto }: { cuenta: string; neto: number }) {
  const { saldos, fallo } = useSaldo(cuenta);
  const saldo = saldos ? Number(saldos.ahorrado) / Number(STROOPS_POR_CENTIMO) : null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Kpi icono="savings" etiqueta="Saldo actual" valor={saldo === null ? (fallo ? "—" : "…") : solesFino(saldo)} />
      <Kpi
        icono="trending_up"
        etiqueta="Rendimiento acumulado de tu cuenta"
        valor={saldo === null ? "…" : `+${solesFino(Math.max(saldo - neto, 0), 6)}`}
        nota="Saldo menos aportes netos"
      />
    </div>
  );
}
