import { ESPACIOS, type Espacio } from "@/lib/qoli";
import { TRAJES, type Coleccion } from "@/lib/trajes";

const orden = (e: Espacio) => ESPACIOS.indexOf(e);

/** Qoli con los trajes puestos. Pensado para ir sobre la tarjeta hero índigo. */
export function Qoli({
  coleccion = "agricultor",
  puestos = [],
  feliz = false,
  className = "h-52 w-64",
  viewBox = "0 0 280 220",
}: {
  coleccion?: Coleccion;
  puestos?: readonly string[];
  feliz?: boolean;
  className?: string;
  /** Recorte del lienzo (por ejemplo, solo la cara para íconos pequeños). */
  viewBox?: string;
}) {
  const lleva = TRAJES[coleccion].filter((t) => puestos.includes(t.id)).sort((a, b) => orden(a.espacio) - orden(b.espacio));
  const nombres = lleva.map((t) => t.nombre.toLowerCase());
  // Cada prenda es una pieza de /trajes/<colección>.svg ya dibujada en este mismo lienzo.
  const capa = (desde: Espacio, hasta: Espacio) =>
    lleva
      .filter((t) => orden(t.espacio) >= orden(desde) && orden(t.espacio) <= orden(hasta))
      .map((t) => <use key={`${coleccion}-${t.id}`} href={`/trajes/${coleccion}.svg#p-${t.id}`} />);

  return (
    <svg
      viewBox={viewBox}
      className={`max-w-full ${className}`}
      role="img"
      aria-label={`Qoli, tu mascota de ahorro${nombres.length ? `, con ${nombres.join(", ")}` : ""}`}
    >
      <circle cx="18" cy="18" r="3" fill="#86F2E4" className="anim-titila" />
      <circle cx="256" cy="40" r="3" fill="#FFAEC5" className="anim-titila" style={{ animationDelay: "0.7s" }} />
      <circle cx="24" cy="196" r="2.5" fill="#FFFFFF" className="anim-titila" style={{ animationDelay: "1.2s" }} />
      <circle cx="214" cy="22" r="2.5" fill="#C1BEFF" className="anim-titila" style={{ animationDelay: "0.4s" }} />

      {capa("aura", "companero")}
      <g className="anim-flota">
        {capa("espalda", "espalda")}
        <ellipse cx="102" cy="68" rx="14" ry="18" transform="rotate(-20 102 68)" fill="#F48FB1" />
        <ellipse cx="178" cy="68" rx="14" ry="18" transform="rotate(20 178 68)" fill="#F48FB1" />
        <ellipse cx="140" cy="114" rx="56" ry="50" fill="#FF9EBB" />
        {capa("cuerpo", "cintura")}
        <rect x="108" y="156" width="18" height="16" rx="7" fill="#F48FB1" />
        <rect x="154" y="156" width="18" height="16" rx="7" fill="#F48FB1" />
        {capa("pies", "pies")}
        <ellipse cx="140" cy="104" rx="20" ry="14" fill="#F4729A" />
        <circle cx="132" cy="104" r="3.5" fill="#4A1525" />
        <circle cx="148" cy="104" r="3.5" fill="#4A1525" />
        {feliz ? (
          <g fill="none" stroke="#11293F" strokeWidth="3.5" strokeLinecap="round">
            <path d="M111 87Q118 79 125 87" />
            <path d="M155 87Q162 79 169 87" />
          </g>
        ) : (
          <g>
            <circle cx="118" cy="86" r="5.5" fill="#11293F" />
            <circle cx="162" cy="86" r="5.5" fill="#11293F" />
            <circle cx="120" cy="84" r="2" fill="#FFFFFF" />
            <circle cx="164" cy="84" r="2" fill="#FFFFFF" />
          </g>
        )}
        {capa("cara", "derecha")}
      </g>
    </svg>
  );
}
