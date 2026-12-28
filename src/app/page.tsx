import Link from "next/link";
import { BotonTema } from "@/components/tema";
import { Chanchito } from "@/components/chanchito";
import { Qoli } from "@/components/qoli";
import { CalculadoraLanding } from "./calculadora-landing";
import { Icono, iconoMarca } from "@/components/ui";
import { Persona, type OficioPersona } from "@/components/personas";

const confianza = [
  ["bolt", "Sin trámites ni monto mínimo"],
  ["verified_user", "Cada movimiento, verificable en Stellar"],
  ["lock", "Tu dinero siempre es tuyo"],
] as const;

/** Quién usa Qolqe: cada tarjeta lleva a Qoli con el traje de ese oficio. */
const publico: {
  persona: OficioPersona;
  titulo: string;
  texto: string;
  fondo: string;
}[] = [
  { persona: "repartidor", titulo: "Conductores y repartidores", texto: "App de delivery o taxi, cobro por viaje.", fondo: "from-indigo-500 to-indigo-800" },
  { persona: "comerciante", titulo: "Comerciantes y vendedoras", texto: "Mercado, bodega o puesto propio.", fondo: "from-teal-500 to-teal-800" },
  { persona: "ambulante", titulo: "Vendedores ambulantes", texto: "De sol en sol, cobrando en la calle.", fondo: "from-fuchsia-500 to-fuchsia-800" },
  { persona: "estilista", titulo: "Estilistas y cuidado personal", texto: "Cada cliente, un cobro que cuenta.", fondo: "from-rose-500 to-rose-800" },
  { persona: "obrero", titulo: "Construcción y oficios", texto: "Gasfiteros, albañiles, técnicos y más.", fondo: "from-amber-500 to-amber-700" },
  { persona: "hogar", titulo: "Trabajo del hogar", texto: "Ingresos variables, sin planilla fija.", fondo: "from-sky-500 to-sky-800" },
];

const necesitas = [
  "Un celular con internet y huella o Face ID.",
  "Tu nombre y un correo electrónico.",
  "Una contraseña de 8 caracteres o más.",
  "El DNI es opcional: puedes agregarlo después.",
] as const;

const noNecesitas = [
  ["business_center", "Trabajar en una empresa"],
  ["badge", "Estar en planilla"],
  ["account_balance", "Tener cuenta bancaria"],
  ["price_check", "Un monto mínimo para empezar"],
  ["receipt_long", "Comprobar tus ingresos"],
  ["credit_score", "Historial crediticio ni aval"],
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
  ["smartphone", "Todo desde tu celular", "Cobras, separas y retiras sin hacer fila ni ir a una agencia."],
  ["workspace_premium", "Construyes historial", "Tu constancia te abre puertas a créditos y seguros reales."],
] as const;

const preguntas = [
  [
    "¿Qué necesito para abrir mi cuenta?",
    "Un celular con huella o Face ID, tu nombre, un correo y una contraseña. No necesitas trabajar en una empresa, estar en planilla, tener cuenta bancaria ni demostrar tus ingresos.",
  ],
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

const H2 = "font-headline text-[30px] leading-[36px] sm:text-[40px] sm:leading-[46px] font-bold text-pulso-on-surface";
const CONTENEDOR = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const botonClaro =
  "inline-flex items-center justify-center gap-2 rounded-full bg-white px-8 py-4 font-label text-[17px] font-semibold text-[#2a14b4] shadow-lg shadow-black/20 hover:bg-white/90";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-pulso-outline-variant bg-pulso-surface-lowest/95 backdrop-blur-md">
        <div className={`${CONTENEDOR} flex items-center justify-between gap-2 py-3`}>
          <Link href="/" className="flex items-center gap-3">
            <span className={`${iconoMarca} h-10 w-10`}>
              <Icono nombre="savings" className="text-[22px]" />
            </span>
            <span className="flex flex-col">
              <span className="font-headline text-[22px] font-bold leading-tight text-pulso-on-surface">Qolqe</span>
              <span className="hidden font-label text-[12px] font-semibold leading-tight text-pulso-on-surface-variant sm:block">
                Tu ahorro te acompaña
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 font-label text-[15px] font-semibold text-pulso-on-surface-variant lg:flex">
            <a href="#para-quien" className="hover:text-pulso-primary">¿Para quién es?</a>
            <a href="#requisitos" className="hover:text-pulso-primary">Requisitos</a>
            <a href="#como-funciona" className="hover:text-pulso-primary">Cómo funciona</a>
            <a href="#preguntas" className="hover:text-pulso-primary">Preguntas</a>
          </nav>
          <div className="flex items-center gap-1 whitespace-nowrap font-label text-[15px] font-semibold sm:gap-2">
            <BotonTema />
            <Link href="/login" className="rounded-full px-4 py-2.5 text-pulso-primary hover:bg-pulso-primary-container/20">
              Iniciar sesión
            </Link>
            <Link href="/register" className="rounded-full bg-pulso-primary px-5 py-2.5 text-pulso-on-primary">
              Crear cuenta
            </Link>
          </div>
        </div>
      </header>

      <main className="flex flex-col gap-24 pb-24 sm:gap-28">
        {/* Hero */}
        <section className="hero">
          <div className={`${CONTENEDOR} grid items-center gap-8 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]`}>
            <div className="flex flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-label text-[14px] font-semibold">
                <Icono nombre="verified_user" className="text-[18px]" />
                Ahorro y pensión portátil para Perú
              </span>
              <h1 className="font-headline text-[40px] leading-[46px] sm:text-[56px] sm:leading-[62px] font-bold">
                Tu plata, protegida y creciendo, sin importar cuánto ganes hoy
              </h1>
              <p className="max-w-xl text-[18px] leading-7 opacity-90">
                Aparta un poco cada vez que cobras. Nosotros lo cuidamos, lo hacemos crecer y lo
                tenemos listo para cuando lo necesites de verdad.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link href="/register" className={botonClaro}>
                  Crear mi cuenta con huella
                </Link>
                <a href="#requisitos" className="rounded-full border border-white/40 px-7 py-4 font-label text-[17px] font-semibold hover:bg-white/10">
                  Ver requisitos
                </a>
              </div>
              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 font-label text-[14px] font-semibold opacity-90">
                {confianza.map(([icono, texto]) => (
                  <li key={texto} className="flex items-center gap-1.5">
                    <Icono nombre={icono} className="text-[18px]" />
                    {texto}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-center">
              <Chanchito className="h-72 w-full max-w-lg sm:h-[26rem]" />
            </div>
          </div>
        </section>

        {/* Calculadora */}
        <div className={CONTENEDOR}>
          <CalculadoraLanding />
        </div>

        {/* Para quién es */}
        <section id="para-quien" className="scroll-mt-24">
          <div className={CONTENEDOR}>
            <div className="max-w-2xl">
              <h2 className={H2}>¿Para quién es Qolqe?</h2>
              <p className="mt-3 text-[18px] leading-7 text-pulso-on-surface-variant">
                Para cualquier persona que gana su plata día a día, sin sueldo fijo ni planilla.
                Si tu ingreso cambia de un día a otro, Qolqe se adapta a ti.
              </p>
            </div>
            <ul className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
              {publico.map((p) => (
                <li
                  key={p.titulo}
                  className={`flex min-h-[400px] w-64 shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-gradient-to-b ${p.fondo} text-white shadow-md lg:w-auto`}
                >
                  <div className="flex flex-1 items-end justify-center px-2 pt-6">
                    <Persona oficio={p.persona} className="h-72 w-full" />
                  </div>
                  <div className="flex flex-col gap-1 bg-black/25 px-4 py-4">
                    <h3 className="font-headline text-[18px] leading-6 font-semibold">{p.titulo}</h3>
                    <p className="text-[14px] leading-5 opacity-90">{p.texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Requisitos */}
        <section id="requisitos" className="scroll-mt-24 bg-pulso-primary-container text-white">
          <div className={`${CONTENEDOR} grid gap-12 py-16 sm:py-20 lg:grid-cols-2`}>
            <div className="flex flex-col gap-6">
              <h2 className="font-headline text-[34px] leading-[40px] sm:text-[48px] sm:leading-[54px] font-bold">Requisitos</h2>
              <p className="text-[19px] leading-7">
                Abrir tu cuenta en Qolqe es muy sencillo, solo vas a necesitar:
              </p>
              <ul className="flex flex-col gap-4">
                {necesitas.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-[18px] leading-7">
                    <Icono nombre="check_circle" className="mt-0.5 shrink-0 text-[26px] text-[#86f2e4]" />
                    {t}
                  </li>
                ))}
              </ul>
              <p className="flex items-start gap-3 rounded-2xl bg-white/10 p-4 text-[16px] leading-6">
                <Icono nombre="info" className="mt-0.5 shrink-0 text-[22px]" />
                A diferencia de otras opciones de ahorro, aquí no tienes que demostrar que trabajas
                en una empresa. Tu ahorro empieza cuando tú quieras.
              </p>
            </div>
            <div className="rounded-3xl bg-white p-6 text-[#151c27] shadow-xl sm:p-8">
              <h3 className="font-headline text-[26px] leading-8 font-bold text-[#2a14b4]">
                Lo que en Qolqe NO te piden
              </h3>
              <p className="mt-1 text-[15px] text-[#464554]">
                Otras opciones de ahorro sí lo exigen. Aquí es distinto:
              </p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {noNecesitas.map(([icono, texto]) => (
                  <li key={texto} className="flex items-center gap-3 rounded-2xl bg-[#f0f3ff] px-4 py-3.5">
                    <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ffdad6] text-[#93000a]">
                      <Icono nombre={icono} className="text-[22px]" />
                    </span>
                    <span className="font-label text-[15px] leading-5 font-semibold">
                      <span className="block text-[12px] font-bold uppercase tracking-wide text-[#006a61]">No necesitas</span>
                      {texto}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                href="/register"
                className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#2a14b4] px-6 py-4 font-label text-[17px] font-semibold text-white hover:opacity-90"
              >
                Crear mi cuenta gratis
              </Link>
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="scroll-mt-24">
          <div className={CONTENEDOR}>
            <h2 className={`${H2} text-center`}>Cómo funciona</h2>
            <p className="mt-3 text-center text-[18px] text-pulso-on-surface-variant">
              Cuatro pasos, sin trámites ni letra chica.
            </p>
            <ol className="relative mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              <div className="absolute left-[12%] right-[12%] top-7 hidden h-px bg-pulso-outline-variant lg:block" aria-hidden="true" />
              {pasos.map(([icono, titulo, texto], i) => (
                <li key={titulo} className="relative flex flex-col items-center gap-3 text-center">
                  <span className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full bg-pulso-primary text-pulso-on-primary shadow-md">
                    <Icono nombre={icono} className="text-[28px]" />
                  </span>
                  <h3 className="font-headline text-[22px] font-semibold text-pulso-on-surface">
                    {i + 1}. {titulo}
                  </h3>
                  <p className="max-w-[24ch] text-[16px] leading-6 text-pulso-on-surface-variant">{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Hecho para cómo vives */}
        <section className={CONTENEDOR}>
          <div className="rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta p-8 sm:p-12">
            <h2 className={`${H2} max-w-3xl`}>Hecho para cómo vives, no para cómo factura un banco</h2>
            <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {hecho.map(([icono, titulo, texto]) => (
                <li key={titulo} className="flex flex-col gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pulso-secondary-container text-pulso-on-secondary-container">
                    <Icono nombre={icono} className="text-[26px]" />
                  </span>
                  <span className="font-headline text-[20px] font-semibold text-pulso-on-surface">{titulo}</span>
                  <span className="text-[16px] leading-6 text-pulso-on-surface-variant">{texto}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Testimonio */}
        <section className={`${CONTENEDOR} flex flex-col items-center gap-5 text-center`}>
          <Qoli feliz className="h-28 w-36" />
          <blockquote className="max-w-3xl font-headline text-[26px] leading-9 sm:text-[32px] sm:leading-10 font-semibold text-pulso-on-surface">
            “Antes guardaba lo que sobraba del día bajo el colchón. Ahora cada venta aparta su
            partecita sola, y ya tengo con qué afrontar un imprevisto.”
          </blockquote>
          <p className="font-label text-[16px] font-semibold text-pulso-on-surface-variant">
            María, vendedora ambulante
          </p>
        </section>

        {/* Preguntas frecuentes */}
        <section id="preguntas" className="scroll-mt-24">
          <div className={`${CONTENEDOR} grid gap-10 lg:grid-cols-[0.8fr_1.2fr]`}>
            <h2 className={H2}>Preguntas frecuentes</h2>
            <div className="flex flex-col divide-y divide-pulso-outline-variant rounded-3xl border border-pulso-outline-variant bg-pulso-tarjeta">
              {preguntas.map(([pregunta, respuesta]) => (
                <details key={pregunta} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-headline text-[19px] font-semibold text-pulso-on-surface">
                    {pregunta}
                    <Icono
                      nombre="expand_more"
                      className="shrink-0 text-[24px] text-pulso-on-surface-variant transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <p className="mt-3 text-[16px] leading-6 text-pulso-on-surface-variant">{respuesta}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA final */}
        <section className={CONTENEDOR}>
          <div className="hero flex flex-col items-center gap-6 rounded-3xl p-10 text-center sm:p-16">
            <h2 className="font-headline text-[32px] leading-10 sm:text-[44px] sm:leading-[52px] font-bold">
              Empieza a ahorrar hoy, sin complicaciones
            </h2>
            <Link href="/register" className={botonClaro}>
              Crear mi cuenta gratis
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-pulso-outline-variant px-5 py-8 text-center text-[14px] text-pulso-on-surface-variant">
        <span className="font-headline text-[16px] font-semibold text-pulso-on-surface">Qolqe</span> · Ahorro
        y pensión portátil para Perú
      </footer>
    </>
  );
}
