import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Empty, EstadoBadge, Money, PageHeader } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { infoCredito } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/c/")({ head: () => pageHead("Mis créditos", "Consulta tu saldo, próxima cuota e historial de créditos."), component: MisCreditos });
function MisCreditos() {
  const db = useDb(); const s = useSesion(); const lista = db.creditos.filter((c) => c.clienteId === s?.id);
  return <><PageHeader title="Mis créditos" sub="Consulta de saldos y pagos" /><div className="grid gap-3 sm:grid-cols-2">{lista.map((c) => { const i = infoCredito(db, c); return <Card key={c.id}><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-primary">{c.id}</p><EstadoBadge e={c.estado} /></div><p className="mt-2 text-sm text-muted-foreground">{i.p.nombre} · {c.nCuotas} cuotas</p><p className="mt-3 text-xs text-muted-foreground">Saldo pendiente</p><Money className="text-3xl font-bold" v={i.saldo} /><div className="mt-4 grid grid-cols-2 gap-2 text-sm"><div><p className="text-xs text-muted-foreground">Próxima cuota</p><p className="font-semibold">{i.proxima ? <Money v={i.proxima.cuota - i.proxima.pagado} /> : "—"}</p><p className="text-xs text-muted-foreground">{i.proxima ? fmtDate(i.proxima.fecha) : "Sin pendientes"}</p></div><div><p className="text-xs text-muted-foreground">Días de atraso</p><p className={i.atraso && c.estado === "vigente" ? "font-semibold text-danger" : "font-semibold"}>{c.estado === "vigente" ? i.atraso : 0}</p></div></div><Button className="mt-4 h-12 w-full" variant="outline" asChild><Link to="/c/creditos/$id" params={{ id: c.id }}>Ver detalle <ChevronRight /></Link></Button></Card>; })}</div>{!lista.length && <Empty text="No tienes créditos registrados" />}</>;
}
