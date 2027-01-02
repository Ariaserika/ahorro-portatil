"use client";

import { useEffect, useRef, useState } from "react";
import { boton, campo, Icono, tarjeta } from "@/components/ui";

type Mensaje = { rol: "usuario" | "asesor"; texto: string };

const SALUDO =
  "¡Hola! Soy Qoli, tu asesor de ahorro. Puedes preguntarme sobre tu ahorro, tus deudas o cómo sacarle más provecho a la app. ¿En qué te ayudo hoy?";

export function ChatAsesor({ className = "h-[70vh]" }: { className?: string } = {}) {
  const [mensajes, setMensajes] = useState<Mensaje[]>([{ rol: "asesor", texto: SALUDO }]);
  const [entrada, setEntrada] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const campoRef = useRef<HTMLTextAreaElement>(null);

  // Como en WhatsApp: una línea al inicio, crece con el texto y solo muestra barra al pasar el máximo.
  useEffect(() => {
    const el = campoRef.current;
    if (!el) return;
    el.style.height = "auto";
    const min = 44; // una línea; también cubre el caso de medir con el panel oculto (scrollHeight 0)
    const max = 120;
    el.style.height = `${Math.max(min, Math.min(el.scrollHeight, max))}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [entrada]);

  const irAlFinal = () => requestAnimationFrame(() => finRef.current?.scrollIntoView({ behavior: "smooth" }));

  async function enviar() {
    const texto = entrada.trim();
    if (!texto || enviando) return;
    setError(null);
    setEntrada("");
    const historial = [...mensajes, { rol: "usuario" as const, texto }];
    setMensajes([...historial, { rol: "asesor", texto: "" }]);
    setEnviando(true);
    irAlFinal();

    try {
      const resp = await fetch("/api/asesor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensajes: historial }),
      });
      if (!resp.ok || !resp.body) {
        throw new Error(await resp.text().catch(() => "No se pudo contactar al asesor."));
      }
      const lector = resp.body.getReader();
      const decodificador = new TextDecoder();
      let acumulado = "";
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        acumulado += decodificador.decode(value, { stream: true });
        setMensajes([...historial, { rol: "asesor", texto: acumulado }]);
        irAlFinal();
      }
      if (!acumulado) throw new Error("El asesor no respondió. Intenta de nuevo.");
    } catch (e) {
      setMensajes(historial);
      setError(e instanceof Error ? e.message : "No se pudo contactar al asesor.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className={`${tarjeta} ${className}`}>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {mensajes.map((m, i) => (
          <div key={i} className={`flex ${m.rol === "usuario" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px] ${
                m.rol === "usuario"
                  ? "bg-pulso-primary text-pulso-on-primary"
                  : "bg-pulso-surface-high text-pulso-on-surface"
              }`}
            >
              {m.texto || (enviando && i === mensajes.length - 1 ? "…" : "")}
            </div>
          </div>
        ))}
        <div ref={finRef} />
      </div>

      {error && <p className="text-[13px] text-pulso-error">{error}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
        className="flex items-end gap-2"
      >
        <textarea
          ref={campoRef}
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              enviar();
            }
          }}
          placeholder="Escribe tu pregunta…"
          rows={1}
          className={`${campo} resize-none overflow-hidden leading-6 min-h-[44px]`}
          disabled={enviando}
        />
        <button type="submit" className={`${boton} px-4 py-2.5`} disabled={enviando || !entrada.trim()}>
          <Icono nombre="send" className="text-[20px]" />
        </button>
      </form>
    </div>
  );
}
