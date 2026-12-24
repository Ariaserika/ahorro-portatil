import { NextResponse, type NextRequest } from "next/server";

// Primera barrera, solo de comodidad: manda al inicio de sesión a quien ni siquiera
// trae cookie. NO decide permisos: la sesión y el rol se validan en el servidor en cada
// página, consulta y acción (ver src/lib/sesion.ts).
const COOKIE_SESION = "qolqe_sesion";

export function proxy(request: NextRequest) {
  if (!request.cookies.has(COOKIE_SESION)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/qoli/:path*",
    "/savings/:path*",
    "/transactions/:path*",
    "/projection/:path*",
    "/profile/:path*",
    "/admin/:path*",
  ],
};
