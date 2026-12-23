import type { Metadata } from "next";
import Link from "next/link";
import { Direccion } from "@/components/direccion";
import { CampoFiltro, FormularioFiltros, Ordenable, Paginacion, entrada } from "@/components/tabla";
import { Badge, CabeceraPagina, EstadoVacio, fechaLima, tarjeta } from "@/components/ui";
import { soles, solesFino } from "@/lib/ahorro";
import { listarUsuarios } from "@/lib/datos/admin";
import { filtroUsuariosSchema } from "@/lib/validacion";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Usuarios" };

export default async function Page({ searchParams }: PageProps<"/admin/users">) {
  const crudo = await searchParams;
  const f = filtroUsuariosSchema.parse(
    Object.fromEntries(Object.entries(crudo).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])),
  );
  const datos = await listarUsuarios(f);
  const params = { q: f.q, estado: f.estado, orden: f.orden, dir: f.dir };
  const hayFiltros = Boolean(f.q || f.estado);
  const th = "py-2 pr-4 font-semibold";

  return (
    <>
      <CabeceraPagina titulo="Usuarios" descripcion="Saldo y rendimiento se leen del contrato; el rendimiento es saldo menos aportes netos." />
      <section className={tarjeta}>
        <FormularioFiltros ruta="/admin/users" limpiar={hayFiltros}>
          <CampoFiltro etiqueta="Buscar">
            <input name="q" defaultValue={f.q} placeholder="Nombre, correo, DNI o dirección" className={`${entrada} w-64`} />
          </CampoFiltro>
          <CampoFiltro etiqueta="Estado">
            <select name="estado" defaultValue={f.estado ?? ""} className={entrada}>
              <option value="">Todos</option>
              <option value="ACTIVE">Activas</option>
              <option value="SUSPENDED">Suspendidas</option>
            </select>
          </CampoFiltro>
          <input type="hidden" name="orden" value={f.orden} />
          <input type="hidden" name="dir" value={f.dir} />
        </FormularioFiltros>

        {datos.filas.length === 0 ? (
          <EstadoVacio icono="group_off" titulo={hayFiltros ? "Sin resultados" : "Aún no hay usuarios"} texto={hayFiltros ? "Prueba con otra búsqueda o quita los filtros." : undefined} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-[13px] text-pulso-on-surface">
              <thead className="font-label text-[12px] text-pulso-on-surface-variant">
                <tr>
                  <th className={th}>ID</th>
                  <Ordenable ruta="/admin/users" params={params} columna="nombre" actual={f.orden} dir={f.dir}>Nombre</Ordenable>
                  <Ordenable ruta="/admin/users" params={params} columna="correo" actual={f.orden} dir={f.dir}>Correo</Ordenable>
                  <th className={th}>DNI</th>
                  <Ordenable ruta="/admin/users" params={params} columna="registro" actual={f.orden} dir={f.dir}>Registro</Ordenable>
                  <th className={th}>Dirección Stellar</th>
                  <th className={`${th} text-right`}>Saldo</th>
                  <Ordenable ruta="/admin/users" params={params} columna="aportado" actual={f.orden} dir={f.dir} alineado="right">Aportado</Ordenable>
                  <th className={`${th} text-right`}>Rendimiento</th>
                  <th className={th}>Rol</th>
                  <Ordenable ruta="/admin/users" params={params} columna="estado" actual={f.orden} dir={f.dir}>Estado</Ordenable>
                </tr>
              </thead>
              <tbody className="divide-y divide-pulso-outline-variant">
                {datos.filas.map((u) => {
                  const rend = u.saldo === null ? null : u.saldo - (u.aportado - u.retirado);
                  return (
                    <tr key={u.id}>
                      <td className="py-2 pr-4 cifras"><Link className="text-pulso-primary underline" href={`/admin/users/${u.id}`}>{u.id.slice(0, 8)}</Link></td>
                      <td className="pr-4 font-semibold"><Link className="hover:underline" href={`/admin/users/${u.id}`}>{u.fullName}</Link></td>
                      <td className="pr-4">{u.email}</td>
                      <td className="pr-4 cifras">{u.dni ?? "—"}</td>
                      <td className="pr-4 whitespace-nowrap">{fechaLima(u.createdAt, false)}</td>
                      <td className="pr-4"><Direccion valor={u.stellarAddress} /></td>
                      <td className="pr-4 text-right cifras whitespace-nowrap">{u.saldo === null ? "—" : solesFino(u.saldo, 2)}</td>
                      <td className="pr-4 text-right cifras whitespace-nowrap">{soles(u.aportado)}</td>
                      <td className="pr-4 text-right cifras whitespace-nowrap">{rend === null ? "—" : `${rend >= 0 ? "+" : "−"}${solesFino(Math.abs(rend), 4)}`}</td>
                      <td className="pr-4"><Badge tono={u.role === "ADMIN" ? "info" : "neutro"}>{u.role === "ADMIN" ? "Admin" : "Usuario"}</Badge></td>
                      <td><Badge tono={u.accountStatus === "ACTIVE" ? "ok" : "error"}>{u.accountStatus === "ACTIVE" ? "Activa" : "Suspendida"}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Paginacion ruta="/admin/users" params={params} pagina={datos.pagina} paginas={datos.paginas} total={datos.total} />
        <p className="text-[12px] text-pulso-on-surface-variant">
          Saldo y rendimiento no se pueden ordenar porque se leen de la red, no de la base.
        </p>
      </section>
    </>
  );
}
