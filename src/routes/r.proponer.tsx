import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditWizard } from "@/components/credit-wizard";
import { PageHeader } from "@/components/bits";
import { useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/proponer")({ head: () => pageHead("Proponer crédito", "Envía una propuesta de crédito al prestamista."),
  validateSearch: (s: Record<string, unknown>): { cliente?: string | undefined } => (typeof s["cliente"] === "string" ? { cliente: s["cliente"] } : {}),
  component: Proponer,
 });
function Proponer() { const s = useSesion(); const nav = useNavigate(); const { cliente } = Route.useSearch(); return <><PageHeader title="Proponer crédito" /><CreditWizard key={cliente ?? ""} clienteInicial={cliente} propuestoPor={s?.id ?? "r1"} onSaved={() => void nav({ to: "/r" })} /></>; }
