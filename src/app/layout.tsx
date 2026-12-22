import type { Metadata } from "next";
import { Afacad_Flux, Instrument_Sans, Spline_Sans_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const afacad = Afacad_Flux({
  variable: "--font-afacad",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: ["400", "600"],
});

const splineMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
  weight: ["500", "600"],
});

export const metadata: Metadata = {
  title: "Ahorro Portátil",
  description: "Ahorro y pensión portátil para trabajadores informales en Perú",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${afacad.variable} ${instrument.variable} ${splineMono.variable} h-full antialiased`}
    >
      <head>
        {/* Íconos del sistema de diseño */}
        {/* display=block evita ver el nombre del ícono antes de que cargue la fuente */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        />
      </head>
      <body className="min-h-full flex flex-col font-body">
        <header className="sticky top-0 z-30 border-b border-pulso-outline-variant bg-pulso-surface-lowest/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2.5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-pulso-primary-container text-pulso-on-primary-container">
                <span
                  className="material-symbols-outlined text-[20px]"
                  aria-hidden="true"
                >
                  volunteer_activism
                </span>
              </span>
              <span className="flex flex-col">
                <span className="font-headline text-[19px] font-bold leading-tight text-pulso-on-surface">
                  Ahorro Portátil
                </span>
                <span className="font-label text-[12px] font-semibold leading-tight text-pulso-on-surface-variant">
                  Tu ahorro te acompaña
                </span>
              </span>
            </Link>
            <nav className="flex items-center gap-2 font-label text-[14px] font-semibold">
              <Link
                href="/dashboard"
                className="rounded-full px-3.5 py-2 text-pulso-primary hover:bg-pulso-primary-container/20"
              >
                Panel de usuario
              </Link>
              <Link
                href="/admin"
                className="rounded-full px-3.5 py-2 text-pulso-on-surface-variant hover:bg-pulso-surface-high"
              >
                Administración
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
