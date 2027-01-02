import { SYSTEM_PROMPT, contextoUsuario } from "@/lib/asesor";
import { rachaYEscudos, resumenUsuario } from "@/lib/datos/usuario";
import { exigirUsuario } from "@/lib/sesion";
import { mensajesAsesorSchema } from "@/lib/validacion";

export const instant = false;

// Tiempo máximo para recibir el primer fragmento de un modelo antes de probar con el siguiente.
const ESPERA_MS = 9000;
// Del más rápido al más lento: `gemini-3.5-flash` tardó 30 s o más en las pruebas, así que va al final.
const MODELOS = [
  ...new Set([process.env.GEMINI_MODEL, "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.5-flash"]),
].filter((m): m is string => Boolean(m));

export const maxDuration = 60;

/** Chat del Asesor de Ahorro Portátil (Qoli chat): responde en streaming con el contexto real del usuario. */
export async function POST(req: Request) {
  const u = await exigirUsuario();

  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return new Response("Solicitud inválida.", { status: 400 });
  }
  const d = mensajesAsesorSchema.safeParse((cuerpo as { mensajes?: unknown })?.mensajes);
  if (!d.success) return new Response("Revisa el mensaje enviado.", { status: 400 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response("El asesor no está disponible en este momento.", { status: 503 });
  }

  const [resumen, racha] = await Promise.all([resumenUsuario(), rachaYEscudos()]);
  const system = `${SYSTEM_PROMPT}\n\n${contextoUsuario(u, resumen, racha)}`;

  const cuerpoGemini = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: d.data.map((m) => ({
      role: m.rol === "usuario" ? "user" : "model",
      parts: [{ text: m.texto }],
    })),
    generationConfig: { maxOutputTokens: 600 },
  });

  // API REST de Gemini con streaming (SSE). La clave viaja en un encabezado, nunca en la URL.
  // Si un modelo falla o tarda más de ESPERA_MS en dar el primer fragmento, se prueba con el siguiente.
  async function abrir(modelo: string) {
    const ac = new AbortController();
    const cancelar = () => ac.abort();
    req.signal.addEventListener("abort", cancelar);
    const reloj = setTimeout(cancelar, ESPERA_MS);
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:streamGenerateContent?alt=sse`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey! },
          body: cuerpoGemini,
          signal: ac.signal,
        },
      );
      if (!r.ok || !r.body) {
        console.error("Gemini", modelo, "respondió", r.status, (await r.text().catch(() => "")).slice(0, 200));
        return null;
      }
      const lector = r.body.getReader();
      const primero = await lector.read();
      if (primero.done) return null;
      clearTimeout(reloj);
      return { lector, primero: primero.value };
    } catch (error) {
      console.error("Gemini", modelo, "no respondió a tiempo o falló:", error instanceof Error ? error.message : error);
      ac.abort();
      return null;
    } finally {
      clearTimeout(reloj);
    }
  }

  let abierta: Awaited<ReturnType<typeof abrir>> = null;
  for (const modelo of MODELOS) {
    if (req.signal.aborted) break;
    abierta = await abrir(modelo);
    if (abierta) break;
  }
  if (!abierta) {
    return new Response("El asesor no pudo responder. Intenta de nuevo en un momento.", { status: 502 });
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const { lector: origen, primero } = abierta;
  const salida = new ReadableStream<Uint8Array>({
    async start(controller) {
      let pendiente = "";
      const procesar = (linea: string) => {
        if (!linea.startsWith("data:")) return;
        try {
          const evento = JSON.parse(linea.slice(5)) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const texto = evento.candidates?.[0]?.content?.parts?.map((x) => x.text ?? "").join("") ?? "";
          if (texto) controller.enqueue(encoder.encode(texto));
        } catch {
          // Línea incompleta o ajena al contenido: se ignora.
        }
      };
      const consumir = (trozo: Uint8Array) => {
        pendiente += decoder.decode(trozo, { stream: true });
        const lineas = pendiente.split("\n");
        pendiente = lineas.pop() ?? "";
        lineas.forEach(procesar);
      };
      try {
        consumir(primero);
        for (;;) {
          const { done, value } = await origen.read();
          if (done) break;
          consumir(value);
        }
        procesar(pendiente);
      } catch (error) {
        console.error("Error en el streaming del asesor:", error);
        controller.enqueue(encoder.encode("\n\nSe cortó la respuesta. Intenta de nuevo en un momento."));
      } finally {
        controller.close();
      }
    },
    cancel() {
      origen.cancel().catch(() => {});
    },
  });

  return new Response(salida, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
