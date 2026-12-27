import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, contextoUsuario } from "@/lib/asesor";
import { rachaYEscudos, resumenUsuario } from "@/lib/datos/usuario";
import { exigirUsuario } from "@/lib/sesion";
import { mensajesAsesorSchema } from "@/lib/validacion";

export const instant = false;

const MODELO = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-6";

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

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response("El asesor no está disponible en este momento.", { status: 503 });
  }

  const [resumen, racha] = await Promise.all([resumenUsuario(), rachaYEscudos()]);
  const system = `${SYSTEM_PROMPT}\n\n${contextoUsuario(u, resumen, racha)}`;

  const client = new Anthropic({ apiKey });
  const stream = client.messages.stream({
    model: MODELO,
    max_tokens: 700,
    system,
    messages: d.data.map((m) => ({
      role: m.rol === "usuario" ? "user" : "assistant",
      content: m.texto,
    })),
  });

  const encoder = new TextEncoder();
  const salida = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const evento of stream) {
          if (evento.type === "content_block_delta" && evento.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(evento.delta.text));
          }
        }
      } catch (error) {
        console.error("Error en el streaming del asesor:", error);
        controller.enqueue(encoder.encode("\n\nSe cortó la respuesta. Intenta de nuevo en un momento."));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(salida, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
