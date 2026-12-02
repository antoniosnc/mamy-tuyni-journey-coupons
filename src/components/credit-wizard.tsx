import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClasBadge, Money } from "@/components/bits";
import { ScheduleTable } from "@/components/schedule-table";
import { cn } from "@/lib/utils";
import { useDb, useSesion } from "@/lib/store";
import { crearCredito, nombreCliente, previewSchedule } from "@/lib/actions";
import { clientesVisibles } from "@/lib/demo-access";
import { productosActivos } from "@/lib/productos";
import { esCreditoPropio } from "@/lib/usuarios";
import { findRate, fmtMoney, TODAY, type Modalidad, type ProductoId } from "@/lib/finance";

const PASOS = ["Cliente", "Producto", "Monto", "Cuotas", "Modalidad", "Recuperador", "Cronograma", "Guardar"];

export function CreditWizard({ propuestoPor, onSaved, clienteInicial }: { propuestoPor: string | null; onSaved: (id: string) => void; clienteInicial?: string | undefined }) {
  const db = useDb();
  const sesion = useSesion();
  const inicial = clienteInicial && clientesVisibles(db, sesion).some((c) => c.id === clienteInicial && c.activo) ? clienteInicial : null;
  const [paso, setPaso] = useState(inicial ? 1 : 0);
  const [q, setQ] = useState("");
  const [clienteId, setClienteId] = useState<string | null>(inicial);
  const [prod, setProd] = useState<ProductoId | null>(null);
  const [montoTxt, setMontoTxt] = useState("");
  const [nTxt, setNTxt] = useState("");
  const [modalidad, setModalidad] = useState<Modalidad>("todos");
  const [rec, setRec] = useState<string | null>(propuestoPor);
  const [desembolso, setDesembolso] = useState(TODAY);

  const activos = productosActivos(db);
  const p = activos.find((x) => x.id === prod);
  const monto = Number(montoTxt);
  const rango = p && monto ? findRate(p.rangos, monto) : null;
  const n = Number(nTxt);
  const nOk = !!p && Number.isInteger(n) && n >= p.minCuotas && n <= p.maxCuotas;
  const cliente = db.clientes.find((c) => c.id === clienteId);
  const lista = clientesVisibles(db, sesion).filter((c) => c.activo && `${c.dni} ${c.nombres} ${c.apellidos} ${c.celular}`.toLowerCase().includes(q.toLowerCase()));

  const cuotas = useMemo(
    () => (p && rango && nOk ? previewSchedule(db, { producto: p.id, monto, tea: rango.tea, nCuotas: n, modalidad, desembolso }) : []),
    [db, p, rango, nOk, monto, n, modalidad, desembolso],
  );

  const recOk = !!rec && !!clienteId && !esCreditoPropio(db, rec, clienteId);
  const puede = [!!clienteId, !!p, !!rango, nOk, !!p, recOk && !!p, cuotas.length > 0 && recOk, !!p && !!rango && nOk && recOk][paso];

  const guardar = () => {
    if (!clienteId || !p || !rango || !rec) return;
    try {
      const id = crearCredito({ clienteId, producto: p.id, monto, tea: rango.tea, nCuotas: n, modalidad, recuperadorId: rec, desembolso }, propuestoPor);
      toast.success(propuestoPor ? `Crédito ${id} enviado para aprobación` : `Crédito ${id} creado`);
      onSaved(id);
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo crear el crédito"); }
  };

  const opt = (sel: boolean) => cn(sel && "border-primary bg-primary/5");

  return (
    <div>
      <div className="mb-5 flex gap-1">
        {PASOS.map((s, i) => <div key={s} className={cn("h-1.5 flex-1 rounded-full", i <= paso ? "bg-primary" : "bg-muted")} />)}
      </div>
      <p className="text-xs font-semibold text-primary uppercase">Paso {paso + 1} de {PASOS.length}</p>
      <h2 className="mb-4 text-xl font-bold">{PASOS[paso]}</h2>

      {paso === 0 && (
        <div className="space-y-3">
          <div className="relative"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input className="h-12 pl-9" placeholder="Buscar por DNI, nombre o celular" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="grid gap-2 sm:grid-cols-2">
            {lista.map((c) => (
              <Button variant="choice" key={c.id} className={opt(c.id === clienteId)} onClick={() => setClienteId(c.id)}>
                <div className="flex flex-wrap items-start justify-between gap-2"><p className="truncate font-semibold">{nombreCliente(c)}</p><ClasBadge c={c.clasificacion} /></div>
                <p className="text-sm text-muted-foreground">DNI {c.dni} · {c.negocio}</p>
              </Button>
            ))}
          </div>
        </div>
      )}

      {paso === 1 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {!activos.length && <p className="text-sm text-muted-foreground">No hay productos activos.</p>}
          {activos.map((x) => (
            <Button variant="choice" key={x.id} className={opt(x.id === prod)} onClick={() => { setProd(x.id); setNTxt(""); }}>
              <p className="text-lg font-bold">{x.nombre}</p>
              <p className="text-sm text-muted-foreground">Pago cada {x.periodo} {x.periodo === 1 ? "día" : "días"}</p>
              <p className="mt-2 text-xs text-muted-foreground">{x.minCuotas} a {x.maxCuotas} cuotas · TEA desde {Math.min(...x.rangos.map((r) => r.tea)) * 100}%</p>
            </Button>
          ))}
        </div>
      )}

      {paso === 2 && p && (
        <div className="max-w-md space-y-3">
          <label className="text-sm font-medium" htmlFor="monto">Monto del préstamo (S/)</label>
          <Input id="monto" inputMode="decimal" className="h-14 text-2xl font-bold" value={montoTxt} onChange={(e) => setMontoTxt(e.target.value.replace(/[^\d.]/g, ""))} placeholder="5000" />
          {montoTxt && (rango ? (
            <div className="rounded-xl bg-success/10 p-4 text-success"><p className="text-sm">Tasa que corresponde</p><p className="text-2xl font-bold">TEA {(rango.tea * 100).toFixed(0)}%</p><p className="text-xs">Rango {fmtMoney(rango.min)} a {fmtMoney(rango.max)}</p></div>
          ) : (
            <div className="rounded-xl bg-danger/10 p-4 text-sm font-medium text-danger">Monto fuera de rango. Debe estar entre {fmtMoney(p.rangos[0]?.min ?? 0)} y {fmtMoney(p.rangos.at(-1)?.max ?? 0)}.</div>
          ))}
          <div className="text-xs text-muted-foreground">
            {p.rangos.map((r) => <p key={r.min}>{fmtMoney(r.min)} – {fmtMoney(r.max)}: {(r.tea * 100).toFixed(0)}%</p>)}
          </div>
        </div>
      )}

      {paso === 3 && p && (
        <div className="max-w-md space-y-3">
          <label className="text-sm font-medium" htmlFor="ncuotas">Número de cuotas ({p.minCuotas} a {p.maxCuotas})</label>
          <Input id="ncuotas" inputMode="numeric" className="h-14 text-2xl font-bold" value={nTxt} onChange={(e) => setNTxt(e.target.value.replace(/\D/g, ""))} />
          {nTxt && !nOk && <p className="text-sm font-medium text-danger">Ingresa entre {p.minCuotas} y {p.maxCuotas} cuotas.</p>}
          <label className="block pt-2 text-sm font-medium" htmlFor="desembolso">Fecha de desembolso</label>
          <Input id="desembolso" type="date" className="h-12" value={desembolso} onChange={(e) => e.target.value && setDesembolso(e.target.value)} />
        </div>
      )}

      {paso === 4 && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="choice" className={opt(modalidad === "todos")} onClick={() => setModalidad("todos")}><p className="font-bold">Cobra todos los días</p><p className="text-sm text-muted-foreground">Incluye domingos y feriados</p></Button>
          <Button variant="choice" className={opt(modalidad === "sin_domingos")} onClick={() => setModalidad("sin_domingos")}><p className="font-bold">No cobra domingos ni feriados</p><p className="text-sm text-muted-foreground">El vencimiento pasa al siguiente día hábil</p></Button>
        </div>
      )}

      {paso === 5 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {db.recuperadores.filter((r) => r.activo && !!clienteId && !esCreditoPropio(db, r.id, clienteId)).map((r) => (
            <Button variant="choice" key={r.id} className={opt(rec === r.id)} onClick={() => setRec(r.id)}><p className="font-bold">{r.nombre}</p><p className="text-sm text-muted-foreground">Cel. {r.celular}</p></Button>
          ))}
        </div>
      )}

      {paso === 6 && <ScheduleTable cuotas={cuotas} />}

      {paso === 7 && cliente && p && rango && (
        <div className="max-w-lg space-y-2 rounded-xl border bg-card p-5 text-sm">
          {[
            ["Cliente", nombreCliente(cliente)], ["Producto", p.nombre], ["Monto", fmtMoney(monto)], ["TEA", `${(rango.tea * 100).toFixed(0)}%`],
            ["Cuotas", `${n} de ${fmtMoney(cuotas[0]?.cuota ?? 0)}`], ["Modalidad", modalidad === "todos" ? "Cobra todos los días" : "No cobra domingos ni feriados"],
            ["Recuperador", db.recuperadores.find((r) => r.id === rec)?.nombre ?? ""], ["Total a pagar", fmtMoney(cuotas.reduce((s, c) => s + c.cuota, 0))],
          ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b pb-2 last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-semibold">{v}</span></div>)}
          {propuestoPor && <p className="pt-2 text-xs text-muted-foreground">El crédito quedará en estado “Por aprobar” hasta que el prestamista lo revise.</p>}
        </div>
      )}

      <div className="sticky bottom-20 mt-6 flex gap-3 md:bottom-4">
        {paso > 0 && <Button variant="outline" size="lg" className="h-12 flex-1 sm:flex-none" onClick={() => setPaso(paso - 1)}><ChevronLeft /> Atrás</Button>}
        {paso < 7 ? (
          <Button size="lg" className="h-12 flex-1 sm:flex-none" disabled={!puede} onClick={() => setPaso(paso + 1)}>Siguiente <ChevronRight /></Button>
        ) : (
          <Button size="lg" className="h-12 flex-1 sm:flex-none" disabled={!puede} onClick={guardar}><Check /> {propuestoPor ? "Enviar propuesta" : "Guardar crédito"}</Button>
        )}
      </div>
      {cuotas.length > 0 && paso < 6 && paso > 2 && <p className="mt-3 text-sm text-muted-foreground">Cuota estimada: <Money v={cuotas[0]?.cuota ?? 0} className="font-semibold text-foreground" /></p>}
    </div>
  );
}
