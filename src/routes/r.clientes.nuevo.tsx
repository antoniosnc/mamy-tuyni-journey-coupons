import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "@/components/cliente-form";
import { PageHeader } from "@/components/bits";
import { useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/r/clientes/nuevo")({ head: () => pageHead("Nuevo cliente", "Registro con DNI, fotos y ubicación."), component: NuevoCliente });
function NuevoCliente() {
  const nav = useNavigate();
  const s = useSesion();
  return <><PageHeader title="Nuevo cliente" /><ClienteForm registradoPor={s?.id ?? null} fichaBase="/r/clientes/$id" onSaved={(id) => void nav({ to: "/r/clientes/$id", params: { id } })} /></>;
}
