import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Eye, Pencil, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { numId } from "@/lib/paginacion";
import { ClienteFiltros } from "@/components/cliente-filtros";
import { ClasBadge, Empty, Money, PageHeader } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { clientesVisibles } from "@/lib/demo-access";
import { creditosVigentes, saldoCliente } from "@/lib/clientes";
import type { Clasificacion } from "@/lib/finance";

export type Estado = "todos" | "activo" | "inactivo";

export function ClientesLista({ perfil }: { perfil: "p" | "r" }) {
  const db = useDb();
  const sesion = useSesion();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Clasificacion | "todos">("todos");
  const [estado, setEstado] = useState<Estado>("todos");
  const base = clientesVisibles(db, sesion).slice().sort((a, b) => numId(b.id) - numId(a.id));
  const lista = base.filter((c) => (f === "todos" || c.clasificacion === f) && (estado === "todos" || (estado === "activo") === c.activo) && `${c.dni} ${c.nombres} ${c.apellidos} ${c.apellidos} ${c.nombres} ${c.celular}`.toLowerCase().includes(q.trim().toLowerCase()));
  const ver = perfil === "p" ? "/p/clientes/$id" : "/r/clientes/$id";
  const editar = perfil === "p" ? "/p/clientes/$id/editar" : "/r/clientes/$id/editar";
  const nuevo = perfil === "p" ? "/p/clientes/nuevo" : "/r/clientes/nuevo";
  const { visibles, props } = usePaginacion(lista, `${q}|${f}|${estado}`);
  const filtrado = q.trim() !== "" || f !== "todos" || estado !== "todos";
  const limpiar = () => { setQ(""); setF("todos"); setEstado("todos"); };
  const filas = visibles.map((c) => ({ c, vig: creditosVigentes(db, c.id).length, saldo: saldoCliente(db, c.id) }));
  const estadoBadge = (a: boolean) => <Badge variant={a ? "default" : "outline"}>{a ? "Activo" : "Inactivo"}</Badge>;
  const acciones = (id: string) => (
    <div className="flex gap-1">
      <Button asChild size="sm" variant="outline"><Link to={ver} params={{ id }}><Eye /> Ver</Link></Button>
      <Button asChild size="sm" variant="outline"><Link to={editar} params={{ id }}><Pencil /> Editar</Link></Button>
    </div>
  );
  return (
    <>
      <PageHeader title={perfil === "p" ? "Clientes" : "Mis clientes"} sub={`${base.length} clientes`} actions={<Button asChild className="h-12"><Link to={nuevo}><Plus /> Nuevo cliente</Link></Button>} />
      <ClienteFiltros q={q} setQ={setQ} f={f} setF={setF} estado={estado} setEstado={setEstado} />
      {filas.length === 0 ? (filtrado ? <SinResultados onLimpiar={limpiar} /> : <Empty text="No se encontraron clientes" />) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border bg-card md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground"><tr>{["DNI", "Apellidos y nombres", "Celular", "Negocio", "Clasificación", "Vigentes", "Saldo total", "Estado", ""].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
              <tbody className="divide-y">
                {filas.map(({ c, vig, saldo }) => (
                  <tr key={c.id}>
                    <td className="p-3 font-mono">{c.dni}</td><td className="p-3 font-medium">{c.apellidos}, {c.nombres}</td><td className="p-3">{c.celular}</td><td className="p-3">{c.negocio || "—"}</td>
                    <td className="p-3"><ClasBadge c={c.clasificacion} /></td><td className="p-3 text-center">{vig}</td><td className="p-3 whitespace-nowrap"><Money v={saldo} /></td><td className="p-3">{estadoBadge(c.activo)}</td><td className="p-3">{acciones(c.id)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid gap-3 md:hidden">
            {filas.map(({ c, vig, saldo }) => (
              <div key={c.id} className="rounded-xl border bg-card p-4">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0"><p className="truncate font-semibold">{c.apellidos}, {c.nombres}</p><p className="truncate text-sm text-muted-foreground">DNI {c.dni} · Cel. {c.celular}</p><p className="truncate text-sm text-muted-foreground">{c.negocio || "Sin negocio"}</p></div>
                  {estadoBadge(c.activo)}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"><ClasBadge c={c.clasificacion} /><span>{vig} vigentes</span><span>Saldo <Money v={saldo} /></span></div>
                <div className="mt-3">{acciones(c.id)}</div>
              </div>
            ))}
          </div>
          <Paginacion {...props} />
        </>
      )}
    </>
  );
}
