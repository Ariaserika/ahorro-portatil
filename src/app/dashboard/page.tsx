import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { Suspense } from "react";
import { listar, obtenerCuenta } from "@/lib/db";
import { Panel } from "./panel";

export const metadata: Metadata = { title: "Mi ahorro · Ahorro Portátil" };

async function MiAhorro() {
  const { userId, redirectToSignIn } = await auth();
  if (!userId) return redirectToSignIn();
  const [movimientos, cuenta] = await Promise.all([
    listar(userId),
    obtenerCuenta(userId),
  ]);
  return <Panel movimientos={movimientos} cuenta={cuenta} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-center">Cargando tu ahorro…</p>}>
      <MiAhorro />
    </Suspense>
  );
}
