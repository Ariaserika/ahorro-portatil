import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { leerCadena, rendimientoRegistradas } from "@/lib/admin";
import { adminConfigurado, COOKIE_ADMIN, cookieValida } from "@/lib/admin-sesion";
import { soles, solesFino } from "@/lib/ahorro";
import { resumenAdmin } from "@/lib/db";
import { STELLAR } from "@/lib/stellar";
import { salirAdmin } from "./acciones";
import { Formulario } from "./formulario";

export const metadata: Metadata = {
  title: "Administración · Ahorro Portátil",
  robots: { index: false },
};

const META_DEPOSITOS = 20; // PRD: 20 o más depósitos exitosos en testnet
const tarjeta = "rounded-2xl border border-foreground/15 p-5 flex flex-col gap-1";
const corta = (t: string) => `${t.slice(0, 6)}…${t.slice(-4)}`;
const urlTx = (h: string) => `https://stellar.expert/explorer/testnet/tx/${h}`;

async function Contenido() {
  if (!adminConfigurado()) {
    return (
      <p className="p-6 text-center">
        El panel de administración no está configurado (falta ADMIN_CLAVE).
      </p>
    );
  }
  if (!cookieValida((await cookies()).get(COOKIE_ADMIN)?.value)) {
    return <Formulario />;
  }

  const datos = await resumenAdmin();
  const [cadena, rendimiento] = await Promise.all([
    leerCadena().catch((e) => {
      console.error("No se pudo leer la cadena:", e);
      return null;
    }),
    rendimientoRegistradas(datos.netoPorCuenta).catch((e) => {
      console.error("No se pudo calcular el rendimiento:", e);
      return null;
    }),
  ]);
  const comisiones = cadena?.cuentaComisiones;
  const pocasComisiones = comisiones !== undefined && !(comisiones.xlm > 100);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Administración</h1>
        <form action={salirAdmin}>
          <button className="underline text-sm cursor-pointer">Salir</button>
        </form>
      </div>
      <p className="rounded-lg bg-amber-500/15 px-4 py-2 text-sm">
        Solo lectura, en la red de pruebas. El contrato no tiene administrador:
        nadie, tampoco este panel, puede mover el ahorro de un trabajador.
      </p>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={tarjeta}>
          <span className="text-sm opacity-70">Fondo total (con rendimiento)</span>
          <span className="text-2xl font-semibold">
            {cadena ? soles(cadena.fondoCentimos) : "—"}
          </span>
          <span className="text-xs opacity-60">Leído del contrato y de Blend</span>
        </div>
        <div className={tarjeta}>
          <span className="text-sm opacity-70">Rendimiento generado</span>
          <span className="text-2xl font-semibold">
            {rendimiento === null ? "—" : solesFino(rendimiento, 4)}
          </span>
          <span className="text-xs opacity-60">De las cuentas con historial: saldo menos aportes</span>
        </div>
        <div className={tarjeta}>
          <span className="text-sm opacity-70">Cuentas</span>
          <span className="text-2xl font-semibold">{datos.cuentas}</span>
          <span className="text-xs opacity-60">Con al menos un movimiento</span>
        </div>
        <div className={tarjeta}>
          <span className="text-sm opacity-70">Depósitos exitosos</span>
          <span className="text-2xl font-semibold">
            {datos.aportes} / {META_DEPOSITOS}
          </span>
          <span className="text-xs opacity-60">Meta del MVP en testnet</span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className={tarjeta}>
          <h2 className="font-semibold">Movimientos</h2>
          <p className="text-sm">
            Aportado {soles(datos.aportado)} · Retirado {soles(datos.retirado)} ·{" "}
            {datos.retiros} retiros
          </p>
        </div>
        <div className={tarjeta}>
          <h2 className="font-semibold">Estado del sistema</h2>
          <p className="text-sm">
            Pool de Blend:{" "}
            {cadena ? (cadena.estadoPool === 0 ? "activo" : `estado ${cadena.estadoPool}`) : "sin lectura"}
            {cadena && (
              <> · valor de cada participación {cadena.valorParticipacion.toFixed(4)}</>
            )}
          </p>
          <p className={`text-sm ${pocasComisiones ? "text-red-500" : ""}`}>
            Cuenta de comisiones:{" "}
            {comisiones
              ? `${Number.isNaN(comisiones.xlm) ? "sin lectura" : `${comisiones.xlm.toFixed(0)} XLM`} (${corta(comisiones.publica)})`
              : "no configurada"}
            {pocasComisiones && " — reponer con Friendbot"}
          </p>
          <p className="text-xs opacity-70">
            Contrato:{" "}
            <a
              className="underline"
              href={`https://lab.stellar.org/r/testnet/contract/${STELLAR.contratoAhorro}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {corta(STELLAR.contratoAhorro)}
            </a>
          </p>
        </div>
      </section>

      <section className={tarjeta}>
        <h2 className="font-semibold">Últimos movimientos de todas las cuentas</h2>
        {datos.recientes.length === 0 ? (
          <p className="text-sm opacity-70">Todavía no hay movimientos.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left opacity-60">
                <tr>
                  <th className="py-1 pr-4">Fecha</th>
                  <th className="pr-4">Cuenta</th>
                  <th className="pr-4">Tipo</th>
                  <th className="pr-4 text-right">Monto</th>
                  <th>Verificar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-foreground/10">
                {datos.recientes.map((m) => (
                  <tr key={m.id}>
                    <td className="py-1 pr-4 whitespace-nowrap">
                      {new Date(m.fecha).toLocaleString("es-PE", {
                        timeZone: "America/Lima",
                      })}
                    </td>
                    <td className="pr-4 font-mono">{corta(m.cuenta)}</td>
                    <td className="pr-4">{m.tipo === "aporte" ? "Aporte" : "Retiro"}</td>
                    <td className="pr-4 text-right whitespace-nowrap">{soles(m.monto)}</td>
                    <td>
                      {m.hash && (
                        <a
                          className="underline"
                          href={urlTx(m.hash)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          ver
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-center">Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}
