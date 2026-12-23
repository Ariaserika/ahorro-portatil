"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icono, boton, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import { firmarReto } from "@/lib/passkey-cliente";
import { iniciarSesion, pedirReto } from "../acciones";

export function FormularioLogin() {
  const router = useRouter();
  const avisar = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  async function entrar() {
    setOcupado(true);
    setError("");
    try {
      const r = await pedirReto("login");
      if (!r.ok) throw new Error(r.error);
      const asercion = await firmarReto(r.reto);
      const res = await iniciarSesion({ reto: r.reto, asercion });
      if (!res.ok) throw new Error(res.error);
      router.replace(res.destino);
      router.refresh();
    } catch (e) {
      const texto =
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Cancelaste la verificación."
          : e instanceof Error
            ? e.message
            : "No se pudo iniciar sesión.";
      setError(texto);
      avisar("error", texto);
      setOcupado(false);
    }
  }

  return (
    <section className={tarjeta}>
      <h1 className={titulo}>Iniciar sesión</h1>
      <p className="text-[14px] text-pulso-on-surface-variant">
        Entra con la huella o Face ID de tu dispositivo. No hay contraseña que recordar.
      </p>
      {error && (
        <p role="alert" className="rounded-2xl bg-pulso-error-container px-4 py-2.5 text-[14px] text-pulso-on-error-container">
          {error}
        </p>
      )}
      <button className={`${boton} w-full`} onClick={entrar} disabled={ocupado}>
        <Icono nombre="fingerprint" className="text-[22px]" />
        {ocupado ? "Verificando…" : "Entrar con mi passkey"}
      </button>
      <p className="text-center text-[14px] text-pulso-on-surface-variant">
        ¿No tienes cuenta?{" "}
        <Link href="/register" className="font-semibold text-pulso-primary underline">
          Crear cuenta
        </Link>
      </p>
    </section>
  );
}
