import type { Metadata } from "next";
import Link from "next/link";
import { GraficoBarras, GraficoLinea } from "@/components/graficos";
import {
  Aviso,
  CabeceraPagina,
  EstadoVacio,
  Icono,
  Kpi,
  corta,
  estadoTx,
  fechaLima,
  tarjeta,
  titulo,
  urlTx,
} from "@/components/ui";
import { soles, solesFino } from "@/lib/ahorro";
import { actividadReciente, resumenGeneral, seriesMensuales } from "@/lib/datos/admin";
import { STELLAR } from "@/lib/stellar";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Resumen" };

export default async function Page() {
  const [r, series, actividad] = await Promise.all([resumenGeneral(), seriesMensuales(12), actividadReciente()]);
  const comisiones = r.cadena?.cuentaComisiones;
  const pocasComisiones = comisiones !== undefined && !(comisiones.xlm > 100);
  const hayMovimientos = series.some((s) => s.depositos > 0 || s.retiros > 0);

  return (
    <>
      <CabeceraPagina titulo="Resumen general" descripcion="Datos reales de la base y de la red Stellar. Solo lectura sobre los fondos." />
      <Aviso>
        El contrato no tiene administrador: nadie, tampoco esta consola, puede mover ni apropiarse del ahorro de un trabajador.
      </Aviso>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icono="group" etiqueta="Total de usuarios" valor={r.usuarios} nota="Cuentas de trabajadores" />
        <Kpi icono="verified_user" etiqueta="Usuarios activos" valor={r.activos} nota={`${r.conActividad} con movimientos en 30 días`} />
        <Kpi icono="south_west" etiqueta="Total de depósitos" valor={soles(r.depositos)} nota={`${r.nDepositos} confirmados`} />
        <Kpi icono="north_east" etiqueta="Total de retiros" valor={soles(r.retiros)} nota={`${r.nRetiros} confirmados`} />
        <Kpi icono="account_balance" etiqueta="Saldo total administrado" valor={r.saldoAdministrado === null ? "—" : soles(r.saldoAdministrado)} nota="Leído del contrato y de Blend, con rendimiento" />
        <Kpi icono="trending_up" etiqueta="Rendimiento acumulado" valor={r.rendimiento === null ? "—" : solesFino(r.rendimiento, 4)} nota="Saldo en contrato menos aportes netos" />
        <Kpi
          icono="hub"
          etiqueta="Pool de Blend"
          valor={r.cadena ? (r.cadena.estadoPool === 0 ? "Activo" : `Estado ${r.cadena.estadoPool}`) : "Sin lectura"}
          nota={r.cadena ? `Valor de participación ${r.cadena.valorParticipacion.toFixed(4)}` : "No se pudo leer la red"}
        />
        <Kpi
          icono="local_gas_station"
          etiqueta="Cuenta de comisiones"
          valor={comisiones ? (Number.isNaN(comisiones.xlm) ? "Sin lectura" : `${comisiones.xlm.toFixed(0)} XLM`) : "No configurada"}
          nota={pocasComisiones ? <span className="font-semibold text-pulso-error">Poco saldo: reponer con Friendbot</span> : comisiones ? corta(comisiones.publica) : undefined}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={tarjeta}>
          <h2 className={titulo}>Crecimiento de usuarios</h2>
          {r.usuarios === 0 ? (
            <EstadoVacio icono="group_add" titulo="Aún no hay usuarios" texto="Las cuentas nuevas aparecerán aquí." />
          ) : (
            <GraficoLinea datos={series.map((s) => ({ x: s.mes, y: s.usuarios }))} formato="entero" etiqueta="Usuarios acumulados por mes" />
          )}
        </section>
        <section className={tarjeta}>
          <h2 className={titulo}>Depósitos y retiros</h2>
          {!hayMovimientos ? (
            <EstadoVacio icono="bar_chart" titulo="Sin movimientos confirmados" texto="Cuando haya aportes o retiros confirmados, los verás por mes." />
          ) : (
            <GraficoBarras
              etiqueta="Depósitos y retiros por mes"
              datos={series.map((s) => ({ x: s.mes, depositos: s.depositos, retiros: s.retiros }))}
              series={[
                { clave: "depositos", nombre: "Depósitos", color: "var(--pulso-secondary)" },
                { clave: "retiros", nombre: "Retiros", color: "var(--pulso-tertiary)" },
              ]}
              formato="soles"
            />
          )}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${tarjeta} lg:col-span-2`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className={titulo}>Últimas transacciones</h2>
            <Link href="/admin/transactions" className="font-label text-[14px] font-semibold text-pulso-primary underline">Ver todas</Link>
          </div>
          {r.recientes.length === 0 ? (
            <EstadoVacio icono="swap_horiz" titulo="Todavía no hay transacciones" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[14px] text-pulso-on-surface">
                <thead className="text-left font-label text-[12px] text-pulso-on-surface-variant">
                  <tr><th className="py-1 pr-4">Fecha</th><th className="pr-4">Usuario</th><th className="pr-4">Tipo</th><th className="pr-4 text-right">Monto</th><th className="pr-4">Estado</th><th>Hash</th></tr>
                </thead>
                <tbody className="divide-y divide-pulso-outline-variant">
                  {r.recientes.map((m) => (
                    <tr key={m.id}>
                      <td className="py-1.5 pr-4 whitespace-nowrap">{fechaLima(m.fecha)}</td>
                      <td className="pr-4">{m.usuario ?? <span className="text-pulso-on-surface-variant">Sin vincular</span>}</td>
                      <td className="pr-4">{m.tipo === "aporte" ? "Depósito" : "Retiro"}</td>
                      <td className="pr-4 text-right cifras font-semibold whitespace-nowrap">{soles(m.monto)}</td>
                      <td className="pr-4">{estadoTx(m.estado)}</td>
                      <td>{m.hash && <a className="cifras text-pulso-primary underline" href={urlTx(m.hash)} target="_blank" rel="noopener noreferrer">{corta(m.hash, 5)}</a>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className={tarjeta}>
          <h2 className={titulo}>Actividad reciente</h2>
          {actividad.length === 0 ? (
            <p className="text-[14px] text-pulso-on-surface-variant">Sin actividad todavía.</p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {actividad.map((a) => (
                <li key={a.id}>
                  <Link href={a.enlace} className="flex items-start gap-2 text-[13px] text-pulso-on-surface hover:underline">
                    <Icono nombre={a.id.startsWith("u-") ? "person_add" : "policy"} className="mt-0.5 text-[16px] text-pulso-primary" />
                    <span>{a.texto}<span className="block text-[12px] text-pulso-on-surface-variant">{fechaLima(a.fecha)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-auto text-[12px] text-pulso-on-surface-variant">
            Contrato:{" "}
            <a className="text-pulso-primary underline" href={`https://lab.stellar.org/r/testnet/contract/${STELLAR.contratoAhorro}`} target="_blank" rel="noopener noreferrer">
              {corta(STELLAR.contratoAhorro)}
            </a>
          </p>
        </section>
      </div>
    </>
  );
}
