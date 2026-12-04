import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "@/components/cliente-form";
import { BarraInterna } from "@/components/interaccion";
import { PageHeader } from "@/components/bits";
import { useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/r/clientes/nuevo")({ head: () => pageHead("Nuevo cliente", "Registro con DNI, fotos y ubicación."), component: NuevoCliente });
function NuevoCliente() {
  const nav = useNavigate();
  const s = useSesion();
  return <><BarraInterna volver={{ to: "/r/clientes" }} migas={[{ label: "Clientes", link: { to: "/r/clientes" } }, { label: "Nuevo cliente" }]} /><PageHeader title="Nuevo cliente" /><ClienteForm onCancel={() => void nav({ to: "/r/clientes" })} registradoPor={s?.id ?? null} fichaBase="/r/clientes/$id" onSaved={(id) => void nav({ to: "/r/clientes/$id", params: { id } })} /></>;
}
