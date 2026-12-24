// Tres lecciones cortas de la racha semanal (funcionalidad 4). Completarlas da un escudo,
// una sola vez por lección; la respuesta correcta se valida siempre en el servidor.

export type Leccion = {
  id: string;
  titulo: string;
  texto: string;
  pregunta: string;
  opciones: readonly string[];
  correcta: number;
};

export const LECCIONES: readonly Leccion[] = [
  {
    id: "fondo-emergencia",
    titulo: "¿Para qué sirve tu bolsillo de Emergencia?",
    texto:
      "Un fondo de emergencia es el dinero que tienes listo para un imprevisto: una enfermedad, una reparación urgente o una semana sin ingresos. No es para gastos que ya tenías planeados.",
    pregunta: "¿Cuándo conviene usar tu bolsillo de Emergencia?",
    opciones: ["Para una compra que ya tenías planeada", "Para un gasto urgente e imprevisto", "Para invertir en otra cosa"],
    correcta: 1,
  },
  {
    id: "separar-al-cobrar",
    titulo: "¿Por qué separar una parte justo al cobrar?",
    texto:
      "Si guardas lo que te sobra al final del día o del mes, casi siempre no queda nada. Separar un porcentaje apenas cobras hace que ahorrar sea automático, no una decisión que se repite cada vez.",
    pregunta: "¿Cuál es el mejor momento para separar tu ahorro?",
    opciones: ["Al final del mes, si sobra algo", "Apenas cobras, antes de gastar", "Cuando tengas una emergencia"],
    correcta: 1,
  },
  {
    id: "que-es-el-rendimiento",
    titulo: "¿Qué es el rendimiento?",
    texto:
      "Tu ahorro no se queda quieto: se presta a través de Blend y genera un interés. Ese interés, que se suma solo a tu saldo, es el rendimiento.",
    pregunta: "¿De dónde sale el rendimiento de tu ahorro?",
    opciones: ["Es un regalo fijo de la app", "Del interés que genera tu ahorro prestado", "De una comisión que te cobran"],
    correcta: 1,
  },
];

export const buscarLeccion = (id: string): Leccion | undefined => LECCIONES.find((l) => l.id === id);

/** Referencia única del escudo que otorga una lección (para no entregarlo dos veces). */
export const referenciaLeccion = (id: string) => `leccion-${id}`;
