import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Direccion } from "@/components/direccion";
import { Badge, CabeceraPagina, EstadoVacio, Icono, Kpi, estadoTx, fechaLima, tarjeta, titulo, urlTx, corta } from "@/components/ui";
import { soles, solesFino } from "@/lib/ahorro";
import { detalleUsuario } from "@/lib/datos/admin";
import { idSchema } from "@/lib/validacion";
import { CambiarEstado } from "./cambiar-estado";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Perfil de usuario" };

export default async function Page({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const d = await detalleUsuario(id);
  if (!d) notFound();
  const { usuario: u } = d;
  const rendimiento = d.saldo === null ? null : d.saldo - (d.aportado - d.retirado);

  return (
    <>
      <Link href="/admin/users" className="inline-flex items-center gap-1 font-label text-[14px] font-semibold text-pulso-primary">
        <Icono nombre="arrow_back" className="text-[18px]" /> Usuarios
      </Link>
      <CabeceraPagina
        titulo={u.fullName}
        descripcion={u.email}
        acciones={<CambiarEstado userId={u.id} nombre={u.fullName} estado={u.accountStatus} esAdmin={u.role === "ADMIN"} />}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icono="savings" etiqueta="Saldo" valor={d.saldo === null ? "—" : solesFino(d.saldo, 2)} nota="Del contrato" />
        <Kpi icono="south_west" etiqueta="Total aportado" valor={soles(d.aportado)} />
        <Kpi icono="north_east" etiqueta="Total retirado" valor={soles(d.retirado)} />
        <Kpi icono="trending_up" etiqueta="Rendimiento" valor={rendimiento === null ? "—" : `${rendimiento >= 0 ? "+" : "−"}${solesFino(Math.abs(rendimiento), 4)}`} />
      </section>

      <section className={tarjeta}>
        <h2 className={titulo}>Perfil</h2>
        <dl className="grid gap-x-8 gap-y-3 text-[14px] sm:grid-cols-2">
          <Dato t="ID"><span className="cifras">{u.id}</span></Dato>
          <Dato t="DNI"><span className="cifras">{u.dni ?? "—"}</span></Dato>
          <Dato t="Registro">{fechaLima(u.createdAt)}</Dato>
          <Dato t="Último acceso">{u.ultimoAcceso ? fechaLima(u.ultimoAcceso) : "—"}</Dato>
          <Dato t="Dirección Stellar"><Direccion valor={u.stellarAddress} completa /></Dato>
          <Dato t="Rol y estado">
            <span className="flex gap-2">
              <Badge tono={u.role === "ADMIN" ? "info" : "neutro"}>{u.role === "ADMIN" ? "Administrador" : "Usuario"}</Badge>
              <Badge tono={u.accountStatus === "ACTIVE" ? "ok" : "error"}>{u.accountStatus === "ACTIVE" ? "Activa" : "Suspendida"}</Badge>
            </span>
          </Dato>
        </dl>
      </section>

      <section className={tarjeta}>
        <h2 className={titulo}>Historial financiero</h2>
        {d.movimientos.length === 0 ? (
          <EstadoVacio icono="receipt_long" titulo="Sin movimientos" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px] text-pulso-on-surface">
              <thead className="font-label text-[12px] text-pulso-on-surface-variant">
                <tr><th className="py-1 pr-4">Fecha</th><th className="pr-4">Tipo</th><th className="pr-4 text-right">Monto</th><th className="pr-4">Estado</th><th>Hash</th></tr>
              </thead>
              <tbody className="divide-y divide-pulso-outline-variant">
                {d.movimientos.map((m) => (
                  <tr key={m.id}>
                    <td className="py-1.5 pr-4 whitespace-nowrap">{fechaLima(m.fecha)}</td>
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
        <h2 className={titulo}>Acciones administrativas sobre esta cuenta</h2>
        {d.auditoria.length === 0 ? (
          <p className="text-[14px] text-pulso-on-surface-variant">Ninguna todavía.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-[14px]">
            {d.auditoria.map((a) => (
              <li key={a.id} className="flex flex-wrap gap-x-3 text-pulso-on-surface">
                <span className="text-pulso-on-surface-variant">{fechaLima(a.fecha)}</span>
                <span className="font-semibold">{a.accion}</span>
                <span>{a.resultado}</span>
                <span className="text-pulso-on-surface-variant">por {a.admin ?? "sistema"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Dato({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-label text-[12px] font-semibold text-pulso-on-surface-variant">{t}</dt>
      <dd className="text-pulso-on-surface break-words">{children}</dd>
    </div>
  );
}
