import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, X, Banknote } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, Empty, EstadoBadge, Money, PageHeader } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { aprobar, rechazar, desembolsar, nombreCliente, nombreRec, condicionesCredito } from "@/lib/actions";
import { pageHead } from "@/lib/head";
import { esCreditoPropio } from "@/lib/usuarios";

export const Route = createFileRoute("/p/aprobacion")({ head: () => pageHead("Bandeja de aprobación", "Revisa propuestas y registra desembolsos."), component: Aprobacion });
function Aprobacion() {
  const db = useDb();
  const [accion, setAccion] = useState<{ id: string; tipo: "aprobar" | "rechazar" | "desembolsar" } | null>(null);
  const [rec, setRec] = useState("r1");
  const [motivo, setMotivo] = useState("");
  const lista = db.creditos.filter((c) => c.estado === "por_aprobar" || c.estado === "aprobado").sort((a, b) => b.creado.localeCompare(a.creado));
  const { visibles, props } = usePaginacion(lista);
  const confirmar = () => {
    if (!accion) return;
    try {
    if (accion.tipo === "aprobar") aprobar(accion.id, rec);
    if (accion.tipo === "rechazar") rechazar(accion.id, motivo.trim());
    if (accion.tipo === "desembolsar") desembolsar(accion.id);
    toast.success(accion.tipo === "desembolsar" ? "Desembolso registrado. Crédito vigente." : accion.tipo === "aprobar" ? "Crédito aprobado" : "Crédito rechazado");
    setAccion(null);
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo confirmar"); }
  };
  return <>
    <PageHeader title="Bandeja de aprobación" sub={`${lista.length} créditos pendientes de revisión o desembolso`} />
    <div className="grid gap-3 lg:grid-cols-2">{visibles.map((c) => <Card key={c.id}>
      <div className="flex items-center justify-between gap-2"><Link to="/p/creditos/$id" params={{ id: c.id }} className="font-bold text-primary">{c.id}</Link><EstadoBadge e={c.estado} /></div>
      <p className="mt-2 font-semibold">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))}</p>
      <p className="text-sm text-muted-foreground">{condicionesCredito(db, c).nombre} · {c.nCuotas} cuotas · TEA {Number((c.tea * 100).toFixed(2))}%</p>
      <p className="my-2 text-xl font-bold"><Money v={c.monto} /></p>
      <p className="text-sm text-muted-foreground">Recuperador: {nombreRec(db, c.recuperadorId)}</p>
      <div className="mt-4 flex gap-2">{c.estado === "por_aprobar" ? <><Button className="h-12 flex-1" onClick={() => { setRec(c.recuperadorId ?? "r1"); setAccion({ id: c.id, tipo: "aprobar" }); }}><Check /> Aprobar</Button><Button variant="outline" className="h-12 flex-1" onClick={() => { setMotivo(""); setAccion({ id: c.id, tipo: "rechazar" }); }}><X /> Rechazar</Button></> : <Button className="h-12 w-full" onClick={() => setAccion({ id: c.id, tipo: "desembolsar" })}><Banknote /> Registrar desembolso</Button>}</div>
    </Card>)}</div>
    <Paginacion {...props} />
    {!lista.length && <Empty text="No hay créditos pendientes" />}
    <Dialog open={!!accion} onOpenChange={(open) => !open && setAccion(null)}><DialogContent><DialogHeader><DialogTitle>{accion?.tipo === "aprobar" ? "Aprobar crédito" : accion?.tipo === "rechazar" ? "Rechazar crédito" : "Registrar desembolso"}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">{accion?.id}</p>
      {accion?.tipo === "aprobar" && <div><label className="mb-2 block text-sm font-medium">Confirmar recuperador</label><Select value={rec} onValueChange={setRec}><SelectTrigger className="h-12"><SelectValue /></SelectTrigger><SelectContent>{db.recuperadores.filter((r) => r.activo && !db.creditos.some((c) => c.id === accion.id && esCreditoPropio(db, r.id, c.clienteId))).map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}</SelectContent></Select></div>}
      {accion?.tipo === "rechazar" && <div><label htmlFor="rechazo" className="mb-2 block text-sm font-medium">Motivo del rechazo</label><Textarea id="rechazo" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></div>}
      {accion?.tipo === "desembolsar" && <p className="text-sm">Confirma que el dinero ha sido entregado al cliente. El crédito pasará a Vigente.</p>}
      <DialogFooter><Button variant="outline" onClick={() => setAccion(null)}>Cancelar</Button><Button variant={accion?.tipo === "rechazar" ? "destructive" : "default"} onClick={confirmar} disabled={accion?.tipo === "rechazar" && !motivo.trim()}>{accion?.tipo === "rechazar" ? "Rechazar" : "Confirmar"}</Button></DialogFooter>
    </DialogContent></Dialog>
  </>;
}
