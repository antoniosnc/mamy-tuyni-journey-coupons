import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ClasBadge, Empty, Money, PageHeader, Stat } from "@/components/bits";
import { Input } from "@/components/ui/input";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { nombreCliente, nombreRec, condicionesCredito } from "@/lib/actions";
import { diffDays, fmtDate, moraCuota, pendienteCuota, TODAY } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/p/morosidad")({ head: () => pageHead("Morosidad", "Cuotas vencidas, atrasos y mora por recuperador."), component: Morosidad });
function Morosidad() {
  const db = useDb(); const [q, setQ] = useState("");
  const rows = db.creditos.filter((c) => c.estado === "vigente").flatMap((c) => c.cuotas.filter((x) => x.fecha < TODAY && pendienteCuota(x) > 0).map((cuota) => ({ c, cuota, cli: db.clientes.find((x) => x.id === c.clienteId), mora: moraCuota(cuota, condicionesCredito(db, c).tasaMora) }))).sort((a, b) => a.cuota.fecha.localeCompare(b.cuota.fecha));
  const lista = rows.filter((r) => `${nombreCliente(r.cli)} ${r.c.id} ${nombreRec(db, r.c.recuperadorId)}`.toLowerCase().includes(q.toLowerCase()));
  const { visibles, props } = usePaginacion(lista, q);
  return <><PageHeader title="Morosidad" /><div className="mb-4 grid gap-3 sm:grid-cols-3"><Stat label="Cuotas vencidas" value={rows.length} tone="danger" /><Stat label="Monto vencido" value={<Money v={rows.reduce((s, r) => s + pendienteCuota(r.cuota), 0)} />} /><Stat label="Mora acumulada" value={<Money v={rows.reduce((s, r) => s + r.mora, 0)} />} tone="warning" /></div><Input className="mb-4 h-12" placeholder="Buscar cliente, crédito o recuperador" value={q} onChange={(e) => setQ(e.target.value)} /><div className="overflow-x-auto rounded-xl border bg-card"><table className="min-w-[900px] w-full text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{["Cliente / crédito", "Cuota", "Vencimiento", "Atraso", "Monto", "Mora", "Recuperador", "Clasificación"].map((s) => <th key={s} className="p-3">{s}</th>)}</tr></thead><tbody className="divide-y">{visibles.map((r) => <tr key={`${r.c.id}-${r.cuota.n}`}><td className="p-3"><p className="font-medium">{nombreCliente(r.cli)}</p><Link className="text-xs text-primary" to="/p/creditos/$id" params={{ id: r.c.id }}>{r.c.id}</Link></td><td className="p-3">{r.cuota.n}</td><td className="p-3">{fmtDate(r.cuota.fecha)}</td><td className="p-3 font-semibold text-danger">{diffDays(r.cuota.fecha, TODAY)} días</td><td className="p-3 whitespace-nowrap"><Money v={pendienteCuota(r.cuota)} /></td><td className="p-3 whitespace-nowrap"><Money v={r.mora} /></td><td className="p-3">{nombreRec(db, r.c.recuperadorId)}</td><td className="p-3">{r.cli && <ClasBadge c={r.cli.clasificacion} />}</td></tr>)}</tbody></table></div>{!lista.length ? (q ? <SinResultados onLimpiar={() => setQ("")} /> : <Empty text="No hay cuotas vencidas" />) : <Paginacion {...props} />}</>;
}
