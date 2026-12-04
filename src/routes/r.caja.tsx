import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Money, PageHeader, Stat } from "@/components/bits";
import { PagosList } from "@/components/pagos-list";
import { useDb, useSesion } from "@/lib/store";
import { cerrarCaja, cierreDeHoy, deudaRecuperador } from "@/lib/actions";
import { fmtDate, TODAY } from "@/lib/finance";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/caja")({ head: () => pageHead("Mi caja", "Efectivo cobrado y entrega al prestamista."), component: Caja });
function Caja() {
  const db = useDb(); const s = useSesion(); const [monto, setMonto] = useState("");
  const pagos = db.pagos.filter((p) => p.recuperadorId === s?.id && p.fecha === TODAY && p.metodo === "efectivo" && p.estado === "aplicado");
  const sinCerrar = pagos.filter((p) => !p.cierreId); const total = pagos.reduce((s, p) => s + p.monto, 0); const pendiente = sinCerrar.reduce((s, p) => s + p.monto, 0);
  const cerradaHoy = s ? cierreDeHoy(db, s.id) : undefined; // Solo se cierra una vez al día
  return <><PageHeader title="Mi caja" sub={fmtDate(TODAY)} /><div className="mb-5 grid gap-3 sm:grid-cols-3"><Stat label="Efectivo cobrado hoy" value={<Money v={total} />} /><Stat label="Por entregar" value={<Money v={pendiente} />} /><Stat label="Mi deuda por faltantes" value={<Money v={s ? deudaRecuperador(db, s.id) : 0} />} tone="warning" /></div><h2 className="mb-2 font-semibold">Pagos en efectivo</h2><PagosList pagos={pagos} />{cerradaHoy ? <p className="mt-5 max-w-md rounded-xl border bg-muted/40 p-3 text-sm">Ya cerraste tu caja de hoy: entregaste <Money className="font-semibold" v={cerradaHoy.entregado} />. {cerradaHoy.estado === "abierto" ? "Pendiente de confirmación del prestamista." : "El prestamista ya la confirmó."}</p> : <div className="mt-5 max-w-md"><label htmlFor="entregado" className="mb-2 block text-sm font-medium">Monto entregado (S/)</label><Input id="entregado" className="h-14 text-2xl font-bold" inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0.00" /><p className="mt-2 text-sm text-muted-foreground">Faltante: <Money className="font-semibold text-danger" v={Math.max(0, pendiente - Number(monto))} /></p><Button className="mt-4 h-12 w-full" disabled={!sinCerrar.length || monto === "" || Number(monto) < 0 || Number(monto) > pendiente} onClick={() => { if (!s) return; try { cerrarCaja(s.id, Number(monto)); setMonto(""); toast.success("Caja cerrada. Pendiente de confirmación del prestamista."); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo cerrar la caja"); } }}><LockKeyhole /> Cerrar caja</Button></div>}<h2 className="mt-6 mb-2 font-semibold">Mis cierres</h2><div className="divide-y rounded-xl border bg-card">{db.cierres.filter((c) => c.recuperadorId === s?.id).map((c) => <div key={c.id} className="flex items-center justify-between gap-2 p-3 text-sm"><span>{fmtDate(c.fecha)} · <Money v={c.entregado} /></span><span className="text-muted-foreground">{c.estado === "abierto" ? "Por confirmar" : "Confirmado"}</span></div>)}</div></>;
}
