import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { FileDown, Sheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clasLabel, PageHeader } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDb } from "@/lib/store";
import {
  aniosUtilidad, CLASIFICACIONES, datosReporte, describirFiltro, errorFiltroReporte, ESTADOS_CREDITO_REPORTE, exportarExcel, exportarPDF,
  FILTRO_REPORTE_INICIAL, filtroReporteCambiado, REPORTES, reportePorSlug, tieneFiltro, utilidadPorMes, type DefReporte, type FiltroReporte,
} from "@/lib/reportes";
import { pageHead } from "@/lib/head";
import { GraficoUtilidad } from "@/components/grafico-utilidad";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/p/reportes/$tipo")({
  // Un reporte desconocido (por ejemplo el antiguo "Deudores") abre el primero
  beforeLoad: ({ params }) => {
    if (!reportePorSlug(params.tipo)) throw redirect({ to: "/p/reportes/$tipo", params: { tipo: REPORTES[0].slug }, replace: true });
  },
  head: ({ params }) => pageHead(`Reportes · ${reportePorSlug(params.tipo)?.titulo ?? "Reportes"}`, "Reportes de clientes, créditos, cobranzas, recaudación, utilidad y cierres de caja en PDF y Excel."),
  component: PaginaReporte,
});

function PaginaReporte() {
  const { tipo } = Route.useParams();
  const r = reportePorSlug(tipo);
  if (!r) return null;
  // key: al cambiar de reporte, los filtros vuelven a su valor inicial
  return <Reporte key={r.slug} r={r} />;
}

const etiqueta = "mb-1 block text-xs font-medium text-muted-foreground";

function Reporte({ r }: { r: DefReporte }) {
  const db = useDb();
  const [f, setF] = useState<FiltroReporte>(FILTRO_REPORTE_INICIAL);
  const [busy, setBusy] = useState(false);
  // En celular, la fila de reportes se desplaza para mostrar el reporte abierto
  const activo = useRef<HTMLAnchorElement>(null);
  useEffect(() => { activo.current?.scrollIntoView({ block: "nearest", inline: "center" }); }, []);
  const set = (p: Partial<FiltroReporte>) => setF((x) => ({ ...x, ...p }));
  const datos = datosReporte(db, r.slug, f);
  const error = errorFiltroReporte(f);
  const { visibles, props } = usePaginacion(datos.filas, `${r.slug}|${Object.values(f).join("|")}`);
  const exportar = async (pdf: boolean) => {
    setBusy(true);
    try {
      if (pdf) await exportarPDF(datos, r.titulo, describirFiltro(db, r, f)); else await exportarExcel(datos, r.titulo);
      toast.success("Reporte descargado");
    } catch { toast.error("No se pudo descargar el reporte"); } finally { setBusy(false); }
  };
  const fechas = (id: string) => <>
    <div><label htmlFor={`${id}-desde`} className={etiqueta}>{r.fechas} desde</label><Input id={`${id}-desde`} type="date" className="h-11" value={f.desde} onChange={(e) => set({ desde: e.target.value })} /></div>
    <div><label htmlFor={`${id}-hasta`} className={etiqueta}>{r.fechas} hasta</label><Input id={`${id}-hasta`} type="date" className="h-11" value={f.hasta} onChange={(e) => set({ hasta: e.target.value })} /></div>
  </>;

  return <>
    <PageHeader title={r.titulo} sub="Reportes" actions={<>
      <Button variant="outline" disabled={busy || !!error} onClick={() => void exportar(true)}><FileDown /> Exportar PDF</Button>
      <Button disabled={busy || !!error} onClick={() => void exportar(false)}><Sheet /> Exportar Excel</Button>
    </>} />
    {/* En celular no hay menú lateral: los reportes se cambian desde esta fila */}
    <nav aria-label="Reportes" className="mb-4 flex gap-2 overflow-x-auto pb-2 md:hidden">
      {REPORTES.map((x) => <Link key={x.slug} ref={x.slug === r.slug ? activo : undefined} aria-current={x.slug === r.slug ? "page" : undefined} to="/p/reportes/$tipo" params={{ tipo: x.slug }} className={cn("shrink-0 rounded-md border px-3 py-2 text-sm font-medium", x.slug === r.slug ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{x.titulo}</Link>)}
    </nav>
    <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
      {tieneFiltro(r, "fechas") && fechas(r.slug)}
      {tieneFiltro(r, "anio") && <div><label className={etiqueta} id="anio-reporte">Año</label><Select value={f.anio} onValueChange={(v) => set({ anio: v })}><SelectTrigger className="h-11 sm:w-32" aria-labelledby="anio-reporte"><SelectValue /></SelectTrigger><SelectContent>{aniosUtilidad(db).map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select></div>}
      {tieneFiltro(r, "atraso") && <>
        <div><label htmlFor="atraso-desde" className={etiqueta}>Días de atraso desde</label><Input id="atraso-desde" type="number" inputMode="numeric" min={0} className="h-11 sm:w-40" placeholder="0" value={f.atrasoDesde} onChange={(e) => set({ atrasoDesde: e.target.value })} /></div>
        <div><label htmlFor="atraso-hasta" className={etiqueta}>Días de atraso hasta</label><Input id="atraso-hasta" type="number" inputMode="numeric" min={0} className="h-11 sm:w-40" placeholder="Sin límite" value={f.atrasoHasta} onChange={(e) => set({ atrasoHasta: e.target.value })} /></div>
      </>}
      {tieneFiltro(r, "estado") && <div><label className={etiqueta} id="estado-reporte">Estado</label><Select value={f.estado} onValueChange={(v) => set({ estado: v })}><SelectTrigger className="h-11 sm:w-52" aria-labelledby="estado-reporte"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{ESTADOS_CREDITO_REPORTE.map((e) => <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>)}</SelectContent></Select></div>}
      {tieneFiltro(r, "recuperador") && <div><label className={etiqueta} id="rec-reporte">Recuperador</label><Select value={f.rec} onValueChange={(v) => set({ rec: v })}><SelectTrigger className="h-11 sm:w-56" aria-labelledby="rec-reporte"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos los recuperadores</SelectItem><SelectItem value="none">Sin asignar</SelectItem>{db.recuperadores.map((x) => <SelectItem key={x.id} value={x.id}>{x.nombre}</SelectItem>)}</SelectContent></Select></div>}
      {tieneFiltro(r, "clasificacion") && <div><label className={etiqueta} id="clas-reporte">Clasificación</label><Select value={f.clasificacion} onValueChange={(v) => set({ clasificacion: v as FiltroReporte["clasificacion"] })}><SelectTrigger className="h-11 sm:w-60" aria-labelledby="clas-reporte"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todas las clasificaciones</SelectItem>{CLASIFICACIONES.map((c) => <SelectItem key={c} value={c}>{clasLabel(c)}</SelectItem>)}</SelectContent></Select></div>}
    </div>
    {error && <p className="mb-3 text-sm text-danger">{error}</p>}
    {/* Utilidad mensual: gráfico de barras apiladas por mes; la tabla queda debajo con los montos */}
    {r.slug === "utilidad" && <GraficoUtilidad meses={utilidadPorMes(db, f.anio)} anio={f.anio} />}
    <p className="mb-2 text-sm text-muted-foreground">{datos.filas.length} registros{r.slug === "padron" ? " · Estado actual" : r.slug === "cobranzas" ? " · Créditos vigentes" : ""}</p>
    <div className="overflow-x-auto rounded-lg border bg-card"><table className="min-w-[640px] w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{datos.columnas.map((c) => <th className={cn("p-3", c.includes("S/") && "text-right")} key={c}>{c}</th>)}</tr></thead><tbody className="divide-y">{visibles.map((row, i) => <tr key={i}>{row.map((v, j) => {
      const dinero = typeof v === "number" && !!datos.columnas[j]?.includes("S/");
      return <td className={cn("p-3", dinero && "text-right whitespace-nowrap")} key={j}>{dinero ? v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v}</td>;
    })}</tr>)}</tbody></table></div>
    <Paginacion {...props} />
    {!datos.filas.length && <SinResultados onLimpiar={filtroReporteCambiado(f) ? () => setF(FILTRO_REPORTE_INICIAL) : undefined} />}
  </>;
}
