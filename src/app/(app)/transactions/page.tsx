import type { Metadata } from "next";
import { CampoFiltro, FormularioFiltros, Paginacion, entrada } from "@/components/tabla";
import { CabeceraPagina, EstadoVacio, estadoTx, fechaLima, tarjeta, urlTx } from "@/components/ui";
import { soles } from "@/lib/ahorro";
import { movimientosUsuario, resumenUsuario } from "@/lib/datos/usuario";
import { filtroMovimientosSchema } from "@/lib/validacion";
import { exigirUsuario } from "@/lib/sesion";
import { Direccion } from "@/components/direccion";
import { RendimientoCuenta } from "./rendimiento";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Historial" };

export default async function Page({ searchParams }: PageProps<"/transactions">) {
  const u = await exigirUsuario();
  const crudo = await searchParams;
  const f = filtroMovimientosSchema.parse(
    Object.fromEntries(Object.entries(crudo).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
  );
  const [datos, resumen] = await Promise.all([movimientosUsuario(f), resumenUsuario()]);
  const params = { q: f.q, tipo: f.tipo, estado: f.estado, desde: f.desde, hasta: f.hasta };
  const hayFiltros = Object.values(params).some(Boolean);
  const consultaPdf = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <CabeceraPagina titulo="Historial" descripcion="Solo tus movimientos. Cada uno se puede verificar en la red Stellar." />
      <RendimientoCuenta cuenta={u.stellarAddress} neto={resumen.aportado - resumen.retirado} />

      <section className={tarjeta}>
        <FormularioFiltros ruta="/transactions" limpiar={hayFiltros}>
          <CampoFiltro etiqueta="Hash de la transacción">
            <input name="q" defaultValue={f.q} placeholder="Pega un hash" className={`${entrada} cifras w-56`} />
          </CampoFiltro>
          <CampoFiltro etiqueta="Tipo">
            <select name="tipo" defaultValue={f.tipo ?? ""} className={entrada}>
              <option value="">Todos</option>
              <option value="aporte">Aportes</option>
              <option value="retiro">Retiros</option>
            </select>
          </CampoFiltro>
          <CampoFiltro etiqueta="Estado">
            <select name="estado" defaultValue={f.estado ?? ""} className={entrada}>
              <option value="">Todos</option>
              <option value="CONFIRMED">Confirmada</option>
              <option value="PENDING">Pendiente</option>
              <option value="FAILED">Fallida</option>
            </select>
          </CampoFiltro>
          <CampoFiltro etiqueta="Desde">
            <input type="date" name="desde" defaultValue={f.desde} className={entrada} />
          </CampoFiltro>
          <CampoFiltro etiqueta="Hasta">
            <input type="date" name="hasta" defaultValue={f.hasta} className={entrada} />
          </CampoFiltro>
        </FormularioFiltros>

        {datos.total > 0 ? (
          <div className="mb-3 flex justify-end">
            <a
              href={`/api/historial/pdf${consultaPdf ? `?${consultaPdf}` : ""}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-pulso-outline-variant px-4 py-2 text-[13px] font-semibold text-pulso-primary hover:bg-pulso-surface-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">picture_as_pdf</span>
              Descargar PDF{hayFiltros ? " (con filtros)" : ""}
            </a>
          </div>
        ) : null}

        {datos.filas.length === 0 ? (
          <EstadoVacio
            icono="receipt_long"
            titulo={hayFiltros ? "Sin resultados" : "Aún no tienes movimientos"}
            texto={hayFiltros ? "Prueba con otros filtros." : "Tus aportes y retiros aparecerán aquí."}
          />
        ) : (
          <ul className="flex flex-col divide-y divide-pulso-outline-variant">
            {datos.filas.map((m) => (
              <li key={m.id}>
                <details className="group py-2.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14px]">
                    <span className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-pulso-on-surface">
                        {m.tipo === "aporte" ? "Aporte" : "Retiro"} {estadoTx(m.estado)}
                      </span>
                      <span className="text-[12px] text-pulso-on-surface-variant">{fechaLima(m.fecha)}</span>
                    </span>
                    <span className={`cifras font-semibold whitespace-nowrap ${m.tipo === "aporte" ? "text-pulso-secondary" : "text-pulso-tertiary"}`}>
                      {m.tipo === "aporte" ? "+" : "−"} {soles(m.monto)}
                    </span>
                  </summary>
                  <dl className="mt-3 grid gap-x-6 gap-y-2 rounded-2xl bg-pulso-surface-low p-3 text-[13px] sm:grid-cols-2">
                    <Dato t="Hash">
                      {m.hash ? (
                        <a className="cifras break-all text-pulso-primary underline" href={urlTx(m.hash)} target="_blank" rel="noopener noreferrer">
                          {m.hash}
                        </a>
                      ) : "—"}
                    </Dato>
                    <Dato t="Red">Stellar {m.red}</Dato>
                    <Dato t="Origen">{m.origen ? <Direccion valor={m.origen} /> : "—"}</Dato>
                    <Dato t="Destino">{m.destino ? <Direccion valor={m.destino} /> : "—"}</Dato>
                    {m.cobro ? <Dato t="Cobro que lo originó">{soles(m.cobro)}</Dato> : null}
                    {m.ledger ? <Dato t="Ledger">{m.ledger}</Dato> : null}
                    <Dato t="Comprobante">
                      <a className="text-pulso-primary underline" href={`/api/historial/pdf?id=${m.id}`}>Descargar PDF</a>
                    </Dato>
                    <Dato t="Rendimiento">
                      El rendimiento se acredita a todo tu saldo, no a un movimiento: míralo arriba, en el rendimiento acumulado de tu cuenta.
                    </Dato>
                  </dl>
                </details>
              </li>
            ))}
          </ul>
        )}
        <Paginacion ruta="/transactions" params={params} pagina={datos.pagina} paginas={datos.paginas} total={datos.total} />
      </section>
    </>
  );
}

function Dato({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="font-label text-[11px] font-semibold uppercase tracking-wide text-pulso-on-surface-variant">{t}</dt>
      <dd className="text-pulso-on-surface">{children}</dd>
    </div>
  );
}
