import Link from "next/link";
import { Suspense } from "react";
import { Qoli } from "@/components/qoli";
import { Icono, iconoMarca } from "@/components/ui";
import { RedirigirSiHaySesion } from "./redirigir";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-4 py-10">
      <Link href="/" className="flex items-center justify-center gap-2.5">
        <span className={`${iconoMarca} h-10 w-10`}>
          <Icono nombre="savings" className="text-[22px]" />
        </span>
        <span className="font-headline text-[24px] font-bold text-pulso-on-surface">Qolqe</span>
      </Link>
      <div className="hero flex justify-center rounded-3xl py-3 shadow-lg shadow-pulso-primary-container/20">
        <Qoli puestos={["chullo", "poncho-semilla"]} feliz className="h-36 w-48" />
      </div>
      <Suspense>
        <RedirigirSiHaySesion />
      </Suspense>
      {children}
    </main>
  );
}
