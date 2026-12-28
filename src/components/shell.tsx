"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { BotonTema } from "./tema";
import { Icono, iconoMarca } from "./ui";

/** `corto`: rótulo en la barra inferior del móvil; sin él, el ítem solo sale en escritorio. */
export type ItemNav = { href: string; texto: string; icono: string; corto?: string };

/**
 * Barra lateral en escritorio. En móvil, pestañas inferiores si los ítems traen `corto`;
 * si no (consola de administración), un cajón con todo el menú.
 */
export function Shell(p: {
  items: ItemNav[];
  nombre: string;
  rol: "ADMIN" | "USER";
  cerrarSesion: () => Promise<void>;
  /** Reemplaza el ícono y el rótulo de la marca. */
  marca?: ReactNode;
  insignia?: ReactNode;
  children: ReactNode;
}) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const activo = (href: string) =>
    href === "/admin" ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);

  const pestanas = p.items.filter((i) => i.corto);

  const nav = (
    <nav aria-label="Principal" className="flex flex-col gap-1">
      {p.items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          onClick={() => setAbierto(false)}
          aria-current={activo(i.href) ? "page" : undefined}
          className={`flex items-center gap-3 rounded-full px-4 py-2.5 font-label text-[14px] font-semibold ${
            activo(i.href)
              ? "bg-pulso-surface text-pulso-primary"
              : "text-pulso-on-surface-variant hover:bg-pulso-surface-high"
          }`}
        >
          <Icono nombre={i.icono} className="text-[20px]" />
          {i.texto}
        </Link>
      ))}
    </nav>
  );

  const pie = (
    <div className="flex flex-col gap-2 border-t border-pulso-outline-variant pt-3">
      <div className="px-2">
        <p className="truncate font-label text-[14px] font-semibold text-pulso-on-surface">{p.nombre}</p>
        <p className="font-label text-[12px] text-pulso-on-surface-variant">
          {p.rol === "ADMIN" ? "Administrador" : "Trabajador"}
        </p>
      </div>
      <BotonTema conTexto />
      <form action={p.cerrarSesion}>
        <button className="flex w-full cursor-pointer items-center gap-3 rounded-full px-4 py-2.5 font-label text-[14px] font-semibold text-pulso-on-surface-variant hover:bg-pulso-surface-high">
          <Icono nombre="logout" className="text-[20px]" />
          Cerrar sesión
        </button>
      </form>
    </div>
  );

  const marca = (
    <Link href="/" className="flex min-w-0 items-center gap-2.5 px-2">
      {p.marca ?? (
        <>
          <span className={`${iconoMarca} h-9 w-9`}>
            <Icono nombre={p.rol === "ADMIN" ? "admin_panel_settings" : "savings"} className="text-[20px]" />
          </span>
          <span className="flex flex-col">
            <span className="font-headline text-[19px] font-bold leading-tight text-pulso-on-surface">Qolqe</span>
            <span className="font-label text-[12px] font-semibold leading-tight text-pulso-on-surface-variant">
              {p.rol === "ADMIN" ? "Consola de administración" : `Ahorro de ${p.nombre.split(" ")[0]}`}
            </span>
          </span>
        </>
      )}
    </Link>
  );

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-pulso-outline-variant bg-pulso-surface-lowest/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        {marca}
        {pestanas.length > 0 ? (
          <div className="flex items-center gap-1">
            {p.insignia}
            <BotonTema />
          </div>
        ) : (
          <button
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={abierto}
            className="cursor-pointer rounded-full p-2 text-pulso-on-surface hover:bg-pulso-surface-high"
            onClick={() => setAbierto((a) => !a)}
          >
            <Icono nombre={abierto ? "close" : "menu"} />
          </button>
        )}
      </header>

      {abierto && (
        <div className="fixed inset-0 top-[57px] z-20 flex flex-col justify-between gap-4 overflow-y-auto bg-pulso-surface-lowest p-4 lg:hidden">
          {nav}
          {pie}
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between gap-4 border-r border-pulso-outline-variant bg-pulso-surface-lowest p-4 lg:flex">
        <div className="flex flex-col gap-6">
          {marca}
          {p.insignia && <div className="px-2">{p.insignia}</div>}
          {nav}
        </div>
        {pie}
      </aside>

      <div className="min-w-0 flex-1">
        <div className={`mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 lg:py-6 ${pestanas.length > 0 ? "pb-28 lg:pb-6" : ""}`}>{p.children}</div>
      </div>

      {pestanas.length > 0 && (
        <nav
          aria-label="Navegación principal"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-pulso-outline-variant bg-pulso-surface-lowest/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto grid max-w-lg auto-cols-fr grid-flow-col px-2 py-2">
            {pestanas.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                aria-current={activo(i.href) ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-1 font-label text-[12px] ${
                  activo(i.href) ? "font-semibold text-pulso-primary" : "text-pulso-on-surface-variant"
                }`}
              >
                <span className={`inline-flex h-8 w-12 items-center justify-center rounded-full ${activo(i.href) ? "bg-pulso-surface" : ""}`}>
                  <Icono nombre={i.icono} className="text-[22px]" />
                </span>
                {i.corto}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
