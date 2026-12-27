import { z } from "zod";
import { IDS_TIPO_OBJETIVO } from "./objetivo";

// Todo lo que llega del navegador se valida aquí, en el servidor.
const b64url = (min: number, max: number) =>
  z.string().min(min).max(max).regex(/^[A-Za-z0-9_-]+$/);

export const direccionStellar = z.string().regex(/^C[A-Z2-7]{55}$/);

export const asercionSchema = z.object({
  credentialId: b64url(1, 1400),
  authenticatorData: b64url(1, 2000),
  clientDataJSON: b64url(1, 4000),
  signature: b64url(1, 400),
});

export const registroSchema = z.object({
  fullName: z.string().trim().min(2, "Escribe tu nombre completo.").max(100),
  email: z.string().trim().toLowerCase().email("Correo no válido.").max(254),
  dni: z
    .string()
    .trim()
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.string().regex(/^\d{8}$/, "El DNI tiene 8 dígitos.").optional()),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres.").max(200),
  stellarAddress: direccionStellar,
  publicKey: z.string().regex(/^[A-Za-z0-9_-]{87}$/), // 65 bytes en base64url
  creationHash: z.string().regex(/^[0-9a-f]{64}$/),
  reto: b64url(20, 100),
  asercion: asercionSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
});

export const idSchema = z.string().uuid();

export const cambioEstadoSchema = z.object({
  userId: idSchema,
  estado: z.enum(["ACTIVE", "SUSPENDED"]),
  motivo: z.string().trim().max(200).optional(),
});

export const metaSchema = z.object({
  // Entre S/ 1 y S/ 10 millones, en céntimos.
  centimos: z.number().int().min(100).max(1_000_000_000),
  tipo: z.enum(IDS_TIPO_OBJETIVO),
  nombre: z.string().trim().min(2, "Ponle un nombre de al menos 2 letras.").max(60),
});

export const hashSchema = z.string().regex(/^[0-9a-f]{64}$/);

// Historial del chat con el Asesor (funcionalidad del agente conversacional). Se limita el
// número de mensajes y su largo: lo que se manda al modelo es lo que ya validó este esquema.
export const mensajesAsesorSchema = z
  .array(
    z.object({
      rol: z.enum(["usuario", "asesor"]),
      texto: z.string().trim().min(1).max(2000),
    }),
  )
  .min(1)
  .max(30);

// Filtros de las tablas (vienen de la URL, así que también se validan).
const entero = (def: number, max: number) =>
  z.coerce.number().int().min(1).max(max).catch(def);
const fecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

export const filtroUsuariosSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  estado: z.enum(["ACTIVE", "SUSPENDED"]).optional().catch(undefined),
  orden: z.enum(["nombre", "correo", "registro", "aportado", "estado"]).catch("registro"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  pagina: entero(1, 100_000),
});

export const filtroMovimientosSchema = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  tipo: z.enum(["aporte", "retiro"]).optional().catch(undefined),
  estado: z.enum(["PENDING", "CONFIRMED", "FAILED"]).optional().catch(undefined),
  desde: fecha,
  hasta: fecha,
  pagina: entero(1, 100_000),
});

export const filtroAuditoriaSchema = z.object({
  accion: z
    .enum([
      "USER_SUSPENDED",
      "USER_REACTIVATED",
      "TX_VERIFIED",
      "ADMIN_LOGIN",
      "ADMIN_GRANTED",
      "UNAUTHORIZED_ACCESS",
    ])
    .optional()
    .catch(undefined),
  resultado: z.enum(["SUCCESS", "DENIED", "FAILURE"]).optional().catch(undefined),
  pagina: entero(1, 100_000),
});
