import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/bits";
import { RegistrarPago } from "@/components/registrar-pago";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/r/cobrar")({
  validateSearch: (s: Record<string, unknown>): { credito?: string } => typeof s["credito"] === "string" ? { credito: s["credito"] } : {},
  head: () => pageHead("Registrar pago", "Registra un pago en efectivo o con voucher."), component: Cobrar,
});
function Cobrar() {
  const { credito } = Route.useSearch();
  return <><PageHeader title="Registrar pago" /><RegistrarPago key={credito ?? ""} perfil="r" creditoInicial={credito} /></>;
}
