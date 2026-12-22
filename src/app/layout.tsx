import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="flex justify-between items-center gap-4 p-4 h-16">
          <Link href="/" className="font-semibold">
            Ahorro Portátil
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/dashboard" className="underline">
              Panel de usuario
            </Link>
            <Link href="/admin" className="underline opacity-70">
              Administración
            </Link>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
