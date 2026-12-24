import type { Metadata } from "next";
import { exigirUsuario } from "@/lib/sesion";
import { Armario } from "./armario";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Armario de Qoli" };

export default async function Page() {
  const u = await exigirUsuario();
  return <Armario cuenta={u.stellarAddress} meta={u.savingsGoal} />;
}
