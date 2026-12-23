import Link from "next/link";
import { Suspense } from "react";
import { Icono } from "@/components/ui";
import { RedirigirSiHaySesion } from "./redirigir";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-4 py-10">
      <Link href="/" className="flex items-center justify-center gap-2.5">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-pulso-primary-container text-pulso-on-primary-container">
          <Icono nombre="volunteer_activism" className="text-[22px]" />
        </span>
        <span className="font-headline text-[24px] font-bold text-pulso-on-surface">Qolqe</span>
      </Link>
      <Suspense>
        <RedirigirSiHaySesion />
      </Suspense>
      {children}
    </main>
  );
}
