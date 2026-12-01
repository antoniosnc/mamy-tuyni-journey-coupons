import { CuotaBadge, Money } from "@/components/bits";
import { estadoCuota, fmtDate, type Cuota } from "@/lib/finance";

export function ScheduleTable({ cuotas, estados = false }: { cuotas: Cuota[]; estados?: boolean }) {
  const tot = cuotas.reduce((a, c) => ({ capital: a.capital + c.capital, interes: a.interes + c.interes, cuota: a.cuota + c.cuota }), { capital: 0, interes: 0, cuota: 0 });
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[560px] text-sm">
        <thead className="bg-muted/60 text-left text-xs text-muted-foreground uppercase">
          <tr>
            <th className="px-3 py-2">N.º</th><th className="px-3 py-2">Fecha</th><th className="px-3 py-2 text-right">Días</th>
            <th className="px-3 py-2 text-right">Saldo</th><th className="px-3 py-2 text-right">Capital</th><th className="px-3 py-2 text-right">Interés</th>
            <th className="px-3 py-2 text-right">Cuota</th>{estados && <th className="px-3 py-2">Estado</th>}
          </tr>
        </thead>
        <tbody className="divide-y">
          {cuotas.map((c) => (
            <tr key={c.n}>
              <td className="px-3 py-2 font-medium">{c.n}</td><td className="px-3 py-2">{fmtDate(c.fecha)}</td>
              <td className="px-3 py-2 text-right tabular-nums">{c.dias}</td>
              <td className="px-3 py-2 text-right"><Money v={c.saldo} /></td><td className="px-3 py-2 text-right"><Money v={c.capital} /></td>
              <td className="px-3 py-2 text-right"><Money v={c.interes} /></td><td className="px-3 py-2 text-right font-semibold"><Money v={c.cuota} /></td>
              {estados && <td className="px-3 py-2"><CuotaBadge e={estadoCuota(c)} /></td>}
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-muted/40 font-semibold">
          <tr><td className="px-3 py-2" colSpan={4}>Totales</td><td className="px-3 py-2 text-right"><Money v={tot.capital} /></td><td className="px-3 py-2 text-right"><Money v={tot.interes} /></td><td className="px-3 py-2 text-right"><Money v={tot.cuota} /></td>{estados && <td />}</tr>
        </tfoot>
      </table>
    </div>
  );
}
