import { Bar, BarChart, CartesianGrid, Rectangle, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from "recharts";
import { fmtMoney } from "@/lib/finance";
import type { UtilidadMes } from "@/lib/reportes";

/**
 * Componentes de la utilidad, de abajo hacia arriba. Colores categóricos validados para daltonismo
 * (azul, naranja, aguamarina). Como dos no llegan a 3:1 de contraste con el fondo, la tabla del reporte
 * sigue debajo del gráfico con los montos.
 */
const SERIES = [
  { key: "intereses", label: "Intereses", color: "#257de0" },
  { key: "mora", label: "Mora", color: "#f47230" },
  { key: "comisiones", label: "Comisiones", color: "#00b894" },
] as const;
type Clave = (typeof SERIES)[number]["key"];

/** Segmento más alto con monto de cada mes: solo ese lleva las esquinas redondeadas. */
const tope = (m: UtilidadMes): Clave | null => [...SERIES].reverse().find((s) => m[s.key] > 0)?.key ?? null;

function Detalle({ active, payload }: TooltipProps<number, string>) {
  const m = payload?.[0]?.payload as UtilidadMes | undefined;
  if (!active || !m) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 font-semibold">{m.etiqueta} {m.mes.slice(0, 4)}</p>
      {SERIES.map((s) => (
        <p key={s.key} className="flex items-center gap-2">
          <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
          <span className="text-muted-foreground">{s.label}</span>
          <span className="ml-auto pl-4 tabular-nums">{fmtMoney(m[s.key])}</span>
        </p>
      ))}
      <p className="mt-1 flex border-t pt-1 font-semibold"><span>Utilidad</span><span className="ml-auto pl-4 tabular-nums">{fmtMoney(m.utilidad)}</span></p>
    </div>
  );
}

export function GraficoUtilidad({ meses, anio }: { meses: UtilidadMes[]; anio: string }) {
  const total = meses.reduce((s, m) => s + m.utilidad, 0);
  if (total <= 0) return <p className="mb-4 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">No hay utilidad cobrada en {anio}.</p>;
  return (
    <figure className="mb-4 rounded-lg border bg-card p-4">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold">Utilidad por mes · {anio}</span>
        <span className="text-sm text-muted-foreground">Total del año: <span className="font-semibold text-foreground">{fmtMoney(total)}</span></span>
      </figcaption>
      <ul className="mb-2 flex flex-wrap gap-4 text-xs text-muted-foreground" aria-label="Leyenda">
        {SERIES.map((s) => <li key={s.key} className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ background: s.color }} />{s.label}</li>)}
      </ul>
      <div className="h-64" role="img" aria-label={`Gráfico de barras de la utilidad por mes de ${anio}; los montos están en la tabla de abajo`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={meses} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="25%">
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="etiqueta" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={{ stroke: "var(--border)" }} interval="preserveStartEnd" minTickGap={6} />
            <YAxis width={56} tick={{ fontSize: 12, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickFormatter={(v: number) => v.toLocaleString("en-US")} />
            <Tooltip content={<Detalle />} cursor={{ fill: "var(--muted)", opacity: 0.6 }} />
            {SERIES.map((s) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} stackId="u" fill={s.color} stroke="var(--card)" strokeWidth={2} isAnimationActive={false}
                shape={(p: unknown) => { const props = p as React.ComponentProps<typeof Rectangle> & { payload: UtilidadMes }; return <Rectangle {...props} radius={tope(props.payload) === s.key ? [4, 4, 0, 0] : 0} />; }} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
