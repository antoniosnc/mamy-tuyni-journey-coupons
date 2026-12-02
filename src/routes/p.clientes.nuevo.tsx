import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "@/components/cliente-form";
import { PageHeader } from "@/components/bits";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/nuevo")({ head: () => pageHead("Nuevo cliente", "Registro con DNI, fotos y ubicación."), component: Nuevo });
function Nuevo() {
  const nav = useNavigate();
  return <><PageHeader title="Nuevo cliente" /><ClienteForm registradoPor={null} fichaBase="/p/clientes/$id" onSaved={(id) => void nav({ to: "/p/clientes/$id", params: { id } })} /></>;
}
