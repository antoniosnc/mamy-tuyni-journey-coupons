import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CreditoAcciones, RenovacionTag } from "@/components/credito-acciones";
import { Empty, ESTADOS, EstadoBadge, estadoLabel, Money, PageHeader } from "@/components/bits";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { infoCredito, nombreCliente, nombreRec } from "@/lib/actions";
import { pageHead } from "@/lib/head";
import { errorRangoFechas, FILTRO_CREDITOS_INICIAL, filtrarCreditos, filtrosCreditosCambiados, type FiltroCreditos } from "@/lib/creditos";
import { fmtDate } from "@/lib/finance";

export const Route = createFileRoute("/p/creditos/")({
  head: () => pageHead("Créditos", "Lista de créditos con filtros por estado y recuperador."),
  component: Creditos,
});

function Creditos() {
  const db = useDb();
  // Abre con los vigentes; la búsqueda es por DNI, nombre o código y el rango es por fecha de desembolso
  const [f, setF] = useState<FiltroCreditos>(FILTRO_CREDITOS_INICIAL);
  const set = (k: keyof FiltroCreditos) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const lista = filtrarCreditos(db, f);
  const errRango = errorRangoFechas(f.desde, f.hasta);
  const { visibles, props } = usePaginacion(lista, `${f.estado}|${f.rec}|${f.q.trim()}|${f.desde}|${f.hasta}`);
  return (
    <>
      <PageHeader title="Créditos" sub={`${lista.length} de ${db.creditos.length}`} actions={<Button asChild><Link to="/p/nuevo-credito"><Plus /> Nuevo crédito</Link></Button>} />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex">
        <div className="relative col-span-2 sm:w-80"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input className="h-11 pl-9" placeholder="Buscar por DNI o nombre" aria-label="Buscar crédito por DNI o nombre" value={f.q} onChange={(e) => set("q")(e.target.value)} /></div>
        <Select value={f.estado} onValueChange={set("estado")}>
          <SelectTrigger className="h-11 sm:w-48" aria-label="Estado"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{ESTADOS.map((e) => <SelectItem key={e} value={e}>{estadoLabel(e)}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={f.rec} onValueChange={set("rec")}>
          <SelectTrigger className="h-11 sm:w-56" aria-label="Recuperador"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos los recuperadores</SelectItem>{db.recuperadores.map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}<SelectItem value="none">Sin asignar</SelectItem></SelectContent>
        </Select>
      </div>
      {/* Rango por fecha de desembolso; vacío = sin límite */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:items-end">
        <div><label htmlFor="desem-desde" className="mb-1 block text-xs font-medium text-muted-foreground">Desembolso desde</label><Input id="desem-desde" type="date" className="h-11" value={f.desde} onChange={(e) => set("desde")(e.target.value)} /></div>
        <div><label htmlFor="desem-hasta" className="mb-1 block text-xs font-medium text-muted-foreground">Desembolso hasta</label><Input id="desem-hasta" type="date" className="h-11" value={f.hasta} onChange={(e) => set("hasta")(e.target.value)} /></div>
      </div>
      {errRango && <p className="mb-3 text-sm text-danger">{errRango}</p>}
      {lista.length === 0 ? (filtrosCreditosCambiados(f) ? <SinResultados onLimpiar={() => setF(FILTRO_CREDITOS_INICIAL)} /> : <Empty text="No hay créditos vigentes. Elige otro estado para ver los demás." />) : (<>
        <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{["Código / producto", "Cliente", "Desembolso", "Monto", "Saldo", "Recuperador", "Estado", "Acciones"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody className="divide-y">
              {visibles.map((c) => {
                const i = infoCredito(db, c);
                return (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="p-3 whitespace-nowrap"><Link to="/p/creditos/$id" params={{ id: c.id }} className="font-semibold hover:text-primary">{c.id}</Link><p className="text-xs text-muted-foreground">{i.p.nombre}</p></td>
                    <td className="min-w-[170px] p-3">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))}{i.atraso > 0 && c.estado === "vigente" && <p className="text-xs text-danger">{i.atraso} días de atraso</p>}</td>
                    <td className="p-3 whitespace-nowrap">{fmtDate(c.desembolso)}</td>
                    <td className="p-3 whitespace-nowrap"><Money v={c.monto} /></td>
                    <td className="p-3 whitespace-nowrap"><Money v={i.saldo} /></td>
                    <td className="p-3">{nombreRec(db, c.recuperadorId)}</td>
                    <td className="p-3"><div className="flex flex-col items-start gap-1"><EstadoBadge e={c.estado} /><RenovacionTag c={c} /></div></td>
                    <td className="p-3"><CreditoAcciones c={c} perfil="p" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 md:hidden">
          {visibles.map((c) => {
            const i = infoCredito(db, c);
            return (
              <div key={c.id} className="rounded-xl border bg-card p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold">{c.id} <span className="font-normal text-muted-foreground">· {i.p.nombre}</span></p>
                    <p className="truncate text-sm">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))}</p>
                    <p className="text-xs text-muted-foreground">Desembolso {fmtDate(c.desembolso)}</p>
                    <p className="truncate text-xs text-muted-foreground">Monto <Money v={c.monto} /> · Saldo <Money v={i.saldo} /> · {nombreRec(db, c.recuperadorId)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1"><EstadoBadge e={c.estado} /><RenovacionTag c={c} /></div>
                </div>
                <div className="mt-3"><CreditoAcciones c={c} perfil="p" /></div>
              </div>
            );
          })}
        </div>
        <Paginacion {...props} /></>
      )}
    </>
  );
}
