import { redirect } from "next/navigation";
import { inicioDe, obtenerSesion } from "@/lib/sesion";

/** Quien ya tiene sesión no necesita ver /login ni /register: va a su panel. */
export async function RedirigirSiHaySesion() {
  const u = await obtenerSesion();
  if (u) redirect(inicioDe(u.role));
  return null;
}
