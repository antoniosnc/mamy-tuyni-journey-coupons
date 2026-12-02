import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Empty, ESTADOS, EstadoBadge, estadoLabel, Money, PageHeader } from "@/components/bits";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { useDb } from "@/lib/store";
import { infoCredito, nombreCliente, nombreRec } from "@/lib/actions";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/creditos/")({
  head: () => pageHead("Créditos", "Lista de créditos con filtros por estado y recuperador."),
  component: Creditos,
});

function Creditos() {
  const db = useDb();
  const [estado, setEstado] = useState("todos");
  const [rec, setRec] = useState("todos");
  const lista = db.creditos.filter((c) => (estado === "todos" || c.estado === estado) && (rec === "todos" || (rec === "none" ? !c.recuperadorId : c.recuperadorId === rec))).sort((a, b) => b.creado.localeCompare(a.creado) || b.id.localeCompare(a.id));
  const { visibles, props } = usePaginacion(lista, `${estado}|${rec}`);
  return (
    <>
      <PageHeader title="Créditos" sub={`${lista.length} de ${db.creditos.length}`} />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex">
        <Select value={estado} onValueChange={setEstado}>
          <SelectTrigger className="h-11 sm:w-48" aria-label="Estado"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{ESTADOS.map((e) => <SelectItem key={e} value={e}>{estadoLabel(e)}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={rec} onValueChange={setRec}>
          <SelectTrigger className="h-11 sm:w-48" aria-label="Recuperador"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos los recuperadores</SelectItem>{db.recuperadores.map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}<SelectItem value="none">Sin asignar</SelectItem></SelectContent>
        </Select>
      </div>
      {lista.length === 0 ? (estado !== "todos" || rec !== "todos" ? <SinResultados onLimpiar={() => { setEstado("todos"); setRec("todos"); }} /> : <Empty text="Sin créditos con estos filtros" />) : (<>
        <div className="divide-y overflow-hidden rounded-xl border bg-card">
          {visibles.map((c) => {
            const i = infoCredito(db, c);
            return (
              <Link key={c.id} to="/p/creditos/$id" params={{ id: c.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-muted/50">
                <div className="min-w-0">
                  <p className="font-semibold">{c.id} <span className="font-normal text-muted-foreground">· {i.p.nombre}</span></p>
                  <p className="truncate text-sm">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))}</p>
                  <p className="truncate text-xs text-muted-foreground">Monto <Money v={c.monto} /> · Saldo <Money v={i.saldo} /> · {nombreRec(db, c.recuperadorId)}{i.atraso > 0 && c.estado === "vigente" ? ` · ${i.atraso} días de atraso` : ""}</p>
                </div>
                <div className="flex items-center gap-2"><EstadoBadge e={c.estado} /><ChevronRight className="size-4 text-muted-foreground" /></div>
              </Link>
            );
          })}
        </div>
        <Paginacion {...props} /></>
      )}
    </>
  );
}
