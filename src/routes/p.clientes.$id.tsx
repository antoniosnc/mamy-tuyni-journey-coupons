import { createFileRoute } from "@tanstack/react-router";
import { Empty } from "@/components/bits";
import { BarraInterna } from "@/components/interaccion";
import { ClienteFicha } from "@/components/cliente-ficha";
import { useDb, useSesion } from "@/lib/store";
import { clientesVisibles } from "@/lib/demo-access";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/$id")({
  head: () => pageHead("Ficha del cliente", "Datos, fotos, ubicación y créditos del cliente."),
  component: Ficha,
});

function Ficha() {
  const { id } = Route.useParams();
  const c = clientesVisibles(useDb(), useSesion()).find((x) => x.id === id);
  return (
    <>
      <BarraInterna volver={{ to: "/p/clientes" }} migas={[{ label: "Clientes", link: { to: "/p/clientes" } }, { label: c ? `${c.apellidos}, ${c.nombres}` : "Cliente" }]} />
      {c ? <ClienteFicha c={c} perfil="p" /> : <Empty text="Cliente no disponible" />}
    </>
  );
}
