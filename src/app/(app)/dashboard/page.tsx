import type { Metadata } from "next";
import Link from "next/link";
import { GraficoLinea } from "@/components/graficos";
import { InvitacionOficio } from "@/components/oficio";
import { Aviso, CabeceraPagina, EstadoVacio, Icono, estadoTx, fechaLima, tarjeta, titulo } from "@/components/ui";
import { soles } from "@/lib/ahorro";
import { rachaYEscudos, resumenUsuario } from "@/lib/datos/usuario";
import { exigirUsuario } from "@/lib/sesion";
import { RachaSemanal } from "./racha";
import { ResumenVivo } from "./resumen-vivo";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Inicio" };

export default async function Page() {
  const u = await exigirUsuario();
  const [r, racha] = await Promise.all([resumenUsuario(), rachaYEscudos()]);
  const primerNombre = u.fullName.split(" ")[0];

  return (
    <>
      <CabeceraPagina titulo={`Hola, ${primerNombre}`} descripcion="Así va tu ahorro hoy." />
      <InvitacionOficio cuenta={u.stellarAddress} />
      <ResumenVivo
        cuenta={u.stellarAddress}
        aportado={r.aportado}
        retirado={r.retirado}
        meta={u.savingsGoal}
        tipoObjetivo={u.goalType}
        nombreObjetivo={u.goalName}
        promedioSemanal={r.promedioSemanal}
        semanasHistorial={r.semanasHistorial}
      />
      <Aviso>Red de pruebas (testnet): no hay dinero real. En esta demostración, 1 XLM equivale a S/ 1.</Aviso>

      <RachaSemanal
        racha={racha.racha}
        aportesEstaSemana={racha.aportesEstaSemana}
        cumplidaEstaSemana={racha.cumplidaEstaSemana}
        anteriorProtegible={racha.anteriorProtegible}
        semanaActual={racha.semanaActual}
        escudosDisponibles={racha.escudosDisponibles}
        leccionesCompletadas={racha.leccionesCompletadas}
      />

      <div className="grid gap-4 lg:grid-cols-5">
        <section className={`${tarjeta} lg:col-span-3`}>
          <h2 className={titulo}>Evolución de tu ahorro</h2>
          {r.evolucion.length === 0 ? (
            <EstadoVacio
              icono="show_chart"
              titulo="Aún no hay movimientos"
              texto="Cuando hagas tu primer aporte confirmado, verás aquí cómo crece lo que has puesto."
              accion={<Link href="/savings" className="font-label text-[14px] font-semibold text-pulso-primary underline">Ir a Mi ahorro</Link>}
            />
          ) : (
            <>
              <GraficoLinea
                datos={r.evolucion.map((p) => ({ x: p.fecha.slice(5), y: p.neto / 100 }))}
                formato="soles"
                etiqueta="Aportes menos retiros acumulados"
              />
              <p className="text-[12px] text-pulso-on-surface-variant">
                Aportes menos retiros confirmados. El rendimiento se suma sobre esto en tu saldo.
              </p>
            </>
          )}
        </section>

        <section className={`${tarjeta} lg:col-span-2`}>
          <h2 className={titulo}>Últimos movimientos</h2>
          {r.recientes.length === 0 ? (
            <p className="text-[14px] text-pulso-on-surface-variant">Todavía no tienes movimientos.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-pulso-outline-variant">
              {r.recientes.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                  <span className="flex flex-col">
                    <span className="flex items-center gap-1.5 text-pulso-on-surface">
                      <Icono nombre={m.tipo === "aporte" ? "arrow_downward" : "arrow_upward"} className="text-[16px]" />
                      {m.tipo === "aporte" ? "Aporte" : "Retiro"} {estadoTx(m.estado)}
                    </span>
                    <span className="text-[12px] text-pulso-on-surface-variant">{fechaLima(m.fecha)}</span>
                  </span>
                  <span className={`cifras font-semibold whitespace-nowrap ${m.tipo === "aporte" ? "text-pulso-secondary" : "text-pulso-tertiary"}`}>
                    {m.tipo === "aporte" ? "+" : "−"} {soles(m.monto)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/transactions" className="font-label text-[14px] font-semibold text-pulso-primary underline">
            Ver todo el historial
          </Link>
        </section>
      </div>

      <section className={`${tarjeta} sm:flex-row sm:items-center sm:justify-between`}>
        <div>
          <h2 className={titulo}>¿Cuánto tendrás en el futuro?</h2>
          <p className="text-[14px] text-pulso-on-surface-variant">
            Simula aportes diarios o mensuales y compara escenarios de rendimiento.
          </p>
        </div>
        <Link href="/projection" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-pulso-primary px-5 py-2.5 font-label text-[14px] font-semibold text-pulso-on-primary">
          <Icono nombre="trending_up" className="text-[18px]" /> Abrir proyección
        </Link>
      </section>
    </>
  );
}
