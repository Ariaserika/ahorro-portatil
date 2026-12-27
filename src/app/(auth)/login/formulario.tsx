"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icono, boton, campo, etiqueta, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import { iniciarSesion } from "../acciones";

export function FormularioLogin() {
  const router = useRouter();
  const avisar = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setOcupado(true);
    setError("");
    try {
      const res = await iniciarSesion({
        email: String(f.get("email") ?? ""),
        password: String(f.get("password") ?? ""),
      });
      if (!res.ok) throw new Error(res.error);
      router.replace(res.destino);
      router.refresh();
    } catch (err) {
      const texto = err instanceof Error ? err.message : "No se pudo iniciar sesión.";
      setError(texto);
      avisar("error", texto);
      setOcupado(false);
    }
  }

  return (
    <form className={tarjeta} onSubmit={entrar}>
      <h1 className={titulo}>Iniciar sesión</h1>
      <p className="text-[14px] text-pulso-on-surface-variant">Entra con tu correo y tu contraseña.</p>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        Correo electrónico
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={campo} />
      </label>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        Contraseña
        <input name="password" type="password" required maxLength={200} autoComplete="current-password" className={campo} />
      </label>
      {error && (
        <p role="alert" className="rounded-2xl bg-pulso-error-container px-4 py-2.5 text-[14px] text-pulso-on-error-container">
          {error}
        </p>
      )}
      <button className={`${boton} w-full`} disabled={ocupado}>
        <Icono nombre="login" className="text-[22px]" />
        {ocupado ? "Entrando…" : "Entrar"}
      </button>
      <p className="text-center text-[14px] text-pulso-on-surface-variant">
        ¿No tienes cuenta?{" "}
        <Link href="/register" className="font-semibold text-pulso-primary underline">
          Crear cuenta
        </Link>
      </p>
    </form>
  );
}
