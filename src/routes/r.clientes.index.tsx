import { createFileRoute } from "@tanstack/react-router";
import { ClientesLista } from "@/components/clientes-lista";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/r/clientes/")({
  head: () => pageHead("Mis clientes", "Consulta tus clientes y registra nuevos clientes."),
  component: () => <ClientesLista perfil="r" />,
});
