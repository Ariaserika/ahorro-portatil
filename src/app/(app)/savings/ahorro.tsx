"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Celebracion } from "@/components/celebracion";
import { Confirmar } from "@/components/confirmar";
import { boton, botonSec, campo, chip, etiqueta, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  MINIMO_MONTO_FIJO,
  aCentimos,
  calcularCobro,
  soles,
  solesFino,
} from "@/lib/ahorro";
import { contratoAhorro, crearKit, type Kit } from "@/lib/cadena";
import { celebracionesDe, progresoMeta, type Celebracion as Logro, type Constancia } from "@/lib/qoli";
import { STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { useQoli } from "@/lib/use-qoli";
import { useSaldo } from "@/lib/use-saldo";
import { enviar } from "../../enviar";

const PORCENTAJES = [5, 10, 15];
const MONTOS = [1, 5, 10, 20, 50];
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

export function Ahorro(p: {
  cuenta: string;
  aportado: number;
  retirado: number;
  meta: number | null;
  constancia: Constancia;
  montoInicial: string;
}) {
  const router = useRouter();
  const avisar = useToast();
  const { saldos, fallo, refrescar } = useSaldo(p.cuenta);
  const kitRef = useRef<Kit | null>(null);

  const [modo, setModo] = useState<"cobro" | "monto">(p.montoInicial ? "monto" : "cobro");
  const [cobro, setCobro] = useState("");
  const [porcentaje, setPorcentaje] = useState(10);
  const [redondeo, setRedondeo] = useState(false);
  const [diaBueno, setDiaBueno] = useState(false);
  const [monto, setMonto] = useState(p.montoInicial);
  const [retiro, setRetiro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [logros, setLogros] = useState<Logro[]>([]);

  // Next conserva el estado de la página al salir: al volver, el aporte rápido debe traer su monto.
  const { montoInicial } = p;
  useEffect(() => () => setMonto(montoInicial), [montoInicial]);

  const ahorrado = saldos ? aCent(saldos.ahorrado) : 0;
  const cobroC = aCentimos(cobro);
  const montoC = aCentimos(monto);
  const calculo = calcularCobro(cobroC ?? 0, { porcentaje, redondeo, diaBueno });
  const montoBajo = modo === "monto" && montoC !== null && montoC < MINIMO_MONTO_FIJO;
  const aporte = modo === "cobro" ? calculo.total : montoBajo ? 0 : (montoC ?? 0);
  const retiroC = aCentimos(retiro);
  const disponibleC = saldos ? aCent(saldos.disponible) : 0;
  const aporteValido = aporte > 0 && (!saldos || aporte <= disponibleC);
  const retiroValido = retiroC !== null && saldos !== undefined && retiroC <= ahorrado;
  const { oficio, trajes, poner } = useQoli(p.cuenta, progresoMeta(ahorrado, p.meta));
  const rendimiento = ahorrado - (p.aportado - p.retirado);

  const esRetiro = pendiente?.operacion === "retirar";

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
          : await contrato[pendiente.operacion]({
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
        const despues = ahorrado + pendiente.centimos;
        // Sin el saldo previo no se sabe si cambió de etapa ni cuánto tiene: no se celebra a ciegas.
        if (saldos) setLogros(celebracionesDe({ trajes, antes: ahorrado, despues, meta: p.meta, constancia: p.constancia, regla: oficio.constancia }));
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
      <section aria-label="Tu saldo" className="hero flex flex-col gap-4 rounded-3xl p-5 shadow-lg shadow-pulso-primary-container/20 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-label text-[12px] font-semibold opacity-90">Saldo ahorrado</p>
          <p className="cifras text-[32px] leading-[42px] font-semibold sm:text-[40px] sm:leading-[48px]">
            {saldos ? solesFino(ahorrado) : fallo ? "—" : "…"}
          </p>
          <p className="text-[12px] opacity-90">
            {fallo ? "No pudimos leer la red; reintentamos solos." : "Con rendimiento, leído del contrato"}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-white/25 bg-white/15 px-3 py-2">
            <dt className="font-label text-[12px] font-semibold">Rendimiento</dt>
            <dd className="cifras text-[15px] font-semibold">{saldos ? `+${solesFino(Math.max(rendimiento, 0), 6)}` : "…"}</dd>
          </div>
          <div className="rounded-lg border border-white/25 bg-white/15 px-3 py-2">
            <dt className="font-label text-[12px] font-semibold">Para aportar</dt>
            <dd className="cifras text-[15px] font-semibold">{saldos ? solesFino(disponibleC, 2) : "…"}</dd>
            {saldos && saldos.disponible < BigInt(1_000_000) && (
              <dd>
                <button type="button" className="cursor-pointer text-left font-label text-[12px] font-semibold underline" onClick={fondear} disabled={ocupado}>
                  Pedir XLM de prueba
                </button>
              </dd>
            )}
          </div>
        </dl>
      </section>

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
                  <input type="checkbox" className="h-4 w-4 accent-pulso-primary" checked={redondeo} onChange={(e) => setRedondeo(e.target.checked)} />
                  Redondear al siguiente múltiplo de S/ 10
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-[14px] text-pulso-on-surface">
                  <input type="checkbox" className="h-4 w-4 accent-pulso-primary" checked={diaBueno} onChange={(e) => setDiaBueno(e.target.checked)} />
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
          <button type="button" className={`${botonSec} self-start`} disabled={!saldos} onClick={() => setRetiro((Math.floor(ahorrado) / 100).toFixed(2))}>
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
        titulo={esRetiro ? "Confirmar retiro" : "Confirmar depósito"}
        confirmar={esRetiro ? "Firmar y retirar" : "Firmar y depositar"}
        ocupado={ocupado}
        alCancelar={() => setPendiente(null)}
        alConfirmar={ejecutar}
      >
        <p>
          {esRetiro ? "Vas a retirar" : "Vas a depositar"}{" "}
          <strong className="cifras text-pulso-on-surface">{soles(pendiente?.centimos ?? 0)}</strong>{" "}
          {esRetiro ? "a tu cuenta" : "a tu ahorro"}. Te pediremos tu huella o Face ID, y solo lo daremos por hecho cuando la red Stellar lo confirme.
        </p>
      </Confirmar>

      <Celebracion
        oficio={oficio}
        datos={pendiente ? null : (logros[0] ?? null)}
        alCerrar={() => setLogros((l) => l.slice(1))}
        alEquipar={(d) => {
          poner(d.traje.id);
          setLogros([]);
          router.push("/qoli");
        }}
      />
    </>
  );
}
