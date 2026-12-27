import { Suspense, type ReactNode } from "react";
import { InsigniaConstancia, MarcaOficio } from "@/components/oficio";
import { Shell } from "@/components/shell";
import { EsqueletoPagina } from "@/components/ui";
import { constanciaUsuario, rachaYEscudos } from "@/lib/datos/usuario";
import { exigirUsuario } from "@/lib/sesion";
import { cerrarSesion } from "../(auth)/acciones";

const ITEMS = [
  { href: "/dashboard", texto: "Inicio", icono: "home", corto: "Inicio" },
  { href: "/asesor", texto: "Tu Asesor", icono: "forum", corto: "Asesor" },
  { href: "/savings", texto: "Mi ahorro", icono: "savings", corto: "Ahorrar" },
  { href: "/qoli", texto: "Armario de Qoli", icono: "checkroom", corto: "Qoli" },
  { href: "/transactions", texto: "Historial", icono: "receipt_long", corto: "Historial" },
  { href: "/projection", texto: "Proyección", icono: "trending_up" },
  { href: "/profile", texto: "Perfil", icono: "person", corto: "Perfil" },
];

async function ShellUsuario({ children }: { children: ReactNode }) {
  const u = await exigirUsuario();
  const [constancia, racha] = await Promise.all([constanciaUsuario(), rachaYEscudos()]);
  return (
    <Shell
      marca={<MarcaOficio cuenta={u.stellarAddress} nombre={u.fullName} />}
      insignia={<InsigniaConstancia cuenta={u.stellarAddress} constancia={constancia} racha={racha} />}
      items={ITEMS}
      nombre={u.fullName}
      rol="USER"
      cerrarSesion={cerrarSesion}
    >
      {children}
    </Shell>
  );
}

// La sesión se lee en la petición, así que va detrás de Suspense (Cache Components).
// Aun así, el contenido protegido jamás se envía: ShellX valida antes de renderizar `children`.
// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-5xl p-6"><EsqueletoPagina /></div>}>
      <ShellUsuario>{children}</ShellUsuario>
    </Suspense>
  );
}
