import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "@/components/cliente-form";
import { BarraInterna } from "@/components/interaccion";
import { PageHeader } from "@/components/bits";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/nuevo")({ head: () => pageHead("Nuevo cliente", "Registro con DNI, fotos y ubicación."), component: Nuevo });
function Nuevo() {
  const nav = useNavigate();
  return <><BarraInterna volver={{ to: "/p/clientes" }} migas={[{ label: "Clientes", link: { to: "/p/clientes" } }, { label: "Nuevo cliente" }]} /><PageHeader title="Nuevo cliente" /><ClienteForm onCancel={() => void nav({ to: "/p/clientes" })} registradoPor={null} fichaBase="/p/clientes/$id" onSaved={(id) => void nav({ to: "/p/clientes/$id", params: { id } })} /></>;
}
