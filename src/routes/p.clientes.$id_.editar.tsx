import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Empty, PageHeader } from "@/components/bits";
import { ClienteForm } from "@/components/cliente-form";
import { BarraInterna } from "@/components/interaccion";
import { useDb, useSesion } from "@/lib/store";
import { clientesVisibles } from "@/lib/demo-access";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/$id_/editar")({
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
      <BarraInterna volver={{ to: "/p/clientes/$id", params: { id } }} migas={[{ label: "Clientes", link: { to: "/p/clientes" } }, { label: `${c.apellidos}, ${c.nombres}`, link: { to: "/p/clientes/$id", params: { id } } }, { label: "Editar" }]} />
      <PageHeader title="Editar cliente" />
      <ClienteForm key={c.id} cliente={c} registradoPor={c.registradoPor} fichaBase="/p/clientes/$id" onCancel={() => void nav({ to: "/p/clientes/$id", params: { id } })} onSaved={() => void nav({ to: "/p/clientes/$id", params: { id } })} />
    </>
  );
}
