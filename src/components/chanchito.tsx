/**
 * Qoli de frente en el inicio: una moneda cae por la ranura de su cabeza, él rebota al recibirla
 * y suma «+ S/». Solo CSS (ver globals.css); con «reducir movimiento» queda quieto.
 */
const MONEDAS = [
  { retraso: "0s", etiqueta: "+ S/ 5" },
  { retraso: "1.2s", etiqueta: "+ S/ 10" },
  { retraso: "2.4s", etiqueta: "+ S/ 3" },
] as const;

export function Chanchito({ className = "h-80 w-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 280 250" className={className} role="img" aria-label="Qoli, el chanchito de Qolqe, recibe monedas de tu ahorro">
      {/* Destellos */}
      <circle cx="30" cy="70" r="3.5" fill="#86F2E4" className="anim-titila" />
      <circle cx="252" cy="52" r="3" fill="#FFAEC5" className="anim-titila" style={{ animationDelay: "0.7s" }} />
      <circle cx="258" cy="168" r="2.5" fill="#FFFFFF" className="anim-titila" style={{ animationDelay: "1.2s" }} />
      <circle cx="24" cy="190" r="2.5" fill="#C1BEFF" className="anim-titila" style={{ animationDelay: "0.4s" }} />

      <ellipse cx="140" cy="228" rx="62" ry="8" fill="#000" opacity=".22" />

      <g className="chanchito-cuerpo">
        <g transform="translate(0 50)">
          <ellipse cx="102" cy="68" rx="14" ry="18" transform="rotate(-20 102 68)" fill="#F48FB1" />
          <ellipse cx="178" cy="68" rx="14" ry="18" transform="rotate(20 178 68)" fill="#F48FB1" />
          <ellipse cx="140" cy="114" rx="56" ry="50" fill="#FF9EBB" />
          <rect x="108" y="156" width="18" height="16" rx="7" fill="#F48FB1" />
          <rect x="154" y="156" width="18" height="16" rx="7" fill="#F48FB1" />
          {/* Hocico y cara feliz */}
          <ellipse cx="140" cy="104" rx="20" ry="14" fill="#F4729A" />
          <circle cx="132" cy="104" r="3.5" fill="#4A1525" />
          <circle cx="148" cy="104" r="3.5" fill="#4A1525" />
          <g fill="none" stroke="#11293F" strokeWidth="3.5" strokeLinecap="round">
            <path d="M111 87Q118 79 125 87" />
            <path d="M155 87Q162 79 169 87" />
          </g>
          {/* Ranura en la cabeza */}
          <ellipse cx="140" cy="66" rx="20" ry="5" fill="#8E2A52" />
        </g>
      </g>

      {/* Monedas: caen una tras otra por la ranura */}
      {MONEDAS.map((m) => (
        <g key={m.retraso}>
          <g className="chanchito-moneda" style={{ animationDelay: m.retraso }}>
            <circle cx="140" cy="22" r="17" fill="#F5C518" stroke="#B8860B" strokeWidth="3" />
            <circle cx="140" cy="22" r="11.5" fill="none" stroke="#B8860B" strokeWidth="1.5" opacity=".6" />
            <text x="140" y="28" textAnchor="middle" fontSize="15" fontWeight="700" fill="#8A5A00" fontFamily="sans-serif">S/</text>
          </g>
          <text
            className="chanchito-suma"
            style={{ animationDelay: m.retraso }}
            x="212"
            y="112"
            textAnchor="middle"
            fontSize="20"
            fontWeight="700"
            fill="#B9FBEF"
            fontFamily="sans-serif"
          >
            {m.etiqueta}
          </text>
        </g>
      ))}
    </svg>
  );
}
