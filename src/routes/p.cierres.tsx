import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, Empty, Money, PageHeader, Stat } from "@/components/bits";
import { ConfirmDialog } from "@/components/interaccion";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { confirmarCierre, deudaRecuperador, nombreRec } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/p/cierres")({ head: () => pageHead("Cierres de caja", "Confirma entregas de efectivo y faltantes de recuperadores."), component: Cierres });
function Cierres() {
  const db = useDb(); const [solo, setSolo] = useState(false); const [confirmarId, setConfirmarId] = useState<string | null>(null);
  const lista = db.cierres.filter((c) => !solo || c.estado === "abierto").sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  const { visibles, props } = usePaginacion(lista, String(solo));
  const cierreConfirmar = db.cierres.find((c) => c.id === confirmarId);
  return <><PageHeader title="Cierres de caja" /><div className="mb-5 grid gap-3 sm:grid-cols-2">{db.recuperadores.map((r) => <Stat key={r.id} label={`Deuda de ${r.nombre}`} value={<Money v={deudaRecuperador(db, r.id)} />} hint="Faltantes confirmados" tone="warning" />)}</div><label className="mb-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={solo} onChange={(e) => setSolo(e.target.checked)} /> Solo cierres abiertos</label><div className="grid gap-3 lg:grid-cols-2">{visibles.map((c) => <Card key={c.id}><div className="flex items-center justify-between gap-2"><p className="font-bold">{nombreRec(db, c.recuperadorId)}</p><span className="text-xs font-medium text-muted-foreground">{c.estado === "abierto" ? "Abierto" : "Confirmado"}</span></div><p className="text-sm text-muted-foreground">{fmtDate(c.fecha)}</p><div className="my-4 grid grid-cols-3 gap-2 text-sm"><div><p className="text-xs text-muted-foreground">Sistema</p><Money className="font-semibold" v={c.sistema} /></div><div><p className="text-xs text-muted-foreground">Entregado</p><Money className="font-semibold" v={c.entregado} /></div><div><p className="text-xs text-muted-foreground">Faltante</p><Money className="font-semibold text-danger" v={Math.max(0, c.sistema - c.entregado)} /></div></div>{c.estado === "abierto" && <Button className="h-12 w-full" onClick={() => setConfirmarId(c.id)}><Check /> Confirmar recepción</Button>}</Card>)}</div>{lista.length ? <Paginacion {...props} /> : solo ? <SinResultados onLimpiar={() => setSolo(false)} /> : <Empty text="Aún no hay cierres de caja registrados" />}<ConfirmDialog open={!!cierreConfirmar} onCancel={() => setConfirmarId(null)} title={cierreConfirmar ? `¿Confirmar recepción de ${nombreRec(db, cierreConfirmar.recuperadorId)} (${fmtDate(cierreConfirmar.fecha)})?` : ""} description={cierreConfirmar && cierreConfirmar.sistema > cierreConfirmar.entregado ? "El faltante quedará registrado como deuda del recuperador." : "El cierre quedará confirmado."} confirmLabel="Confirmar recepción" onConfirm={() => { if (!cierreConfirmar) return; confirmarCierre(cierreConfirmar.id); toast.success(cierreConfirmar.sistema > cierreConfirmar.entregado ? "Recepción confirmada. Faltante registrado como deuda del recuperador." : "Recepción confirmada."); setConfirmarId(null); }} /></>;
}
