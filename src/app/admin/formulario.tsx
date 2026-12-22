"use client";

import { useActionState } from "react";
import { entrarAdmin } from "./acciones";

export function Formulario() {
  const [estado, accion, enviando] = useActionState(entrarAdmin, { error: "" });
  return (
    <form
      action={accion}
      className="mx-auto w-full max-w-sm px-4 py-12 flex flex-col gap-3"
    >
      <h1 className="font-headline text-[28px] leading-[34px] font-bold text-pulso-on-surface">Administración</h1>
      <p className="text-[14px] text-pulso-on-surface-variant">
        Solo lectura: desde aquí no se puede mover el dinero de nadie.
      </p>
      <label className="font-label text-[12px] font-semibold text-pulso-on-surface-variant flex flex-col gap-1">
        Clave de acceso
        <input
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-pulso-outline-variant bg-pulso-surface-lowest px-3 py-2.5 text-[15px] text-pulso-on-surface"
        />
      </label>
      {estado.error && (
        <p role="alert" className="rounded-2xl bg-pulso-error-container px-4 py-2.5 text-[14px] text-pulso-on-error-container">
          {estado.error}
        </p>
      )}
      <button
        disabled={enviando}
        className="inline-flex w-full items-center justify-center rounded-full bg-pulso-primary px-6 py-3.5 font-label text-[16px] font-semibold text-pulso-on-primary shadow-lg shadow-pulso-primary/20 cursor-pointer disabled:opacity-40"
      >
        {enviando ? "Verificando…" : "Entrar"}
      </button>
    </form>
  );
}
