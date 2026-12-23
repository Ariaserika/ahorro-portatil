"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icono } from "./ui";

export type ItemNav = { href: string; texto: string; icono: string };

/** Barra lateral (escritorio) y cajón (móvil). Cambia el rótulo según el rol. */
export function Shell(p: {
  items: ItemNav[];
  nombre: string;
  rol: "ADMIN" | "USER";
  cerrarSesion: () => Promise<void>;
  children: ReactNode;
}) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const activo = (href: string) =>
    href === "/admin" ? ruta === href : ruta === href || ruta.startsWith(`${href}/`);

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
              ? "bg-pulso-primary-container text-pulso-on-primary-container"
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
      <form action={p.cerrarSesion}>
        <button className="flex w-full cursor-pointer items-center gap-3 rounded-full px-4 py-2.5 font-label text-[14px] font-semibold text-pulso-on-surface-variant hover:bg-pulso-surface-high">
          <Icono nombre="logout" className="text-[20px]" />
          Cerrar sesión
        </button>
      </form>
    </div>
  );

  const marca = (
    <Link href="/" className="flex items-center gap-2.5 px-2">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-pulso-primary-container text-pulso-on-primary-container">
        <Icono nombre={p.rol === "ADMIN" ? "admin_panel_settings" : "volunteer_activism"} className="text-[20px]" />
      </span>
      <span className="flex flex-col">
        <span className="font-headline text-[19px] font-bold leading-tight text-pulso-on-surface">Qolqe</span>
        <span className="font-label text-[11px] font-semibold leading-tight text-pulso-on-surface-variant">
          {p.rol === "ADMIN" ? "Consola de administración" : "Tu ahorro te acompaña"}
        </span>
      </span>
    </Link>
  );

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-pulso-outline-variant bg-pulso-surface-lowest/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
        {marca}
        <button
          aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={abierto}
          className="cursor-pointer rounded-full p-2 text-pulso-on-surface hover:bg-pulso-surface-high"
          onClick={() => setAbierto((a) => !a)}
        >
          <Icono nombre={abierto ? "close" : "menu"} />
        </button>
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
          {nav}
        </div>
        {pie}
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6">{p.children}</div>
      </div>
    </div>
  );
}
