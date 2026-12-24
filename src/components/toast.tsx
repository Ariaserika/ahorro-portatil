"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Icono } from "./ui";

type Tipo = "ok" | "error" | "info";
type Aviso = { id: number; tipo: Tipo; texto: string };

const Contexto = createContext<{ avisar: (tipo: Tipo, texto: string) => void } | null>(null);
let siguiente = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const avisar = useCallback((tipo: Tipo, texto: string) => {
    const id = siguiente++;
    setAvisos((a) => [...a, { id, tipo, texto }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), tipo === "error" ? 7000 : 4500);
  }, []);
  const valor = useMemo(() => ({ avisar }), [avisar]);

  return (
    <Contexto value={valor}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-24 z-50 lg:bottom-4 flex flex-col items-center gap-2 px-4"
        role="region"
        aria-label="Notificaciones"
      >
        {avisos.map((a) => (
          <div
            key={a.id}
            role={a.tipo === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex max-w-md items-start gap-2 rounded-2xl px-4 py-3 text-[14px] shadow-xl shadow-black/20 ${
              a.tipo === "error"
                ? "bg-pulso-error-container text-pulso-on-error-container"
                : a.tipo === "ok"
                  ? "bg-pulso-secondary-container text-pulso-on-secondary-container"
                  : "bg-pulso-surface-highest text-pulso-on-surface"
            }`}
          >
            <Icono
              nombre={a.tipo === "error" ? "error" : a.tipo === "ok" ? "check_circle" : "info"}
              className="text-[20px]"
            />
            <span>{a.texto}</span>
          </div>
        ))}
      </div>
    </Contexto>
  );
}

export function useToast() {
  const c = useContext(Contexto);
  if (!c) throw new Error("useToast debe usarse dentro de ToastProvider.");
  return c.avisar;
}
