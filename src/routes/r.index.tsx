import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, HandCoins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, ClasBadge, Empty, Money, PageHeader, Stat } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { infoCredito, nombreCliente } from "@/lib/actions";
import { fmtDate, TODAY } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/")({ head: () => pageHead("Mi ruta de hoy", "Créditos de tu ruta ordenados por días de atraso."), component: Ruta });
function Ruta() {
  const db = useDb(); const s = useSesion();
  const recNombre = db.recuperadores.find((r) => r.id === s?.id)?.nombre ?? "Recuperador";
  const lista = db.creditos.filter((c) => c.recuperadorId === s?.id && c.estado === "vigente").map((c) => ({ c, info: infoCredito(db, c), cli: db.clientes.find((x) => x.id === c.clienteId) })).filter((r) => r.info.deuda.total > 0).sort((a, b) => b.info.atraso - a.info.atraso);
  return <><PageHeader title="Mi ruta de hoy" sub={`${fmtDate(TODAY)} · ${recNombre}`} /><div className="mb-4 grid grid-cols-2 gap-3"><Stat label="Visitas pendientes" value={lista.length} /><Stat label="Por cobrar" value={<Money v={lista.reduce((t, r) => t + r.info.deuda.total, 0)} />} /></div><div className="grid gap-3 lg:grid-cols-2">{lista.map(({ c, info, cli }) => <Card key={c.id}><div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-primary">{c.id} · {info.p.nombre}</p>{cli && <ClasBadge c={cli.clasificacion} />}</div><p className="mt-2 font-bold">{nombreCliente(cli)}</p><p className="text-sm text-muted-foreground">{cli?.negocio} · {cli?.direccion}</p><div className="mt-3 flex items-end justify-between gap-2"><div><p className="text-xs text-muted-foreground">Monto a cobrar</p><Money className="text-2xl font-bold" v={info.deuda.total} /></div><span className={info.atraso ? "text-sm font-semibold text-danger" : "text-sm text-success"}>{info.atraso ? `${info.atraso} días de atraso` : "Vence hoy"}</span></div><div className="mt-4 flex gap-2"><Button variant="outline" asChild className="h-12 flex-1"><a href={`https://www.google.com/maps/dir/?api=1&destination=${cli?.lat},${cli?.lng}`} target="_blank" rel="noreferrer"><MapPin /> Cómo llegar</a></Button><Button asChild className="h-12 flex-1"><Link to="/r/cobrar" search={{ credito: c.id }}><HandCoins /> Cobrar</Link></Button></div></Card>)}</div>{!lista.length && <Empty text="No tienes visitas pendientes para hoy" />}</>;
}
