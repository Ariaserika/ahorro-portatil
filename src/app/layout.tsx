import type { Metadata } from "next";
import { Afacad_Flux, Instrument_Sans, Spline_Sans_Mono } from "next/font/google";
import { SCRIPT_TEMA } from "@/components/tema";
import { ToastProvider } from "@/components/toast";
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
  title: { default: "Qolqe · Ahorro Portátil", template: "%s · Qolqe" },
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
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        {/* Íconos del sistema de diseño */}
        {/* display=block evita ver el nombre del ícono antes de que cargue la fuente */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
        />
      </head>
      <body className="min-h-full flex flex-col font-body">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
