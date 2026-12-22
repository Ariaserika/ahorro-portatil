"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  claveCorrecta,
  COOKIE_ADMIN,
  adminConfigurado,
  valorCookie,
} from "@/lib/admin-sesion";

export async function entrarAdmin(
  _anterior: { error: string },
  datos: FormData,
): Promise<{ error: string }> {
  if (!adminConfigurado()) {
    return { error: "El panel de administración no está configurado." };
  }
  // Frena los intentos automáticos de adivinar la clave.
  await new Promise((r) => setTimeout(r, 800));
  if (!claveCorrecta(String(datos.get("clave") ?? ""))) {
    return { error: "Clave incorrecta." };
  }
  (await cookies()).set(COOKIE_ADMIN, valorCookie(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
    path: "/",
  });
  redirect("/admin");
}

export async function salirAdmin() {
  (await cookies()).delete(COOKIE_ADMIN);
  redirect("/admin");
}
