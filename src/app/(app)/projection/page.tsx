import type { Metadata } from "next";
import { CabeceraPagina } from "@/components/ui";
import { exigirUsuario } from "@/lib/sesion";
import { Calculadora } from "./calculadora";

export const metadata: Metadata = { title: "Proyección" };

export default async function Page() {
  const u = await exigirUsuario();
  return (
    <>
      <CabeceraPagina titulo="Proyección" descripcion="Calcula cuánto podrías juntar y compara escenarios de rendimiento." />
      <Calculadora cuenta={u.stellarAddress} meta={u.savingsGoal} />
    </>
  );
}
