import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditWizard } from "@/components/credit-wizard";
import { PageHeader } from "@/components/bits";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/nuevo-credito")({
  head: () => pageHead("Nuevo crédito", "Asistente para crear un crédito con su cronograma."),
  component: Nuevo,
});

function Nuevo() {
  const nav = useNavigate();
  return (
    <>
      <PageHeader title="Nuevo crédito" />
      <CreditWizard propuestoPor={null} onSaved={(id) => void nav({ to: "/p/creditos/$id", params: { id } })} />
    </>
  );
}
