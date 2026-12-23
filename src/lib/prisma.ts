import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";

// Una sola instancia por proceso (en desarrollo, el recargado en caliente
// crearía una conexión nueva por cada cambio).
const globalPrisma = globalThis as unknown as { prisma?: PrismaClient };

function crear() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL.");
  return new PrismaClient({ adapter: new PrismaNeon({ connectionString: url }) });
}

export const prisma = (globalPrisma.prisma ??= crear());
