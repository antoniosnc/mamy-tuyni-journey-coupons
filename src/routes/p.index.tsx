import { createFileRoute, Link } from "@tanstack/react-router";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, Banknote, Briefcase, ChevronRight, Clock, TrendingUp } from "lucide-react";
import { Card, clasLabel, Money, PageHeader, Stat } from "@/components/bits";
import { useDb } from "@/lib/store";
import { infoCredito, nombreCliente, nombreRec } from "@/lib/actions";
import { fmtDate, fmtMoney, round2, TODAY, type Clasificacion } from "@/lib/finance";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/p/")({
  head: () => pageHead("Panel de control", "Resumen de cartera, cobranza y pendientes."),
  component: Panel,
});

function Panel() {
  const db = useDb();
  const vig = db.creditos.filter((c) => c.estado === "vigente");
  const cobradoHoy = round2(db.pagos.filter((p) => p.fecha === TODAY && p.estado === "aplicado").reduce((s, p) => s + p.monto, 0));
  const programado = round2(vig.flatMap((c) => c.cuotas).filter((q) => q.fecha === TODAY).reduce((s, q) => s + q.cuota, 0));
  const infos = vig.map((c) => infoCredito(db, c));
  const cartera = round2(infos.reduce((s, i) => s + i.saldo, 0));
  const vencidas = infos.flatMap((i) => i.deuda.vencidas);
  const montoVenc = round2(infos.reduce((s, i) => s + i.deuda.montoVencido, 0));
  const pendiente = round2(infos.reduce((s, i) => s + i.deuda.total, 0));
  const mes = TODAY.slice(0, 7);
  const pm = db.pagos.filter((p) => p.estado === "aplicado" && p.fecha.startsWith(mes));
  const utilidad = round2(pm.reduce((s, p) => s + p.interes + p.mora + (p.comision ?? 0), 0));
  const chart = (["normal", "potencial", "perdida"] as Clasificacion[]).map((c, i) => ({ name: clasLabel(c), value: db.clientes.filter((x) => x.clasificacion === c).length, fill: `var(--chart-${i + 1})` }));
  const porAprobar = db.creditos.filter((c) => c.estado === "por_aprobar");
  const vouchers = db.pagos.filter((p) => p.estado === "por_validar");
  const cierres = db.cierres.filter((c) => c.estado === "abierto");
  const conInfo = vig.map((c, k) => ({ c, i: infos[k], cli: nombreCliente(db.clientes.find((x) => x.id === c.clienteId)) }));
  const topAtraso = conInfo.filter((r) => r.i && r.i.atraso > 0).sort((a, b) => (b.i?.atraso ?? 0) - (a.i?.atraso ?? 0)).slice(0, 10);
  const topSaldo = conInfo.slice().sort((a, b) => (b.i?.saldo ?? 0) - (a.i?.saldo ?? 0)).slice(0, 10);
  const pct = programado ? Math.min(100, Math.round((cobradoHoy / programado) * 100)) : 0;

  return (
    <>
      <PageHeader title="Panel de control" sub={`Hoy, ${fmtDate(TODAY)}`} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <p className="text-sm font-medium text-muted-foreground">Cobranza del día</p>
          <p className="mt-2 text-2xl font-bold"><Money v={cobradoHoy} /> <span className="text-sm font-medium text-muted-foreground">de {fmtMoney(programado)}</span></p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
          <p className="mt-1 text-xs text-muted-foreground">{pct}% de lo programado</p>
        </Card>
        <Stat label="Cartera activa" value={<Money v={cartera} />} hint={`${vig.length} créditos vigentes`} icon={<Briefcase />} />
        <Stat label="Cuotas vencidas" value={vencidas.length} hint={<>Monto <Money v={montoVenc} /></>} tone="danger" icon={<AlertTriangle />} />
        <Stat label="Pendiente de cobro" value={<Money v={pendiente} />} hint="Vencido + mora + cuotas de hoy" tone="warning" icon={<Clock />} />
        <Stat label="Utilidad del mes" value={<Money v={utilidad} />} hint={<>Intereses <Money v={pm.reduce((s, p) => s + p.interes, 0)} /> · Mora <Money v={pm.reduce((s, p) => s + p.mora, 0)} /></>} tone="success" icon={<TrendingUp />} />
        <Stat label="Clientes" value={db.clientes.length} hint={`${db.recuperadores.filter((r) => r.activo).length} recuperadores activos`} icon={<Banknote />} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <h2 className="font-semibold">Clientes por clasificación</h2>
          <div className="mt-3 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} width={28} tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="value" name="Clientes" radius={[8, 8, 0, 0]}>{chart.map((c) => <Cell key={c.name} fill={c.fill} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold">Pendientes</h2>
          <div className="mt-3 space-y-4">
            <Pend titulo="Créditos por aprobar" n={porAprobar.length} to="/p/aprobacion" items={porAprobar.map((c) => `${c.id} · ${nombreCliente(db.clientes.find((x) => x.id === c.clienteId))} · ${fmtMoney(c.monto)}`)} />
            <Pend titulo="Vouchers por validar" n={vouchers.length} to="/p/vouchers" items={vouchers.map((p) => `${p.creditoId} · ${fmtMoney(p.monto)} · ${nombreRec(db, p.recuperadorId)}`)} />
            <Pend titulo="Cierres de caja abiertos" n={cierres.length} to="/p/cierres" items={cierres.map((c) => `${nombreRec(db, c.recuperadorId)} · ${fmtDate(c.fecha)} · ${fmtMoney(c.entregado)}`)} />
          </div>
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Top 10 con más atraso</h2><Link to="/p/morosidad" className="flex shrink-0 items-center text-sm font-medium text-primary">Ver todos <ChevronRight className="size-4" /></Link></div>
          <table className="mt-3 w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Cliente</th><th className="py-2 text-right">Atraso</th><th className="py-2 text-right">Vencido</th></tr></thead>
            <tbody className="divide-y">{topAtraso.map(({ c, i, cli }) => <tr key={c.id}><td className="py-2 pr-2">{cli}</td><td className="py-2 text-right font-semibold whitespace-nowrap text-danger">{i?.atraso} días</td><td className="py-2 pl-2 text-right"><Money v={i?.deuda.montoVencido ?? 0} /></td></tr>)}</tbody></table>
          {!topAtraso.length && <p className="text-sm text-muted-foreground">Sin créditos con atraso</p>}
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Top 10 saldos más altos</h2><Link to="/p/creditos" className="flex shrink-0 items-center text-sm font-medium text-primary">Ver todos <ChevronRight className="size-4" /></Link></div>
          <table className="mt-3 w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Cliente</th><th className="py-2">Crédito</th><th className="py-2 text-right">Saldo</th></tr></thead>
            <tbody className="divide-y">{topSaldo.map(({ c, i, cli }) => <tr key={c.id}><td className="py-2 pr-2">{cli}</td><td className="py-2 pr-2 whitespace-nowrap"><Link to="/p/creditos/$id" params={{ id: c.id }} className="text-primary">{c.id}</Link></td><td className="py-2 text-right"><Money v={i?.saldo ?? 0} /></td></tr>)}</tbody></table>
        </Card>
      </div>
    </>
  );
}

function Pend({ titulo, n, to, items }: { titulo: string; n: number; to: "/p/aprobacion" | "/p/vouchers" | "/p/cierres"; items: string[] }) {
  return (
    <div>
      <Link to={to} className="flex items-center justify-between rounded-lg py-1 font-medium hover:text-primary">
        <span>{titulo} <span className="ml-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{n}</span></span>
        <ChevronRight className="size-4" />
      </Link>
      <ul className="mt-1 space-y-1 text-sm text-muted-foreground">{items.slice(0, 3).map((i) => <li key={i} className="truncate">• {i}</li>)}{n === 0 && <li>Nada pendiente</li>}</ul>
    </div>
  );
}
