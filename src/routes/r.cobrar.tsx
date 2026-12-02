import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, Check, Banknote, Receipt } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, Empty, Money, PageHeader } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { infoCredito, nombreCliente, registrarPago } from "@/lib/actions";
import { fmtMoney } from "@/lib/finance";
import { leerFoto } from "@/lib/files";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/r/cobrar")({
  validateSearch: (s: Record<string, unknown>): { credito?: string } => typeof s["credito"] === "string" ? { credito: s["credito"] } : {},
  head: () => pageHead("Cobrar", "Registra un pago en efectivo o con voucher."), component: Cobrar,
});
function Cobrar() {
  const db = useDb(); const s = useSesion(); const nav = useNavigate(); const search = Route.useSearch();
  const [id, setId] = useState(search.credito ?? ""); const [monto, setMonto] = useState(""); const [metodo, setMetodo] = useState<"efectivo" | "voucher">("efectivo"); const [foto, setFoto] = useState<string | null>(null); const [confirm, setConfirm] = useState(false);
  const creditos = db.creditos.filter((c) => c.recuperadorId === s?.id && c.estado === "vigente").map((c) => ({ c, a: infoCredito(db, c).atraso })).sort((x, y) => y.a - x.a).map((x) => x.c);
  const c = creditos.find((c) => c.id === id); const info = c ? infoCredito(db, c) : null;
  const limite = info ? info.saldo + info.deuda.mora : 0;
  const valido = !!c && Number(monto) > 0 && Number(monto) <= limite && (metodo === "efectivo" || !!foto);
  const cobrar = () => { if (!c || !s || !valido) return; const pagoId = registrarPago(c.id, Number(monto), metodo, foto, s.id); toast.success(metodo === "efectivo" ? "Pago registrado" : "Voucher enviado para validación"); void nav({ to: "/r/recibo/$id", params: { id: pagoId } }); };
  return <><PageHeader title="Cobrar" /><div className="max-w-2xl space-y-4">
    <div><label className="mb-2 block text-sm font-medium">Cliente y crédito</label><Select value={id} onValueChange={(v) => { setId(v); setMonto(""); setConfirm(false); }}><SelectTrigger className="h-12"><SelectValue placeholder="Elegir cliente" /></SelectTrigger><SelectContent>{creditos.map((c) => <SelectItem key={c.id} value={c.id}>{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))} · {c.id}</SelectItem>)}</SelectContent></Select></div>
    {c && info ? <>
      <Card><h2 className="mb-3 font-semibold">Deuda a la fecha</h2><div className="space-y-2 text-sm">{[["Cuotas vencidas", info.deuda.montoVencido], ["Mora", info.deuda.mora], ["Cuota de hoy", info.deuda.montoHoy]].map(([k, v]) => <div className="flex justify-between" key={String(k)}><span className="text-muted-foreground">{k}</span><Money v={Number(v)} /></div>)}<div className="flex justify-between border-t pt-3 font-bold"><span>Total a cobrar</span><Money v={info.deuda.total} /></div></div></Card>
      <div><label htmlFor="recibido" className="mb-2 block text-sm font-medium">Monto recibido (S/)</label><Input id="recibido" inputMode="decimal" className="h-16 text-3xl font-bold" placeholder="0.00" value={monto} onChange={(e) => { setMonto(e.target.value.replace(/[^\d.]/g, "")); setConfirm(false); }} /><Button variant="link" className="px-0" onClick={() => setMonto(info.deuda.total.toFixed(2))}>Usar monto a cobrar: {fmtMoney(info.deuda.total)}</Button>{Number(monto) > limite && <p className="text-sm text-danger">El monto excede el saldo y la mora: {fmtMoney(limite)}</p>}</div>
      <div className="grid grid-cols-2 gap-3">{(["efectivo", "voucher"] as const).map((m) => <Button key={m} variant={metodo === m ? "default" : "outline"} className="h-14" onClick={() => { setMetodo(m); setConfirm(false); }}>{m === "efectivo" ? <Banknote /> : <Receipt />}{m === "efectivo" ? "Efectivo" : "Voucher"}</Button>)}</div>
      {metodo === "voucher" && <div><input type="file" id="voucher-foto" className="hidden" accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setFoto(await leerFoto(f)); } catch (e) { toast.error(e instanceof Error ? e.message : "Error al leer la imagen"); } }} /><Button variant="outline" className="h-12 w-full" onClick={() => document.getElementById("voucher-foto")?.click()}><Camera /> Tomar o subir foto</Button>{foto && <img src={foto} alt="Voucher seleccionado" className="mt-3 max-h-64 w-full rounded-lg object-contain" />}</div>}
      {confirm && <div className="rounded-lg border border-primary bg-primary/5 p-4"><p className="font-semibold">Confirmar pago de {fmtMoney(Number(monto))}</p><p className="text-sm text-muted-foreground">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))} · {metodo === "efectivo" ? "Efectivo" : "Voucher por validar"}</p></div>}
      <Button className="h-14 w-full text-base" disabled={!valido} onClick={() => confirm ? cobrar() : setConfirm(true)}><Check />{confirm ? "Confirmar y ver recibo" : "Revisar pago"}</Button>
    </> : <Empty text="Elige un cliente para registrar el pago" />}
  </div></>;
}
