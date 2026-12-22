import Link from "next/link";

const pasos = [
  ["payments", "Cobras", "Un viaje, un delivery o una venta."],
  ["savings", "Separas", "Un pequeño porcentaje va a tu ahorro."],
  ["lock_clock", "Te acompaña", "Es tuyo aunque cambies de trabajo o de app."],
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 flex flex-col gap-4">
      <section className="hero rounded-3xl p-6 sm:p-10 flex flex-col items-center text-center gap-4 shadow-xl shadow-black/20">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pulso-secondary-container px-3.5 py-1 font-label text-[12px] font-semibold text-pulso-on-secondary-container">
          Ahorro y pensión portátil
        </span>
        <h1 className="font-headline text-[32px] leading-[38px] sm:text-[42px] sm:leading-[48px] font-bold">
          Ahorra poco a poco y llévalo contigo
        </h1>
        <p className="max-w-xl text-[16px] opacity-90">
          Para quienes trabajan por su cuenta en Perú. Sin mínimos, sin trámites
          y sin perder tu ahorro al cambiar de trabajo.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-pulso-surface-lowest px-6 py-3.5 font-label text-[16px] font-semibold text-pulso-primary shadow-lg shadow-black/20"
        >
          Ir a mi ahorro
        </Link>
      </section>

      <ol className="grid gap-4 sm:grid-cols-3">
        {pasos.map(([icono, titulo, texto]) => (
          <li
            key={titulo}
            className="rounded-3xl border border-pulso-outline-variant bg-pulso-surface p-4 flex flex-col gap-2"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-pulso-secondary-container text-pulso-on-secondary-container">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                {icono}
              </span>
            </span>
            <h2 className="font-headline text-[22px] leading-7 font-semibold text-pulso-on-surface">
              {titulo}
            </h2>
            <p className="text-[14px] leading-5 text-pulso-on-surface-variant">{texto}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
