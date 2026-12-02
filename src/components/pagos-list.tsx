import { Empty, Money } from "@/components/bits";
import { Paginacion, usePaginacion } from "@/components/paginacion";
import { fmtDate } from "@/lib/finance";
import type { Pago } from "@/lib/types";
import { cn } from "@/lib/utils";

const est = { aplicado: ["Aplicado", "bg-success/15 text-success"], por_validar: ["Por validar", "bg-warning/20 text-warning-foreground"], rechazado: ["Rechazado", "bg-danger/12 text-danger"], anulado: ["Anulado", "bg-muted text-muted-foreground"] } as const;

export function PagosList({ pagos }: { pagos: Pago[] }) {
  const orden = pagos.slice().sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`));
  const { visibles, props } = usePaginacion(orden);
  if (pagos.length === 0) return <Empty text="Aún no hay pagos registrados" />;
  return (
    <><div className="divide-y rounded-xl border bg-card">
      {visibles.map((p) => (
        <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 text-sm">
          <div className="min-w-0">
            <p className="font-medium">{fmtDate(p.fecha)} · {p.hora} · {p.metodo === "efectivo" ? "Efectivo" : "Voucher"}</p>
            <p className="truncate text-muted-foreground">{p.aplicaciones.length ? `Cuotas ${p.aplicaciones.map((a) => a.n).join(", ")}` : "Sin aplicar"}{p.mora > 0 ? ` · Mora S/ ${p.mora.toFixed(2)}` : ""}{p.motivoRechazo ? ` · ${p.motivoRechazo}` : ""}</p>
          </div>
          <div className="text-right"><Money v={p.monto} className="font-semibold" /><p><span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", est[p.estado][1])}>{est[p.estado][0]}</span></p></div>
        </div>
      ))}
    </div><Paginacion {...props} /></>
  );
}
