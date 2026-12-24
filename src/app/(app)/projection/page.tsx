import type { Metadata } from "next";
import { CabeceraPagina } from "@/components/ui";
import { exigirUsuario } from "@/lib/sesion";
import { Calculadora } from "./calculadora";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Proyección" };

export default async function Page() {
  const u = await exigirUsuario();
  return (
    <>
      <CabeceraPagina titulo="Proyección" descripcion="Calcula cuánto podrías juntar y compara escenarios de rendimiento." />
      <Calculadora cuenta={u.stellarAddress} meta={u.savingsGoal} nombreObjetivo={u.goalName} />
    </>
  );
}
