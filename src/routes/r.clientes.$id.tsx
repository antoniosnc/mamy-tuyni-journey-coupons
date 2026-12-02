import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Empty } from "@/components/bits";
import { ClienteFicha } from "@/components/cliente-ficha";
import { useDb, useSesion } from "@/lib/store";
import { clientesVisibles } from "@/lib/demo-access";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/r/clientes/$id")({
  head: () => pageHead("Ficha del cliente", "Datos, fotos, ubicación y créditos del cliente."),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const c = clientesVisibles(useDb(), useSesion()).find((x) => x.id === id);
  return (
    <>
      <Link to="/r/clientes" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" /> Mis clientes</Link>
      {c ? <ClienteFicha c={c} perfil="r" /> : <Empty text="Cliente no disponible" />}
    </>
  );
}
