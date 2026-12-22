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

const tarjeta = "rounded-2xl border border-foreground/15 p-5 flex flex-col gap-3";
const campo =
  "w-full rounded-lg border border-foreground/20 bg-transparent px-3 py-2";
const boton =
  "rounded-full bg-[#6c47ff] text-white font-medium h-11 px-5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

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
      <p className="rounded-lg bg-amber-500/15 px-4 py-2 text-sm">
        Red de pruebas de Stellar: no hay dinero real. Para la demostración, 1 XLM
        de prueba equivale a S/ 1.
      </p>

      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
      {aviso && <p className="text-sm text-green-600">{aviso}</p>}

      {cargando ? (
        <p className="p-6 text-center">Cargando tu ahorro…</p>
      ) : !cuenta ? (
        <section className={tarjeta}>
          <h1 className="font-semibold">Activa tu ahorro</h1>
          <p className="text-sm opacity-70">
            Crea tu cuenta con huella o Face ID. No hay frases secretas que
            guardar, y el ahorro es tuyo aunque cambies de trabajo o de app.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button className={boton} onClick={crear} disabled={ocupado}>
              {ocupado ? "Procesando…" : "Crear con huella"}
            </button>
            <button className="underline cursor-pointer" onClick={entrar} disabled={ocupado}>
              Ya tengo una cuenta
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className={tarjeta}>
            <h1 className="text-sm opacity-70">Tu ahorro</h1>
            <p className="text-4xl font-semibold">
              {saldos ? solesFino(ahorradoCentimos) : "…"}
            </p>
            {saldos && (
              <p className="text-sm opacity-80">
                Rendimiento ganado:{" "}
                <strong>{solesFino(rendimiento, 6)}</strong> · Disponible para
                aportar: {solesFino(aCentimosNum(saldos.disponible), 2)}
              </p>
            )}
            <p className="text-xs opacity-60">
              El saldo se lee directamente del contrato y crece solo, porque se
              presta en el pool de Blend.{" "}
              <a
                className="underline"
                href={`https://lab.stellar.org/r/testnet/contract/${STELLAR.contratoAhorro}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver contrato
              </a>
            </p>
            {saldos && saldos.disponible < BigInt(1_000_000) && (
              <button className="underline text-sm w-fit cursor-pointer" onClick={fondear} disabled={ocupado}>
                Pedir XLM de prueba
              </button>
            )}
            <button
              className="underline text-sm w-fit cursor-pointer opacity-70"
              onClick={() => {
                kitRef.current?.disconnect().catch(() => {});
                recordarCuenta(null);
                setSaldos(undefined);
              }}
            >
              Salir de este navegador
            </button>
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <form onSubmit={aportar} className={tarjeta}>
              <h2 className="font-semibold">Registrar un cobro</h2>
              <label className="text-sm">
                ¿Cuánto cobraste? (S/)
                <input
                  className={campo}
                  inputMode="decimal"
                  value={cobro}
                  onChange={(e) => setCobro(e.target.value)}
                  placeholder="25.00"
                />
              </label>
              <label className="text-sm">
                Separar {porcentaje}%
                <input
                  className="w-full"
                  type="range"
                  min={1}
                  max={30}
                  value={porcentaje}
                  onChange={(e) => setPorcentaje(Number(e.target.value))}
                />
              </label>
              <button className={boton} disabled={ocupado || aporte <= 0}>
                {ocupado ? "Procesando…" : aporte > 0 ? `Ahorrar ${soles(aporte)}` : "Ahorrar"}
              </button>
            </form>

            <form onSubmit={retirar} className={tarjeta}>
              <h2 className="font-semibold">Retirar</h2>
              <label className="text-sm">
                Monto (S/)
                <input
                  className={campo}
                  inputMode="decimal"
                  value={retiro}
                  onChange={(e) => setRetiro(e.target.value)}
                  placeholder="0.00"
                />
              </label>
              <p className="text-sm opacity-70">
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
            <h2 className="font-semibold">Proyección</h2>
            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <label>
                Aporte mensual (S/)
                <input
                  className={campo}
                  inputMode="decimal"
                  value={mensual}
                  onChange={(e) => setMensual(e.target.value)}
                />
              </label>
              <label>
                Rendimiento anual supuesto: {tasa}%
                <input
                  className="w-full"
                  type="range"
                  min={0}
                  max={10}
                  value={tasa}
                  onChange={(e) => setTasa(Number(e.target.value))}
                />
              </label>
              <label>
                Plazo: {anios} años
                <input
                  className="w-full"
                  type="range"
                  min={1}
                  max={40}
                  value={anios}
                  onChange={(e) => setAnios(Number(e.target.value))}
                />
              </label>
            </div>
            <p className="text-2xl font-semibold">
              {soles(
                proyectar(
                  Math.round(ahorradoCentimos),
                  aCentimos(mensual) ?? 0,
                  tasa / 100,
                  anios,
                ),
              )}
            </p>
            <p className="text-sm opacity-70">
              Es una estimación, no una promesa. El pool de prueba de Blend rinde
              cifras irreales; no las uses como referencia.
            </p>
          </section>
        </>
      )}

      <section className={tarjeta}>
        <h2 className="font-semibold">Historial</h2>
        {movimientos.length === 0 ? (
          <p className="text-sm opacity-70">
            Aún no tienes movimientos. Registra tu primer cobro.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-foreground/10">
            {movimientos.map((m) => (
              <li key={m.id} className="flex justify-between gap-4 py-2 text-sm">
                <span>
                  {m.tipo === "aporte" ? "Aporte" : "Retiro"}
                  {m.cobro ? ` de un cobro de ${soles(m.cobro)}` : ""}
                  <span className="block opacity-60">
                    {new Date(m.fecha).toLocaleString("es-PE", {
                      timeZone: "America/Lima",
                    })}
                    {m.hash && (
                      <>
                        {" · "}
                        <a
                          className="underline"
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
                <span className="font-medium whitespace-nowrap">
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
