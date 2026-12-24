"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Confirmar } from "@/components/confirmar";
import { Aviso, Kpi, boton, botonSec, campo, etiqueta, fechaLima, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  MINIMO_MONTO_FIJO,
  aCentimos,
  calcularCobro,
  soles,
  solesFino,
} from "@/lib/ahorro";
import { contratoAhorro, crearKit, type Kit } from "@/lib/cadena";
import { PORCENTAJE_EMERGENCIA, STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";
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

const TEXTOS = {
  aportar: { exito: (c: number) => `Aporte de ${soles(c)}` },
  deposit_split: { exito: (c: number) => `Aporte de ${soles(c)}` },
  retirar_emergencia: { exito: (c: number) => `Retiro de ${soles(c)} de Emergencia` },
  solicitar_retiro: { exito: (c: number) => `Solicitud de retiro de ${soles(c)}` },
  cancelar_retiro: { exito: () => "Cancelación del retiro" },
  completar_retiro: { exito: (c: number) => `Retiro de ${soles(c)} de Futuro` },
  retiro_urgente: { exito: (c: number) => `Retiro urgente de ${soles(c)}` },
} as const;

const CONFIRMACION = {
  aportar: { titulo: "Confirmar depósito", boton: "Firmar y depositar", texto: (m: string) => `Vas a depositar ${m} a tu ahorro: el 30% a Emergencia y el 70% a Futuro.` },
  deposit_split: { titulo: "Confirmar depósito", boton: "Firmar y depositar", texto: (m: string) => `Vas a depositar ${m} a tu ahorro: el 30% a Emergencia y el 70% a Futuro.` },
  retirar_emergencia: { titulo: "Confirmar retiro", boton: "Firmar y retirar", texto: (m: string) => `Vas a retirar ${m} de Emergencia a tu cuenta.` },
  solicitar_retiro: { titulo: "Solicitar retiro de Futuro", boton: "Firmar y solicitar", texto: (m: string) => `Vas a solicitar ${m} de Futuro. No se paga ahora: podrás completarlo pasadas 24 horas, y hasta entonces puedes cancelarlo.` },
  cancelar_retiro: { titulo: "Cancelar solicitud", boton: "Firmar y cancelar", texto: () => "Se anulará tu solicitud. El dinero sigue en Futuro y podrás pedir otra." },
  completar_retiro: { titulo: "Completar retiro", boton: "Firmar y retirar", texto: (m: string) => `Pasaron las 24 horas: vas a retirar ${m} de Futuro a tu cuenta.` },
  retiro_urgente: { titulo: "Usar el comodín de urgencia", boton: "Usar el comodín", texto: (m: string) => `Vas a retirar ${m} de Futuro ahora mismo. El comodín no se recupera hasta dentro de 180 días y, si tenías una solicitud pendiente, se anula.` },
} as const;

type Pendiente =
  | { operacion: "aportar"; centimos: number }
  | {
      operacion: "deposit_split";
      centimos: number; // total que se depositará
      cobro: number;
      porcentaje: number;
      extra: number;
    }
  | { operacion: "retirar_emergencia" | "solicitar_retiro" | "completar_retiro" | "retiro_urgente"; centimos: number }
  | { operacion: "cancelar_retiro"; centimos: number };

const AVISO_ESPERA =
  "El 30% de cada aporte (Emergencia) lo puedes retirar cuando quieras. El 70% restante (Futuro) está protegido: para retirarlo debes solicitarlo y esperar 24 horas, y luego volver a confirmar con tu passkey.";

function cuentaRegresiva(ms: number) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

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
  const [retiroEmergencia, setRetiroEmergencia] = useState("");
  const [retiroFuturo, setRetiroFuturo] = useState("");
  const [urgente, setUrgente] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());

  const ahorrado = saldos ? aCent(saldos.ahorrado) : 0;
  const cobroC = aCentimos(cobro);
  const montoC = aCentimos(monto);
  const calculo = calcularCobro(cobroC ?? 0, { porcentaje, redondeo, diaBueno });
  const montoBajo = modo === "monto" && montoC !== null && montoC < MINIMO_MONTO_FIJO;
  const aporte = modo === "cobro" ? calculo.total : montoBajo ? 0 : (montoC ?? 0);
  const repartoEmergencia = Math.floor((aporte * PORCENTAJE_EMERGENCIA) / 100);
  const disponibleC = saldos ? aCent(saldos.disponible) : 0;
  const aporteValido = aporte > 0 && (!saldos || aporte <= disponibleC);
  const rendimiento = ahorrado - (p.aportado - p.retirado);

  const emergenciaC = saldos ? aCent(saldos.emergencia) : 0;
  const futuroC = saldos ? aCent(saldos.futuro) : 0;
  const emergenciaMonto = aCentimos(retiroEmergencia);
  const futuroMonto = aCentimos(retiroFuturo);
  const urgenteMonto = aCentimos(urgente);
  const emergenciaValido = emergenciaMonto !== null && emergenciaMonto <= emergenciaC;
  const futuroValido = futuroMonto !== null && futuroMonto <= futuroC;
  const urgenteValido = urgenteMonto !== null && urgenteMonto <= futuroC;

  const solicitudC = saldos ? aCent(saldos.solicitudMonto) : 0;
  const haySolicitud = solicitudC > 0;
  const faltaMs = saldos ? saldos.solicitudDesdeMs - ahora : 0;
  const solicitudLista = haySolicitud && faltaMs <= 0;
  const comodinLibre = !saldos || saldos.comodinDesdeMs <= ahora;

  // El reloj corre solo mientras haya una espera o un comodín por recuperar.
  const necesitaReloj = haySolicitud || (saldos !== undefined && saldos.comodinDesdeMs > 0);
  useEffect(() => {
    if (!necesitaReloj) return;
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(reloj);
  }, [necesitaReloj]);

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
      const monto = aStroops(pendiente.centimos);
      let tx;
      switch (pendiente.operacion) {
        case "deposit_split":
          tx = await contrato.deposit_split({
            trabajador: p.cuenta,
            amount: aStroops(pendiente.cobro),
            percentage: pendiente.porcentaje,
            extra: aStroops(pendiente.extra),
          });
          break;
        case "cancelar_retiro":
          tx = await contrato.cancelar_retiro({ trabajador: p.cuenta });
          break;
        default:
          tx = await contrato[pendiente.operacion]({ trabajador: p.cuenta, monto });
      }
      await kit.sign(tx); // aquí se pide la huella
      const op = tx.built?.operations[0];
      if (op?.type !== "invokeHostFunction") throw new Error("Transacción inesperada.");
      const envio = await enviar(
        op.func.toXdr("base64"),
        (op.auth ?? []).map((a) => a.toXdr("base64")),
      );
      // Solo se celebra lo que la red confirmó.
      if (!envio.ok) throw new Error(envio.error);
      avisar("ok", `${TEXTOS[pendiente.operacion].exito(pendiente.centimos)} confirmado en Stellar.`);
      setCobro("");
      setMonto("");
      setRetiroEmergencia("");
      setRetiroFuturo("");
      setUrgente("");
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
  function pedirRetiro(e: FormEvent, operacion: "retirar_emergencia" | "solicitar_retiro" | "retiro_urgente") {
    e.preventDefault();
    const c = operacion === "retirar_emergencia" ? emergenciaMonto : operacion === "solicitar_retiro" ? futuroMonto : urgenteMonto;
    const valido = operacion === "retirar_emergencia" ? emergenciaValido : operacion === "solicitar_retiro" ? futuroValido : urgenteValido;
    if (!c || !valido) return;
    setPendiente({ operacion, centimos: c });
  }

  const kpi = (
      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi icono="savings" etiqueta="Saldo ahorrado" valor={saldos ? solesFino(ahorrado) : fallo ? "—" : "…"} nota="Emergencia + Futuro, con rendimiento" />
        <Kpi icono="trending_up" etiqueta="Rendimiento generado" valor={saldos ? `+${solesFino(Math.max(rendimiento, 0), 6)}` : "…"} nota="Saldo menos lo aportado neto; ambos bolsillos rinden igual" />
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
  );


  return (
    <>
      {kpi}

      <Aviso>{AVISO_ESPERA}</Aviso>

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
          {aporte > 0 && (
            <p className="text-[14px] text-pulso-on-surface-variant">
              Se reparte: <strong className="cifras text-pulso-on-surface">{soles(repartoEmergencia)}</strong> a Emergencia
              (disponible ya) y <strong className="cifras text-pulso-on-surface">{soles(aporte - repartoEmergencia)}</strong>{" "}
              a Futuro (retiro con 24 horas de espera).
            </p>
          )}
          <button className={`${boton} w-full`} disabled={ocupado || !aporteValido}>
            {aporte > 0 ? `Depositar ${soles(aporte)}` : "Depositar"}
          </button>
        </form>

        <div className="flex flex-col gap-4">
          <form onSubmit={(e) => pedirRetiro(e, "retirar_emergencia")} className={tarjeta}>
            <div className="flex items-start justify-between gap-2">
              <h2 className={titulo}>Emergencia</h2>
              <span className="cifras text-[22px] font-semibold text-pulso-on-surface">{saldos ? solesFino(emergenciaC, 4) : "…"}</span>
            </div>
            <p className="text-[14px] text-pulso-on-surface-variant">Retiro inmediato. Llega a tu cuenta apenas la red lo confirma.</p>
            <label className={`${etiqueta} flex flex-col gap-1`}>
              Monto (S/)
              <input className={`${campo} cifras`} inputMode="decimal" value={retiroEmergencia} onChange={(e) => setRetiroEmergencia(e.target.value)} placeholder="0.00" />
            </label>
            <button type="button" className={`${botonSec} self-start`} disabled={!saldos} onClick={() => setRetiroEmergencia((Math.floor(emergenciaC) / 100).toFixed(2))}>
              Retirar todo Emergencia
            </button>
            {emergenciaMonto !== null && !emergenciaValido && <p className="text-[14px] text-pulso-error">No tienes tanto en Emergencia.</p>}
            <button className={`${boton} w-full`} disabled={ocupado || !emergenciaValido}>
              Retirar de Emergencia
            </button>
          </form>

          <form onSubmit={(e) => pedirRetiro(e, "solicitar_retiro")} className={tarjeta}>
            <div className="flex items-start justify-between gap-2">
              <h2 className={titulo}>Futuro</h2>
              <span className="cifras text-[22px] font-semibold text-pulso-on-surface">{saldos ? solesFino(futuroC, 4) : "…"}</span>
            </div>
            {haySolicitud ? (
              <>
                <p className="text-[14px] text-pulso-on-surface-variant">
                  Solicitaste retirar <strong className="cifras text-pulso-on-surface">{soles(solicitudC)}</strong>. Ese dinero sigue generando rendimiento mientras esperas.
                </p>
                <p className="cifras text-[28px] font-semibold text-pulso-on-surface" aria-live="off">
                  {solicitudLista ? "Listo para completar" : cuentaRegresiva(faltaMs)}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" className={botonSec} disabled={ocupado} onClick={() => setPendiente({ operacion: "cancelar_retiro", centimos: Math.round(solicitudC) })}>
                    Cancelar solicitud
                  </button>
                  <button type="button" className={boton} disabled={ocupado || !solicitudLista} onClick={() => setPendiente({ operacion: "completar_retiro", centimos: Math.round(solicitudC) })}>
                    Completar retiro
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[14px] text-pulso-on-surface-variant">Para retirar del Futuro, pídelo y espera 24 horas. Podrás cancelarlo en cualquier momento.</p>
                <label className={`${etiqueta} flex flex-col gap-1`}>
                  Monto (S/)
                  <input className={`${campo} cifras`} inputMode="decimal" value={retiroFuturo} onChange={(e) => setRetiroFuturo(e.target.value)} placeholder="0.00" />
                </label>
                {futuroMonto !== null && !futuroValido && <p className="text-[14px] text-pulso-error">No tienes tanto en Futuro.</p>}
                <button className={`${boton} w-full`} disabled={ocupado || !futuroValido}>
                  Solicitar retiro
                </button>
              </>
            )}
          </form>

          <form onSubmit={(e) => pedirRetiro(e, "retiro_urgente")} className={tarjeta}>
            <h2 className={titulo}>Comodín de urgencia</h2>
            <p className="text-[14px] text-pulso-on-surface-variant">
              Retira del Futuro sin esperar, una vez cada 180 días.{" "}
              {comodinLibre
                ? "Está disponible."
                : `Podrás usarlo de nuevo el ${fechaLima(new Date(saldos?.comodinDesdeMs ?? 0).toISOString(), false)}.`}
            </p>
            <label className={`${etiqueta} flex flex-col gap-1`}>
              Monto (S/)
              <input className={`${campo} cifras`} inputMode="decimal" value={urgente} onChange={(e) => setUrgente(e.target.value)} placeholder="0.00" disabled={!comodinLibre} />
            </label>
            {urgenteMonto !== null && !urgenteValido && <p className="text-[14px] text-pulso-error">No tienes tanto en Futuro.</p>}
            <button className={`${botonSec} w-full`} disabled={ocupado || !comodinLibre || !urgenteValido}>
              Usar el comodín
            </button>
          </form>
        </div>
      </div>

      <Confirmar
        abierto={pendiente !== null}
        titulo={pendiente ? CONFIRMACION[pendiente.operacion].titulo : ""}
        confirmar={pendiente ? CONFIRMACION[pendiente.operacion].boton : ""}
        peligro={pendiente?.operacion === "retiro_urgente"}
        ocupado={ocupado}
        alCancelar={() => setPendiente(null)}
        alConfirmar={ejecutar}
      >
        {pendiente && (
          <p>
            {CONFIRMACION[pendiente.operacion].texto(soles(pendiente.centimos))} Te pediremos tu huella o Face ID, y solo lo daremos por hecho cuando la red Stellar lo confirme.
          </p>
        )}
      </Confirmar>
    </>
  );
}
