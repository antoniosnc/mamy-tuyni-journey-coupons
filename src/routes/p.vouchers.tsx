import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Card, Empty, Money, PageHeader, VoucherImg } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { nombreCliente, nombreRec, rechazarVoucher, validarVoucher } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/p/vouchers")({ head: () => pageHead("Vouchers por validar", "Valida comprobantes y aplica pagos a los créditos."), component: Vouchers });
function Vouchers() {
  const db = useDb(); const [id, setId] = useState<string | null>(null); const [motivo, setMotivo] = useState("");
  const pagos = db.pagos.filter((p) => p.estado === "por_validar").sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
  const { visibles, props } = usePaginacion(pagos);
  return <><PageHeader title="Vouchers por validar" sub={`${pagos.length} pagos pendientes`} /><div className="space-y-4">{visibles.map((p) => {
    const c = db.creditos.find((c) => c.id === p.creditoId); const cli = db.clientes.find((x) => x.id === c?.clienteId);
    return <Card key={p.id} className="grid gap-4 sm:grid-cols-[240px_1fr]"><VoucherImg tipo={p.voucher} src={p.voucher} monto={p.monto} fecha={p.fecha} hora={p.hora} /><div><p className="text-sm font-medium text-primary">{p.creditoId}</p><h2 className="mt-1 font-bold">{nombreCliente(cli)}</h2><p className="mt-2 text-2xl font-bold"><Money v={p.monto} /></p><p className="text-sm text-muted-foreground">{fmtDate(p.fecha)} · {p.hora}<br />Registrado por {nombreRec(db, p.recuperadorId)}</p><div className="mt-5 flex gap-2"><Button className="h-12 flex-1" onClick={() => { validarVoucher(p.id); toast.success("Voucher validado y pago aplicado"); }}><Check /> Validar</Button><Button variant="outline" className="h-12 flex-1" onClick={() => { setId(p.id); setMotivo(""); }}><X /> Rechazar</Button></div></div></Card>;
  })}</div><Paginacion {...props} />{!pagos.length && <Empty text="Todos los vouchers están revisados" />}<Dialog open={!!id} onOpenChange={(o) => !o && setId(null)}><DialogContent><DialogHeader><DialogTitle>Rechazar voucher</DialogTitle></DialogHeader><label htmlFor="motivo-voucher">Motivo</label><Textarea id="motivo-voucher" value={motivo} onChange={(e) => setMotivo(e.target.value)} /><DialogFooter><Button disabled={!motivo.trim()} onClick={() => { if (id) rechazarVoucher(id, motivo.trim()); setId(null); toast.success("Voucher rechazado"); }}>Confirmar rechazo</Button></DialogFooter></DialogContent></Dialog></>;
}
