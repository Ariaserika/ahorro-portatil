"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Confirmar } from "@/components/confirmar";
import { botonPeligro, boton, campo } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cambiarEstado } from "../../acciones";

export function CambiarEstado(p: {
  userId: string;
  nombre: string;
  estado: "ACTIVE" | "SUSPENDED";
  esAdmin: boolean;
}) {
  const router = useRouter();
  const avisar = useToast();
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [motivo, setMotivo] = useState("");

  if (p.esAdmin) {
    return <p className="max-w-xs text-[13px] text-pulso-on-surface-variant">Las cuentas de administrador no se suspenden desde el panel.</p>;
  }
  const suspender = p.estado === "ACTIVE";

  async function aplicar() {
    setOcupado(true);
    const r = await cambiarEstado({ userId: p.userId, estado: suspender ? "SUSPENDED" : "ACTIVE", motivo: motivo || undefined });
    setOcupado(false);
    if (!r.ok) return avisar("error", r.error);
    avisar("ok", suspender ? "Cuenta suspendida." : "Cuenta reactivada.");
    setAbierto(false);
    setMotivo("");
    router.refresh();
  }

  return (
    <>
      <button className={suspender ? botonPeligro : `${boton} !py-2`} onClick={() => setAbierto(true)}>
        {suspender ? "Suspender cuenta" : "Reactivar cuenta"}
      </button>
      <Confirmar
        abierto={abierto}
        titulo={suspender ? "Suspender cuenta" : "Reactivar cuenta"}
        confirmar={suspender ? "Suspender" : "Reactivar"}
        peligro={suspender}
        ocupado={ocupado}
        alCancelar={() => setAbierto(false)}
        alConfirmar={aplicar}
      >
        <p>
          {suspender
            ? `${p.nombre} perderá el acceso de inmediato y se cerrarán sus sesiones. Sus fondos no se tocan: siguen siendo suyos en el contrato.`
            : `${p.nombre} podrá volver a iniciar sesión.`}
        </p>
        <label className="mt-3 flex flex-col gap-1 font-label text-[12px] font-semibold">
          Motivo (opcional, queda en la auditoría)
          <input className={campo} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        </label>
      </Confirmar>
    </>
  );
}
