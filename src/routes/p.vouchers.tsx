import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/bits";
import { VouchersValidar } from "@/components/vouchers-validar";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/p/vouchers")({ head: () => pageHead("Vouchers por validar", "Valida comprobantes y aplica pagos a los créditos."), component: () => <><PageHeader title="Vouchers por validar" /><VouchersValidar /></> });
