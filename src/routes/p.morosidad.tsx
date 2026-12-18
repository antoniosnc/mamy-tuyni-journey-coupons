import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { ClasBadge, clasLabel, Empty, Money, PageHeader, Stat } from "@/components/bits";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { nombreCliente, nombreRec, condicionesCredito } from "@/lib/actions";
import { diffDays, fmtDate, moraCuota, pendienteCuota, TODAY } from "@/lib/finance";
import { errorRangoVencimiento, FILTRO_INICIAL, filtrarMorosidad, hayFiltros, RANGOS_ATRASO, type FiltroMorosidad } from "@/lib/morosidad";
import type { Clasificacion } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/p/morosidad")({ head: () => pageHead("Morosidad", "Cuotas vencidas, atrasos y mora por recuperador."), component: Morosidad });
const CLASIFICACIONES: Clasificacion[] = ["normal", "potencial", "perdida"];
function Morosidad() {
  const db = useDb(); const [f, setF] = useState<FiltroMorosidad>(FILTRO_INICIAL);
  // Una fila por cuota vencida y pendiente; el estado se limita a créditos vigentes
  const rows = db.creditos.filter((c) => c.estado === "vigente").flatMap((c) => c.cuotas.filter((x) => x.fecha < TODAY && pendienteCuota(x) > 0).map((cuota) => {
    const cli = db.clientes.find((x) => x.id === c.clienteId);
    return { c, cuota, cli, mora: moraCuota(cuota, condicionesCredito(db, c).tasaMora), estadoCredito: c.estado, vencimiento: cuota.fecha, dias: diffDays(cuota.fecha, TODAY), clasificacion: cli?.clasificacion, textos: [nombreCliente(cli), cli?.dni, c.id, nombreRec(db, c.recuperadorId)].filter((t): t is string => !!t) };
  })).sort((a, b) => a.cuota.fecha.localeCompare(b.cuota.fecha));
  const lista = filtrarMorosidad(rows, f);
  const { visibles, props } = usePaginacion(lista, `${f.q.trim()}|${f.atraso}|${f.clasificacion}|${f.desde}|${f.hasta}`);
  const filtrado = hayFiltros(f); const errRango = errorRangoVencimiento(f);
  return <><PageHeader title="Morosidad" sub={`Créditos vigentes · ${lista.length} de ${rows.length} cuotas vencidas`} />
    {/* Los totales siguen a los filtros aplicados */}
    <div className="mb-4 grid gap-3 sm:grid-cols-3"><Stat label="Cuotas vencidas" value={lista.length} tone="danger" /><Stat label="Monto vencido" value={<Money v={lista.reduce((s, r) => s + pendienteCuota(r.cuota), 0)} />} /><Stat label="Mora acumulada" value={<Money v={lista.reduce((s, r) => s + r.mora, 0)} />} tone="warning" /></div>
    <div className="mb-4 grid grid-cols-2 gap-2 lg:flex">
      <div className="relative col-span-2 lg:w-80"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input className="h-11 pl-9" placeholder="Buscar cliente, DNI o crédito" aria-label="Buscar en morosidad" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
      <Select value={f.atraso} onValueChange={(v) => setF({ ...f, atraso: v })}>
        <SelectTrigger className="h-11 lg:w-52" aria-label="Días de atraso"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="todos">Todos los atrasos</SelectItem>{RANGOS_ATRASO.map((r) => <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={f.clasificacion} onValueChange={(v) => setF({ ...f, clasificacion: v as FiltroMorosidad["clasificacion"] })}>
        <SelectTrigger className="h-11 lg:w-56" aria-label="Clasificación"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="todas">Todas las clasificaciones</SelectItem>{CLASIFICACIONES.map((c) => <SelectItem key={c} value={c}>{clasLabel(c)}</SelectItem>)}</SelectContent>
      </Select>
    </div>
    {/* Rango por fecha de vencimiento de la cuota; vacío = sin límite */}
    <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:items-end">
      <div><label htmlFor="venc-desde" className="mb-1 block text-xs font-medium text-muted-foreground">Vencimiento desde</label><Input id="venc-desde" type="date" className="h-11" max={TODAY} value={f.desde} onChange={(e) => setF({ ...f, desde: e.target.value })} /></div>
      <div><label htmlFor="venc-hasta" className="mb-1 block text-xs font-medium text-muted-foreground">Vencimiento hasta</label><Input id="venc-hasta" type="date" className="h-11" max={TODAY} value={f.hasta} onChange={(e) => setF({ ...f, hasta: e.target.value })} /></div>
    </div>
    {errRango && <p className="mb-3 text-sm text-danger">{errRango}</p>}
    {lista.length > 0 && <div className="overflow-x-auto rounded-xl border bg-card"><table className="min-w-[900px] w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{["Cliente / crédito", "Cuota", "Vencimiento", "Atraso", "Monto", "Mora", "Recuperador", "Clasificación"].map((s) => <th key={s} className="p-3">{s}</th>)}</tr></thead><tbody className="divide-y">{visibles.map((r) => <tr key={`${r.c.id}-${r.cuota.n}`}><td className="p-3"><p className="font-medium">{nombreCliente(r.cli)}</p><Link className="text-xs text-primary" to="/p/creditos/$id" params={{ id: r.c.id }}>{r.c.id}</Link></td><td className="p-3">{r.cuota.n}</td><td className="p-3">{fmtDate(r.cuota.fecha)}</td><td className="p-3 font-semibold text-danger">{r.dias} días</td><td className="p-3 whitespace-nowrap"><Money v={pendienteCuota(r.cuota)} /></td><td className="p-3 whitespace-nowrap"><Money v={r.mora} /></td><td className="p-3">{nombreRec(db, r.c.recuperadorId)}</td><td className="p-3">{r.cli && <ClasBadge c={r.cli.clasificacion} />}</td></tr>)}</tbody></table></div>}
    {!lista.length ? (filtrado ? <SinResultados onLimpiar={() => setF(FILTRO_INICIAL)} /> : <Empty text="No hay cuotas vencidas" />) : <Paginacion {...props} />}</>;
}
