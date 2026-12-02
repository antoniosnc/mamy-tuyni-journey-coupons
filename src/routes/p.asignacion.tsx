import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { UserCog } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ClasBadge, Empty, Money, PageHeader } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { asignar, infoCredito, nombreCliente, nombreRec } from "@/lib/actions";
import { pageHead } from "@/lib/head";
import { esCreditoPropio } from "@/lib/usuarios";

export const Route = createFileRoute("/p/asignacion")({ head: () => pageHead("Asignación de créditos", "Asigna cada crédito a un recuperador y registra el motivo."), validateSearch: (s: Record<string, unknown>): { recuperador?: string | undefined } => ({ recuperador: typeof s["recuperador"] === "string" ? s["recuperador"] : undefined }), component: Asignacion });
function Asignacion() {
  const db = useDb();
  const search = Route.useSearch();
  const [q, setQ] = useState(""); const [f, setF] = useState(search.recuperador ?? "todos"); const [cl, setCl] = useState("todos");
  const [ids, setIds] = useState<string[]>([]); const [open, setOpen] = useState(false); const [rec, setRec] = useState("r1"); const [motivo, setMotivo] = useState("");
  const lista = db.creditos.filter((c) => ["vigente", "aprobado", "por_aprobar"].includes(c.estado)).filter((c) => {
    const cli = db.clientes.find((x) => x.id === c.clienteId);
    return `${c.id} ${nombreCliente(cli)} ${cli?.dni}`.toLowerCase().includes(q.toLowerCase()) && (f === "todos" || (f === "none" ? !c.recuperadorId : c.recuperadorId === f)) && (cl === "todos" || cli?.clasificacion === cl);
  }).map((c) => ({ c, atraso: infoCredito(db, c).atraso })).sort((a, b) => b.atraso - a.atraso).map((r) => r.c);
  const { visibles, props } = usePaginacion(lista, `${q}|${f}|${cl}`);
  const toggle = (id: string, on: boolean) => setIds((prev) => on ? [...new Set([...prev, id])] : prev.filter((x) => x !== id));
  return <>
    <PageHeader title="Asignación de créditos" sub="La asignación pertenece al crédito, no al cliente." actions={<Button className="h-12" disabled={!ids.length} onClick={() => { setMotivo(""); setOpen(true); }}><UserCog /> Asignar a… ({ids.length})</Button>} />
    <div className="mb-4 grid gap-2 sm:grid-cols-3"><Input className="h-11" placeholder="Código, cliente o DNI" value={q} onChange={(e) => setQ(e.target.value)} /><Select value={f} onValueChange={setF}><SelectTrigger className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos los recuperadores</SelectItem><SelectItem value="none">Sin asignar</SelectItem>{db.recuperadores.map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}</SelectContent></Select><Select value={cl} onValueChange={setCl}><SelectTrigger className="h-11"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Toda clasificación</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="potencial">Problema Potencial</SelectItem><SelectItem value="perdida">Pérdida</SelectItem></SelectContent></Select></div>
    <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full min-w-[850px] text-sm"><thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr><th className="p-3"><Checkbox aria-label="Seleccionar todos" checked={!!lista.length && lista.every((c) => ids.includes(c.id))} onCheckedChange={(on) => setIds(on === true ? [...new Set([...ids, ...lista.map((c) => c.id)])] : ids.filter((id) => !lista.some((c) => c.id === id)))} /></th>{["Código", "Cliente", "Producto", "Saldo", "Atraso", "Clasificación", "Recuperador"].map((t) => <th key={t} className="p-3">{t}</th>)}</tr></thead><tbody className="divide-y">{visibles.map((c) => {
      const cli = db.clientes.find((x) => x.id === c.clienteId); const i = infoCredito(db, c);
      return <tr key={c.id}><td className="p-3"><Checkbox aria-label={`Seleccionar ${c.id}`} checked={ids.includes(c.id)} onCheckedChange={(v) => toggle(c.id, v === true)} /></td><td className="p-3 font-medium">{c.id}</td><td className="p-3">{nombreCliente(cli)}</td><td className="p-3">{i.p.nombre}</td><td className="p-3 whitespace-nowrap"><Money v={i.saldo} /></td><td className="p-3">{i.atraso} días</td><td className="p-3">{cli && <ClasBadge c={cli.clasificacion} />}</td><td className="p-3">{nombreRec(db, c.recuperadorId)}</td></tr>;
    })}</tbody></table></div>{!lista.length ? (q || f !== "todos" || cl !== "todos" ? <SinResultados onLimpiar={() => { setQ(""); setF("todos"); setCl("todos"); }} /> : <Empty text="No hay créditos con estos filtros" />) : <Paginacion {...props} />}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Asignar {ids.length} créditos</DialogTitle></DialogHeader><Select value={rec} onValueChange={setRec}><SelectTrigger className="h-12"><SelectValue /></SelectTrigger><SelectContent>{db.recuperadores.filter((r) => r.activo && !db.creditos.some((c) => ids.includes(c.id) && esCreditoPropio(db, r.id, c.clienteId))).map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}</SelectContent></Select><label htmlFor="motivo">Motivo</label><Textarea id="motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} /><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Volver</Button><Button disabled={!motivo.trim() || !rec || db.creditos.some((c) => ids.includes(c.id) && esCreditoPropio(db, rec, c.clienteId))} onClick={() => { try { asignar(ids, rec, motivo.trim()); toast.success("Asignación actualizada"); setIds([]); setOpen(false); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo asignar"); } }}>Confirmar asignación</Button></DialogFooter></DialogContent></Dialog>
  </>;
}
