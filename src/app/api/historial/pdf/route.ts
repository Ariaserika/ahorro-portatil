import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { soles } from "@/lib/ahorro";
import { movimientosParaPdf } from "@/lib/datos/usuario";
import { exigirUsuario } from "@/lib/sesion";
import { filtroMovimientosSchema } from "@/lib/validacion";

export const instant = false;

const ESTADOS = { CONFIRMED: "Confirmada", PENDING: "Pendiente", FAILED: "Fallida" } as const;
const fecha = (iso: string) =>
  new Date(iso).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" });

/** PDF del historial del usuario en sesión: la lista filtrada, o el comprobante de un movimiento (`?id=`). */
export async function GET(req: Request) {
  const u = await exigirUsuario();
  const p = new URL(req.url).searchParams;
  const f = filtroMovimientosSchema.parse(Object.fromEntries(p.entries()));
  const id = p.get("id") ?? undefined;
  const filas = await movimientosParaPdf(f, id && /^[0-9a-f-]{36}$/i.test(id) ? id : undefined);
  if (id && filas.length === 0) return new Response("Movimiento no encontrado.", { status: 404 });

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  doc.setFontSize(18);
  doc.text(id ? "Comprobante de movimiento" : "Historial de movimientos", 40, 50);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Ahorro Portátil · ${u.email} · generado ${fecha(new Date().toISOString())} (hora de Lima)`, 40, 68);

  if (id) {
    const m = filas[0];
    autoTable(doc, {
      startY: 90,
      theme: "plain",
      styles: { fontSize: 10, cellPadding: 4, overflow: "linebreak" },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 110 } },
      body: [
        ["Tipo", m.tipo === "aporte" ? "Aporte" : "Retiro"],
        ["Monto", soles(m.monto)],
        ["Estado", ESTADOS[m.estado]],
        ["Fecha", fecha(m.fecha)],
        ["Red", `Stellar ${m.red}`],
        ["Hash", m.hash ?? "—"],
        ["Ledger", m.ledger ? String(m.ledger) : "—"],
        ["Origen", m.origen ?? "—"],
        ["Destino", m.destino ?? "—"],
        ...(m.cobro ? [["Cobro que lo originó", soles(m.cobro)]] : []),
      ],
    });
  } else {
    const ok = filas.filter((m) => m.estado === "CONFIRMED");
    const aportado = ok.filter((m) => m.tipo === "aporte").reduce((s, m) => s + m.monto, 0);
    const retirado = ok.filter((m) => m.tipo === "retiro").reduce((s, m) => s + m.monto, 0);
    doc.text(
      `${filas.length} movimientos · confirmados: aportado ${soles(aportado)}, retirado ${soles(retirado)}`,
      40,
      84,
    );
    autoTable(doc, {
      startY: 98,
      head: [["Fecha", "Tipo", "Estado", "Monto", "Hash"]],
      body: filas.map((m) => [
        fecha(m.fecha),
        m.tipo === "aporte" ? "Aporte" : "Retiro",
        ESTADOS[m.estado],
        `${m.tipo === "aporte" ? "+" : "-"} ${soles(m.monto)}`,
        m.hash ? `${m.hash.slice(0, 10)}…${m.hash.slice(-6)}` : "—",
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [40, 40, 60] },
      columnStyles: { 3: { halign: "right" } },
    });
  }

  const pdf = Buffer.from(doc.output("arraybuffer"));
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${id ? "comprobante" : "historial"}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
