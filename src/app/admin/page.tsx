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
const tarjeta =
  "rounded-3xl border border-pulso-outline-variant bg-pulso-surface p-4 flex flex-col gap-1";
const titulo = "font-headline text-[22px] leading-7 font-semibold text-pulso-on-surface";
const cifra = "cifras text-[28px] leading-[34px] font-semibold text-pulso-on-surface";
const etiqueta = "font-label text-[12px] font-semibold text-pulso-on-surface-variant";
const corta = (t: string) => `${t.slice(0, 6)}…${t.slice(-4)}`;
const urlTx = (h: string) => `https://stellar.expert/explorer/testnet/tx/${h}`;

async function Contenido() {
  if (!adminConfigurado()) {
    return (
      <p className="p-6 text-center text-pulso-on-surface-variant">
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
        <h1 className="font-headline text-[28px] leading-[34px] font-bold text-pulso-on-surface">
          Administración
        </h1>
        <form action={salirAdmin}>
          <button className="font-label text-[14px] font-semibold text-pulso-primary underline cursor-pointer">
            Salir
          </button>
        </form>
      </div>
      <p className="flex items-center gap-2 rounded-2xl bg-pulso-surface-high px-4 py-2.5 text-[14px] text-pulso-on-surface-variant">
        <span className="shrink-0 rounded-full bg-pulso-tertiary-container px-2.5 py-0.5 font-label text-[12px] font-semibold text-pulso-on-tertiary-container">
          Solo lectura
        </span>
        Red de pruebas. El contrato no tiene administrador:
        nadie, tampoco este panel, puede mover el ahorro de un trabajador.
      </p>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={tarjeta}>
          <span className={etiqueta}>Fondo total (con rendimiento)</span>
          <span className={cifra}>
            {cadena ? soles(cadena.fondoCentimos) : "—"}
          </span>
          <span className="text-[12px] text-pulso-on-surface-variant">Leído del contrato y de Blend</span>
        </div>
        <div className={tarjeta}>
          <span className={etiqueta}>Rendimiento generado</span>
          <span className={cifra}>
            {rendimiento === null ? "—" : solesFino(rendimiento, 4)}
          </span>
          <span className="text-[12px] text-pulso-on-surface-variant">De las cuentas con historial: saldo menos aportes</span>
        </div>
        <div className={tarjeta}>
          <span className={etiqueta}>Cuentas</span>
          <span className={cifra}>{datos.cuentas}</span>
          <span className="text-[12px] text-pulso-on-surface-variant">Con al menos un movimiento</span>
        </div>
        <div className={tarjeta}>
          <span className={etiqueta}>Depósitos exitosos</span>
          <span className={cifra}>
            {datos.aportes} / {META_DEPOSITOS}
          </span>
          <span className="text-[12px] text-pulso-on-surface-variant">Meta del MVP en testnet</span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className={tarjeta}>
          <h2 className={titulo}>Movimientos</h2>
          <p className="text-[14px] text-pulso-on-surface">
            Aportado {soles(datos.aportado)} · Retirado {soles(datos.retirado)} ·{" "}
            {datos.retiros} retiros
          </p>
        </div>
        <div className={tarjeta}>
          <h2 className={titulo}>Estado del sistema</h2>
          <p className="text-[14px] text-pulso-on-surface">
            Pool de Blend:{" "}
            {cadena ? (cadena.estadoPool === 0 ? "activo" : `estado ${cadena.estadoPool}`) : "sin lectura"}
            {cadena && (
              <> · valor de cada participación {cadena.valorParticipacion.toFixed(4)}</>
            )}
          </p>
          <p className={`text-[14px] ${pocasComisiones ? "text-pulso-error font-semibold" : "text-pulso-on-surface"}`}>
            Cuenta de comisiones:{" "}
            {comisiones
              ? `${Number.isNaN(comisiones.xlm) ? "sin lectura" : `${comisiones.xlm.toFixed(0)} XLM`} (${corta(comisiones.publica)})`
              : "no configurada"}
            {pocasComisiones && " — reponer con Friendbot"}
          </p>
          <p className="text-[12px] text-pulso-on-surface-variant">
            Contrato:{" "}
            <a
              className="text-pulso-primary underline"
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
        <h2 className={titulo}>Últimos movimientos de todas las cuentas</h2>
        {datos.recientes.length === 0 ? (
          <p className="text-[14px] text-pulso-on-surface-variant">Todavía no hay movimientos.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[14px] text-pulso-on-surface">
              <thead className="text-left font-label text-[12px] text-pulso-on-surface-variant">
                <tr>
                  <th className="py-1 pr-4">Fecha</th>
                  <th className="pr-4">Cuenta</th>
                  <th className="pr-4">Tipo</th>
                  <th className="pr-4 text-right">Monto</th>
                  <th>Verificar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pulso-outline-variant">
                {datos.recientes.map((m) => (
                  <tr key={m.id}>
                    <td className="py-1 pr-4 whitespace-nowrap">
                      {new Date(m.fecha).toLocaleString("es-PE", {
                        timeZone: "America/Lima",
                      })}
                    </td>
                    <td className="pr-4 cifras">{corta(m.cuenta)}</td>
                    <td className="pr-4">{m.tipo === "aporte" ? "Aporte" : "Retiro"}</td>
                    <td className="pr-4 text-right whitespace-nowrap cifras font-semibold">{soles(m.monto)}</td>
                    <td>
                      {m.hash && (
                        <a
                          className="text-pulso-primary underline"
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
