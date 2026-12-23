import type { Metadata } from "next";
import { Distribucion, GraficoBarras, GraficoLinea } from "@/components/graficos";
import { Aviso, CabeceraPagina, EstadoVacio, Kpi, tarjeta, titulo } from "@/components/ui";
import { soles, solesFino } from "@/lib/ahorro";
import { distribucion, resumenGeneral, seriesMensuales } from "@/lib/datos/admin";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Analítica" };

export default async function Page() {
  const [series, dist, r] = await Promise.all([seriesMensuales(12), distribucion(), resumenGeneral()]);
  const hayMovs = series.some((s) => s.operaciones > 0);

  return (
    <>
      <CabeceraPagina titulo="Analítica" descripcion="Últimos 12 meses (hora de Lima). Solo movimientos confirmados." />
      <section className="grid gap-4 sm:grid-cols-3">
        <Kpi icono="savings" etiqueta="Ahorro promedio por usuario" valor={dist.ahorroPromedio === null ? "—" : soles(Math.round(dist.ahorroPromedio))} nota="Aportes netos, entre quienes ya ahorran" />
        <Kpi icono="trending_up" etiqueta="Rendimiento acumulado" valor={r.rendimiento === null ? "—" : solesFino(r.rendimiento, 4)} nota="Hoy. No guardamos su historia: no inventamos una curva." />
        <Kpi icono="group" etiqueta="Usuarios con movimientos (30 d)" valor={r.conActividad} nota={`de ${r.usuarios} usuarios`} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={tarjeta}>
          <h2 className={titulo}>Crecimiento de usuarios</h2>
          <GraficoLinea datos={series.map((s) => ({ x: s.mes, y: s.usuarios }))} formato="entero" etiqueta="Usuarios acumulados" />
        </section>
        <section className={tarjeta}>
          <h2 className={titulo}>Altas por mes</h2>
          <GraficoBarras
            etiqueta="Usuarios nuevos por mes"
            datos={series.map((s) => ({ x: s.mes, nuevos: s.nuevos }))}
            series={[{ clave: "nuevos", nombre: "Usuarios nuevos", color: "var(--pulso-primary)" }]}
            formato="entero"
          />
        </section>
        <section className={tarjeta}>
          <h2 className={titulo}>Evolución de depósitos</h2>
          {hayMovs ? (
            <GraficoLinea datos={series.map((s) => ({ x: s.mes, y: s.depositos }))} formato="soles" etiqueta="Depósitos por mes" color="var(--pulso-secondary)" />
          ) : <EstadoVacio icono="show_chart" titulo="Sin depósitos confirmados" />}
        </section>
        <section className={tarjeta}>
          <h2 className={titulo}>Evolución de retiros</h2>
          {hayMovs ? (
            <GraficoLinea datos={series.map((s) => ({ x: s.mes, y: s.retiros }))} formato="soles" etiqueta="Retiros por mes" color="var(--pulso-tertiary)" />
          ) : <EstadoVacio icono="show_chart" titulo="Sin retiros confirmados" />}
        </section>
        <section className={tarjeta}>
          <h2 className={titulo}>Actividad mensual</h2>
          {hayMovs ? (
            <GraficoBarras
              etiqueta="Operaciones confirmadas por mes"
              datos={series.map((s) => ({ x: s.mes, operaciones: s.operaciones }))}
              series={[{ clave: "operaciones", nombre: "Operaciones", color: "var(--pulso-primary)" }]}
              formato="entero"
            />
          ) : <EstadoVacio icono="bar_chart" titulo="Sin actividad todavía" />}
        </section>
        <section className={tarjeta}>
          <h2 className={titulo}>Distribución de usuarios</h2>
          <p className="font-label text-[12px] font-semibold text-pulso-on-surface-variant">Por estado de la cuenta</p>
          <Distribucion datos={dist.porEstado} />
          <p className="mt-2 font-label text-[12px] font-semibold text-pulso-on-surface-variant">Por ahorro neto aportado</p>
          <Distribucion datos={dist.porTramo} />
        </section>
      </div>
      <Aviso>Los tramos usan lo aportado menos lo retirado (base de datos). El saldo real, con rendimiento, solo existe en la red.</Aviso>
    </>
  );
}
