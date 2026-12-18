import type { Db, EstadoCredito } from "./types";
import { clasLabel, ESTADOS, estadoLabel } from "@/components/bits";
import { condicionesCredito, infoCredito, nombreCliente, nombreRec } from "./actions";
import { diffDays, fmtDate, moraCuota, pendienteCuota, round2, TODAY, type Clasificacion } from "./finance";

/** Filtros que puede mostrar un reporte. "fechas" usa la etiqueta propia de cada reporte. */
export type FiltroUi = "fechas" | "estado" | "recuperador" | "clasificacion" | "atraso" | "anio";

/** Reportes del submenú Reportes, en el orden del menú. Cada uno tiene su ruta /p/reportes/$slug. */
export const REPORTES = [
  { slug: "padron", titulo: "Padrón de clientes", fechas: "Fecha de desembolso", filtros: ["fechas"] },
  { slug: "creditos", titulo: "Padrón de créditos", fechas: "Fecha de desembolso", filtros: ["fechas", "estado", "recuperador", "clasificacion"] },
  { slug: "cobranzas", titulo: "Padrón de cobranza", fechas: "Fecha de vencimiento", filtros: ["fechas", "atraso", "clasificacion"] },
  { slug: "recaudacion", titulo: "Resumen de cobranza", fechas: "Fecha de pago", filtros: ["fechas"] },
  { slug: "utilidad", titulo: "Utilidad mensual", fechas: "", filtros: ["anio"] },
  { slug: "cierres", titulo: "Cierre de caja", fechas: "Fecha de cierre", filtros: ["fechas"] },
] as const satisfies readonly { slug: string; titulo: string; fechas: string; filtros: readonly FiltroUi[] }[];
export type SlugReporte = (typeof REPORTES)[number]["slug"];
export type DefReporte = (typeof REPORTES)[number];
export const reportePorSlug = (slug: string): DefReporte | undefined => REPORTES.find((r) => r.slug === slug);
export const tieneFiltro = (r: DefReporte, f: FiltroUi) => (r.filtros as readonly FiltroUi[]).includes(f);

export interface DatosReporte { columnas: string[]; filas: (string | number)[][] }

/**
 * Filtros de los reportes. Fechas aaaa-mm-dd y días de atraso como texto: vacío = sin límite.
 * "todos" / "todas" = sin filtro. rec "none" = créditos sin recuperador.
 */
export interface FiltroReporte { desde: string; hasta: string; estado: string; rec: string; clasificacion: Clasificacion | "todas"; atrasoDesde: string; atrasoHasta: string; anio: string }
export const FILTRO_REPORTE_INICIAL: FiltroReporte = { desde: "", hasta: "", estado: "todos", rec: "todos", clasificacion: "todas", atrasoDesde: "", atrasoHasta: "", anio: TODAY.slice(0, 4) };
export const CLASIFICACIONES: Clasificacion[] = ["normal", "potencial", "perdida"];
export const ESTADOS_CREDITO_REPORTE = ESTADOS.map((e) => ({ value: e, label: estadoLabel(e) }));

const dia = (s: string) => (s.trim() === "" ? null : Number(s));

/** Motivo por el que el filtro no es válido, o null. Con error, el reporte queda vacío. */
export function errorFiltroReporte(f: FiltroReporte): string | null {
  if (f.desde && f.hasta && f.desde > f.hasta) return "La fecha inicial no puede ser posterior a la final.";
  const a = dia(f.atrasoDesde), b = dia(f.atrasoHasta);
  if ((a !== null && (!Number.isInteger(a) || a < 0)) || (b !== null && (!Number.isInteger(b) || b < 0))) return "Los días de atraso deben ser números enteros desde 0.";
  if (a !== null && b !== null && a > b) return "Los días de atraso iniciales no pueden ser más que los finales.";
  return null;
}

/** true si algún filtro difiere del inicial (para ofrecer "Limpiar filtros"). */
export const filtroReporteCambiado = (f: FiltroReporte) => (Object.keys(f) as (keyof FiltroReporte)[]).some((k) => f[k] !== FILTRO_REPORTE_INICIAL[k]);

/** Años que ofrece Utilidad mensual: los de los pagos aplicados más el año actual, del más reciente al más antiguo. */
export const aniosUtilidad = (db: Db) => [...new Set([TODAY.slice(0, 4), ...db.pagos.filter((p) => p.estado === "aplicado").map((p) => p.fecha.slice(0, 4))])].sort().reverse();

export function datosReporte(db: Db, slug: SlugReporte, f: FiltroReporte = FILTRO_REPORTE_INICIAL): DatosReporte {
  const vacio = (columnas: string[]): DatosReporte => ({ columnas, filas: [] });
  const dentro = (fecha: string) => (!f.desde || fecha >= f.desde) && (!f.hasta || fecha <= f.hasta);
  const cliente = (id: string) => db.clientes.find((x) => x.id === id);
  const conClas = (c: Clasificacion | undefined) => f.clasificacion === "todas" || c === f.clasificacion;
  const invalido = errorFiltroReporte(f) !== null;

  if (slug === "padron") {
    const columnas = ["DNI", "Cliente", "Celular", "Negocio", "Clasificación", "Estado"];
    if (invalido) return vacio(columnas);
    // Con rango: solo clientes con al menos un crédito desembolsado en él. Sin rango: todos, incluso sin créditos
    const conRango = !!f.desde || !!f.hasta;
    const ids = new Set(db.creditos.filter((c) => c.desembolsado && dentro(c.desembolso)).map((c) => c.clienteId));
    return { columnas, filas: db.clientes.filter((c) => !conRango || ids.has(c.id)).sort((a, b) => Number(b.id.slice(2)) - Number(a.id.slice(2))).map((c) => [c.dni, nombreCliente(c), c.celular, c.negocio, clasLabel(c.clasificacion), c.activo ? "Activo" : "Inactivo"]) };
  }
  if (slug === "creditos") {
    const columnas = ["Código", "Cliente", "Desembolso", "Monto (S/)", "Saldo (S/)", "Estado", "Recuperador", "Clasificación"];
    if (invalido) return vacio(columnas);
    return { columnas, filas: db.creditos.filter((c) => dentro(c.desembolso) && (f.estado === "todos" || c.estado === f.estado) && (f.rec === "todos" || (f.rec === "none" ? !c.recuperadorId : c.recuperadorId === f.rec)) && conClas(cliente(c.clienteId)?.clasificacion))
      .sort((a, b) => b.desembolso.localeCompare(a.desembolso) || b.id.localeCompare(a.id))
      .map((c) => { const cl = cliente(c.clienteId); return [c.id, nombreCliente(cl), fmtDate(c.desembolso), c.monto, infoCredito(db, c).saldo, estadoLabel(c.estado), nombreRec(db, c.recuperadorId), cl ? clasLabel(cl.clasificacion) : ""]; }) };
  }
  if (slug === "cobranzas") {
    // Una fila por cuota pendiente de un crédito vigente (vencida o por vencer). Atraso = días desde el vencimiento (0 si aún no vence)
    const columnas = ["Vencimiento", "Cliente", "Crédito", "Cuota", "Atraso (días)", "Por cobrar (S/)", "Mora (S/)", "Recuperador", "Clasificación"];
    if (invalido) return vacio(columnas);
    const a = dia(f.atrasoDesde), b = dia(f.atrasoHasta);
    const filas = db.creditos.filter((c) => c.estado === "vigente").flatMap((c) => {
      const cl = cliente(c.clienteId); const tasa = condicionesCredito(db, c).tasaMora;
      return c.cuotas.filter((q) => pendienteCuota(q) > 0).map((q) => ({ c, q, cl, atraso: Math.max(0, diffDays(q.fecha, TODAY)), mora: moraCuota(q, tasa) }));
    }).filter((r) => dentro(r.q.fecha) && (a === null || r.atraso >= a) && (b === null || r.atraso <= b) && conClas(r.cl?.clasificacion))
      .sort((x, y) => x.q.fecha.localeCompare(y.q.fecha) || x.c.id.localeCompare(y.c.id) || x.q.n - y.q.n)
      .map((r) => [fmtDate(r.q.fecha), nombreCliente(r.cl), r.c.id, `${r.q.n}/${r.c.nCuotas}`, r.atraso, pendienteCuota(r.q), r.mora, nombreRec(db, r.c.recuperadorId), r.cl ? clasLabel(r.cl.clasificacion) : ""]);
    return { columnas, filas };
  }
  if (slug === "recaudacion") {
    const columnas = ["Recuperador", "Pagos", "Efectivo (S/)", "Voucher (S/)", "Total (S/)"];
    if (invalido) return vacio(columnas);
    const pagos = db.pagos.filter((p) => p.estado === "aplicado" && dentro(p.fecha));
    return { columnas, filas: db.recuperadores.map((r) => { const ps = pagos.filter((p) => p.recuperadorId === r.id); return [r.nombre, ps.length, round2(ps.filter((p) => p.metodo === "efectivo").reduce((s, p) => s + p.monto, 0)), round2(ps.filter((p) => p.metodo === "voucher").reduce((s, p) => s + p.monto, 0)), round2(ps.reduce((s, p) => s + p.monto, 0))]; }) };
  }
  if (slug === "cierres") {
    const columnas = ["Fecha", "Recuperador", "Sistema (S/)", "Entregado (S/)", "Faltante (S/)", "Estado"];
    if (invalido) return vacio(columnas);
    return { columnas, filas: db.cierres.filter((c) => dentro(c.fecha)).sort((a, b) => b.fecha.localeCompare(a.fecha)).map((c) => [fmtDate(c.fecha), nombreRec(db, c.recuperadorId), c.sistema, c.entregado, round2(Math.max(0, c.sistema - c.entregado)), c.estado === "abierto" ? "Abierto" : "Confirmado"]) };
  }
  // Utilidad mensual: criterio de caja (interés + mora + comisiones de pagos aplicados), meses del año elegido
  const pagos = db.pagos.filter((p) => p.estado === "aplicado" && p.fecha.startsWith(`${f.anio}-`));
  const meses = [...new Set(pagos.map((p) => p.fecha.slice(0, 7)))].sort().reverse();
  return { columnas: ["Mes", "Intereses (S/)", "Mora (S/)", "Comisiones (S/)", "Utilidad (S/)"], filas: meses.map((m) => { const ps = pagos.filter((p) => p.fecha.startsWith(m)); const i = round2(ps.reduce((s, p) => s + p.interes, 0)); const mora = round2(ps.reduce((s, p) => s + p.mora, 0)); const com = round2(ps.reduce((s, p) => s + (p.comision ?? 0), 0)); return [m, i, mora, com, round2(i + mora + com)]; }) };
}

export interface UtilidadMes { mes: string; etiqueta: string; intereses: number; mora: number; comisiones: number; utilidad: number }
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"];

/** Los 12 meses del año, de enero a diciembre (los meses sin cobros van en 0), para el gráfico de Utilidad mensual. Criterio de caja: pagos aplicados. */
export function utilidadPorMes(db: Db, anio: string): UtilidadMes[] {
  return MESES.map((etiqueta, i) => {
    const mes = `${anio}-${String(i + 1).padStart(2, "0")}`;
    const ps = db.pagos.filter((p) => p.estado === "aplicado" && p.fecha.startsWith(`${mes}-`));
    const intereses = round2(ps.reduce((s, p) => s + p.interes, 0)); const mora = round2(ps.reduce((s, p) => s + p.mora, 0)); const comisiones = round2(ps.reduce((s, p) => s + (p.comision ?? 0), 0));
    return { mes, etiqueta, intereses, mora, comisiones, utilidad: round2(intereses + mora + comisiones) };
  });
}

/** Texto de los filtros aplicados, para el subtítulo del PDF. */
export function describirFiltro(db: Db, r: DefReporte, f: FiltroReporte): string {
  const partes: string[] = [];
  if (tieneFiltro(r, "anio")) partes.push(`Año ${f.anio}`);
  if (tieneFiltro(r, "fechas")) partes.push(`${r.fechas}: ${f.desde && f.hasta ? `${fmtDate(f.desde)} al ${fmtDate(f.hasta)}` : f.desde ? `desde ${fmtDate(f.desde)}` : f.hasta ? `hasta ${fmtDate(f.hasta)}` : "todas"}`);
  if (tieneFiltro(r, "estado") && f.estado !== "todos") partes.push(`Estado: ${estadoLabel(f.estado as EstadoCredito)}`);
  if (tieneFiltro(r, "recuperador") && f.rec !== "todos") partes.push(`Recuperador: ${f.rec === "none" ? "Sin asignar" : nombreRec(db, f.rec)}`);
  if (tieneFiltro(r, "atraso") && (f.atrasoDesde || f.atrasoHasta)) partes.push(`Atraso: ${f.atrasoDesde || "0"} a ${f.atrasoHasta || "más"} días`);
  if (tieneFiltro(r, "clasificacion") && f.clasificacion !== "todas") partes.push(`Clasificación: ${clasLabel(f.clasificacion)}`);
  return partes.join(" · ");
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
