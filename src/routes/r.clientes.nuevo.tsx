import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "@/components/cliente-form";
import { PageHeader } from "@/components/bits";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/clientes/nuevo")({ head: () => pageHead("Registrar cliente", "Registro con DNI, fotos y ubicación."), component: NuevoCliente });
function NuevoCliente() { const nav = useNavigate(); return <><PageHeader title="Registrar cliente" /><ClienteForm onSaved={(id) => void nav({ to: "/r/clientes/$id", params: { id } })} /></>; }
