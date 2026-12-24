import type { Metadata } from "next";
import { Direccion } from "@/components/direccion";
import { OficioPerfil } from "@/components/oficio";
import { Badge, CabeceraPagina, Icono, botonSec, fechaLima, iconoMarca, tarjeta, titulo } from "@/components/ui";
import { exigirUsuario } from "@/lib/sesion";
import { prisma } from "@/lib/prisma";
import { cerrarSesion } from "../../(auth)/acciones";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Perfil" };

export default async function Page() {
  const u = await exigirUsuario();
  const estado = await prisma.user.findUniqueOrThrow({
    where: { id: u.id },
    select: { accountStatus: true, role: true },
  });

  const filas: [string, React.ReactNode][] = [
    ["Nombre", u.fullName],
    ["Correo", u.email],
    ["DNI", u.dni ?? <span className="text-pulso-on-surface-variant">No informado</span>],
    ["Fecha de registro", fechaLima(u.createdAt.toISOString(), false)],
    ["Dirección Stellar", <Direccion key="d" valor={u.stellarAddress} completa />],
    ["Método de autenticación", "Passkey (huella o Face ID, WebAuthn)"],
    ["Rol", <Badge key="r" tono="info">{estado.role === "ADMIN" ? "Administrador" : "Trabajador"}</Badge>],
    [
      "Estado de la cuenta",
      <Badge key="e" tono={estado.accountStatus === "ACTIVE" ? "ok" : "error"}>
        {estado.accountStatus === "ACTIVE" ? "Activa" : "Suspendida"}
      </Badge>,
    ],
  ];

  return (
    <>
      <CabeceraPagina titulo="Perfil" />
      <section className={tarjeta}>
        <div className="flex items-center gap-3">
          <span className={`${iconoMarca} h-12 w-12 font-headline text-[22px] font-bold`} aria-hidden="true">
            {u.fullName.charAt(0).toUpperCase()}
          </span>
          <h2 className={titulo}>Tus datos</h2>
        </div>
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {filas.map(([t, v]) => (
            <div key={t} className="flex flex-col gap-0.5">
              <dt className="font-label text-[12px] font-semibold text-pulso-on-surface-variant">{t}</dt>
              <dd className="text-[15px] text-pulso-on-surface break-words">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[13px] text-pulso-on-surface-variant">
          Tu rol lo asigna la plataforma y no se puede cambiar desde aquí. Tu llave privada nunca sale de tu dispositivo.
        </p>
      </section>
      <OficioPerfil cuenta={u.stellarAddress} />
      {/* En escritorio esta acción está en la barra lateral. */}
      <form action={cerrarSesion} className="lg:hidden">
        <button className={`${botonSec} w-full !py-3`}>
          <Icono nombre="logout" className="text-[20px]" /> Cerrar sesión
        </button>
      </form>
    </>
  );
}
