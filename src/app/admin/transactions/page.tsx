import type { Metadata } from "next";
import Link from "next/link";
import { CampoFiltro, FormularioFiltros, Paginacion, entrada } from "@/components/tabla";
import { CabeceraPagina, EstadoVacio, corta, estadoTx, fechaLima, tarjeta, urlTx } from "@/components/ui";
import { soles } from "@/lib/ahorro";
import { listarMovimientosAdmin } from "@/lib/datos/admin";
import { filtroMovimientosSchema } from "@/lib/validacion";
import { Acciones } from "./acciones-fila";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Transacciones" };

export default async function Page({ searchParams }: PageProps<"/admin/transactions">) {
  const crudo = await searchParams;
  const f = filtroMovimientosSchema.parse(
    Object.fromEntries(Object.entries(crudo).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
  );
  const datos = await listarMovimientosAdmin(f);
  const params = { q: f.q, tipo: f.tipo, estado: f.estado, desde: f.desde, hasta: f.hasta };
  const hayFiltros = Object.values(params).some(Boolean);

  return (
    <>
      <CabeceraPagina titulo="Transacciones" descripcion="Todos los movimientos. «Verificar» contrasta el estado con la red Stellar y queda en la auditoría." />
      <section className={tarjeta}>
        <FormularioFiltros ruta="/admin/transactions" limpiar={hayFiltros}>
          <CampoFiltro etiqueta="Usuario, dirección o hash">
            <input name="q" defaultValue={f.q} placeholder="Buscar" className={`${entrada} w-56`} />
          </CampoFiltro>
          <CampoFiltro etiqueta="Tipo">
            <select name="tipo" defaultValue={f.tipo ?? ""} className={entrada}>
              <option value="">Depósitos y retiros</option>
              <option value="aporte">Depósitos</option>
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
          <CampoFiltro etiqueta="Desde"><input type="date" name="desde" defaultValue={f.desde} className={entrada} /></CampoFiltro>
          <CampoFiltro etiqueta="Hasta"><input type="date" name="hasta" defaultValue={f.hasta} className={entrada} /></CampoFiltro>
        </FormularioFiltros>

        {datos.filas.length === 0 ? (
          <EstadoVacio icono="swap_horiz" titulo={hayFiltros ? "Sin resultados" : "Todavía no hay transacciones"} texto={hayFiltros ? "Prueba con otros filtros." : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-[13px] text-pulso-on-surface">
              <thead className="font-label text-[12px] text-pulso-on-surface-variant">
                <tr>
                  <th className="py-2 pr-4">Fecha</th><th className="pr-4">Usuario</th><th className="pr-4">Tipo</th>
                  <th className="pr-4 text-right">Monto</th><th className="pr-4">Estado</th><th className="pr-4">Red</th>
                  <th className="pr-4">Hash</th><th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pulso-outline-variant">
                {datos.filas.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2 pr-4 whitespace-nowrap">{fechaLima(m.fecha)}</td>
                    <td className="pr-4">
                      {m.usuario ? (
                        <Link className="hover:underline" href={`/admin/users/${m.usuario.id}`}>
                          <span className="font-semibold">{m.usuario.nombre}</span>
                          <span className="block text-[12px] text-pulso-on-surface-variant">{m.usuario.correo}</span>
                        </Link>
                      ) : (
                        <span className="text-pulso-on-surface-variant">Sin vincular{m.cuenta ? ` · ${corta(m.cuenta)}` : ""}</span>
                      )}
                    </td>
                    <td className="pr-4">{m.tipo === "aporte" ? "Depósito" : "Retiro"}</td>
                    <td className="pr-4 text-right cifras font-semibold whitespace-nowrap">{soles(m.monto)}</td>
                    <td className="pr-4">{estadoTx(m.estado)}</td>
                    <td className="pr-4">Stellar {m.red}</td>
                    <td className="pr-4">
                      {m.hash && <a className="cifras text-pulso-primary underline" href={urlTx(m.hash)} target="_blank" rel="noopener noreferrer">{corta(m.hash, 5)}</a>}
                    </td>
                    <td className="text-right"><Acciones m={m} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginacion ruta="/admin/transactions" params={params} pagina={datos.pagina} paginas={datos.paginas} total={datos.total} />
      </section>
    </>
  );
}
