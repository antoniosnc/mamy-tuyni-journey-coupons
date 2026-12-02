import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, Printer, RefreshCw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Card, Empty, EstadoBadge, Field, Money, Stat } from "@/components/bits";
import { ScheduleTable } from "@/components/schedule-table";
import { PagosList } from "@/components/pagos-list";
import { useDb } from "@/lib/store";
import { cancelarCredito, infoCredito, nombreCliente, nombreRec, renovar } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/creditos/$id")({
  head: () => pageHead("Detalle de crédito", "Cronograma, pagos, deuda y recuperadores del crédito."),
  component: Detalle,
});

function Detalle() {
  const { id } = Route.useParams();
  const db = useDb();
  const nav = useNavigate();
  const c = db.creditos.find((x) => x.id === id);
  if (!c) return <Empty text="Crédito no encontrado" />;
  const i = infoCredito(db, c);
  const cli = db.clientes.find((x) => x.id === c.clienteId);
  const pagos = db.pagos.filter((p) => p.creditoId === c.id);
  const activo = c.estado === "vigente";
  return (
    <>
      <Link to="/p/creditos" className="no-print mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" /> Créditos</Link>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><h1 className="text-2xl font-bold">{c.id}</h1><EstadoBadge e={c.estado} /></div>
          <Link to="/p/clientes/$id" params={{ id: c.clienteId }} className="text-sm font-medium text-primary">{nombreCliente(cli)}</Link>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:flex">
          <Button variant="outline" className="h-11" disabled={!activo} onClick={() => { try { const n = renovar(c.id); toast.success(`Renovado como ${n}`); void nav({ to: "/p/creditos/$id", params: { id: n } }); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo renovar el crédito"); } }}><RefreshCw /> Renovar</Button>
          <AlertDialog>
            <AlertDialogTrigger asChild><Button variant="outline" className="h-11" disabled={!activo}><XCircle /> Cancelar</Button></AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader><AlertDialogTitle>¿Cancelar el crédito {c.id}?</AlertDialogTitle><AlertDialogDescription>El crédito pasará a estado Cancelado y dejará de aparecer en las rutas de cobro.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel>Volver</AlertDialogCancel><AlertDialogAction onClick={() => { cancelarCredito(c.id); toast.success("Crédito cancelado"); }}>Sí, cancelar</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button asChild className="h-11"><Link to="/cuponera/$id" params={{ id: c.id }}><Printer /> Cuponera</Link></Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Saldo" value={<Money v={i.saldo} />} hint={`Monto ${i.p.nombre.toLowerCase()} de S/ ${c.monto.toLocaleString("en-US")}`} />
        <Stat label="Deuda a la fecha" value={<Money v={i.deuda.total} />} hint={<>Vencido <Money v={i.deuda.montoVencido} /> · Mora <Money v={i.deuda.mora} /></>} tone={i.deuda.total > 0 ? "warning" : "default"} />
        <Stat label="Días de atraso" value={i.atraso} tone={i.atraso > 0 ? "danger" : "success"} />
        <Stat label="Próxima cuota" value={i.proxima ? <Money v={i.proxima.cuota - i.proxima.pagado} /> : "—"} hint={i.proxima ? `Vence ${fmtDate(i.proxima.fecha)}` : "Sin cuotas pendientes"} />
      </div>
      <Card className="mt-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Field label="TEA">{(c.tea * 100).toFixed(0)}%</Field><Field label="Cuotas">{c.nCuotas}</Field>
          <Field label="Desembolso">{fmtDate(c.desembolso)}{c.desembolsado ? "" : " (pendiente)"}</Field>
          <Field label="Modalidad">{c.modalidad === "todos" ? "Cobra todos los días" : "No cobra domingos ni feriados"}</Field>
          <Field label="Recuperador">{nombreRec(db, c.recuperadorId)}</Field>
          {c.motivoRechazo && <Field label="Motivo de rechazo">{c.motivoRechazo}</Field>}
        </div>
      </Card>
      <h2 className="mt-6 mb-2 font-semibold">Cronograma</h2>
      <ScheduleTable cuotas={c.cuotas} estados />
      <h2 className="mt-6 mb-2 font-semibold">Pagos registrados</h2>
      <PagosList pagos={pagos} />
      <h2 className="mt-6 mb-2 font-semibold">Historial de recuperadores</h2>
      {c.historial.length === 0 ? <Empty text="Sin asignaciones" /> : (
        <div className="divide-y rounded-xl border bg-card">
          {c.historial.map((h, k) => <div key={k} className="p-3 text-sm"><p className="font-medium">{h.de ? `${nombreRec(db, h.de)} → ` : ""}{nombreRec(db, h.a)}</p><p className="text-muted-foreground">{fmtDate(h.fecha)} · {h.motivo}</p></div>)}
        </div>
      )}
    </>
  );
}
