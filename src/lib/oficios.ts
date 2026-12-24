import type { Ritmo, Traje } from "./qoli";
import { TRAJES, type Coleccion } from "./trajes.ts";

type DefinicionOficio = {
  id: string;
  nombre: string;
  icono: string;
  coleccion: Coleccion;
  nombreColeccion: string;
  /** Va antes del nombre de la persona en el encabezado: «Puesto de Carmen». */
  lugar: string;
  meta: string;
  /** Un lema por etapa. */
  lemas: readonly [string, string, string, string, string];
  frase: string;
  /** Completa «¡Seguir … y ahorrando!». */
  accion: string;
  /** Qué constancia se celebra. Sale de los aportes confirmados, nunca de ventas o clientes. */
  constancia: { ritmo: Ritmo; cada: number };
};

export const OFICIOS = [
  {
    id: "agricultor",
    nombre: "Agricultor / Ganadero",
    icono: "agriculture",
    coleccion: "agricultor",
    nombreColeccion: "Agricultor",
    lugar: "Chacra de",
    meta: "Meta de tu cosecha",
    lemas: ["En la chacra", "Manos a la siembra", "Sembrador espacial", "Cosecha estelar", "Legendario"],
    frase: "Lo que siembras hoy te cuida mañana.",
    accion: "sembrando",
    constancia: { ritmo: "meses", cada: 3 },
  },
  {
    id: "comerciante",
    nombre: "Comerciante de mercado",
    icono: "storefront",
    coleccion: "comerciante",
    nombreColeccion: "Comerciante",
    lugar: "Puesto de",
    meta: "Meta de tu puesto",
    lemas: ["En el mercado", "Puesto en marcha", "Casero espacial", "Mercado galáctico", "Legendario"],
    frase: "Tu puesto también guarda para ti.",
    accion: "vendiendo",
    constancia: { ritmo: "dias", cada: 7 },
  },
  {
    id: "ambulante",
    nombre: "Vendedor ambulante",
    icono: "shopping_basket",
    coleccion: "ambulante",
    nombreColeccion: "Ambulante",
    lugar: "Ruta de",
    meta: "Meta de tus rutas",
    lemas: ["En la calle", "Ruta en marcha", "Viajero espacial", "Rutas galácticas", "Legendario"],
    frase: "De sol en sol se arma tu futuro.",
    accion: "avanzando",
    constancia: { ritmo: "dias", cada: 14 },
  },
  {
    id: "transportista",
    nombre: "Mototaxista / Transportista",
    icono: "two_wheeler",
    coleccion: "transportista",
    nombreColeccion: "Transportista",
    lugar: "Ruta de",
    meta: "Meta de tus carreras",
    lemas: ["En la pista", "Ruta en marcha", "Piloto espacial", "Rutas estelares", "Legendario"],
    frase: "Cada pasaje suma para tu futuro.",
    accion: "manejando",
    constancia: { ritmo: "aportes", cada: 10 },
  },
  {
    id: "construccion",
    nombre: "Construcción",
    icono: "construction",
    coleccion: "construccion",
    nombreColeccion: "Construcción",
    lugar: "Obra de",
    meta: "Meta de tu obra",
    lemas: ["En la obra", "Manos a la obra", "Constructor espacial", "Obra estelar", "Legendario"],
    frase: "Ladrillo a ladrillo se construye tu futuro.",
    accion: "construyendo",
    constancia: { ritmo: "semanas", cada: 6 },
  },
  {
    id: "minero",
    nombre: "Minero artesanal",
    icono: "hardware",
    coleccion: "minero",
    nombreColeccion: "Minero",
    lugar: "Mina de",
    meta: "Meta de tus ventas",
    lemas: ["En la mina", "Equipo completo", "Minero de asteroides", "Vetas estelares", "Legendario"],
    frase: "Cuando vendes bien, tu futuro crece.",
    accion: "guardando",
    constancia: { ritmo: "aportes", cada: 5 },
  },
  {
    id: "comida",
    nombre: "Comida y restaurantes",
    icono: "restaurant",
    coleccion: "comida",
    nombreColeccion: "Comida",
    lugar: "Cocina de",
    meta: "Meta de tus menús",
    lemas: ["En la cocina", "Sabor en marcha", "Chef espacial", "Restaurante estelar", "Legendario"],
    frase: "Cada plato servido suma.",
    accion: "cocinando",
    constancia: { ritmo: "aportes", cada: 10 },
  },
  {
    id: "belleza",
    nombre: "Belleza y cuidado personal",
    icono: "content_cut",
    coleccion: "belleza",
    nombreColeccion: "Belleza",
    lugar: "Salón de",
    meta: "Meta de tus atenciones",
    lemas: ["En el salón", "Sube de estilo", "Estilista espacial", "Estilista de la galaxia", "Legendario"],
    frase: "Cada atención también te cuida a ti.",
    accion: "atendiendo",
    constancia: { ritmo: "aportes", cada: 10 },
  },
  {
    id: "mecanico",
    nombre: "Mecánico / Técnico",
    icono: "build",
    coleccion: "mecanico",
    nombreColeccion: "Mecánico",
    lugar: "Taller de",
    meta: "Meta de tus reparaciones",
    lemas: ["En el taller", "Técnico maestro", "Mecánico espacial", "Mecánico de la galaxia", "Legendario"],
    frase: "Cada arreglo bien hecho suma.",
    accion: "reparando",
    constancia: { ritmo: "aportes", cada: 10 },
  },
  {
    id: "hogar",
    nombre: "Trabajo del hogar / Cuidado",
    icono: "volunteer_activism",
    coleccion: "hogar",
    nombreColeccion: "Hogar",
    lugar: "Hogar de",
    meta: "Meta de tu cuidado",
    lemas: ["Cuida el hogar", "Corazón del hogar", "Guardián de la estación", "Guardián de la galaxia", "Legendario"],
    frase: "Cuidar con amor también protege tu futuro.",
    accion: "cuidando",
    constancia: { ritmo: "meses", cada: 3 },
  },
  {
    id: "otro",
    nombre: "Otro oficio o trabajo independiente",
    icono: "work",
    coleccion: "agricultor",
    nombreColeccion: "Andina",
    lugar: "Ahorro de",
    meta: "Meta de tu trabajo",
    lemas: ["Primeros pasos", "En marcha", "Viajero espacial", "Viajero estelar", "Legendario"],
    frase: "Tu trabajo de hoy te cuida mañana.",
    accion: "trabajando",
    constancia: { ritmo: "meses", cada: 3 },
  },
] as const satisfies readonly DefinicionOficio[];

export type Oficio = (typeof OFICIOS)[number];
export type IdOficio = Oficio["id"];

/** Mientras la persona no elige oficio se usa la colección andina, que no es de ninguno en particular. */
export const buscarOficio = (id: string | null | undefined): Oficio =>
  OFICIOS.find((o) => o.id === id) ?? OFICIOS[OFICIOS.length - 1];

export const trajesDe = (oficio: Oficio): readonly Traje[] => TRAJES[oficio.coleccion];
