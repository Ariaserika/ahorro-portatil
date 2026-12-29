import type { Metadata } from "next";
import Link from "next/link";
import { CabeceraPagina, estadoTx, fechaLima, tarjeta, titulo, urlTx } from "@/components/ui";
import { aCentimos, soles } from "@/lib/ahorro";
import { movimientosUsuario, constanciaUsuario, rachaYEscudos, resumenUsuario } from "@/lib/datos/usuario";
import { esCuentaDemo } from "@/lib/demo";
import { prisma } from "@/lib/prisma";
import { exigirUsuario } from "@/lib/sesion";
import { Ahorro } from "./ahorro";

// Depende de la sesión: siempre se resuelve en el servidor, no puede ser una navegación instantánea.
export const instant = false;

export const metadata: Metadata = { title: "Mi ahorro" };

export default async function Page({ searchParams }: PageProps<"/savings">) {
  const u = await exigirUsuario();
  // Aporte rápido desde Inicio: solo rellena el formulario; el depósito se confirma y firma aquí.
  const { monto } = await searchParams;
  const montoInicial = typeof monto === "string" && aCentimos(monto) !== null ? monto : "";
  const [passkey, r, ops, constancia, racha] = await Promise.all([
    // El kit necesita el ID de la passkey para reconectar la cuenta y firmar.
    prisma.passkey.findFirst({ where: { userId: u.id }, orderBy: { createdAt: "asc" }, select: { id: true } }),
    resumenUsuario(),
    movimientosUsuario({ pagina: 1 }),
    constanciaUsuario(),
    rachaYEscudos(),
  ]);

  return (
    <>
      <CabeceraPagina titulo="Mi ahorro" descripcion={`Registra tus cobros, retira de Emergencia cuando lo necesites y protege tu Futuro. ${esCuentaDemo(u.stellarAddress) ? "Cuenta demo: el servidor firma por ti." : "Cada operación la firmas tú con tu passkey."}`} />
      <Ahorro cuenta={u.stellarAddress} credentialId={passkey?.id ?? null} aportado={r.aportado} retirado={r.retirado} meta={u.savingsGoal} constancia={constancia} racha={{ racha: racha.racha, aportesEstaSemana: racha.aportesEstaSemana, cumplidaEstaSemana: racha.cumplidaEstaSemana, escudosDisponibles: racha.escudosDisponibles }} demo={esCuentaDemo(u.stellarAddress)} montoInicial={montoInicial} key={montoInicial} />

      <section className={tarjeta}>
        <div className="flex items-center justify-between gap-2">
          <h2 className={titulo}>Estado de tus operaciones</h2>
          <Link href="/transactions" className="font-label text-[14px] font-semibold text-pulso-primary underline">
            Ver todo
          </Link>
        </div>
        {ops.filas.length === 0 ? (
          <p className="text-[14px] text-pulso-on-surface-variant">Aún no has hecho operaciones.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-pulso-outline-variant">
            {ops.filas.slice(0, 5).map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2.5 text-[14px]">
                <span className="flex flex-col gap-0.5">
                  <span className="flex items-center gap-2 text-pulso-on-surface">
                    {m.tipo === "aporte" ? "Aporte" : "Retiro"} {estadoTx(m.estado)}
                  </span>
                  <span className="text-[12px] text-pulso-on-surface-variant">
                    {fechaLima(m.fecha)}
                    {m.hash && (
                      <>
                        {" · "}
                        <a className="text-pulso-primary underline" href={urlTx(m.hash)} target="_blank" rel="noopener noreferrer">
                          verificar en Stellar
                        </a>
                      </>
                    )}
                  </span>
                </span>
                <span className="cifras font-semibold whitespace-nowrap text-pulso-on-surface">
                  {m.tipo === "aporte" ? "+" : "−"} {soles(m.monto)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
