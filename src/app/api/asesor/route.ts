import { SYSTEM_PROMPT, contextoUsuario } from "@/lib/asesor";
import { rachaYEscudos, resumenUsuario } from "@/lib/datos/usuario";
import { exigirUsuario } from "@/lib/sesion";
import { mensajesAsesorSchema } from "@/lib/validacion";

export const instant = false;

const MODELO = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";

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

  // API REST de Gemini con streaming (SSE). La clave viaja en un encabezado, nunca en la URL.
  const respuesta = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:streamGenerateContent?alt=sse`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: d.data.map((m) => ({
          role: m.rol === "usuario" ? "user" : "model",
          parts: [{ text: m.texto }],
        })),
        generationConfig: { maxOutputTokens: 1024 },
      }),
      signal: req.signal,
    },
  ).catch((error) => {
    console.error("Error al contactar a Gemini:", error);
    return null;
  });
  if (!respuesta || !respuesta.ok || !respuesta.body) {
    if (respuesta) console.error("Gemini respondió", respuesta.status, await respuesta.text().catch(() => ""));
    return new Response("El asesor no pudo responder. Intenta de nuevo en un momento.", { status: 502 });
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const origen = respuesta.body.getReader();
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
      try {
        for (;;) {
          const { done, value } = await origen.read();
          if (done) break;
          pendiente += decoder.decode(value, { stream: true });
          const lineas = pendiente.split("\n");
          pendiente = lineas.pop() ?? "";
          lineas.forEach(procesar);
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
