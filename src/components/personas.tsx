import type { ReactNode } from "react";

export type OficioPersona = "repartidor" | "comerciante" | "ambulante" | "estilista" | "obrero" | "hogar";

type Rasgos = {
  piel: string;
  pielSombra: string;
  pelo: string;
  ropa: string;
  /** Pelo largo: se dibuja detrás de los hombros. */
  largo?: boolean;
  atrás?: ReactNode;
  adelante?: ReactNode;
  cabeza?: ReactNode;
};

const ojos = "#2b1b12";

/** Cada persona: tono de piel, ropa y los objetos de su oficio. Dibujos propios, sin fotos. */
const PERSONAS: Record<OficioPersona, Rasgos> = {
  repartidor: {
    piel: "#c68642",
    pielSombra: "#a96f33",
    pelo: "#1d1410",
    ropa: "#f97316",
    atrás: (
      // Mochila de reparto
      <g>
        <rect x="22" y="150" width="62" height="70" rx="10" fill="#ef4444" />
        <rect x="116" y="150" width="62" height="70" rx="10" fill="#ef4444" />
        <rect x="30" y="160" width="46" height="8" rx="4" fill="#fecaca" opacity=".7" />
      </g>
    ),
    cabeza: (
      // Casco
      <g>
        <path d="M60 100 C60 62 80 52 100 52 C120 52 140 62 140 100 Z" fill="#fbbf24" />
        <rect x="56" y="96" width="88" height="9" rx="4.5" fill="#f59e0b" />
        <rect x="92" y="58" width="16" height="22" rx="6" fill="#fde68a" opacity=".7" />
      </g>
    ),
    adelante: (
      // Celular en la mano
      <g>
        <rect x="122" y="178" width="22" height="38" rx="5" fill="#1f2937" />
        <rect x="125" y="182" width="16" height="28" rx="3" fill="#38bdf8" />
        <circle cx="142" cy="218" r="9" fill="#c68642" />
      </g>
    ),
  },
  comerciante: {
    piel: "#e0ac69",
    pielSombra: "#c48f4f",
    pelo: "#3b2418",
    ropa: "#ffffff",
    largo: true,
    cabeza: (
      <path d="M62 104 C56 60 84 48 100 48 C116 48 144 60 138 104 C132 84 122 76 100 76 C78 76 68 84 62 104 Z" fill="#3b2418" />
    ),
    adelante: (
      <g>
        {/* Mandil verde con bolsillo */}
        <path d="M62 240 L68 170 L132 170 L138 240 Z" fill="#16a34a" />
        <path d="M68 170 L84 160 M132 170 L116 160" stroke="#15803d" strokeWidth="5" />
        <rect x="82" y="200" width="36" height="22" rx="5" fill="#15803d" />
        {/* Canasta con frutas */}
        <path d="M32 210 L168 210 L156 240 L44 240 Z" fill="#b45309" />
        <circle cx="62" cy="204" r="11" fill="#ef4444" />
        <circle cx="86" cy="200" r="11" fill="#f59e0b" />
        <circle cx="112" cy="203" r="11" fill="#84cc16" />
        <circle cx="136" cy="205" r="10" fill="#ef4444" />
      </g>
    ),
  },
  ambulante: {
    piel: "#a56a3f",
    pielSombra: "#8a5530",
    pelo: "#15100c",
    ropa: "#0ea5e9",
    cabeza: (
      // Sombrero de paja
      <g>
        <ellipse cx="100" cy="84" rx="62" ry="12" fill="#e7c36a" />
        <path d="M66 84 C66 50 84 42 100 42 C116 42 134 50 134 84 Z" fill="#f2d27c" />
        <rect x="66" y="72" width="68" height="9" fill="#b45309" />
      </g>
    ),
    adelante: (
      // Bandeja colgada con golosinas
      <g>
        <path d="M70 160 L60 200 M130 160 L140 200" stroke="#7c2d12" strokeWidth="4" />
        <rect x="38" y="196" width="124" height="14" rx="4" fill="#92400e" />
        <rect x="46" y="176" width="22" height="20" rx="4" fill="#ef4444" />
        <rect x="74" y="170" width="20" height="26" rx="4" fill="#facc15" />
        <rect x="100" y="178" width="24" height="18" rx="4" fill="#22c55e" />
        <rect x="130" y="172" width="20" height="24" rx="4" fill="#a855f7" />
      </g>
    ),
  },
  estilista: {
    piel: "#f1c27d",
    pielSombra: "#d9a65e",
    pelo: "#7c2d12",
    ropa: "#111827",
    largo: true,
    cabeza: (
      <path d="M60 108 C50 58 82 44 100 44 C120 44 150 58 140 108 C136 82 126 66 108 70 C92 66 70 78 60 108 Z" fill="#7c2d12" />
    ),
    adelante: (
      // Tijeras y peine
      <g>
        <g transform="rotate(-25 142 196)">
          <circle cx="132" cy="214" r="7" fill="none" stroke="#e5e7eb" strokeWidth="3" />
          <circle cx="152" cy="214" r="7" fill="none" stroke="#e5e7eb" strokeWidth="3" />
          <path d="M134 208 L150 172 M150 208 L134 172" stroke="#e5e7eb" strokeWidth="4" strokeLinecap="round" />
        </g>
        <rect x="50" y="190" width="40" height="10" rx="3" fill="#f472b6" />
        <path d="M54 200 v8 M62 200 v8 M70 200 v8 M78 200 v8 M86 200 v8" stroke="#f472b6" strokeWidth="2.5" />
      </g>
    ),
  },
  obrero: {
    piel: "#8d5524",
    pielSombra: "#744418",
    pelo: "#0f0a08",
    ropa: "#f97316",
    cabeza: (
      // Casco de obra
      <g>
        <path d="M58 98 C58 56 80 46 100 46 C120 46 142 56 142 98 Z" fill="#fde047" />
        <rect x="52" y="94" width="96" height="10" rx="5" fill="#facc15" />
        <rect x="94" y="46" width="12" height="46" fill="#eab308" />
      </g>
    ),
    adelante: (
      // Chaleco reflectivo
      <g>
        <path d="M58 240 L66 166 L88 160 L100 190 L112 160 L134 166 L142 240 Z" fill="#fb923c" />
        <rect x="62" y="206" width="76" height="9" fill="#fef9c3" />
        <rect x="60" y="226" width="80" height="9" fill="#fef9c3" />
        <rect x="150" y="190" width="26" height="46" rx="6" fill="#64748b" />
        <rect x="154" y="194" width="18" height="6" rx="3" fill="#cbd5e1" />
      </g>
    ),
  },
  hogar: {
    piel: "#d49b6a",
    pielSombra: "#b97f50",
    pelo: "#2a1a12",
    ropa: "#a78bfa",
    cabeza: (
      // Pañuelo
      <g>
        <path d="M60 100 C58 58 80 46 100 46 C120 46 142 58 140 100 C130 78 116 70 100 70 C84 70 70 78 60 100 Z" fill="#ec4899" />
        <circle cx="82" cy="62" r="3" fill="#fbcfe8" />
        <circle cx="104" cy="56" r="3" fill="#fbcfe8" />
        <circle cx="124" cy="68" r="3" fill="#fbcfe8" />
      </g>
    ),
    adelante: (
      // Guantes amarillos y balde
      <g>
        <path d="M118 196 L162 196 L156 240 L124 240 Z" fill="#38bdf8" />
        <path d="M120 196 C128 178 152 178 160 196" fill="none" stroke="#0369a1" strokeWidth="4" />
        <circle cx="52" cy="210" r="14" fill="#fde047" />
        <rect x="42" y="214" width="20" height="26" rx="8" fill="#fde047" />
      </g>
    ),
  },
};

export function Persona({ oficio, className = "h-56 w-full" }: { oficio: OficioPersona; className?: string }) {
  const r = PERSONAS[oficio];
  return (
    <svg viewBox="0 0 200 240" className={className} role="img" aria-hidden="true">
      {r.largo && <path d="M56 100 C46 150 52 190 70 200 L130 200 C148 190 154 150 144 100 Z" fill={r.pelo} />}
      {r.atrás}
      {/* Torso */}
      <path d="M28 240 C28 186 58 160 100 160 C142 160 172 186 172 240 Z" fill={r.ropa} />
      {/* Cuello */}
      <rect x="86" y="136" width="28" height="30" rx="9" fill={r.pielSombra} />
      {/* Orejas y cabeza */}
      <circle cx="63" cy="112" r="7" fill={r.piel} />
      <circle cx="137" cy="112" r="7" fill={r.piel} />
      <ellipse cx="100" cy="108" rx="37" ry="41" fill={r.piel} />
      {/* Pelo corto por defecto (si no hay prenda o peinado propios) */}
      {!r.largo && !r.cabeza && <path d="M63 98 C60 62 84 54 100 54 C116 54 140 62 137 98 C128 80 116 74 100 74 C84 74 72 80 63 98 Z" fill={r.pelo} />}
      {!r.largo && r.cabeza && <path d="M63 100 C63 84 72 76 100 76 C128 76 137 84 137 100 L137 92 C130 78 116 72 100 72 C84 72 70 78 63 92 Z" fill={r.pelo} opacity=".9" />}
      {/* Rostro */}
      <circle cx="86" cy="110" r="3.6" fill={ojos} />
      <circle cx="114" cy="110" r="3.6" fill={ojos} />
      <path d="M79 100 Q86 96 93 100 M107 100 Q114 96 121 100" stroke={ojos} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="77" cy="124" r="6" fill="#f472b6" opacity=".22" />
      <circle cx="123" cy="124" r="6" fill="#f472b6" opacity=".22" />
      <path d="M86 126 Q100 140 114 126" stroke="#7f1d1d" strokeWidth="3" fill="none" strokeLinecap="round" />
      {r.cabeza}
      {r.adelante}
    </svg>
  );
}
