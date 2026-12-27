"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SyntheticEvent } from "react";
import { Icono, boton, campo, etiqueta, tarjeta, titulo } from "@/components/ui";
import { useToast } from "@/components/toast";
import {
  crearCuentaNueva,
  reclamarCuentaExistente,
  type CuentaParaRegistrar,
} from "@/lib/passkey-cliente";
import { registrarCuenta } from "../acciones";

export function FormularioRegistro() {
  const router = useRouter();
  const avisar = useToast();
  const [ocupado, setOcupado] = useState(false);
  const [paso, setPaso] = useState("");
  const [error, setError] = useState("");

  async function enviar(e: SyntheticEvent, existente: boolean) {
    e.preventDefault();
    const el = e.currentTarget as HTMLFormElement | HTMLButtonElement;
    const form = el instanceof HTMLFormElement ? el : el.form!;
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const datos = {
      fullName: String(f.get("fullName") ?? ""),
      email: String(f.get("email") ?? ""),
      dni: String(f.get("dni") ?? ""),
      password: String(f.get("password") ?? ""),
    };
    if (datos.password !== String(f.get("password2") ?? "")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setOcupado(true);
    setError("");
    try {
      setPaso(existente ? "Verificando tu cuenta anterior…" : "Creando tu cuenta con passkey…");
      const cuenta: CuentaParaRegistrar = existente
        ? await reclamarCuentaExistente()
        : await crearCuentaNueva(datos.email || "trabajador");
      setPaso("Guardando tu registro…");
      const r = await registrarCuenta({ ...datos, ...cuenta });
      if (!r.ok) throw new Error(r.error);
      avisar("ok", "¡Cuenta creada!");
      // Una cuenta nueva empieza eligiendo su oficio; quien administra va directo a su consola.
      router.replace(r.destino === "/dashboard" ? "/qoli/oficio" : r.destino);
      router.refresh();
    } catch (err) {
      const texto =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Cancelaste la verificación."
          : err instanceof Error
            ? err.message
            : "No se pudo crear la cuenta.";
      setError(texto);
      avisar("error", texto);
      setOcupado(false);
      setPaso("");
    }
  }

  return (
    <form className={tarjeta} onSubmit={(e) => enviar(e, false)}>
      <h1 className={titulo}>Crear cuenta</h1>
      <p className="text-[14px] text-pulso-on-surface-variant">
        Entrarás con tu correo y tu contraseña. Además, al crear la cuenta se genera una passkey
        (huella o Face ID) en este dispositivo: es la que firma tus movimientos de ahorro en Stellar.
      </p>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        Nombre completo
        <input name="fullName" required minLength={2} maxLength={100} autoComplete="name" className={campo} />
      </label>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        Correo electrónico
        <input name="email" type="email" required maxLength={254} autoComplete="email" className={campo} />
      </label>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        DNI <span className="font-normal">(opcional)</span>
        <input name="dni" inputMode="numeric" pattern="\d{8}" maxLength={8} placeholder="8 dígitos" className={`${campo} cifras`} />
      </label>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        Contraseña
        <input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" placeholder="Mínimo 8 caracteres" className={campo} />
      </label>
      <label className={`${etiqueta} flex flex-col gap-1`}>
        Repite la contraseña
        <input name="password2" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={campo} />
      </label>
      {error && (
        <p role="alert" className="rounded-2xl bg-pulso-error-container px-4 py-2.5 text-[14px] text-pulso-on-error-container">
          {error}
        </p>
      )}
      {paso && <p className="text-[14px] text-pulso-on-surface-variant" role="status">{paso}</p>}
      <button className={`${boton} w-full`} disabled={ocupado}>
        <Icono nombre="fingerprint" className="text-[22px]" />
        {ocupado ? "Procesando…" : "Crear cuenta con huella"}
      </button>
      <button
        type="button"
        disabled={ocupado}
        className="cursor-pointer font-label text-[13px] font-semibold text-pulso-primary underline disabled:opacity-40"
        onClick={(e) => enviar(e, true)}
      >
        Ya tenía una cuenta de la versión anterior en este dispositivo
      </button>
      <p className="text-center text-[14px] text-pulso-on-surface-variant">
        ¿Ya estás registrado?{" "}
        <Link href="/login" className="font-semibold text-pulso-primary underline">
          Iniciar sesión
        </Link>
      </p>
    </form>
  );
}
