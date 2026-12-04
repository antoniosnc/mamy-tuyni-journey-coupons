import { createFileRoute, Link } from "@tanstack/react-router";
import { HandCoins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CreditoAcciones, RenovacionTag } from "@/components/credito-acciones";
import { renovacionEnTramite, renovadoPor } from "@/lib/creditos";
import { Card, Empty, EstadoBadge, Field, Money, Stat } from "@/components/bits";
import { BarraInterna } from "@/components/interaccion";
import { ScheduleTable } from "@/components/schedule-table";
import { PagosList } from "@/components/pagos-list";
import { useDb } from "@/lib/store";
import { infoCredito, nombreCliente, nombreRec } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/creditos/$id")({
  head: () => pageHead("Detalle de crédito", "Cronograma, pagos, deuda y recuperadores del crédito."),
  component: Detalle,
});

function Detalle() {
  const { id } = Route.useParams();
  const db = useDb();
  const c = db.creditos.find((x) => x.id === id);
  if (!c) return <><BarraInterna volver={{ to: "/p/creditos" }} migas={[{ label: "Créditos", link: { to: "/p/creditos" } }, { label: id }]} /><Empty text="Crédito no encontrado" /></>;
  const i = infoCredito(db, c);
  const cli = db.clientes.find((x) => x.id === c.clienteId);
  const pagos = db.pagos.filter((p) => p.creditoId === c.id);
  const tramite = renovacionEnTramite(db, c.id) ?? renovadoPor(db, c.id);
  return (
    <>
      <div className="no-print"><BarraInterna volver={{ to: "/p/creditos" }} migas={[{ label: "Créditos", link: { to: "/p/creditos" } }, { label: c.id }]} /></div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2"><h1 className="text-2xl font-bold">{c.id}</h1><EstadoBadge e={c.estado} /><RenovacionTag c={c} /></div>
          <Link to="/p/clientes/$id" params={{ id: c.clienteId }} className="text-sm font-medium text-primary">{nombreCliente(cli)}</Link>
        </div>
        <div className="flex flex-wrap gap-2">{c.estado === "vigente" && <Button asChild><Link to="/p/pagos" search={{ tab: "registrar", credito: c.id }}><HandCoins /> Registrar pago</Link></Button>}<CreditoAcciones c={c} perfil="p" ver={false} size="default" /></div>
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
          {c.anulacion && <><Field label="Motivo de anulación">{c.anulacion.motivo}{c.anulacion.observacion ? ` — ${c.anulacion.observacion}` : ""}</Field><Field label="Anulado por">{c.anulacion.por}</Field><Field label="Fecha de anulación">{fmtDate(c.anulacion.fecha)}</Field></>}
          {c.renuevaDe && <Field label="Renueva a"><Link to="/p/creditos/$id" params={{ id: c.renuevaDe }} className="text-primary">{c.renuevaDe}</Link></Field>}
          {tramite && <Field label={tramite.desembolsado ? "Renovado por" : "Renovación en trámite"}><Link to="/p/creditos/$id" params={{ id: tramite.id }} className="text-primary">{tramite.id}</Link></Field>}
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
