import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Printer, Send, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Empty, Field, Money } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { nombreCliente } from "@/lib/actions";
import { couponCode, fmtDate, fmtMoney, saldoCredito } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/recibo/$id")({ head: () => pageHead("Recibo de pago", "Comprobante de cobranza para imprimir o enviar por WhatsApp."), component: Recibo });
function Recibo() {
  const { id } = Route.useParams(); const db = useDb(); const s = useSesion(); const p = db.pagos.find((p) => p.id === id && p.recuperadorId === s?.id); const c = db.creditos.find((c) => c.id === p?.creditoId);
  if (!p || !c) return <Empty text="Recibo no disponible" />;
  const cli = db.clientes.find((x) => x.id === c.clienteId); const n = p.aplicaciones[0]?.n ?? c.cuotas.find((q) => q.pagado < q.cuota)?.n ?? 1; const cuota = c.cuotas.find((q) => q.n === n);
  const texto = `${db.negocio.nombre}\nRecibo ${couponCode(c.id, n)}\nCliente: ${nombreCliente(cli)}\nCuota: ${n} · Vence: ${cuota ? fmtDate(cuota.fecha) : "—"}\nPago: ${fmtDate(p.fecha)} ${p.hora}\nMonto: ${fmtMoney(p.monto)}\nSaldo: ${fmtMoney(saldoCredito(c.cuotas))}\n${p.estado === "por_validar" ? "Voucher pendiente de validación" : "Pago aplicado"}`;
  return <div className="mx-auto max-w-md"><Link className="no-print mb-5 inline-flex items-center gap-1 text-sm text-muted-foreground" to="/r"><ChevronLeft className="size-4" /> Mi ruta</Link><Card><div className="mb-5 text-center"><CheckCircle2 className="mx-auto mb-2 size-10 text-success" /><h1 className="text-xl font-bold">{db.negocio.nombre}</h1><p className="text-sm text-muted-foreground">Recibo de pago</p><p className="mt-2 font-mono text-sm font-semibold">{couponCode(c.id, n)}</p></div><div className="grid gap-4"><Field label="Cliente">{nombreCliente(cli)}</Field><div className="grid grid-cols-2 gap-3"><Field label="Cuota">{n} de {c.nCuotas}</Field><Field label="Vencimiento">{cuota ? fmtDate(cuota.fecha) : "—"}</Field><Field label="Fecha de pago">{fmtDate(p.fecha)} · {p.hora}</Field><Field label="Método">{p.metodo === "efectivo" ? "Efectivo" : "Voucher"}</Field></div><div className="border-t pt-4"><Field label="Monto pagado"><Money className="text-3xl font-bold" v={p.monto} /></Field></div><Field label="Saldo del crédito"><Money v={saldoCredito(c.cuotas)} /></Field>{p.estado === "por_validar" && <p className="rounded-lg bg-warning/20 p-3 text-sm text-warning-foreground">Voucher pendiente de validación. Aún no reduce el saldo del crédito.</p>}</div></Card><div className="no-print mt-4 grid grid-cols-2 gap-2"><Button className="h-12" asChild><a target="_blank" rel="noreferrer" href={`https://wa.me/51${cli?.celular ?? ""}?text=${encodeURIComponent(texto)}`}><Send /> WhatsApp</a></Button><Button variant="outline" className="h-12" onClick={() => window.print()}><Printer /> Imprimir</Button></div></div>;
}
