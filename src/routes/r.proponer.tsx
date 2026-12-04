import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CreditWizard } from "@/components/credit-wizard";
import { CreditoAcciones } from "@/components/credito-acciones";
import { Empty, EstadoBadge, Money, PageHeader } from "@/components/bits";
import { BarraInterna } from "@/components/interaccion";
import { useDb, useSesion } from "@/lib/store";
import { nombreCliente } from "@/lib/actions";
import { bloqueoEditarAnular } from "@/lib/creditos";
import { pageHead } from "@/lib/head";

type S = { cliente?: string | undefined; editar?: string | undefined };
export const Route = createFileRoute("/r/proponer")({
  head: () => pageHead("Proponer crédito", "Envía una propuesta de crédito al prestamista."),
  validateSearch: (s: Record<string, unknown>): S => {
    const o: S = {};
    for (const k of ["cliente", "editar"] as const) if (typeof s[k] === "string") o[k] = s[k];
    return o;
  },
  component: Proponer,
});

function Proponer() {
  const s = useSesion();
  const db = useDb();
  const nav = useNavigate();
  const { cliente, editar } = Route.useSearch();
  const ed = editar ? db.creditos.find((c) => c.id === editar) : undefined;
  const bloqueo = editar ? (ed ? bloqueoEditarAnular(ed, s) : "Crédito no encontrado") : null;
  const mias = db.creditos.filter((c) => c.estado === "por_aprobar" && c.propuestoPor === s?.id);
  const titulo = ed ? `Editar crédito ${ed.id}` : "Proponer crédito";
  return (
    <>
      <BarraInterna volver={{ to: "/r" }} migas={[{ label: "Mi ruta", link: { to: "/r" } }, { label: titulo }]} />
      <PageHeader title={titulo} />
      {bloqueo ? <Empty text={bloqueo} /> : (
        <CreditWizard key={`${cliente ?? ""}|${editar ?? ""}`} clienteInicial={cliente} editar={ed} propuestoPor={s?.id ?? "r1"} onCancel={() => void nav({ to: "/r" })} onSaved={() => void nav({ to: "/r" })} />
      )}
      {!ed && mias.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-semibold">Mis propuestas por aprobar</h2>
          <div className="divide-y rounded-xl border bg-card">
            {mias.map((c) => (
              <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:flex sm:justify-between">
                <div className="min-w-0"><p className="font-semibold">{c.id} <EstadoBadge e={c.estado} /></p><p className="truncate text-sm">{nombreCliente(db.clientes.find((x) => x.id === c.clienteId))} · <Money v={c.monto} /></p></div>
                <CreditoAcciones c={c} perfil="r" ver={false} />
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
