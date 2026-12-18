import { useState } from "react";
import { Ban, Eye, Search, Receipt as ReciboIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Money, VoucherImg } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { ReciboPago } from "@/components/recibo-pago";
import { useDb } from "@/lib/store";
import { anularPago, nombreCliente, nombreRec } from "@/lib/actions";
import { fmtDate, fmtMoney } from "@/lib/finance";
import { bloqueoAnularPago } from "@/lib/pagos";
import type { Pago } from "@/lib/types";
import { cn } from "@/lib/utils";

export const ESTADO_PAGO: Record<Pago["estado"], [string, string]> = {
  aplicado: ["Aplicado", "bg-success/15 text-success"], por_validar: ["Pendiente de validación", "bg-warning/20 text-warning-foreground"],
  rechazado: ["Rechazado", "bg-danger/12 text-danger"], anulado: ["Anulado", "bg-muted text-muted-foreground"],
};
const Est = ({ e }: { e: Pago["estado"] }) => <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap", ESTADO_PAGO[e][1])}>{ESTADO_PAGO[e][0]}</span>;

export function HistorialPagos() {
  const db = useDb();
  const [q, setQ] = useState(""); const [desde, setDesde] = useState(""); const [hasta, setHasta] = useState("");
  const [medio, setMedio] = useState("todos"); const [estado, setEstado] = useState("todos"); const [rec, setRec] = useState("todos");
  const [ver, setVer] = useState<string | null>(null); const [recibo, setRecibo] = useState<string | null>(null); const [anular, setAnular] = useState<string | null>(null); const [motivo, setMotivo] = useState("");
  const quien = (p: Pago) => p.recibidoPor === "prestamista" ? "Prestamista" : nombreRec(db, p.recuperadorId);
  const t = q.trim().toLowerCase();
  const lista = db.pagos.filter((p) => {
    if (desde && p.fecha < desde) return false; if (hasta && p.fecha > hasta) return false;
    if (medio !== "todos" && p.metodo !== medio) return false; if (estado !== "todos" && p.estado !== estado) return false;
    if (rec !== "todos" && (rec === "prestamista" ? p.recibidoPor !== "prestamista" : p.recuperadorId !== rec || p.recibidoPor === "prestamista")) return false;
    if (!t) return true;
    const c = db.creditos.find((x) => x.id === p.creditoId); const cli = db.clientes.find((x) => x.id === c?.clienteId);
    return p.creditoId.toLowerCase().includes(t.replace(/-\d+$/, "")) || !!p.operacion?.includes(t) || !!cli && (cli.dni.includes(t) || `${cli.nombres} ${cli.apellidos}`.toLowerCase().includes(t) || `${cli.apellidos} ${cli.nombres}`.toLowerCase().includes(t));
  }).sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
  const filtros = [q, desde, hasta, medio, estado, rec].join("|");
  const { visibles, props } = usePaginacion(lista, filtros);
  const limpiar = () => { setQ(""); setDesde(""); setHasta(""); setMedio("todos"); setEstado("todos"); setRec("todos"); };
  const pv = db.pagos.find((p) => p.id === ver); const pa = db.pagos.find((p) => p.id === anular);
  const cliDe = (p: Pago) => nombreCliente(db.clientes.find((x) => x.id === db.creditos.find((c) => c.id === p.creditoId)?.clienteId));
  const acciones = (p: Pago) => { const b = bloqueoAnularPago(db, p); return <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" onClick={() => setVer(p.id)}><Eye /> Ver</Button>{p.estado === "aplicado" && <Button size="sm" variant="outline" onClick={() => setRecibo(p.id)}><ReciboIcon /> Recibo</Button>}{p.estado === "aplicado" && <Button size="sm" variant="outline" title={b ?? "Anular pago"} onClick={() => { if (b) { toast.error(b); return; } setAnular(p.id); setMotivo(""); }} className={cn(b && "opacity-60")}><Ban /> Anular</Button>}</div>; };
  const sel = (label: string, v: string, set: (v: string) => void, ops: [string, string][]) => <div><label className="mb-1 block text-xs font-medium text-muted-foreground">{label}</label><Select value={v} onValueChange={set}><SelectTrigger className="h-10" aria-label={label}><SelectValue /></SelectTrigger><SelectContent>{ops.map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}</SelectContent></Select></div>;
  return <>
    <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
      <div className="sm:col-span-2"><label className="mb-1 block text-xs font-medium text-muted-foreground">Buscar</label><div className="relative"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar pago" className="h-10 pl-9" placeholder="Cliente, DNI o código" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div><label htmlFor="desde" className="mb-1 block text-xs font-medium text-muted-foreground">Desde</label><Input id="desde" type="date" className="h-10" value={desde} onChange={(e) => setDesde(e.target.value)} /></div>
      <div><label htmlFor="hasta" className="mb-1 block text-xs font-medium text-muted-foreground">Hasta</label><Input id="hasta" type="date" className="h-10" value={hasta} onChange={(e) => setHasta(e.target.value)} /></div>
      {sel("Medio", medio, setMedio, [["todos", "Todos"], ["efectivo", "Efectivo"], ["voucher", "Voucher"]])}
      {sel("Estado", estado, setEstado, [["todos", "Todos"], ...Object.entries(ESTADO_PAGO).map(([k, v]) => [k, v[0]] as [string, string])])}
      {sel("Recuperador", rec, setRec, [["todos", "Todos"], ["prestamista", "Prestamista"], ...db.recuperadores.map((r) => [r.id, r.nombre] as [string, string])])}
    </div>
    <div className="hidden overflow-x-auto rounded-xl border bg-card md:block"><table className="w-full text-sm"><thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["Fecha y hora", "Crédito", "Cliente", "Monto", "Medio", "Recuperador", "Estado", "Acciones"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead><tbody>{visibles.map((p) => <tr key={p.id} className="border-t align-top"><td className="px-3 py-2 whitespace-nowrap">{fmtDate(p.fecha)} {p.hora}</td><td className="px-3 py-2 font-medium text-primary">{p.creditoId}</td><td className="px-3 py-2">{cliDe(p)}</td><td className="px-3 py-2 font-semibold"><Money v={p.monto} /></td><td className="px-3 py-2">{p.metodo === "efectivo" ? "Efectivo" : "Voucher"}</td><td className="px-3 py-2">{quien(p)}</td><td className="px-3 py-2"><Est e={p.estado} /></td><td className="px-3 py-2">{acciones(p)}</td></tr>)}</tbody></table></div>
    <div className="space-y-3 md:hidden">{visibles.map((p) => <div key={p.id} className="rounded-xl border bg-card p-3 text-sm"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><div className="min-w-0"><p className="font-medium text-primary">{p.creditoId}</p><p className="truncate font-semibold">{cliDe(p)}</p><p className="text-muted-foreground">{fmtDate(p.fecha)} {p.hora} · {p.metodo === "efectivo" ? "Efectivo" : "Voucher"} · {quien(p)}</p></div><div className="text-right"><Money className="font-bold" v={p.monto} /><p><Est e={p.estado} /></p></div></div><div className="mt-2">{acciones(p)}</div></div>)}</div>
    {lista.length ? <Paginacion {...props} /> : <SinResultados onLimpiar={limpiar} />}

    <Dialog open={!!pv} onOpenChange={(o) => !o && setVer(null)}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Pago {pv?.creditoId}</DialogTitle></DialogHeader>{pv && <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-3"><Field label="Cliente">{cliDe(pv)}</Field><Field label="Monto"><Money v={pv.monto} /></Field><Field label="Fecha">{fmtDate(pv.fecha)} {pv.hora}</Field><Field label="Estado"><Est e={pv.estado} /></Field><Field label="Registrado por">{quien(pv)}</Field><Field label="Medio">{pv.metodo === "efectivo" ? "Efectivo" : "Voucher"}</Field></div>
      {pv.aplicaciones.length > 0 ? <div className="overflow-x-auto rounded-lg border"><table className="w-full text-xs"><thead className="bg-muted/50 text-left text-muted-foreground"><tr>{["Cuota", "Comisión", "Mora", "Interés", "Capital", "Total"].map((h) => <th key={h} className="px-2 py-1.5 font-medium">{h}</th>)}</tr></thead><tbody>{pv.aplicaciones.map((a) => <tr key={a.n} className="border-t"><td className="px-2 py-1.5">{a.n}</td><td className="px-2 py-1.5">{fmtMoney(a.comision ?? 0)}</td><td className="px-2 py-1.5">{fmtMoney(a.mora ?? 0)}</td><td className="px-2 py-1.5">{fmtMoney(a.interes)}</td><td className="px-2 py-1.5">{fmtMoney(a.capital ?? Math.max(0, a.monto - a.interes))}</td><td className="px-2 py-1.5 font-medium">{fmtMoney(a.monto)}</td></tr>)}</tbody></table></div> : <p className="text-muted-foreground">{pv.estado === "por_validar" ? "Se repartirá al validar el voucher." : "Sin reparto aplicado."}</p>}
      {pv.metodo === "voucher" && <><VoucherImg tipo={pv.voucher} src={pv.voucher} monto={pv.monto} fecha={pv.fecha} hora={pv.hora} /><div className="grid grid-cols-2 gap-3"><Field label="Banco o billetera">{pv.banco ?? "—"}</Field><Field label="N.º de operación">{pv.operacion ?? "—"}</Field><Field label="Fecha de la operación">{pv.fechaOperacion ? fmtDate(pv.fechaOperacion) : "—"}</Field></div></>}
      {pv.motivoRechazo && <Field label="Motivo de rechazo">{pv.motivoRechazo}</Field>}
      {pv.anulacion && <Field label="Anulación">{pv.anulacion.motivo} · {pv.anulacion.por} · {fmtDate(pv.anulacion.fecha)}</Field>}
    </div>}</DialogContent></Dialog>
    <Dialog open={!!recibo} onOpenChange={(o) => !o && setRecibo(null)}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Recibo</DialogTitle></DialogHeader>{recibo && <ReciboPago pagoId={recibo} />}</DialogContent></Dialog>
    <Dialog open={!!pa} onOpenChange={(o) => !o && setAnular(null)}><DialogContent><DialogHeader><DialogTitle>Anular pago de {pa ? fmtMoney(pa.monto) : ""}</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Se revierte el reparto y las cuotas vuelven a su estado anterior. El pago queda como Anulado.</p><label htmlFor="motivo-anular" className="text-sm font-medium">Motivo</label><Textarea id="motivo-anular" value={motivo} onChange={(e) => setMotivo(e.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setAnular(null)}>Cancelar</Button><Button variant="destructive" disabled={!motivo.trim()} onClick={() => { if (!pa) return; try { anularPago(pa.id, motivo, "Prestamista"); toast.success("Pago anulado"); setAnular(null); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo anular"); } }}>Anular pago</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
