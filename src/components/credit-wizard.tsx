import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Loader2, Lock, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ClasBadge, Money } from "@/components/bits";
import { ConfirmDialog, useGuardando } from "@/components/interaccion";
import { ScheduleTable } from "@/components/schedule-table";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { cn, coincideBusqueda } from "@/lib/utils";
import { useDb, useSesion } from "@/lib/store";
import { condicionesCredito, crearCredito, editarCredito, nombreCliente, previewSchedule } from "@/lib/actions";
import { deudaRenovacion, minimoDesembolso } from "@/lib/creditos";
import type { Credito } from "@/lib/types";
import { clientesVisibles } from "@/lib/demo-access";
import { productosActivos } from "@/lib/productos";
import { esCreditoPropio } from "@/lib/usuarios";
import { findRate, fmtDate, fmtMoney, round2, TODAY, type Modalidad, type ProductoId } from "@/lib/finance";

const PASOS = ["Cliente", "Producto y monto", "Cuotas", "Modalidad", "Recuperador", "Cronograma", "Guardar"];
const fmtTea = (tea: number) => `${Number((tea * 100).toFixed(2))}%`;

export function CreditWizard({ propuestoPor, onSaved, onCancel, clienteInicial, editar, renovar }: { propuestoPor: string | null; onSaved: (id: string) => void; onCancel: () => void; clienteInicial?: string | undefined; editar?: Credito | undefined; renovar?: Credito | undefined }) {
  const db = useDb();
  const sesion = useSesion();
  const base = editar ?? renovar;
  const inicial = base ? base.clienteId : clienteInicial && clientesVisibles(db, sesion).some((c) => c.id === clienteInicial && c.activo) ? clienteInicial : null;
  const [paso, setPaso] = useState(editar || (inicial && !renovar) ? 1 : 0);
  const [q, setQ] = useState("");
  const [clienteId, setClienteId] = useState<string | null>(inicial);
  const [prod, setProd] = useState<ProductoId | null>(base?.producto ?? null);
  const [montoTxt, setMontoTxt] = useState(editar ? String(editar.monto) : "");
  const [nTxt, setNTxt] = useState(base ? String(base.nCuotas) : "");
  const [cuotasBorradas, setCuotasBorradas] = useState(false);
  const [montoFoco, setMontoFoco] = useState(false);
  const [modalidad, setModalidad] = useState<Modalidad>(base?.modalidad ?? "todos");
  const [rec, setRec] = useState<string | null>(base?.recuperadorId ?? propuestoPor);
  const [desembolso, setDesembolso] = useState(editar?.desembolso ?? TODAY);
  const [cancelarAbierto, setCancelarAbierto] = useState(false);
  const { guardando, ejecutar } = useGuardando();

  const pct = db.negocio.renovacionMinPct ?? 30;
  const deuda = useMemo(() => (renovar ? deudaRenovacion(renovar.cuotas, renovar.tea, condicionesCredito(db, renovar).tasaMora) : null), [db, renovar]);
  const minimo = deuda ? minimoDesembolso(deuda.total, pct) : 0;
  const [desTxt, setDesTxt] = useState(() => (minimo ? minimo.toFixed(2) : ""));
  const desNum = Number(desTxt) || 0;
  const desOk = !!deuda && desNum >= minimo && desNum > 0;
  const capitalRenov = deuda ? round2(deuda.total + desNum) : 0;

  const activos = productosActivos(db);
  const p = activos.find((x) => x.id === prod);
  const monto = renovar ? capitalRenov : Number(montoTxt) || 0;
  const rango = p && monto ? findRate(p.rangos, monto) : null;
  const n = Number(nTxt);
  const nOk = !!p && Number.isInteger(n) && n >= p.minCuotas && n <= p.maxCuotas;
  const cliente = db.clientes.find((c) => c.id === clienteId);
  const lista = clientesVisibles(db, sesion).filter((c) => c.activo && (coincideBusqueda(q, c.dni, c.nombres, c.apellidos, c.celular) || coincideBusqueda(q, c.apellidos, c.nombres)));
  const { visibles: clientesPagina, props: pagProps } = usePaginacion(lista, q);

  const cuotas = useMemo(
    () => (p && rango && nOk ? previewSchedule(db, { producto: p.id, monto, tea: rango.tea, nCuotas: n, modalidad, desembolso }) : []),
    [db, p, rango, nOk, monto, n, modalidad, desembolso],
  );

  const recOk = !!rec && !!clienteId && !esCreditoPropio(db, rec, clienteId);
  const puede = [renovar ? desOk : !!clienteId, !!p && !!rango, nOk, !!p, recOk && !!p, cuotas.length > 0 && recOk, !!p && !!rango && nOk && recOk][paso];
  const pasos = renovar ? ["Monto a desembolsar", ...PASOS.slice(1)] : PASOS;
  const ultimo = pasos.length - 1;
  const elegirProducto = (id: string) => {
    const np = activos.find((x) => x.id === id);
    setProd(np ? np.id : null);
    if (np && nTxt && (n < np.minCuotas || n > np.maxCuotas)) { setNTxt(""); setCuotasBorradas(true); }
  };
  const fmtNum = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const guardar = () => {
    if (!clienteId || !p || !rango || !rec) return;
    ejecutar(() => {
      try {
        if (editar) {
          editarCredito(editar.id, { producto: p.id, monto, tea: rango.tea, nCuotas: n, modalidad, recuperadorId: rec, desembolso }, sesion);
          toast.success(`Crédito ${editar.id} actualizado`);
          onSaved(editar.id);
          return;
        }
        const id = crearCredito({ clienteId, producto: p.id, monto, tea: rango.tea, nCuotas: n, modalidad, recuperadorId: rec, desembolso, renuevaDe: renovar?.id }, propuestoPor);
        toast.success(renovar ? `Renovación ${id} ${propuestoPor ? "enviada para aprobación" : "creada"}` : propuestoPor ? `Crédito ${id} enviado para aprobación` : `Crédito ${id} creado`);
        onSaved(id);
      } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo crear el crédito"); }
    });
  };

  const opt = (sel: boolean) => cn(sel && "border-primary bg-primary/5");
  const tituloCancelar = editar ? "¿Cancelar los cambios del crédito?" : renovar ? "¿Cancelar la renovación?" : "¿Cancelar el nuevo crédito?";

  return (
    <div>
      <div className="mb-5 flex gap-1.5" role="group" aria-label="Progreso">
        {pasos.map((s, i) =>
          i < paso ? (
            <button
              key={s}
              type="button"
              onClick={() => setPaso(i)}
              title={`Volver a: ${s}`}
              aria-label={`Ir al paso ${i + 1}: ${s}`}
              className="h-2 flex-1 rounded-full bg-primary transition-opacity hover:opacity-80"
            />
          ) : (
            <div key={s} aria-label={`Paso ${i + 1}: ${s}`} className={cn("h-2 flex-1 rounded-full", i === paso ? "bg-primary" : "bg-muted")} />
          ),
        )}
      </div>
      <p className="text-xs font-semibold text-primary uppercase">Paso {paso + 1} de {pasos.length}</p>
      <h2 className="mb-4 text-xl font-bold">{pasos[paso]}</h2>

      {paso === 0 && renovar && deuda && (
        <div className="max-w-xl space-y-4">
          <div className="rounded-xl border bg-card p-4 text-sm">
            <p className="text-muted-foreground">Cliente</p><p className="font-semibold">{nombreCliente(cliente)}</p>
            <p className="mt-2 text-muted-foreground">Crédito que se renueva</p><p className="font-semibold">{renovar.id} · Monto {fmtMoney(renovar.monto)}</p>
          </div>
          <div data-testid="deuda-actual" className="space-y-1.5 rounded-xl border bg-card p-4 text-sm">
            <p className="mb-1 font-semibold">Deuda actual al {fmtDate(TODAY)}</p>
            {([["Saldo de capital", deuda.capital], ["Interés compuesto a la fecha", deuda.interes], ["Mora", deuda.mora]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3"><span className="text-muted-foreground">{k}</span><span>{fmtMoney(v)}</span></div>)}
            <div className="flex justify-between gap-3"><span className="text-muted-foreground">Cuotas vencidas</span><span>{deuda.nVencidas} ({fmtMoney(deuda.montoVencido)}, ya incluidas arriba)</span></div>
            <div className="flex justify-between gap-3 border-t pt-2 text-base font-bold"><span>Deuda actual</span><span>{fmtMoney(deuda.total)}</span></div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="desembolso-renov">Monto a desembolsar (S/)</label>
            <Input id="desembolso-renov" inputMode="decimal" aria-invalid={!desOk} className={cn("h-14 text-2xl font-bold", !desOk && "border-danger text-danger")} value={desTxt}
              onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ""); if (/^\d*(\.\d{0,2})?$/.test(v)) setDesTxt(v); }} />
            <p className="text-xs text-muted-foreground">Es el dinero nuevo que recibe el cliente.</p>
            {!desOk && <p className="text-sm font-medium text-danger">El monto mínimo a desembolsar es {fmtMoney(minimo)} ({pct}% de la deuda actual)</p>}
          </div>
          <div className="rounded-xl bg-primary/5 p-4 text-sm">
            <p>Capital del nuevo crédito = Deuda actual + Monto a desembolsar</p>
            <p className="text-2xl font-bold text-primary">{fmtMoney(capitalRenov)}</p>
            <p className="text-muted-foreground">Mínimo: {fmtMoney(round2(deuda.total + minimo))}</p>
            <p className="font-medium">El cliente recibe en efectivo: {fmtMoney(desNum)}</p>
          </div>
        </div>
      )}

      {paso === 0 && editar && cliente && (
        <div className="max-w-md rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">El cliente no se puede cambiar</p><p className="font-semibold">{nombreCliente(cliente)}</p><p className="text-sm text-muted-foreground">DNI {cliente.dni}</p></div>
      )}

      {paso === 0 && !renovar && !editar && (
        <div className="space-y-3">
          <div className="relative"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input className="h-12 pl-9" placeholder="Buscar por DNI, nombre o celular" aria-label="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {cliente && <p className="text-sm">Seleccionado: <span className="font-semibold">{nombreCliente(cliente)}</span> · DNI {cliente.dni}</p>}
          {/* Tarjetas del mismo alto en dos columnas; 10 por página como el resto de listados */}
          <div className="grid gap-3 sm:grid-cols-2">
            {clientesPagina.map((c) => {
              const sel = c.id === clienteId;
              return (
                <Button variant="choice" key={c.id} aria-pressed={sel} className={cn("h-full justify-start gap-2", opt(sel))} onClick={() => setClienteId(c.id)}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold", sel ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary")}>
                      {sel ? <Check className="size-5" /> : `${c.nombres[0] ?? ""}${c.apellidos[0] ?? ""}`}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold" title={nombreCliente(c)}>{nombreCliente(c)}</p>
                      <p className="truncate text-sm text-muted-foreground">DNI {c.dni} · Cel. {c.celular}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t pt-2">
                    <p className="min-w-0 truncate text-sm text-muted-foreground" title={c.negocio}>{c.negocio || "Sin negocio registrado"}</p>
                    <ClasBadge c={c.clasificacion} />
                  </div>
                </Button>
              );
            })}
          </div>
          {lista.length ? <Paginacion {...pagProps} /> : <SinResultados onLimpiar={q ? () => setQ("") : undefined} />}
        </div>
      )}

      {paso === 1 && (
        <div className="space-y-4">
          {!activos.length && <p className="text-sm text-muted-foreground">No hay productos activos.</p>}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0 space-y-1.5">
              <label className="text-sm font-medium" htmlFor="producto">Producto</label>
              <select id="producto" className="h-14 w-full rounded-md border border-input bg-background px-3 text-base" value={prod ?? ""} onChange={(e) => elegirProducto(e.target.value)}>
                <option value="" disabled>Elige un producto</option>
                {activos.map((x) => <option key={x.id} value={x.id}>{x.nombre} — pago cada {x.periodo} {x.periodo === 1 ? "día" : "días"}</option>)}
              </select>
              {p && <p className="text-sm text-muted-foreground">{p.minCuotas} a {p.maxCuotas} cuotas · Montos de {fmtMoney(p.rangos[0]?.min ?? 0)} a {fmtMoney(p.rangos.at(-1)?.max ?? 0)}</p>}
            </div>
            <div className="min-w-0 space-y-1.5">
              <label className="text-sm font-medium" htmlFor="monto">Monto del préstamo (S/)</label>
              {renovar ? (<>
                <div className="relative"><Input id="monto" readOnly className="h-14 bg-muted pr-10 text-2xl font-bold" value={fmtNum(monto)} /><Lock className="absolute top-5 right-3 size-4 text-muted-foreground" /></div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" /> Definido en el paso 1</p>
              </>) : (
              <Input id="monto" inputMode="decimal" disabled={!p} className="h-14 text-2xl font-bold" placeholder="5,000.00"
                value={montoFoco || !montoTxt ? montoTxt : fmtNum(monto)}
                onFocus={() => setMontoFoco(true)} onBlur={() => setMontoFoco(false)}
                onChange={(e) => { const v = e.target.value.replace(/[^\d.]/g, ""); if (/^\d*(\.\d{0,2})?$/.test(v)) setMontoTxt(v); }} />)}
            </div>
          </div>
          {p && (renovar || montoTxt) && (
            <div data-testid="tasa" className={cn("rounded-xl p-4", rango ? "bg-success/10 text-success" : "bg-danger/10 text-danger")}>
              {rango ? (<><p className="text-sm">Tasa que corresponde</p><p className="text-2xl font-bold">TEA {fmtTea(rango.tea)}</p><p className="text-sm">{fmtMoney(rango.min)} a {fmtMoney(rango.max)}</p></>)
                : <p className="text-sm font-medium">El monto debe estar entre {fmtMoney(p.rangos[0]?.min ?? 0)} y {fmtMoney(p.rangos.at(-1)?.max ?? 0)} para el producto {p.nombre}</p>}
              {!rango && renovar && <Button variant="outline" size="sm" className="mt-2" onClick={() => setPaso(0)}><ChevronLeft /> Volver al paso 1</Button>}
            </div>
          )}
          {p && (
            <ul className="space-y-1 text-sm">
              {p.rangos.map((r) => <li key={r.min} className={cn("flex justify-between gap-3 rounded-md px-3 py-1.5", rango === r ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground")}><span>{fmtMoney(r.min)} – {fmtMoney(r.max)}</span><span>TEA {fmtTea(r.tea)}</span></li>)}
            </ul>
          )}
        </div>
      )}

      {paso === 2 && p && (
        <div className="max-w-md space-y-3">
          <label className="text-sm font-medium" htmlFor="ncuotas">Número de cuotas ({p.minCuotas} a {p.maxCuotas})</label>
          <Input id="ncuotas" inputMode="numeric" className="h-14 text-2xl font-bold" value={nTxt} onChange={(e) => { setNTxt(e.target.value.replace(/\D/g, "")); setCuotasBorradas(false); }} />
          {cuotasBorradas && !nTxt && <p className="text-sm font-medium text-danger">El número de cuotas elegido no entra en el rango del nuevo producto; vuelve a ingresarlo.</p>}
          {nTxt && !nOk && <p className="text-sm font-medium text-danger">Ingresa entre {p.minCuotas} y {p.maxCuotas} cuotas.</p>}
          <label className="block pt-2 text-sm font-medium" htmlFor="desembolso">Fecha de desembolso</label>
          <Input id="desembolso" type="date" className="h-12" value={desembolso} onChange={(e) => e.target.value && setDesembolso(e.target.value)} />
        </div>
      )}

      {paso === 3 && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="choice" className={opt(modalidad === "todos")} onClick={() => setModalidad("todos")}><p className="font-bold">Cobra todos los días</p><p className="text-sm text-muted-foreground">Incluye domingos y feriados</p></Button>
          <Button variant="choice" className={opt(modalidad === "sin_domingos")} onClick={() => setModalidad("sin_domingos")}><p className="font-bold">No cobra domingos ni feriados</p><p className="text-sm text-muted-foreground">El vencimiento pasa al siguiente día hábil</p></Button>
        </div>
      )}

      {paso === 4 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {db.recuperadores.filter((r) => r.activo && !!clienteId && !esCreditoPropio(db, r.id, clienteId)).map((r) => (
            <Button variant="choice" key={r.id} className={opt(rec === r.id)} onClick={() => setRec(r.id)}><p className="font-bold">{r.nombre}</p><p className="text-sm text-muted-foreground">Cel. {r.celular}</p></Button>
          ))}
        </div>
      )}

      {paso === 5 && <ScheduleTable cuotas={cuotas} />}

      {paso === 6 && cliente && p && rango && (
        <div className="max-w-lg space-y-2 rounded-xl border bg-card p-5 text-sm">
          {[
            ["Cliente", nombreCliente(cliente)], ["Producto", p.nombre], ["Monto", fmtMoney(monto)], ["TEA", fmtTea(rango.tea)],
            ["Cuotas", `${n} de ${fmtMoney(cuotas[0]?.cuota ?? 0)}`], ["Modalidad", modalidad === "todos" ? "Cobra todos los días" : "No cobra domingos ni feriados"],
            ["Recuperador", db.recuperadores.find((r) => r.id === rec)?.nombre ?? ""], ["Total a pagar", fmtMoney(cuotas.reduce((s, c) => s + c.cuota, 0))],
          ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b pb-2 last:border-0"><span className="text-muted-foreground">{k}</span><span className="text-right font-semibold">{v}</span></div>)}
          {propuestoPor && <p className="pt-2 text-xs text-muted-foreground">El crédito quedará en estado “Por aprobar” hasta que el prestamista lo revise.</p>}
        </div>
      )}

      <div className="sticky bottom-16 z-20 -mx-4 mt-6 flex flex-wrap gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-t md:bg-transparent md:px-0 md:pt-4 md:pb-0 md:backdrop-blur-none">
        <Button type="button" variant="outline" size="lg" className="h-12" disabled={guardando} onClick={() => setCancelarAbierto(true)}>Cancelar</Button>
        {paso > 0 && <Button type="button" variant="outline" size="lg" className="h-12 flex-1 sm:flex-none" disabled={guardando} onClick={() => setPaso(paso - 1)}><ChevronLeft /> Atrás</Button>}
        {paso < ultimo ? (
          <Button type="button" size="lg" className="h-12 flex-1 sm:ml-auto sm:flex-none" disabled={!puede} onClick={() => setPaso(paso + 1)}>Siguiente <ChevronRight /></Button>
        ) : (
          <Button type="button" size="lg" className="h-12 flex-1 sm:ml-auto sm:flex-none" disabled={!puede || guardando} onClick={guardar}>
            {guardando ? <><Loader2 className="animate-spin" /> Guardando…</> : <><Check /> {editar ? "Guardar cambios" : propuestoPor ? "Enviar propuesta" : "Guardar crédito"}</>}
          </Button>
        )}
      </div>
      {cuotas.length > 0 && paso < 5 && paso > 1 && <p className="mt-3 text-sm text-muted-foreground">Cuota estimada: <Money v={cuotas[0]?.cuota ?? 0} className="font-semibold text-foreground" /></p>}
      <ConfirmDialog
        open={cancelarAbierto}
        onCancel={() => setCancelarAbierto(false)}
        title={tituloCancelar}
        description="No se guardará nada."
        cancelLabel="Seguir"
        confirmLabel="Sí, cancelar"
        destructive
        onConfirm={() => { setCancelarAbierto(false); onCancel(); }}
      />
    </div>
  );
}
