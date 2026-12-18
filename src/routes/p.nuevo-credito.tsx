import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditWizard } from "@/components/credit-wizard";
import { Empty, PageHeader } from "@/components/bits";
import { BarraInterna } from "@/components/interaccion";
import { useDb, useSesion } from "@/lib/store";
import { bloqueoEditarAnular, bloqueoRenovar } from "@/lib/creditos";
import { pageHead } from "@/lib/head";

type S = { cliente?: string | undefined; editar?: string | undefined; renovar?: string | undefined };
export const Route = createFileRoute("/p/nuevo-credito")({
  head: () => pageHead("Nuevo crédito", "Asistente para crear, editar o renovar un crédito con su cronograma."),
  validateSearch: (s: Record<string, unknown>): S => {
    const o: S = {};
    for (const k of ["cliente", "editar", "renovar"] as const) if (typeof s[k] === "string") o[k] = s[k];
    return o;
  },
  component: Nuevo,
});

function Nuevo() {
  const nav = useNavigate();
  const db = useDb();
  const sesion = useSesion();
  const { cliente, editar, renovar } = Route.useSearch();
  const ed = editar ? db.creditos.find((c) => c.id === editar) : undefined;
  const rn = renovar ? db.creditos.find((c) => c.id === renovar) : undefined;
  const titulo = ed ? `Editar crédito ${ed.id}` : rn ? `Renovar crédito ${rn.id}` : "Nuevo crédito";
  const bloqueo = editar ? (ed ? bloqueoEditarAnular(ed, sesion) : "Crédito no encontrado") : renovar ? (rn ? bloqueoRenovar(db, rn) : "Crédito no encontrado") : null;
  return (
    <>
      <BarraInterna volver={{ to: "/p/creditos" }} migas={[{ label: "Créditos", link: { to: "/p/creditos" } }, { label: titulo }]} />
      <PageHeader title={titulo} />
      {bloqueo ? <Empty text={bloqueo} /> : (
        <CreditWizard key={`${cliente ?? ""}|${editar ?? ""}|${renovar ?? ""}`} clienteInicial={cliente} editar={ed} renovar={rn} propuestoPor={null} onCancel={() => void nav({ to: "/p/creditos" })} onSaved={(id) => void nav({ to: "/p/creditos/$id", params: { id } })} />
      )}
    </>
  );
}
