import { createFileRoute, Link } from "@tanstack/react-router";
import { Printer, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, Money } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { nombreCliente } from "@/lib/actions";
import { couponCode, fmtDate } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/cuponera/$id")({ head: () => pageHead("Cuponera A4", "Cupones del crédito listos para imprimir en A4."), component: Cuponera });
function Cuponera() {
  const { id } = Route.useParams(); const db = useDb(); const s = useSesion(); const c = db.creditos.find((c) => c.id === id);
  if (s?.rol !== "prestamista" || !c) return <Empty text="Cuponera no disponible" />;
  const cli = db.clientes.find((x) => x.id === c.clienteId);
  return <div className="coupon-page mx-auto max-w-4xl p-4"><div className="no-print mb-5 flex justify-between gap-2"><Button variant="outline" asChild><Link to="/p/creditos/$id" params={{ id }}><ChevronLeft /> Volver</Link></Button><Button onClick={() => window.print()}><Printer /> Imprimir A4</Button></div><div className="coupon-grid grid grid-cols-1 sm:grid-cols-2">{c.cuotas.map((q) => <section className="coupon border border-dashed p-5" key={q.n}><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">{db.negocio.nombre}</h2><span className="text-xs">Cuota {q.n}/{c.nCuotas}</span></div><p className="mt-2 font-mono text-sm font-bold">{couponCode(c.id, q.n)}</p><p className="mt-2 text-sm font-semibold">{nombreCliente(cli)}</p><p className="text-xs text-muted-foreground">DNI {cli?.dni}</p><div className="mt-3 flex justify-between gap-3"><div><p className="text-xs text-muted-foreground">Vencimiento</p><p className="text-sm font-semibold">{fmtDate(q.fecha)}</p></div><div className="text-right"><p className="text-xs text-muted-foreground">Monto</p><Money className="text-lg font-bold" v={q.cuota} /></div></div><p className="mt-3 text-xs text-muted-foreground">Tel. {db.negocio.telefono}</p></section>)}</div></div>;
}
