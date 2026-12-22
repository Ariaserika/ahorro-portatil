"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  aCentimos,
  calcularAporte,
  netoAportado,
  proyectar,
  soles,
  solesFino,
  type Movimiento,
} from "@/lib/ahorro";
import {
  contratoAhorro,
  crearKit,
  leerSaldos,
  registrarCreacion,
  type Kit,
} from "@/lib/cadena";
import { STELLAR, STROOPS_POR_CENTIMO } from "@/lib/stellar";
import { enviar } from "./enviar";
import { historial } from "./historial";

const tarjeta =
  "rounded-3xl border border-pulso-outline-variant bg-pulso-surface p-4 flex flex-col gap-3";
const titulo = "font-headline text-[22px] leading-7 font-semibold text-pulso-on-surface";
const campo =
  "w-full rounded-lg border border-pulso-outline-variant bg-pulso-surface-lowest px-3 py-2.5 cifras text-[15px] text-pulso-on-surface placeholder:text-pulso-outline";
const boton =
  "inline-flex w-full items-center justify-center gap-2 rounded-full bg-pulso-primary px-6 py-3.5 font-label text-[16px] font-semibold text-pulso-on-primary shadow-lg shadow-pulso-primary/20 cursor-pointer transition-opacity disabled:opacity-40 disabled:cursor-not-allowed";
const chip = (activo: boolean) =>
  `rounded-full py-2 cifras text-[13px] font-semibold cursor-pointer transition-colors ${
    activo
      ? "bg-pulso-primary-container text-pulso-on-primary-container border border-pulso-primary/50"
      : "bg-pulso-surface-high text-pulso-on-surface"
  }`;
const PORCENTAJES = [5, 10, 15, 20];

const aStroops = (centimos: number) => BigInt(centimos) * STROOPS_POR_CENTIMO;
const aCentimosNum = (stroops: bigint) => Number(stroops) / Number(STROOPS_POR_CENTIMO);
const urlTx = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

type Saldos = { disponible: bigint; ahorrado: bigint };

// La cuenta con passkey es la identidad: se recuerda en este navegador.
const CLAVE_CUENTA = "ahorro:cuenta";
const EVENTO_CUENTA = "ahorro:cuenta-cambio";

function suscribirCuenta(avisar: () => void) {
  window.addEventListener(EVENTO_CUENTA, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO_CUENTA, avisar);
    window.removeEventListener("storage", avisar);
  };
}

function recordarCuenta(contrato: string | null) {
  if (contrato) localStorage.setItem(CLAVE_CUENTA, contrato);
  else localStorage.removeItem(CLAVE_CUENTA);
  window.dispatchEvent(new Event(EVENTO_CUENTA));
}

export function Panel() {
  // null = todavía no se sabe (servidor); "" = no hay cuenta en este navegador
  const guardada = useSyncExternalStore(
    suscribirCuenta,
    () => localStorage.getItem(CLAVE_CUENTA) ?? "",
    () => null,
  );
  const cargando = guardada === null;
  const cuenta = guardada || null;
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const kitRef = useRef<Kit | null>(null);

  const recargarHistorial = useCallback(async () => {
    setMovimientos(cuenta ? await historial(cuenta) : []);
  }, [cuenta]);

  useEffect(() => {
    let activo = true;
    (cuenta ? historial(cuenta) : Promise.resolve([]))
      .then((m) => activo && setMovimientos(m))
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, [cuenta]);
  const [saldos, setSaldos] = useState<Saldos>();
  const [cobro, setCobro] = useState("");
  const [porcentaje, setPorcentaje] = useState(10);
  const [retiro, setRetiro] = useState("");
  const [mensual, setMensual] = useState("100");
  const [tasa, setTasa] = useState(4);
  const [anios, setAnios] = useState(10);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");

  const refrescar = useCallback(async () => {
    if (cuenta) setSaldos(await leerSaldos(cuenta));
  }, [cuenta]);

  // El saldo se lee de la cadena y se actualiza solo: así se ve crecer el rendimiento.
  useEffect(() => {
    if (!cuenta) return;
    let activo = true;
    const leer = () =>
      leerSaldos(cuenta)
        .then((s) => activo && setSaldos(s))
        .catch(() => {});
    leer();
    const reloj = setInterval(leer, 15_000);
    return () => {
      activo = false;
      clearInterval(reloj);
    };
  }, [cuenta]);

  async function ejecutar(accion: () => Promise<void>) {
    setOcupado(true);
    setError("");
    setAviso("");
    try {
      await accion();
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Algo salió mal.");
    } finally {
      setOcupado(false);
    }
  }

  async function kitConectado() {
    const kit = (kitRef.current ??= await crearKit());
    if (!kit.isConnected || kit.contractId !== cuenta) {
      const conectada = await kit.connectWallet({
        contractId: cuenta ?? undefined,
        prompt: true,
      });
      if (!conectada) throw new Error("No se encontró tu cuenta en este dispositivo.");
    }
    return kit;
  }

  const crear = () =>
    ejecutar(async () => {
      const kit = (kitRef.current ??= await crearKit());
      const nueva = await kit.createWallet(
        "Ahorro Portátil",
        "trabajador",
        { authenticatorSelection: { residentKey: "required" } },
      );
      if (!nueva.relayerPayload) throw new Error("No se pudo preparar la cuenta.");
      const envio = await enviar(nueva.relayerPayload.func, nueva.relayerPayload.auth);
      if (!envio.ok) throw new Error(envio.error);
      await registrarCreacion(nueva.credentialId, envio.hash);
      await kit.connectWallet({
        contractId: nueva.contractId,
        credentialId: nueva.credentialId,
      });
      recordarCuenta(nueva.contractId);
    });

  const entrar = () =>
    ejecutar(async () => {
      const kit = (kitRef.current ??= await crearKit());
      const conectada = await kit.connectWallet({ prompt: true });
      if (!conectada) throw new Error("No se encontró tu cuenta.");
      recordarCuenta(conectada.contractId);
    });

  const fondear = () =>
    ejecutar(async () => {
      const kit = await kitConectado();
      const resultado = await kit.fundWallet(STELLAR.tokenXlm);
      if (!resultado.success) throw new Error(resultado.error.message);
      await refrescar();
      setAviso("Listo: recibiste XLM de prueba.");
    });

  async function mover(
    operacion: "aportar" | "retirar",
    centimos: number,
    cobroCentimos?: number,
  ) {
    const kit = await kitConectado();
    const contrato = await contratoAhorro();
    const transaccion = await contrato[operacion]({
      trabajador: cuenta!,
      monto: aStroops(centimos),
    });
    await kit.sign(transaccion); // aquí se pide la huella
    const op = transaccion.built?.operations[0];
    if (op?.type !== "invokeHostFunction") throw new Error("Transacción inesperada.");
    const envio = await enviar(
      op.func.toXdr("base64"),
      (op.auth ?? []).map((a) => a.toXdr("base64")),
      cobroCentimos,
    );
    if (!envio.ok) throw new Error(envio.error);
    await Promise.all([refrescar(), recargarHistorial()]);
  }

  const cobroCentimos = aCentimos(cobro);
  const aporte = cobroCentimos ? calcularAporte(cobroCentimos, porcentaje) : 0;
  const retiroCentimos = aCentimos(retiro);
  const ahorradoCentimos = saldos ? aCentimosNum(saldos.ahorrado) : 0;
  const retiroValido =
    retiroCentimos !== null && saldos !== undefined && retiroCentimos <= ahorradoCentimos;
  const rendimiento = ahorradoCentimos - netoAportado(movimientos);

  function aportar(e: FormEvent) {
    e.preventDefault();
    if (!cobroCentimos || aporte <= 0) return;
    ejecutar(async () => {
      await mover("aportar", aporte, cobroCentimos);
      setCobro("");
      setAviso(`Ahorraste ${soles(aporte)}.`);
    });
  }

  function retirar(e: FormEvent) {
    e.preventDefault();
    if (!retiroCentimos || !retiroValido) return;
    ejecutar(async () => {
      await mover("retirar", retiroCentimos);
      setRetiro("");
      setAviso(`Retiraste ${soles(retiroCentimos)}.`);
    });
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6 flex flex-col gap-4">
      <p className="flex items-center gap-2 rounded-2xl bg-pulso-surface-high px-4 py-2.5 text-[14px] text-pulso-on-surface-variant">
        <span className="rounded-full bg-pulso-tertiary-container px-2.5 py-0.5 font-label text-[12px] font-semibold text-pulso-on-tertiary-container">
          Testnet
        </span>
        Red de pruebas: no hay dinero real. En esta demostración, 1 XLM equivale a S/ 1.
      </p>

      {error && (
        <p role="alert" className="rounded-2xl bg-pulso-error-container px-4 py-2.5 text-[14px] text-pulso-on-error-container">
          {error}
        </p>
      )}
      {aviso && (
        <p className="rounded-2xl bg-pulso-secondary-container px-4 py-2.5 text-[14px] text-pulso-on-secondary-container">
          {aviso}
        </p>
      )}

      {cargando ? (
        <p className="p-6 text-center text-pulso-on-surface-variant">Cargando tu ahorro…</p>
      ) : !cuenta ? (
        <section className="hero rounded-3xl p-6 flex flex-col items-center text-center gap-3 shadow-xl shadow-black/20">
          <span className="material-symbols-outlined anim-flota text-[40px]" aria-hidden="true">
            fingerprint
          </span>
          <h1 className="font-headline text-[28px] leading-[34px] font-bold">Activa tu ahorro</h1>
          <p className="max-w-md text-[14px] leading-5 opacity-90">
            Crea tu cuenta con huella o Face ID. No hay frases secretas que
            guardar, y el ahorro es tuyo aunque cambies de trabajo o de app.
          </p>
          <div className="flex w-full max-w-xs flex-col items-center gap-3">
            <button
              className="inline-flex w-full items-center justify-center rounded-full bg-pulso-surface-lowest px-6 py-3.5 font-label text-[16px] font-semibold text-pulso-primary shadow-lg shadow-black/20 cursor-pointer disabled:opacity-40"
              onClick={crear}
              disabled={ocupado}
            >
              {ocupado ? "Procesando…" : "Crear con huella"}
            </button>
            <button
              className="font-label text-[14px] font-semibold underline cursor-pointer disabled:opacity-40"
              onClick={entrar}
              disabled={ocupado}
            >
              Ya tengo una cuenta
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="hero rounded-3xl p-5 flex flex-col items-center text-center gap-2.5 shadow-xl shadow-black/20">
            <span className="inline-flex items-center rounded-full bg-pulso-secondary px-3.5 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary">
              Tu ahorro
            </span>
            <h1 className="cifras text-[32px] leading-[38px] sm:text-[42px] sm:leading-[48px] font-semibold">
              {saldos ? solesFino(ahorradoCentimos) : "…"}
            </h1>
            {saldos && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-full bg-pulso-secondary-container px-3 py-1 cifras text-[12px] font-semibold text-pulso-on-secondary-container">
                  Rendimiento +{solesFino(Math.max(rendimiento, 0), 6)}
                </span>
                <span className="rounded-full bg-pulso-surface-lowest/20 px-3 py-1 cifras text-[12px] font-semibold">
                  Disponible {solesFino(aCentimosNum(saldos.disponible), 2)}
                </span>
              </div>
            )}
            <p className="text-[12px] leading-4 opacity-80">
              Se lee directamente del contrato y crece solo, porque se presta en
              el pool de Blend.{" "}
              <a
                className="underline"
                href={`https://lab.stellar.org/r/testnet/contract/${STELLAR.contratoAhorro}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver contrato
              </a>
            </p>
            <div className="flex items-center gap-4">
              {saldos && saldos.disponible < BigInt(1_000_000) && (
                <button
                  className="font-label text-[14px] font-semibold underline cursor-pointer"
                  onClick={fondear}
                  disabled={ocupado}
                >
                  Pedir XLM de prueba
                </button>
              )}
              <button
                className="font-label text-[14px] font-semibold underline cursor-pointer opacity-80"
                onClick={() => {
                  kitRef.current?.disconnect().catch(() => {});
                  recordarCuenta(null);
                  setSaldos(undefined);
                }}
              >
                Salir de este navegador
              </button>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <form onSubmit={aportar} className={tarjeta}>
              <h2 className={titulo}>Registrar un cobro</h2>
              <label className="font-label text-[12px] font-semibold text-pulso-on-surface-variant flex flex-col gap-1">
                ¿Cuánto cobraste? (S/)
                <input
                  className={campo}
                  inputMode="decimal"
                  value={cobro}
                  onChange={(e) => setCobro(e.target.value)}
                  placeholder="25.00"
                />
              </label>
              <div>
                <p className="mb-2 font-label text-[12px] font-semibold text-pulso-on-surface-variant">
                  ¿Cuánto separar?
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {PORCENTAJES.map((p) => (
                    <button
                      type="button"
                      key={p}
                      className={chip(p === porcentaje)}
                      aria-pressed={p === porcentaje}
                      onClick={() => setPorcentaje(p)}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>
              <button className={boton} disabled={ocupado || aporte <= 0}>
                {ocupado ? "Procesando…" : aporte > 0 ? `Ahorrar ${soles(aporte)}` : "Ahorrar"}
              </button>
            </form>

            <form onSubmit={retirar} className={tarjeta}>
              <h2 className={titulo}>Retirar</h2>
              <label className="font-label text-[12px] font-semibold text-pulso-on-surface-variant flex flex-col gap-1">
                Monto (S/)
                <input
                  className={campo}
                  inputMode="decimal"
                  value={retiro}
                  onChange={(e) => setRetiro(e.target.value)}
                  placeholder="0.00"
                />
              </label>
              <p
                className={`text-[14px] ${
                  retiroCentimos && !retiroValido
                    ? "text-pulso-error"
                    : "text-pulso-on-surface-variant"
                }`}
              >
                {retiroCentimos && !retiroValido
                  ? "No tienes saldo suficiente."
                  : "Sin penalidad, cuando quieras."}
              </p>
              <button className={boton} disabled={ocupado || !retiroValido}>
                Retirar
              </button>
            </form>
          </div>

          <section className={tarjeta}>
            <h2 className={titulo}>Proyección</h2>
            <div className="grid gap-4 sm:grid-cols-3 font-label text-[12px] font-semibold text-pulso-on-surface-variant">
              <label className="flex flex-col gap-1">
                Aporte mensual (S/)
                <input
                  className={campo}
                  inputMode="decimal"
                  value={mensual}
                  onChange={(e) => setMensual(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span>
                  Rendimiento anual supuesto{" "}
                  <span className="cifras text-pulso-on-surface">{tasa}%</span>
                </span>
                <input
                  className="w-full accent-pulso-primary"
                  type="range"
                  min={0}
                  max={10}
                  value={tasa}
                  onChange={(e) => setTasa(Number(e.target.value))}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span>
                  Plazo <span className="cifras text-pulso-on-surface">{anios} años</span>
                </span>
                <input
                  className="w-full accent-pulso-primary"
                  type="range"
                  min={1}
                  max={40}
                  value={anios}
                  onChange={(e) => setAnios(Number(e.target.value))}
                />
              </label>
            </div>
            <p className="font-headline text-[32px] leading-[38px] font-bold text-pulso-on-surface cifras">
              {soles(
                proyectar(
                  Math.round(ahorradoCentimos),
                  aCentimos(mensual) ?? 0,
                  tasa / 100,
                  anios,
                ),
              )}
            </p>
            <p className="text-[14px] text-pulso-on-surface-variant">
              Es una estimación, no una promesa. El pool de prueba de Blend rinde
              cifras irreales; no las uses como referencia.
            </p>
          </section>
        </>
      )}

      <section className={tarjeta}>
        <h2 className={titulo}>Historial</h2>
        {movimientos.length === 0 ? (
          <p className="text-[14px] text-pulso-on-surface-variant">
            Aún no tienes movimientos. Registra tu primer cobro.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-pulso-outline-variant">
            {movimientos.map((m) => (
              <li key={m.id} className="flex justify-between gap-4 py-2.5 text-[14px]">
                <span className="text-pulso-on-surface">
                  {m.tipo === "aporte" ? "Aporte" : "Retiro"}
                  {m.cobro ? ` de un cobro de ${soles(m.cobro)}` : ""}
                  <span className="block text-[12px] text-pulso-on-surface-variant">
                    {new Date(m.fecha).toLocaleString("es-PE", {
                      timeZone: "America/Lima",
                    })}
                    {m.hash && (
                      <>
                        {" · "}
                        <a
                          className="text-pulso-primary underline"
                          href={urlTx(m.hash)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          verificar
                        </a>
                      </>
                    )}
                  </span>
                </span>
                <span
                  className={`cifras font-semibold whitespace-nowrap ${
                    m.tipo === "aporte" ? "text-pulso-secondary" : "text-pulso-tertiary"
                  }`}
                >
                  {m.tipo === "aporte" ? "+" : "−"} {soles(m.monto)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
