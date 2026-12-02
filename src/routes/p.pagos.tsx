import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/bits";
import { RegistrarPago } from "@/components/registrar-pago";
import { HistorialPagos } from "@/components/historial-pagos";
import { VouchersValidar } from "@/components/vouchers-validar";
import { useDb } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { cn } from "@/lib/utils";

type Tab = "registrar" | "historial" | "vouchers";
export const Route = createFileRoute("/p/pagos")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; credito?: string } => ({
    ...(s["tab"] === "historial" || s["tab"] === "vouchers" || s["tab"] === "registrar" ? { tab: s["tab"] } : {}),
    ...(typeof s["credito"] === "string" ? { credito: s["credito"] } : {}),
  }),
  head: () => pageHead("Pagos", "Registra pagos, revisa el historial y valida vouchers."),
  component: Pagos,
});

function Pagos() {
  const { tab = "registrar", credito } = Route.useSearch(); const db = useDb();
  const pend = db.pagos.filter((p) => p.estado === "por_validar").length;
  const tabs: [Tab, string][] = [["registrar", "Registrar pago"], ["historial", "Historial"], ["vouchers", "Vouchers por validar"]];
  return <><PageHeader title="Pagos" />
    <nav aria-label="Secciones de pagos" className="mb-5 flex gap-1 overflow-x-auto border-b">{tabs.map(([k, l]) => <Link key={k} to="/p/pagos" search={{ tab: k }} className={cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium", tab === k ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>{l}{k === "vouchers" && <span className="rounded-full bg-warning/25 px-2 text-xs font-semibold text-warning-foreground">{pend}</span>}</Link>)}</nav>
    {tab === "registrar" && <RegistrarPago key={credito ?? ""} perfil="p" creditoInicial={credito} />}
    {tab === "historial" && <HistorialPagos />}
    {tab === "vouchers" && <VouchersValidar />}
  </>;
}
