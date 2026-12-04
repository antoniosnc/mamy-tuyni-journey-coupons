import { createFileRoute, Link } from "@tanstack/react-router";
import { Empty, EstadoBadge, Money, PageHeader, Stat } from "@/components/bits";
import { BarraInterna } from "@/components/interaccion";
import { ScheduleTable } from "@/components/schedule-table";
import { PagosList } from "@/components/pagos-list";
import { useDb, useSesion } from "@/lib/store";
import { infoCredito } from "@/lib/actions";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/c/creditos/$id")({ head: () => pageHead("Mi crédito", "Cronograma y pagos aplicados a tu crédito."), component: Detalle });
function Detalle() {
  const { id } = Route.useParams(); const db = useDb(); const s = useSesion(); const c = db.creditos.find((c) => c.id === id && c.clienteId === s?.id);
  if (!c) return <><BarraInterna volver={{ to: "/c" }} migas={[{ label: "Mis créditos", link: { to: "/c" } }, { label: id }]} /><Empty text="Crédito no disponible" /></>;
  const info = infoCredito(db, c); const anteriores = db.creditos.filter((k) => k.clienteId === s?.id && k.id !== c.id && ["renovado", "cancelado"].includes(k.estado));
  return <><BarraInterna volver={{ to: "/c" }} migas={[{ label: "Mis créditos", link: { to: "/c" } }, { label: c.id }]} /><PageHeader title={c.id} actions={<EstadoBadge e={c.estado} />} /><div className="mb-5 grid grid-cols-2 gap-3"><Stat label="Saldo" value={<Money v={info.saldo} />} /><Stat label="Deuda a la fecha" value={<Money v={info.deuda.total} />} /></div><h2 className="mb-2 font-semibold">Cronograma</h2><ScheduleTable cuotas={c.cuotas} estados /><h2 className="mt-5 mb-2 font-semibold">Pagos aplicados</h2><PagosList pagos={db.pagos.filter((p) => p.creditoId === c.id && p.estado === "aplicado")} /><h2 className="mt-5 mb-2 font-semibold">Créditos anteriores</h2>{anteriores.length ? <div className="divide-y rounded-xl border bg-card">{anteriores.map((k) => <Link className="flex items-center justify-between gap-2 p-3 text-sm" key={k.id} to="/c/creditos/$id" params={{ id: k.id }}><span>{k.id} · <Money v={k.monto} /></span><EstadoBadge e={k.estado} /></Link>)}</div> : <Empty text="Sin créditos anteriores" />}</>;
}
