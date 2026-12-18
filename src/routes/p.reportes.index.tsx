import { createFileRoute, redirect } from "@tanstack/react-router";
import { REPORTES } from "@/lib/reportes";

// "Reportes" es un grupo del menú: la ruta sola abre el primer reporte (Padrón de clientes)
export const Route = createFileRoute("/p/reportes/")({
  beforeLoad: () => {
    throw redirect({ to: "/p/reportes/$tipo", params: { tipo: REPORTES[0].slug }, replace: true });
  },
});
