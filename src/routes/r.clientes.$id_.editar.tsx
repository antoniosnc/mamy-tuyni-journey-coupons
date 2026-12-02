import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Empty, PageHeader } from "@/components/bits";
import { ClienteForm } from "@/components/cliente-form";
import { useDb, useSesion } from "@/lib/store";
import { clientesVisibles } from "@/lib/demo-access";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/r/clientes/$id_/editar")({
  head: () => pageHead("Editar cliente", "Actualiza los datos del cliente."),
  component: Editar,
});

function Editar() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const c = clientesVisibles(useDb(), useSesion()).find((x) => x.id === id);
  if (!c) return <Empty text="Cliente no disponible" />;
  return (
    <>
      <Link to="/r/clientes/$id" params={{ id }} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" /> Ficha del cliente</Link>
      <PageHeader title="Editar cliente" />
      <ClienteForm key={c.id} cliente={c} registradoPor={c.registradoPor} fichaBase="/r/clientes/$id" onSaved={() => void nav({ to: "/r/clientes/$id", params: { id } })} />
    </>
  );
}
