"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Direccion } from "@/components/direccion";
import { botonSec, estadoTx, fechaLima, urlTx } from "@/components/ui";
import { useToast } from "@/components/toast";
import { soles } from "@/lib/ahorro";
import type { FilaMovimientoAdmin } from "@/lib/datos/admin";
import { verificarTransaccion } from "../acciones";

export function Acciones({ m }: { m: FilaMovimientoAdmin }) {
  const router = useRouter();
  const avisar = useToast();
  const ref = useRef<HTMLDialogElement>(null);
  const [ver, setVer] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ver && !d.open) d.showModal();
    if (!ver && d.open) d.close();
  }, [ver]);

  async function verificar() {
    setOcupado(true);
    const r = await verificarTransaccion(m.id);
    setOcupado(false);
    if (!r.ok) return avisar("error", r.error);
    avisar("ok", r.estado === "CONFIRMED" ? "La red confirma esta transacción." : "La red la registra como fallida.");
    router.refresh();
  }

  return (
    <span className="inline-flex gap-2">
      <button className={`${botonSec} !px-3 !py-1 !text-[12px]`} onClick={() => setVer(true)}>Detalles</button>
      <button className={`${botonSec} !px-3 !py-1 !text-[12px]`} onClick={verificar} disabled={ocupado || !m.hash}>
        {ocupado ? "Verificando…" : "Verificar"}
      </button>
      <dialog
        ref={ref}
        onClose={() => setVer(false)}
        className="m-auto w-[min(94vw,34rem)] rounded-3xl border border-pulso-outline-variant bg-pulso-surface-lowest p-0 text-left text-pulso-on-surface backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-3 p-5 text-[13px]">
          <h2 className="font-headline text-[22px] font-semibold">Detalle de la transacción</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <D t="Usuario">{m.usuario ? `${m.usuario.nombre} · ${m.usuario.correo}` : "Sin vincular"}</D>
            <D t="Tipo y monto">{m.tipo === "aporte" ? "Depósito" : "Retiro"} · <span className="cifras">{soles(m.monto)}</span></D>
            <D t="Fecha">{fechaLima(m.fecha)}</D>
            <D t="Estado">{estadoTx(m.estado)}{m.verificadoEn ? <span className="ml-2 text-pulso-on-surface-variant">verificada {fechaLima(m.verificadoEn)}</span> : null}</D>
            <D t="Red">Stellar {m.red}{m.ledger ? ` · ledger ${m.ledger}` : ""}</D>
            {m.cobro ? <D t="Cobro de origen">{soles(m.cobro)}</D> : null}
            <D t="Dirección de origen">{m.origen ? <Direccion valor={m.origen} /> : "—"}</D>
            <D t="Dirección de destino">{m.destino ? <Direccion valor={m.destino} /> : "—"}</D>
          </dl>
          {m.hash && (
            <div>
              <p className="font-label text-[11px] font-semibold uppercase tracking-wide text-pulso-on-surface-variant">Hash</p>
              <a className="cifras break-all text-pulso-primary underline" href={urlTx(m.hash)} target="_blank" rel="noopener noreferrer">{m.hash}</a>
              <p className="mt-1 text-pulso-on-surface-variant">Se abre en Stellar Expert (testnet).</p>
            </div>
          )}
          <div className="flex justify-end"><button className={botonSec} onClick={() => setVer(false)}>Cerrar</button></div>
        </div>
      </dialog>
    </span>
  );
}

function D({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-label text-[11px] font-semibold uppercase tracking-wide text-pulso-on-surface-variant">{t}</dt>
      <dd>{children}</dd>
    </div>
  );
}
