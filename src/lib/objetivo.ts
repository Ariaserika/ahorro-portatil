// Tipos de objetivo de ahorro (funcionalidad 5: niveles y proyección tangible).

export const TIPOS_OBJETIVO = [
  { id: "viaje", nombre: "Viaje", icono: "flight" },
  { id: "terreno", nombre: "Terreno", icono: "landscape" },
  { id: "casa", nombre: "Casa", icono: "home" },
  { id: "negocio", nombre: "Negocio", icono: "storefront" },
  { id: "estudios", nombre: "Estudios", icono: "school" },
  { id: "otro", nombre: "Otro objetivo", icono: "flag" },
] as const;

export type TipoObjetivo = (typeof TIPOS_OBJETIVO)[number]["id"];

export const IDS_TIPO_OBJETIVO = TIPOS_OBJETIVO.map((t) => t.id) as [TipoObjetivo, ...TipoObjetivo[]];

export const iconoObjetivo = (tipo: string | null): string =>
  TIPOS_OBJETIVO.find((t) => t.id === tipo)?.icono ?? "savings";

export const nombreTipoObjetivo = (tipo: string | null): string =>
  TIPOS_OBJETIVO.find((t) => t.id === tipo)?.nombre ?? "Objetivo";
