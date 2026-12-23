import type { Metadata } from "next";
import Link from "next/link";
import { CampoFiltro, FormularioFiltros, Paginacion, entrada } from "@/components/tabla";
import { Badge, CabeceraPagina, EstadoVacio, fechaLima, tarjeta } from "@/components/ui";
import { listarAuditoria } from "@/lib/datos/admin";
import { filtroAuditoriaSchema } from "@/lib/validacion";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Auditoría" };

const ACCIONES: Record<string, string> = {
  USER_SUSPENDED: "Cuenta suspendida",
  USER_REACTIVATED: "Cuenta reactivada",
  TX_VERIFIED: "Transacción verificada",
  ADMIN_LOGIN: "Acceso administrativo",
  ADMIN_GRANTED: "Rol de admin concedido",
  UNAUTHORIZED_ACCESS: "Acceso no autorizado",
};

export default async function Page({ searchParams }: PageProps<"/admin/audit">) {
  const crudo = await searchParams;
  const f = filtroAuditoriaSchema.parse(
    Object.fromEntries(Object.entries(crudo).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
  );
  const datos = await listarAuditoria(f);
  const params = { accion: f.accion, resultado: f.resultado };
  const hayFiltros = Boolean(f.accion || f.resultado);

  return (
    <>
      <CabeceraPagina titulo="Auditoría" descripcion="Registro de acciones administrativas, accesos e intentos no autorizados. No se puede editar desde la web." />
      <section className={tarjeta}>
        <FormularioFiltros ruta="/admin/audit" limpiar={hayFiltros}>
          <CampoFiltro etiqueta="Acción">
            <select name="accion" defaultValue={f.accion ?? ""} className={entrada}>
              <option value="">Todas</option>
              {Object.entries(ACCIONES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </CampoFiltro>
          <CampoFiltro etiqueta="Resultado">
            <select name="resultado" defaultValue={f.resultado ?? ""} className={entrada}>
              <option value="">Todos</option>
              <option value="SUCCESS">Exitoso</option>
              <option value="DENIED">Denegado</option>
              <option value="FAILURE">Fallido</option>
            </select>
          </CampoFiltro>
        </FormularioFiltros>

        {datos.filas.length === 0 ? (
          <EstadoVacio icono="policy" titulo={hayFiltros ? "Sin resultados" : "Aún no hay registros"} texto="Las acciones administrativas aparecerán aquí." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-[13px] text-pulso-on-surface">
              <thead className="font-label text-[12px] text-pulso-on-surface-variant">
                <tr><th className="py-2 pr-4">Fecha y hora</th><th className="pr-4">Responsable</th><th className="pr-4">Acción</th><th className="pr-4">Cuenta afectada</th><th className="pr-4">Resultado</th><th>Detalle</th></tr>
              </thead>
              <tbody className="divide-y divide-pulso-outline-variant">
                {datos.filas.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-4 whitespace-nowrap">{fechaLima(a.fecha)}</td>
                    <td className="pr-4">{a.admin ?? <span className="text-pulso-on-surface-variant">Sistema / sin sesión</span>}</td>
                    <td className="pr-4 font-semibold">{ACCIONES[a.accion] ?? a.accion}</td>
                    <td className="pr-4">{a.objetivo ? <Link className="text-pulso-primary underline" href={`/admin/users/${a.objetivo.id}`}>{a.objetivo.nombre}</Link> : "—"}</td>
                    <td className="pr-4"><Badge tono={a.resultado === "SUCCESS" ? "ok" : a.resultado === "DENIED" ? "error" : "aviso"}>{a.resultado === "SUCCESS" ? "Exitoso" : a.resultado === "DENIED" ? "Denegado" : "Fallido"}</Badge></td>
                    <td className="max-w-xs break-words text-pulso-on-surface-variant">{a.detalles ? Object.entries(a.detalles).filter(([, v]) => v !== null).map(([k, v]) => `${k}: ${String(v)}`).join(" · ") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Paginacion ruta="/admin/audit" params={params} pagina={datos.pagina} paginas={datos.paginas} total={datos.total} />
      </section>
    </>
  );
}
