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
import { coincideBusqueda } from "@/lib/utils";

export const Route = createFileRoute("/p/creditos/")({
  head: () => pageHead("Créditos", "Lista de créditos con filtros por estado y recuperador."),
  component: Creditos,
});

function Creditos() {
  const db = useDb();
  const [estado, setEstado] = useState("todos");
  const [rec, setRec] = useState("todos");
  const [q, setQ] = useState("");
  // Búsqueda por DNI o nombre del cliente (también acepta el código del crédito)
  const texto = q.trim();
  const coincide = (clienteId: string, id: string) => { const cl = db.clientes.find((x) => x.id === clienteId); return coincideBusqueda(texto, cl?.dni, cl?.nombres, cl?.apellidos, id) || coincideBusqueda(texto, cl?.apellidos, cl?.nombres); };
  const lista = db.creditos.filter((c) => (estado === "todos" || c.estado === estado) && (rec === "todos" || (rec === "none" ? !c.recuperadorId : c.recuperadorId === rec)) && coincide(c.clienteId, c.id)).sort((a, b) => b.creado.localeCompare(a.creado) || b.id.localeCompare(a.id));
  const { visibles, props } = usePaginacion(lista, `${estado}|${rec}|${texto}`);
  return (
    <>
      <PageHeader title="Créditos" sub={`${lista.length} de ${db.creditos.length}`} actions={<Button asChild><Link to="/p/nuevo-credito"><Plus /> Nuevo crédito</Link></Button>} />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex">
        <div className="relative col-span-2 sm:w-80"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input className="h-11 pl-9" placeholder="Buscar por DNI o nombre" aria-label="Buscar crédito por DNI o nombre" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={estado} onValueChange={setEstado}>
          <SelectTrigger className="h-11 sm:w-48" aria-label="Estado"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos los estados</SelectItem>{ESTADOS.map((e) => <SelectItem key={e} value={e}>{estadoLabel(e)}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={rec} onValueChange={setRec}>
          <SelectTrigger className="h-11 sm:w-56" aria-label="Recuperador"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="todos">Todos los recuperadores</SelectItem>{db.recuperadores.map((r) => <SelectItem key={r.id} value={r.id}>{r.nombre}</SelectItem>)}<SelectItem value="none">Sin asignar</SelectItem></SelectContent>
        </Select>
      </div>
      {lista.length === 0 ? (estado !== "todos" || rec !== "todos" || texto ? <SinResultados onLimpiar={() => { setEstado("todos"); setRec("todos"); setQ(""); }} /> : <Empty text="Sin créditos con estos filtros" />) : (<>
        <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{["Código", "Cliente", "Producto", "Monto", "Saldo", "Recuperador", "Estado", "Acciones"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody className="divide-y">
              {visibles.map((c) => {
                const i = infoCredito(db, c);
                return (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="p-3 font-semibold whitespace-nowrap"><Link to="/p/creditos/$id" params={{ id: c.id }} className="hover:text-primary">{c.id}</Link></td>
                    <td className="p-3">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))}{i.atraso > 0 && c.estado === "vigente" && <p className="text-xs text-danger">{i.atraso} días de atraso</p>}</td>
                    <td className="p-3">{i.p.nombre}</td>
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
