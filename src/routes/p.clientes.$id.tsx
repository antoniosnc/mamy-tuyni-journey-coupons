import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Empty } from "@/components/bits";
import { ClienteFicha } from "@/components/cliente-ficha";
import { useDb } from "@/lib/store";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/$id")({
  head: () => pageHead("Ficha del cliente", "Datos, fotos, ubicación y créditos del cliente."),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const c = useDb().clientes.find((x) => x.id === id);
  return (
    <>
      <Link to="/p/clientes" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" /> Clientes</Link>
      {c ? <ClienteFicha c={c} creditoLink /> : <Empty text="Cliente no encontrado" />}
    </>
  );
}
