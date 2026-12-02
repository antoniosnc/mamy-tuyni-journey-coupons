import { createFileRoute } from "@tanstack/react-router";
import { ClientesLista } from "@/components/clientes-lista";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/clientes/")({
  head: () => pageHead("Clientes", "Busca, registra y mantén la ficha de tus clientes."),
  component: () => <ClientesLista perfil="p" />,
});
