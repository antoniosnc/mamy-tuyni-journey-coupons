import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileDown, Sheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { fmtDate, TODAY } from "@/lib/finance";
import { REPORTES, datosReporte, ESTADOS_REPORTE, estadoInicial, exportarExcel, exportarPDF, type Reporte } from "@/lib/reportes";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/p/reportes")({ head: () => pageHead("Reportes", "Reportes de clientes, créditos, utilidad y recaudación en PDF y Excel."), component: Reportes });
function Reportes() {
  const db = useDb(); const [tipo, setTipo] = useState<Reporte>("Clientes"); const [desde, setDesde] = useState("2026-07-01"); const [hasta, setHasta] = useState(TODAY); const [busy, setBusy] = useState(false); const [estado, setEstado] = useState(estadoInicial("Clientes"));
  const estados = ESTADOS_REPORTE[tipo];
  const elegirTipo = (r: Reporte) => { setTipo(r); setEstado(estadoInicial(r)); }; // cada reporte tiene sus propios estados
  const datos = datosReporte(db, tipo, desde, hasta, estado);
  const { visibles, props } = usePaginacion(datos.filas, `${tipo}|${desde}|${hasta}|${estado}`);
  const etiquetaEstado = estado === "todos" ? "" : estados?.find((e) => e.value === estado)?.label ?? "";
  const exportar = async (pdf: boolean) => { setBusy(true); try { if (pdf) await exportarPDF(datos, tipo, `${fmtDate(desde)} al ${fmtDate(hasta)}${etiquetaEstado ? ` · Estado: ${etiquetaEstado}` : ""}`); else await exportarExcel(datos, tipo); toast.success("Reporte descargado"); } catch { toast.error("No se pudo descargar el reporte"); } finally { setBusy(false); } };
  return <><PageHeader title="Reportes" actions={<><Button variant="outline" disabled={busy || desde > hasta} onClick={() => void exportar(true)}><FileDown /> Exportar PDF</Button><Button disabled={busy || desde > hasta} onClick={() => void exportar(false)}><Sheet /> Exportar Excel</Button></>} /><div className="mb-5 flex flex-wrap gap-3"><div><label htmlFor="desde" className="mb-1 block text-xs font-medium text-muted-foreground">Desde</label><Input id="desde" type="date" className="h-11" value={desde} onChange={(e) => e.target.value && setDesde(e.target.value)} /></div><div><label htmlFor="hasta" className="mb-1 block text-xs font-medium text-muted-foreground">Hasta</label><Input id="hasta" type="date" className="h-11" value={hasta} onChange={(e) => e.target.value && setHasta(e.target.value)} /></div>{estados && <div><label className="mb-1 block text-xs font-medium text-muted-foreground" id="estado-reporte">Estado</label><Select value={estado} onValueChange={setEstado}><SelectTrigger className="h-11 w-56" aria-labelledby="estado-reporte"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{estados.map((e) => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent></Select></div>}</div>{desde > hasta && <p className="mb-3 text-sm text-danger">La fecha inicial no puede ser posterior a la final.</p>}<div className="mb-4 flex gap-2 overflow-x-auto pb-2" role="tablist">{REPORTES.map((r) => <Button role="tab" aria-selected={tipo === r} key={r} variant={tipo === r ? "default" : "outline"} onClick={() => elegirTipo(r)}>{r}</Button>)}</div><p className="mb-2 text-sm text-muted-foreground">{datos.filas.length} registros{tipo === "Clientes" || tipo === "Deudores" ? " · Estado actual" : ""}</p><div className="overflow-x-auto rounded-lg border bg-card"><table className="min-w-[640px] w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{datos.columnas.map((c) => <th className="p-3" key={c}>{c}</th>)}</tr></thead><tbody className="divide-y">{visibles.map((row, i) => <tr key={i}>{row.map((v, j) => <td className="p-3" key={j}>{typeof v === "number" && datos.columnas[j]?.includes("S/") ? v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v}</td>)}</tr>)}</tbody></table></div><Paginacion {...props} />{!datos.filas.length && <SinResultados onLimpiar={() => { setDesde("2026-07-01"); setHasta(TODAY); setEstado(estadoInicial(tipo)); }} />}</>;
}
