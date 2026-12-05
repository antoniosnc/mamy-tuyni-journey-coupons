import type { Db, Pago } from "./types";
import { clasLabel, ESTADOS, estadoLabel } from "@/components/bits";
import { infoCredito, nombreCliente, nombreRec } from "./actions";
import { fmtDate, round2 } from "./finance";

export const REPORTES = ["Clientes", "Créditos", "Cobranzas", "Recaudación por recuperador", "Deudores", "Utilidad mensual", "Cierres de caja"] as const;
export type Reporte = typeof REPORTES[number];
export interface DatosReporte { columnas: string[]; filas: (string | number)[][] }

const ESTADO_PAGO: Record<Pago["estado"], string> = { aplicado: "Aplicado", por_validar: "Pendiente de validación", rechazado: "Rechazado", anulado: "Anulado" };
export interface OpcionEstado { value: string; label: string }
/** Estados por los que se puede filtrar cada reporte. Recaudación, Deudores y Utilidad no tienen filtro: siempre usan pagos aplicados o créditos vigentes. */
export const ESTADOS_REPORTE: Partial<Record<Reporte, OpcionEstado[]>> = {
  Clientes: [{ value: "activo", label: "Activos" }, { value: "inactivo", label: "Inactivos" }],
  "Créditos": ESTADOS.map((e) => ({ value: e, label: estadoLabel(e) })),
  Cobranzas: (Object.keys(ESTADO_PAGO) as Pago["estado"][]).map((e) => ({ value: e, label: ESTADO_PAGO[e] })),
  "Cierres de caja": [{ value: "abierto", label: "Abiertos" }, { value: "confirmado", label: "Confirmados" }],
};
/** Estado con el que abre cada reporte: Cobranzas muestra lo cobrado (aplicado); el resto, todo. */
export const estadoInicial = (tipo: Reporte) => (tipo === "Cobranzas" ? "aplicado" : "todos");

export function datosReporte(db: Db, tipo: Reporte, desde: string, hasta: string, estado = estadoInicial(tipo)): DatosReporte {
  const dentro = (fecha: string) => fecha >= desde && fecha <= hasta;
  const conEstado = (e: string) => estado === "todos" || e === estado;
  const pagos = db.pagos.filter((p) => p.estado === "aplicado" && dentro(p.fecha));
  if (tipo === "Clientes") return { columnas: ["DNI", "Cliente", "Celular", "Negocio", "Clasificación", "Estado"], filas: db.clientes.filter((c) => conEstado(c.activo ? "activo" : "inactivo")).sort((a, b) => Number(b.id.slice(2)) - Number(a.id.slice(2))).map((c) => [c.dni, nombreCliente(c), c.celular, c.negocio, clasLabel(c.clasificacion), c.activo ? "Activo" : "Inactivo"]) };
  if (tipo === "Créditos") return { columnas: ["Código", "Cliente", "Monto (S/)", "Saldo (S/)", "Estado", "Recuperador"], filas: db.creditos.filter((c) => dentro(c.creado) && conEstado(c.estado)).sort((a, b) => b.creado.localeCompare(a.creado)).map((c) => [c.id, nombreCliente(db.clientes.find((x) => x.id === c.clienteId)), c.monto, infoCredito(db, c).saldo, estadoLabel(c.estado), nombreRec(db, c.recuperadorId)]) };
  if (tipo === "Cobranzas") return { columnas: ["Fecha", "Crédito", "Recuperador", "Método", "Monto (S/)", "Interés (S/)", "Mora (S/)", "Estado"], filas: db.pagos.filter((p) => dentro(p.fecha) && conEstado(p.estado)).sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`)).map((p) => [fmtDate(p.fecha), p.creditoId, p.recibidoPor === "prestamista" ? "Prestamista" : nombreRec(db, p.recuperadorId), p.metodo === "efectivo" ? "Efectivo" : "Voucher", p.monto, p.interes, p.mora, ESTADO_PAGO[p.estado]]) };
  if (tipo === "Recaudación por recuperador") return { columnas: ["Recuperador", "Pagos", "Efectivo (S/)", "Voucher (S/)", "Total (S/)"], filas: db.recuperadores.map((r) => { const ps = pagos.filter((p) => p.recuperadorId === r.id); return [r.nombre, ps.length, round2(ps.filter((p) => p.metodo === "efectivo").reduce((s, p) => s + p.monto, 0)), round2(ps.filter((p) => p.metodo === "voucher").reduce((s, p) => s + p.monto, 0)), round2(ps.reduce((s, p) => s + p.monto, 0))]; }) };
  if (tipo === "Deudores") return { columnas: ["Cliente", "Crédito", "Atraso (días)", "Vencido (S/)", "Mora (S/)", "Recuperador"], filas: db.creditos.filter((c) => c.estado === "vigente").map((c) => ({ c, info: infoCredito(db, c) })).filter((r) => r.info.atraso > 0).sort((a, b) => b.info.atraso - a.info.atraso).map(({ c, info }) => [nombreCliente(db.clientes.find((x) => x.id === c.clienteId)), c.id, info.atraso, info.deuda.montoVencido, info.deuda.mora, nombreRec(db, c.recuperadorId)]) };
  if (tipo === "Cierres de caja") return { columnas: ["Fecha", "Recuperador", "Sistema (S/)", "Entregado (S/)", "Faltante (S/)", "Estado"], filas: db.cierres.filter((c) => dentro(c.fecha) && conEstado(c.estado)).sort((a, b) => b.fecha.localeCompare(a.fecha)).map((c) => [fmtDate(c.fecha), nombreRec(db, c.recuperadorId), c.sistema, c.entregado, round2(Math.max(0, c.sistema - c.entregado)), c.estado === "abierto" ? "Abierto" : "Confirmado"]) };
  const meses = [...new Set(pagos.map((p) => p.fecha.slice(0, 7)))].sort().reverse();
  return { columnas: ["Mes", "Intereses (S/)", "Mora (S/)", "Comisiones (S/)", "Utilidad (S/)"], filas: meses.map((m) => { const ps = pagos.filter((p) => p.fecha.startsWith(m)); const i = round2(ps.reduce((s, p) => s + p.interes, 0)); const mora = round2(ps.reduce((s, p) => s + p.mora, 0)); const com = round2(ps.reduce((s, p) => s + (p.comision ?? 0), 0)); return [m, i, mora, com, round2(i + mora + com)]; }) };
}
export async function exportarExcel(datos: DatosReporte, titulo: string) {
  const XLSX = await import("xlsx");
  const ws = XLSX.utils.aoa_to_sheet([datos.columnas, ...datos.filas]);
  ws["!cols"] = datos.columnas.map(() => ({ wch: 25 }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Reporte");
  XLSX.writeFile(wb, `MamyTuyni-${titulo}.xlsx`);
}
export async function exportarPDF(datos: DatosReporte, titulo: string, rango: string) {
  const { jsPDF } = await import("jspdf"); const { autoTable } = await import("jspdf-autotable");
  const pdf = new jsPDF({ orientation: "landscape" });
  pdf.setFontSize(18); pdf.text(`MamyTuyni - ${titulo}`, 14, 18);
  pdf.setFontSize(10); pdf.text(rango, 14, 26);
  autoTable(pdf, { head: [datos.columnas], body: datos.filas, startY: 32, styles: { fontSize: 8 } });
  pdf.save(`MamyTuyni-${titulo}.pdf`);
}
