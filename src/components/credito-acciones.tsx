import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Ban, Eye, Pencil, Printer, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useDb, useSesion } from "@/lib/store";
import { anularCredito, nombreCliente } from "@/lib/actions";
import { bloqueoEditarAnular, bloqueoRenovar, MOTIVOS_ANULACION, renovacionEnTramite } from "@/lib/creditos";
import type { Credito } from "@/lib/types";

export function RenovacionTag({ c }: { c: Credito }) {
  const db = useDb();
  return c.estado === "vigente" && renovacionEnTramite(db, c.id) ? <span className="rounded-full bg-warning/20 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-warning-foreground">Renovación en trámite</span> : null;
}

/** Acciones por estado: Por aprobar/Aprobado → Ver, Editar, Anular; Vigente → Ver, Renovar, Cuponera; resto → Ver. */
export function CreditoAcciones({ c, perfil, ver = true, size = "sm" }: { c: Credito; perfil: "p" | "r"; ver?: boolean; size?: "sm" | "default" }) {
  const db = useDb();
  const sesion = useSesion();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [obs, setObs] = useState("");
  const editable = !bloqueoEditarAnular(c, sesion);
  const renovable = perfil === "p" && c.estado === "vigente";
  const bloqRenov = bloqueoRenovar(db, c);
  const cls = size === "sm" ? "" : "h-11";
  const anular = () => {
    try {
      const u = db.usuarios.find((x) => x.id === sesion?.usuarioId);
      anularCredito(c.id, motivo, obs, sesion, u?.nombre ?? (sesion?.rol === "prestamista" ? "Prestamista" : "Recuperador"));
      toast.success(`Crédito ${c.id} anulado`);
      setAbierto(false);
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo anular el crédito"); }
  };
  const ruta = perfil === "p" ? "/p/nuevo-credito" : "/r/proponer";
  return (
    <div className="flex flex-wrap gap-1">
      {ver && perfil === "p" && <Button asChild variant="ghost" size={size} className={cls}><Link to="/p/creditos/$id" params={{ id: c.id }} aria-label={`Ver ${c.id}`}><Eye /> Ver</Link></Button>}
      {editable && <>
        <Button asChild variant="outline" size={size} className={cls}><Link to={ruta} search={{ editar: c.id }} aria-label={`Editar ${c.id}`}><Pencil /> Editar</Link></Button>
        <Button variant="outline" size={size} className={cls} aria-label={`Anular ${c.id}`} onClick={() => { setMotivo(""); setObs(""); setAbierto(true); }}><Ban /> Anular</Button>
      </>}
      {renovable && (bloqRenov
        ? <Button variant="outline" size={size} className={cls} disabled title={bloqRenov}><RefreshCw /> Renovar</Button>
        : <Button asChild variant="outline" size={size} className={cls}><Link to="/p/nuevo-credito" search={{ renovar: c.id }} aria-label={`Renovar ${c.id}`}><RefreshCw /> Renovar</Link></Button>)}
      {perfil === "p" && c.estado === "vigente" && <Button asChild variant="outline" size={size} className={cls}><Link to="/cuponera/$id" params={{ id: c.id }} aria-label={`Imprimir cuponera ${c.id}`}><Printer /> Cuponera</Link></Button>}
      <Dialog open={abierto} onOpenChange={setAbierto}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Anular el crédito {c.id} de {nombreCliente(db.clientes.find((x) => x.id === c.clienteId))}?</DialogTitle>
            <DialogDescription>El crédito pasará a Anulado. No se borra y su código no se vuelve a usar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor={`motivo-${c.id}`} className="text-sm font-medium">Motivo</label>
              <select id={`motivo-${c.id}`} className="h-12 w-full rounded-md border border-input bg-background px-3" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                <option value="" disabled>Elige un motivo</option>
                {MOTIVOS_ANULACION.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor={`obs-${c.id}`} className="text-sm font-medium">Observación{motivo === "Otro" ? " (obligatoria)" : ""}</label>
              <Textarea id={`obs-${c.id}`} value={obs} onChange={(e) => setObs(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAbierto(false)}>Cancelar</Button>
            <Button variant="destructive" disabled={!motivo || (motivo === "Otro" && !obs.trim())} onClick={anular}>Anular crédito</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
