import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { ClienteFiltros } from "@/components/cliente-filtros";
import { ClasBadge, Empty, PageHeader } from "@/components/bits";
import { useDb } from "@/lib/store";
import type { Clasificacion } from "@/lib/finance";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/")({
  head: () => pageHead("Clientes", "Busca y consulta la ficha de tus clientes."),
  component: Clientes,
});

function Clientes() {
  const db = useDb();
  const [q, setQ] = useState("");
  const [f, setF] = useState<Clasificacion | "todos">("todos");
  const lista = db.clientes.filter((c) => (f === "todos" || c.clasificacion === f) && `${c.dni} ${c.nombres} ${c.apellidos} ${c.celular}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <PageHeader title="Clientes" sub={`${db.clientes.length} registrados`} />
      <ClienteFiltros q={q} setQ={setQ} f={f} setF={setF} />
      {lista.length === 0 ? <Empty text="No se encontraron clientes" /> : (
        <div className="divide-y overflow-hidden rounded-xl border bg-card">
          {lista.map((c) => (
            <Link key={c.id} to="/p/clientes/$id" params={{ id: c.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-muted/50">
              <div className="min-w-0">
                <p className="truncate font-semibold">{c.apellidos}, {c.nombres}</p>
                <p className="truncate text-sm text-muted-foreground">DNI {c.dni} · Cel. {c.celular} · {c.negocio}</p>
              </div>
              <div className="flex items-center gap-2"><ClasBadge c={c.clasificacion} /><ChevronRight className="size-4 text-muted-foreground" /></div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
