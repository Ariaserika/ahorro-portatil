import Link from "next/link";
import { Qoli } from "@/components/qoli";
import { Icono, iconoMarca, tarjeta } from "@/components/ui";

const pasos = [
  ["payments", "Cobras", "Un viaje, un delivery o una venta."],
  ["savings", "Separas", "Un pequeño porcentaje va a tu ahorro."],
  ["lock_clock", "Te acompaña", "Es tuyo aunque cambies de trabajo o de app."],
];

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-pulso-outline-variant bg-pulso-surface-lowest/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className={`${iconoMarca} h-9 w-9`}>
              <Icono nombre="savings" className="text-[20px]" />
            </span>
            <span className="flex flex-col">
              <span className="font-headline text-[19px] font-bold leading-tight text-pulso-on-surface">
                Qolqe
              </span>
              <span className="hidden font-label text-[12px] font-semibold leading-tight text-pulso-on-surface-variant sm:block">
                Tu ahorro te acompaña
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-1 whitespace-nowrap sm:gap-2 font-label text-[14px] font-semibold">
            <Link href="/login" className="rounded-full px-3.5 py-2 text-pulso-primary hover:bg-pulso-primary-container/20">
              Iniciar sesión
            </Link>
            <Link href="/register" className="rounded-full bg-pulso-primary px-4 py-2 text-pulso-on-primary">
              Crear cuenta
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl px-4 py-8 flex flex-col gap-4">
        <section className="hero rounded-3xl p-6 sm:p-10 flex flex-col items-center text-center gap-4 shadow-lg shadow-pulso-primary-container/20">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary-container px-3.5 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
            Ahorro y pensión portátil
          </span>
          <Qoli puestos={["chullo", "visor", "traje-textil", "poncho-semilla", "radio"]} />
          <h1 className="font-headline text-[32px] leading-[38px] sm:text-[42px] sm:leading-[48px] font-bold">
            Ahorra poco a poco y llévalo contigo
          </h1>
          <p className="max-w-xl text-[16px] opacity-90">
            Para quienes trabajan por su cuenta en Perú. Sin mínimos, sin trámites
            y sin perder tu ahorro al cambiar de trabajo.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-label text-[16px] font-semibold text-[#2a14b4] shadow-lg shadow-black/20"
          >
            Crear mi cuenta con huella
          </Link>
        </section>

        <ol className="grid gap-4 sm:grid-cols-3">
          {pasos.map(([icono, titulo, texto]) => (
            <li
              key={titulo}
              className={tarjeta}
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-pulso-secondary-container text-pulso-on-secondary-container">
                <Icono nombre={icono} className="text-[22px]" />
              </span>
              <h2 className="font-headline text-[22px] leading-7 font-semibold text-pulso-on-surface">
                {titulo}
              </h2>
              <p className="text-[14px] leading-5 text-pulso-on-surface-variant">{texto}</p>
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
