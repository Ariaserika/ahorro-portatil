import type { Metadata } from "next";
import { CabeceraPagina } from "@/components/ui";
import { exigirUsuario } from "@/lib/sesion";
import { ChatAsesor } from "./chat";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Asesor" };

export default async function Page() {
  await exigirUsuario();
  return (
    <>
      <CabeceraPagina
        titulo="Tu Asesor"
        descripcion="Pregúntale sobre tu ahorro, tus deudas o cómo sacarle más provecho a la app."
      />
      <ChatAsesor />
    </>
  );
}
