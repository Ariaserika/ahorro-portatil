"use client";

import { useId, useRef, useState } from "react";

// Gráficos SVG sin dependencias (Recharts no está instalado). Interactivos: pasar el
// dedo o el cursor muestra el valor exacto. Cada uno trae una tabla oculta para lectores
// de pantalla.
const W = 600;
const H = 220;
const M = { t: 14, r: 10, b: 26, l: 46 };

const escala = (max: number) => {
  if (max <= 0) return { tope: 1, marcas: [0, 0.25, 0.5, 0.75, 1] };
  const potencia = Math.pow(10, Math.floor(Math.log10(max)));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p * 4 >= max) ?? potencia * 10;
  return { tope: paso * 4, marcas: [0, 1, 2, 3, 4].map((i) => paso * i) };
};

type Punto = { x: string; y: number };
/** Por nombre, no como función: las páginas de servidor no pueden pasar funciones a componentes de cliente. */
export type FormatoNombre = "entero" | "soles";
const FORMATOS: Record<FormatoNombre, (n: number) => string> = {
  entero: (n) => String(Math.round(n)),
  soles: (n) => `S/ ${n.toLocaleString("es-PE", { maximumFractionDigits: 0 })}`,
};
type Formato = (n: number) => string;

function Ejes({ marcas, tope, formato }: { marcas: number[]; tope: number; formato: Formato }) {
  const alto = H - M.t - M.b;
  return (
    <g className="text-pulso-on-surface-variant" fontSize="10">
      {marcas.map((m) => {
        const y = M.t + alto - (m / tope) * alto;
        return (
          <g key={m}>
            <line x1={M.l} x2={W - M.r} y1={y} y2={y} stroke="var(--pulso-outline-variant)" strokeDasharray="3 4" />
            <text x={M.l - 6} y={y + 3} textAnchor="end" fill="currentColor">
              {formato(m)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Tabla({ filas, columnas }: { filas: (string | number)[][]; columnas: string[] }) {
  return (
    // En un div: una tabla no respeta el ancho de `sr-only` y ensancharía la página.
    <div className="sr-only">
      <table>
        <thead>
          <tr>{columnas.map((c) => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>{f.map((c, j) => <td key={j}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function GraficoLinea({
  datos,
  formato: nombreFormato,
  etiqueta,
  color = "var(--pulso-primary)",
}: {
  datos: Punto[];
  formato: FormatoNombre;
  etiqueta: string;
  color?: string;
}) {
  const id = useId();
  const formato = FORMATOS[nombreFormato];
  const ref = useRef<SVGSVGElement>(null);
  const [activo, setActivo] = useState<number | null>(null);
  const ancho = W - M.l - M.r;
  const alto = H - M.t - M.b;
  const max = Math.max(...datos.map((d) => d.y), 0);
  const { tope, marcas } = escala(max);
  const px = (i: number) => M.l + (datos.length === 1 ? ancho / 2 : (i / (datos.length - 1)) * ancho);
  const py = (v: number) => M.t + alto - (v / tope) * alto;
  const linea = datos.map((d, i) => `${i ? "L" : "M"}${px(i)},${py(d.y)}`).join(" ");
  const area = `${linea} L${px(datos.length - 1)},${M.t + alto} L${px(0)},${M.t + alto} Z`;
  const paso = Math.max(1, Math.ceil(datos.length / 7));

  function mover(e: React.PointerEvent) {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((x - M.l) / ancho) * (datos.length - 1));
    setActivo(Math.min(datos.length - 1, Math.max(0, i)));
  }

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={etiqueta}
        className="w-full touch-pan-y"
        onPointerMove={mover}
        onPointerLeave={() => setActivo(null)}
      >
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <Ejes marcas={marcas} tope={tope} formato={formato} />
        {datos.length > 1 && <path d={area} fill={`url(#${id})`} />}
        <path d={linea} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {datos.map((d, i) => (
          <g key={i}>
            {i % paso === 0 && (
              <text x={px(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--pulso-on-surface-variant)">
                {d.x}
              </text>
            )}
            <circle cx={px(i)} cy={py(d.y)} r={activo === i ? 5 : datos.length > 24 ? 0 : 3} fill={color} />
          </g>
        ))}
        {activo !== null && (
          <line x1={px(activo)} x2={px(activo)} y1={M.t} y2={M.t + alto} stroke={color} strokeOpacity="0.4" />
        )}
      </svg>
      {activo !== null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-pulso-surface-highest px-2.5 py-1 text-[12px] text-pulso-on-surface shadow-lg"
          style={{ left: `${(px(activo) / W) * 100}%` }}
        >
          <span className="text-pulso-on-surface-variant">{datos[activo].x}</span>{" "}
          <span className="cifras font-semibold">{formato(datos[activo].y)}</span>
        </div>
      )}
      <Tabla columnas={["Periodo", etiqueta]} filas={datos.map((d) => [d.x, formato(d.y)])} />
    </div>
  );
}

export function GraficoBarras({
  datos,
  series,
  formato: nombreFormato,
  etiqueta,
}: {
  datos: ({ x: string } & Record<string, number | string>)[];
  series: { clave: string; nombre: string; color: string }[];
  formato: FormatoNombre;
  etiqueta: string;
}) {
  const formato = FORMATOS[nombreFormato];
  const [activo, setActivo] = useState<number | null>(null);
  const ancho = W - M.l - M.r;
  const alto = H - M.t - M.b;
  const max = Math.max(...datos.flatMap((d) => series.map((s) => Number(d[s.clave]))), 0);
  const { tope, marcas } = escala(max);
  const banda = ancho / Math.max(datos.length, 1);
  const barra = Math.min(22, (banda * 0.7) / series.length);
  const paso = Math.max(1, Math.ceil(datos.length / 8));

  return (
    <div className="relative">
      <div className="mb-2 flex flex-wrap gap-3 text-[12px] text-pulso-on-surface-variant">
        {series.map((s) => (
          <span key={s.clave} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
            {s.nombre}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={etiqueta}
        className="w-full"
        onPointerLeave={() => setActivo(null)}
      >
        <Ejes marcas={marcas} tope={tope} formato={formato} />
        {datos.map((d, i) => {
          const x0 = M.l + i * banda + (banda - barra * series.length) / 2;
          return (
            <g key={i} onPointerEnter={() => setActivo(i)} onPointerMove={() => setActivo(i)}>
              <rect x={M.l + i * banda} y={M.t} width={banda} height={alto} fill="transparent" />
              {activo === i && (
                <rect x={M.l + i * banda} y={M.t} width={banda} height={alto} fill="var(--pulso-primary)" opacity="0.07" />
              )}
              {series.map((s, j) => {
                const h = (Number(d[s.clave]) / tope) * alto;
                return (
                  <rect
                    key={s.clave}
                    x={x0 + j * barra}
                    y={M.t + alto - h}
                    width={barra - 2}
                    height={Math.max(h, 0)}
                    rx="3"
                    fill={s.color}
                  />
                );
              })}
              {i % paso === 0 && (
                <text x={M.l + i * banda + banda / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--pulso-on-surface-variant)">
                  {d.x}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {activo !== null && (
        <div
          className="pointer-events-none absolute top-6 -translate-x-1/2 rounded-lg bg-pulso-surface-highest px-2.5 py-1.5 text-[12px] text-pulso-on-surface shadow-lg"
          style={{ left: `${((M.l + activo * banda + banda / 2) / W) * 100}%` }}
        >
          <div className="text-pulso-on-surface-variant">{datos[activo].x}</div>
          {series.map((s) => (
            <div key={s.clave} className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
              {s.nombre}: <span className="cifras font-semibold">{formato(Number(datos[activo][s.clave]))}</span>
            </div>
          ))}
        </div>
      )}
      <Tabla
        columnas={["Periodo", ...series.map((s) => s.nombre)]}
        filas={datos.map((d) => [d.x, ...series.map((s) => formato(Number(d[s.clave])))])}
      />
    </div>
  );
}

/** Reparto en barras horizontales: más legible que una torta con pocas categorías. */
export function Distribucion({ datos }: { datos: { nombre: string; valor: number }[] }) {
  const total = datos.reduce((t, d) => t + d.valor, 0);
  const max = Math.max(...datos.map((d) => d.valor), 1);
  return (
    <ul className="flex flex-col gap-2.5">
      {datos.map((d) => (
        <li key={d.nombre} className="flex flex-col gap-1">
          <span className="flex justify-between text-[13px] text-pulso-on-surface">
            <span>{d.nombre}</span>
            <span className="cifras">
              {d.valor}
              <span className="text-pulso-on-surface-variant">
                {" "}
                · {total ? Math.round((d.valor / total) * 100) : 0}%
              </span>
            </span>
          </span>
          <span className="h-2.5 overflow-hidden rounded-full bg-pulso-surface-high">
            <span
              className="block h-full rounded-full bg-pulso-primary"
              style={{ width: `${(d.valor / max) * 100}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}
