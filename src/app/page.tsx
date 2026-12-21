import Link from "next/link";

const pasos = [
  ["Cobras", "Un viaje, un delivery o una venta."],
  ["Separas", "Un pequeño porcentaje va a tu ahorro."],
  ["Te acompaña", "Es tuyo aunque cambies de trabajo o de app."],
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16 flex flex-col items-center gap-10 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-4xl font-semibold">Ahorro Portátil</h1>
        <p className="max-w-xl text-lg opacity-80">
          Ahorro para tu vejez, pensado para quienes trabajan por su cuenta en
          Perú. Poco a poco, sin mínimos ni trámites.
        </p>
        <Link
          href="/dashboard"
          className="rounded-full bg-[#6c47ff] text-white font-medium h-12 px-6 inline-flex items-center"
        >
          Ir a mi ahorro
        </Link>
      </div>
      <ol className="grid gap-4 sm:grid-cols-3 w-full">
        {pasos.map(([titulo, texto]) => (
          <li key={titulo} className="rounded-2xl border border-foreground/15 p-5">
            <h2 className="font-semibold">{titulo}</h2>
            <p className="text-sm opacity-70">{texto}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
