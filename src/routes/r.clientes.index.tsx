import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClasBadge, PageHeader } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { nombreCliente } from "@/lib/actions";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/clientes/")({ head: () => pageHead("Mis clientes", "Consulta tus clientes y registra nuevos clientes."), component: MisClientes });
function MisClientes() {
  const db = useDb(); const s = useSesion(); const [q, setQ] = useState("");
  const ids = db.creditos.filter((c) => c.recuperadorId === s?.id).map((c) => c.clienteId);
  const clientes = db.clientes.filter((c) => ids.includes(c.id) || !db.creditos.some((k) => k.clienteId === c.id)).filter((c) => `${c.dni} ${nombreCliente(c)} ${c.celular}`.toLowerCase().includes(q.toLowerCase()));
  return <><PageHeader title="Mis clientes" actions={<Button asChild className="h-12"><Link to="/r/clientes/nuevo"><Plus /> Registrar</Link></Button>} /><Input className="mb-4 h-12" placeholder="DNI, nombre o celular" value={q} onChange={(e) => setQ(e.target.value)} /><div className="divide-y rounded-xl border bg-card">{clientes.map((c) => <Link className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-4 hover:bg-muted/50" key={c.id} to="/r/clientes/$id" params={{ id: c.id }}><div className="min-w-0"><p className="font-semibold">{nombreCliente(c)}</p><p className="truncate text-sm text-muted-foreground">DNI {c.dni} · {c.negocio}</p></div><div className="flex items-center gap-1"><ClasBadge c={c.clasificacion} /><ChevronRight className="size-4" /></div></Link>)}</div></>;
}
