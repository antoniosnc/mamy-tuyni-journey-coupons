import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditWizard } from "@/components/credit-wizard";
import { PageHeader } from "@/components/bits";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/nuevo-credito")({
  head: () => pageHead("Nuevo crédito", "Asistente para crear un crédito con su cronograma."),
  validateSearch: (s: Record<string, unknown>): { cliente?: string | undefined } => (typeof s["cliente"] === "string" ? { cliente: s["cliente"] } : {}),
  component: Nuevo,
});

function Nuevo() {
  const nav = useNavigate();
  const { cliente } = Route.useSearch();
  return (
    <>
      <PageHeader title="Nuevo crédito" />
      <CreditWizard key={cliente ?? ""} clienteInicial={cliente} propuestoPor={null} onSaved={(id) => void nav({ to: "/p/creditos/$id", params: { id } })} />
    </>
  );
}
