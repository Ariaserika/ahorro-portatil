"use client";

import { useActionState } from "react";
import { entrarAdmin } from "./acciones";

export function Formulario() {
  const [estado, accion, enviando] = useActionState(entrarAdmin, { error: "" });
  return (
    <form
      action={accion}
      className="mx-auto w-full max-w-sm px-4 py-16 flex flex-col gap-3"
    >
      <h1 className="text-xl font-semibold">Administración</h1>
      <p className="text-sm opacity-70">
        Solo lectura: desde aquí no se puede mover el dinero de nadie.
      </p>
      <label className="text-sm">
        Clave de acceso
        <input
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-lg border border-foreground/20 bg-transparent px-3 py-2"
        />
      </label>
      {estado.error && (
        <p role="alert" className="text-sm text-red-500">
          {estado.error}
        </p>
      )}
      <button
        disabled={enviando}
        className="rounded-full bg-[#6c47ff] text-white font-medium h-11 px-5 cursor-pointer disabled:opacity-40"
      >
        {enviando ? "Verificando…" : "Entrar"}
      </button>
    </form>
  );
}
