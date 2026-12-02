import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditWizard } from "@/components/credit-wizard";
import { PageHeader } from "@/components/bits";
import { useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/proponer")({ head: () => pageHead("Proponer crédito", "Envía una propuesta de crédito al prestamista."), component: Proponer });
function Proponer() { const s = useSesion(); const nav = useNavigate(); return <><PageHeader title="Proponer crédito" /><CreditWizard propuestoPor={s?.id ?? "r1"} onSaved={() => void nav({ to: "/r" })} /></>; }
