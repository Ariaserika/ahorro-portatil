import Link from "next/link";
import { Qoli } from "@/components/qoli";
import { CalculadoraLanding } from "./calculadora-landing";
import { Icono, iconoMarca } from "@/components/ui";

const confianza = [
  ["bolt", "Sin trámites ni monto mínimo"],
  ["verified_user", "Cada movimiento, verificable en Stellar"],
  ["lock", "Tu dinero siempre es tuyo"],
] as const;

const publico = [
  ["moped", "Repartidores y conductores", "App de delivery o taxi, cobro por viaje."],
  ["storefront", "Comerciantes y vendedoras", "Mercado, bodega o venta ambulante."],
  ["handyman", "Trabajadores independientes", "Gasfitero, estilista, tejedora, técnico."],
  ["home_work", "Trabajo del hogar e ingresos variables", "Sin planilla fija, sin cuenta bancaria formal."],
] as const;

const pasos = [
  ["payments", "Cobras", "Un viaje, una venta, un delivery."],
  ["percent", "Separas un %", "Tú eliges el porcentaje, o lo automatizas y te olvidas del tema."],
  ["call_split", "Se divide solo", "Emergencia disponible ya, Futuro protegido y creciendo."],
  ["trending_up", "Ves tu progreso", "Racha, nivel y cuánto llevas ahorrado, siempre a la vista."],
] as const;

const hecho = [
  ["price_check", "Sin monto mínimo", "Empieza con lo que tengas, sin comisión por ahorrar seguido."],
  ["savings", "Tu plata, tuya", "Retiro de emergencia siempre disponible, sin preguntas."],
  ["badge", "Sin planilla, sin problema", "Funciona aunque no tengas cuenta bancaria tradicional."],
  ["workspace_premium", "Construyes historial", "Tu constancia te abre puertas a créditos y seguros reales."],
] as const;

const preguntas = [
  [
    "¿Es seguro guardar mi plata aquí?",
    "Tu ahorro queda registrado en la red Stellar, auditable públicamente, y cada movimiento se firma con tu huella o Face ID.",
  ],
  [
    "¿Puedo sacar mi dinero cuando quiera?",
    "Tu bolsillo de Emergencia tiene retiro inmediato siempre. Tu bolsillo de Futuro está pensado para crecer con el tiempo.",
  ],
  [
    "¿Necesito cuenta bancaria?",
    "No. Puedes recargar desde Yape, Plin o un agente cercano, sin necesidad de abrir una cuenta en un banco tradicional.",
  ],
  [
    "¿Cuánto cuesta usarlo?",
    "Abrir tu cuenta y ahorrar no tiene costo ni monto mínimo. Ganas rendimiento sobre lo que guardas, sin comisiones escondidas.",
  ],
] as const;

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

      <main className="mx-auto w-full max-w-3xl px-4 py-8 flex flex-col gap-16">
        {/* Hero */}
        <section className="hero rounded-3xl p-6 sm:p-10 flex flex-col items-center text-center gap-4 shadow-lg shadow-pulso-primary-container/20">
          <Qoli puestos={["chullo", "visor", "traje-textil", "poncho-semilla", "radio"]} />
          <h1 className="font-headline text-[32px] leading-[38px] sm:text-[42px] sm:leading-[48px] font-bold">
            Tu plata, protegida y creciendo, sin importar cuánto ganes hoy
          </h1>
          <p className="max-w-xl text-[16px] opacity-90">
            Aparta un poco cada vez que cobras. Nosotros lo cuidamos, lo hacemos crecer y lo
            tenemos listo para cuando lo necesites de verdad.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-label text-[16px] font-semibold text-[#2a14b4] shadow-lg shadow-black/20"
          >
            Crear mi cuenta con huella
          </Link>
          <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-label text-[13px] font-semibold opacity-90">
            {confianza.map(([icono, texto]) => (
              <li key={texto} className="flex items-center gap-1.5">
                <Icono nombre={icono} className="text-[16px]" />
                {texto}
              </li>
            ))}
          </ul>
        </section>

        {/* Calculadora */}
        <CalculadoraLanding />

        {/* Para quién es */}
        <section className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <h2 className="font-headline text-[26px] leading-8 font-semibold text-pulso-on-surface">
              ¿Para quién es Qolqe?
            </h2>
            <p className="mt-2 text-[15px] text-pulso-on-surface-variant">
              Para cualquier persona que gana su plata día a día, sin sueldo fijo ni planilla.
            </p>
          </div>
          <ul className="flex flex-col divide-y divide-pulso-outline-variant">
            {publico.map(([icono, titulo, texto]) => (
              <li key={titulo} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-pulso-secondary-container text-pulso-on-secondary-container">
                  <Icono nombre={icono} className="text-[20px]" />
                </span>
                <span>
                  <span className="block font-headline text-[16px] font-semibold text-pulso-on-surface">
                    {titulo}
                  </span>
                  <span className="block text-[14px] text-pulso-on-surface-variant">{texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Cómo funciona */}
        <section>
          <h2 className="font-headline text-[26px] leading-8 font-semibold text-pulso-on-surface text-center">
            Cómo funciona
          </h2>
          <p className="mt-2 text-center text-[15px] text-pulso-on-surface-variant">
            Cuatro pasos, sin trámites ni letra chica.
          </p>
          <ol className="relative mt-8 grid gap-8 sm:grid-cols-4 sm:gap-4">
            <div className="absolute left-0 right-0 top-5 hidden h-px bg-pulso-outline-variant sm:block" aria-hidden="true" />
            {pasos.map(([icono, titulo, texto], i) => (
              <li key={titulo} className="relative flex flex-col items-center text-center gap-2">
                <span className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-pulso-primary text-pulso-on-primary shadow-sm">
                  <Icono nombre={icono} className="text-[20px]" />
                </span>
                <h3 className="font-headline text-[16px] font-semibold text-pulso-on-surface">
                  {i + 1}. {titulo}
                </h3>
                <p className="max-w-[18ch] text-[13px] text-pulso-on-surface-variant">{texto}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Hecho para cómo vives */}
        <section className="rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-6 sm:p-8">
          <h2 className="font-headline text-[26px] leading-8 font-semibold text-pulso-on-surface">
            Hecho para cómo vives, no para cómo factura un banco
          </h2>
          <ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {hecho.map(([icono, titulo, texto]) => (
              <li key={titulo} className="flex items-start gap-3">
                <Icono nombre={icono} className="mt-0.5 shrink-0 text-[20px] text-pulso-primary" />
                <span>
                  <span className="block font-headline text-[15px] font-semibold text-pulso-on-surface">
                    {titulo}
                  </span>
                  <span className="block text-[14px] text-pulso-on-surface-variant">{texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Testimonio */}
        <section className="flex flex-col items-center gap-4 text-center">
          <Qoli feliz className="h-20 w-24" />
          <blockquote className="max-w-xl font-headline text-[22px] leading-8 font-semibold text-pulso-on-surface">
            “Antes guardaba lo que sobraba del día bajo el colchón. Ahora cada venta aparta su
            partecita sola, y ya tengo con qué afrontar un imprevisto.”
          </blockquote>
          <p className="font-label text-[14px] font-semibold text-pulso-on-surface-variant">
            María, vendedora ambulante
          </p>
        </section>

        {/* Preguntas frecuentes */}
        <section>
          <h2 className="font-headline text-[26px] leading-8 font-semibold text-pulso-on-surface">
            Preguntas frecuentes
          </h2>
          <div className="mt-4 flex flex-col divide-y divide-pulso-outline-variant rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta">
            {preguntas.map(([pregunta, respuesta]) => (
              <details key={pregunta} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-headline text-[16px] font-semibold text-pulso-on-surface">
                  {pregunta}
                  <Icono
                    nombre="expand_more"
                    className="shrink-0 text-[20px] text-pulso-on-surface-variant transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="mt-2 text-[14px] text-pulso-on-surface-variant">{respuesta}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="hero rounded-3xl p-8 sm:p-10 flex flex-col items-center text-center gap-4">
          <h2 className="font-headline text-[26px] sm:text-[30px] font-bold">
            Empieza a ahorrar hoy, sin complicaciones
          </h2>
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 font-label text-[16px] font-semibold text-[#2a14b4] shadow-lg shadow-black/20"
          >
            Crear mi cuenta gratis
          </Link>
        </section>
      </main>

      <footer className="border-t border-pulso-outline-variant px-4 py-6 text-center text-[13px] text-pulso-on-surface-variant">
        <span className="font-headline font-semibold text-pulso-on-surface">Qolqe</span> · Ahorro
        y pensión portátil para Perú
      </footer>
    </>
  );
}
