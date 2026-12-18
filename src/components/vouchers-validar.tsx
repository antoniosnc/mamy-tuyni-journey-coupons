import { useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Card, Empty, Money, VoucherImg } from "@/components/bits";
import { Paginacion, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { nombreCliente, nombreRec, rechazarVoucher, validarVoucher } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";

export function VouchersValidar() {
  const db = useDb(); const [id, setId] = useState<string | null>(null); const [motivo, setMotivo] = useState("");
  const pagos = db.pagos.filter((p) => p.estado === "por_validar").sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
  const { visibles, props } = usePaginacion(pagos);
  const rechazado = pagos.find((p) => p.id === id);
  return <><p className="mb-4 text-sm text-muted-foreground">{pagos.length} pagos pendientes</p><div className="space-y-4">{visibles.map((p) => {
    const c = db.creditos.find((c) => c.id === p.creditoId); const cli = db.clientes.find((x) => x.id === c?.clienteId);
    return <Card key={p.id} className="grid gap-4 sm:grid-cols-[240px_1fr]"><VoucherImg tipo={p.voucher} src={p.voucher} monto={p.monto} fecha={p.fecha} hora={p.hora} /><div><p className="text-sm font-medium text-primary">{p.creditoId}</p><h2 className="mt-1 font-bold">{nombreCliente(cli)}</h2><p className="mt-2 text-2xl font-bold"><Money v={p.monto} /></p><p className="text-sm text-muted-foreground">{fmtDate(p.fecha)} · {p.hora}{p.banco ? ` · ${p.banco}` : ""}{p.operacion ? ` · Op. ${p.operacion}` : ""}<br />Registrado por {p.recibidoPor === "prestamista" ? "el prestamista" : nombreRec(db, p.recuperadorId)}</p><div className="mt-5 flex gap-2"><Button className="h-12 flex-1" onClick={() => { try { validarVoucher(p.id); toast.success("Voucher validado y pago aplicado"); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo validar el voucher"); } }}><Check /> Validar</Button><Button variant="outline" className="h-12 flex-1" onClick={() => { setId(p.id); setMotivo(""); }}><X /> Rechazar</Button></div></div></Card>;
  })}</div><Paginacion {...props} />{!pagos.length && <Empty text="Todos los vouchers están revisados" />}<Dialog open={!!id} onOpenChange={(o) => !o && setId(null)}><DialogContent><DialogHeader><DialogTitle>¿Rechazar voucher {rechazado ? `de ${rechazado.creditoId}` : ""}?</DialogTitle></DialogHeader><label htmlFor="motivo-voucher" className="text-sm font-medium">Motivo</label><Textarea id="motivo-voucher" value={motivo} onChange={(e) => setMotivo(e.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setId(null)}>Cancelar</Button><Button variant="destructive" disabled={!motivo.trim()} onClick={() => { if (id) rechazarVoucher(id, motivo.trim()); setId(null); toast.success("Voucher rechazado"); }}>Rechazar voucher</Button></DialogFooter></DialogContent></Dialog></>;
}
