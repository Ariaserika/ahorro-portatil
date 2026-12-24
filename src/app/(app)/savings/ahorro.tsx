"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Confirmar } from "@/components/confirmar";
import { Kpi, boton, botonSec, campo, etiqueta, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  MINIMO_MONTO_FIJO,
  aCentimos,
  calcularCobro,
  soles,
  solesFino,
} from "@/lib/ahorro";
import { contratoAhorro, crearKit, type Kit } from "@/lib/cadena";
import { STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useSaldo } from "@/lib/use-saldo";
import { enviar } from "../../enviar";

const PORCENTAJES = [5, 10, 15];
const MONTOS = [1, 5, 10, 20, 50];
const chip = (activo: boolean) =>
  `rounded-full py-2 cifras text-[13px] font-semibold cursor-pointer transition-colors ${
    activo
      ? "bg-pulso-primary-container text-pulso-on-primary-container border border-pulso-primary/50"
      : "bg-pulso-surface-high text-pulso-on-surface"
  }`;
const aStroops = (c: number) => BigInt(c) * STROOPS_POR_CENTIMO;
const aCent = (s: bigint) => Number(s) / Number(STROOPS_POR_CENTIMO);

type Pendiente =
  | { operacion: "aportar"; centimos: number }
  | {
      operacion: "deposit_split";
      centimos: number; // total que se depositará
      cobro: number;
      porcentaje: number;
      extra: number;
    }
  | { operacion: "retirar"; centimos: number };

export function Ahorro(p: { cuenta: string; aportado: number; retirado: number }) {
  const router = useRouter();
  const avisar = useToast();
  const { saldos, fallo, refrescar } = useSaldo(p.cuenta);
  const kitRef = useRef<Kit | null>(null);

  const [modo, setModo] = useState<"cobro" | "monto">("cobro");
  const [cobro, setCobro] = useState("");
  const [porcentaje, setPorcentaje] = useState(10);
  const [redondeo, setRedondeo] = useState(false);
  const [diaBueno, setDiaBueno] = useState(false);
  const [monto, setMonto] = useState("");
  const [retiro, setRetiro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);

  const ahorrado = saldos ? aCent(saldos.ahorrado) : 0;
  const cobroC = aCentimos(cobro);
  const montoC = aCentimos(monto);
  const calculo = calcularCobro(cobroC ?? 0, { porcentaje, redondeo, diaBueno });
  const montoBajo = modo === "monto" && montoC !== null && montoC < MINIMO_MONTO_FIJO;
  const aporte = modo === "cobro" ? calculo.total : montoBajo ? 0 : (montoC ?? 0);
  const retiroC = aCentimos(retiro);
  const disponibleC = saldos ? aCent(saldos.disponible) : 0;
  const aporteValido = aporte > 0 && (!saldos || aporte <= disponibleC);
  // Provisional: hasta que la interfaz tenga bolsillos, el retiro sale de Emergencia.
  const emergenciaC = saldos ? aCent(saldos.emergencia) : 0;
  const retiroValido = retiroC !== null && saldos !== undefined && retiroC <= emergenciaC;
  const rendimiento = ahorrado - (p.aportado - p.retirado);

  async function kitConectado() {
    const kit = (kitRef.current ??= await crearKit());
    if (!kit.isConnected || kit.contractId !== p.cuenta) {
      const c = await kit.connectWallet({ contractId: p.cuenta, prompt: true });
      if (!c) throw new Error("No se encontró tu passkey en este dispositivo.");
    }
    return kit;
  }

  const mensaje = (e: unknown) =>
    e instanceof DOMException && e.name === "NotAllowedError"
      ? "Cancelaste la verificación."
      : e instanceof Error
        ? e.message
        : "Algo salió mal.";

  async function fondear() {
    setOcupado(true);
    try {
      const kit = await kitConectado();
      const r = await kit.fundWallet(STELLAR.tokenXlm);
      if (!r.success) throw new Error(r.error.message);
      await refrescar();
      avisar("ok", "Listo: recibiste XLM de prueba.");
    } catch (e) {
      avisar("error", mensaje(e));
    } finally {
      setOcupado(false);
    }
  }

  async function ejecutar() {
    if (!pendiente) return;
    setOcupado(true);
    try {
      const kit = await kitConectado();
      const contrato = await contratoAhorro();
      const tx =
        pendiente.operacion === "deposit_split"
          ? await contrato.deposit_split({
              trabajador: p.cuenta,
              amount: aStroops(pendiente.cobro),
              percentage: pendiente.porcentaje,
              extra: aStroops(pendiente.extra),
            })
          : await contrato[pendiente.operacion === "retirar" ? "retirar_emergencia" : pendiente.operacion]({
              trabajador: p.cuenta,
              monto: aStroops(pendiente.centimos),
            });
      await kit.sign(tx); // aquí se pide la huella
      const op = tx.built?.operations[0];
      if (op?.type !== "invokeHostFunction") throw new Error("Transacción inesperada.");
      const envio = await enviar(
        op.func.toXdr("base64"),
        (op.auth ?? []).map((a) => a.toXdr("base64")),
      );
      // Solo se celebra lo que la red confirmó.
      if (!envio.ok) throw new Error(envio.error);
      avisar(
        "ok",
        pendiente.operacion !== "retirar"
          ? `Aporte de ${soles(pendiente.centimos)} confirmado en Stellar.`
          : `Retiro de ${soles(pendiente.centimos)} confirmado en Stellar.`,
      );
      if (pendiente.operacion !== "retirar") {
        setCobro("");
        setMonto("");
      } else setRetiro("");
      setPendiente(null);
      await refrescar();
      router.refresh();
    } catch (e) {
      avisar("error", mensaje(e));
      router.refresh(); // el movimiento pudo quedar anotado como fallido: se ve en el estado
    } finally {
      setOcupado(false);
      setPendiente(null);
    }
  }

  function pedirAporte(e: FormEvent) {
    e.preventDefault();
    if (!aporteValido) return;
    if (modo === "cobro" && cobroC) {
      setPendiente({
        operacion: "deposit_split",
        centimos: calculo.total,
        cobro: cobroC,
        porcentaje: calculo.porcentaje,
        extra: calculo.extra,
      });
    } else {
      setPendiente({ operacion: "aportar", centimos: aporte });
    }
  }
  function pedirRetiro(e: FormEvent) {
    e.preventDefault();
    if (!retiroC || !retiroValido) return;
    setPendiente({ operacion: "retirar", centimos: retiroC });
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi icono="savings" etiqueta="Saldo ahorrado" valor={saldos ? solesFino(ahorrado) : fallo ? "—" : "…"} nota="Con rendimiento, leído del contrato" />
        <Kpi icono="trending_up" etiqueta="Rendimiento generado" valor={saldos ? `+${solesFino(Math.max(rendimiento, 0), 6)}` : "…"} nota="Saldo menos lo aportado neto" />
        <Kpi
          icono="account_balance_wallet"
          etiqueta="Disponible para aportar"
          valor={saldos ? solesFino(disponibleC, 2) : "…"}
          nota={
            saldos && saldos.disponible < BigInt(1_000_000) ? (
              <button className="cursor-pointer font-semibold text-pulso-primary underline" onClick={fondear} disabled={ocupado}>
                Pedir XLM de prueba
              </button>
            ) : (
              "XLM de prueba en tu cuenta"
            )
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={pedirAporte} className={tarjeta}>
          <h2 className={titulo}>Registrar cobro</h2>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Cómo calcular el aporte">
            <button type="button" className={chip(modo === "cobro")} aria-pressed={modo === "cobro"} onClick={() => setModo("cobro")}>
              % de un cobro
            </button>
            <button type="button" className={chip(modo === "monto")} aria-pressed={modo === "monto"} onClick={() => setModo("monto")}>
              Monto fijo
            </button>
          </div>
          {modo === "cobro" ? (
            <>
              <label className={`${etiqueta} flex flex-col gap-1`}>
                ¿Cuánto cobraste? (S/)
                <input className={`${campo} cifras`} inputMode="decimal" value={cobro} onChange={(e) => setCobro(e.target.value)} placeholder="25.00" />
              </label>
              <div>
                <p className={`${etiqueta} mb-2`}>¿Cuánto separar?</p>
                <div className="grid grid-cols-3 gap-2">
                  {PORCENTAJES.map((x) => (
                    <button type="button" key={x} className={chip(x === porcentaje)} aria-pressed={x === porcentaje} onClick={() => setPorcentaje(x)}>
                      {x}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-[14px] text-pulso-on-surface">
                  <input type="checkbox" checked={redondeo} onChange={(e) => setRedondeo(e.target.checked)} />
                  Redondear al siguiente múltiplo de S/ 10
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[14px] text-pulso-on-surface">
                  <input type="checkbox" checked={diaBueno} onChange={(e) => setDiaBueno(e.target.checked)} />
                  Día bueno: separar el doble ({porcentaje * 2}%)
                </label>
              </div>
              {calculo.total > 0 && (
                <p className="cifras text-[14px] text-pulso-on-surface-variant">
                  {calculo.porcentaje}% de {soles(cobroC ?? 0)} = {soles(calculo.base)}
                  {calculo.extra > 0 && ` + ${soles(calculo.extra)} de redondeo`} ={" "}
                  <strong className="text-pulso-on-surface">{soles(calculo.total)}</strong>
                </p>
              )}
            </>
          ) : (
            <>
              <label className={`${etiqueta} flex flex-col gap-1`}>
                Monto a depositar (S/)
                <input className={`${campo} cifras`} inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="10.00" />
              </label>
              <div className="grid grid-cols-5 gap-2">
                {MONTOS.map((x) => (
                  <button type="button" key={x} className={chip(montoC === x * 100)} onClick={() => setMonto(String(x))}>
                    S/ {x}
                  </button>
                ))}
              </div>
            </>
          )}
          {montoBajo && <p className="text-[14px] text-pulso-error">El monto mínimo es S/ 1.</p>}
          {aporte > 0 && saldos && aporte > disponibleC && (
            <p className="text-[14px] text-pulso-error">No tienes XLM de prueba suficientes para este aporte.</p>
          )}
          <button className={`${boton} w-full`} disabled={ocupado || !aporteValido}>
            {aporte > 0 ? `Depositar ${soles(aporte)}` : "Depositar"}
          </button>
        </form>

        <form onSubmit={pedirRetiro} className={tarjeta}>
          <h2 className={titulo}>Retirar</h2>
          <label className={`${etiqueta} flex flex-col gap-1`}>
            Monto (S/)
            <input className={`${campo} cifras`} inputMode="decimal" value={retiro} onChange={(e) => setRetiro(e.target.value)} placeholder="0.00" />
          </label>
          <button type="button" className={`${botonSec} self-start`} disabled={!saldos} onClick={() => setRetiro((Math.floor(emergenciaC) / 100).toFixed(2))}>
            Retirar todo lo disponible
          </button>
          <p className={`text-[14px] ${retiroC && !retiroValido ? "text-pulso-error" : "text-pulso-on-surface-variant"}`}>
            {retiroC && !retiroValido ? "No tienes saldo suficiente." : "Sin penalidad, cuando quieras. El dinero llega a tu cuenta apenas la red lo confirma."}
          </p>
          <button className={`${boton} w-full`} disabled={ocupado || !retiroValido}>
            Solicitar retiro
          </button>
        </form>
      </div>

      <Confirmar
        abierto={pendiente !== null}
        titulo={pendiente?.operacion === "aportar" ? "Confirmar depósito" : "Confirmar retiro"}
        confirmar={pendiente?.operacion === "aportar" ? "Firmar y depositar" : "Firmar y retirar"}
        ocupado={ocupado}
        alCancelar={() => setPendiente(null)}
        alConfirmar={ejecutar}
      >
        <p>
          {pendiente?.operacion === "aportar" ? "Vas a depositar" : "Vas a retirar"}{" "}
          <strong className="cifras text-pulso-on-surface">{soles(pendiente?.centimos ?? 0)}</strong>{" "}
          {pendiente?.operacion === "aportar" ? "a tu ahorro" : "a tu cuenta"}. Te pediremos tu huella o Face ID, y solo lo daremos por hecho cuando la red Stellar lo confirme.
        </p>
      </Confirmar>
    </>
  );
}
