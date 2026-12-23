import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { Shell } from "@/components/shell";
import { EsqueletoPagina } from "@/components/ui";
import { exigirAdmin } from "@/lib/sesion";
import { cerrarSesion } from "../(auth)/acciones";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: { default: "Administración", template: "%s · Administración · Qolqe" }, robots: { index: false } };

const ITEMS = [
  { href: "/admin", texto: "Resumen", icono: "space_dashboard" },
  { href: "/admin/users", texto: "Usuarios", icono: "group" },
  { href: "/admin/transactions", texto: "Transacciones", icono: "swap_horiz" },
  { href: "/admin/analytics", texto: "Analítica", icono: "monitoring" },
  { href: "/admin/audit", texto: "Auditoría", icono: "policy" },
];

async function ShellAdmin({ children }: { children: ReactNode }) {
  const u = await exigirAdmin();
  return (
    <Shell items={ITEMS} nombre={u.fullName} rol="ADMIN" cerrarSesion={cerrarSesion}>
      {children}
    </Shell>
  );
}

// La sesión se lee en la petición, así que va detrás de Suspense (Cache Components).
// Aun así, el contenido protegido jamás se envía: ShellX valida antes de renderizar `children`.
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-6xl p-6"><EsqueletoPagina /></div>}>
      <ShellAdmin>{children}</ShellAdmin>
    </Suspense>
  );
}
