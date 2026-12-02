import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Banknote, Camera, Check, PartyPopper, Receipt, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, Empty, Money } from "@/components/bits";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { ReciboPago } from "@/components/recibo-pago";
import { useDb, useSesion } from "@/lib/store";
import { condicionesCredito, nombreCliente, registrarPago } from "@/lib/actions";
import { diffDays, fmtDate, fmtMoney, moraCuota, pendienteCuota, round2, saldoCredito, TODAY } from "@/lib/finance";
import { BANCOS, buscarCreditosPago, comisionPendiente, errorMonto, estadoCuenta, montoVariasCuotas, operacionRegistrada, repartirPago } from "@/lib/pagos";
import { esCreditoPropio } from "@/lib/usuarios";
import { leerFoto } from "@/lib/files";
import { cn } from "@/lib/utils";

type Rapido = "vencido" | "hoy" | "varias" | "cancelar" | "otro";
const limpio = (v: string) => { const t = v.replace(/[^\d.]/g, ""); const [a, ...b] = t.split("."); return b.length ? `${a}.${b.join("").slice(0, 2)}` : t; };

export function RegistrarPago({ perfil, creditoInicial }: { perfil: "p" | "r"; creditoInicial?: string | undefined }) {
  const db = useDb(); const s = useSesion(); const nav = useNavigate();
  const recId = perfil === "r" ? s?.id ?? "__" : null;
  const [q, setQ] = useState(""); const [id, setId] = useState(creditoInicial ?? "");
  const [monto, setMonto] = useState(""); const [rapido, setRapido] = useState<Rapido | null>(null); const [nVarias, setNVarias] = useState(1);
  const [metodo, setMetodo] = useState<"efectivo" | "voucher">("efectivo"); const [recibido, setRecibido] = useState("");
  const [foto, setFoto] = useState<string | null>(null); const [banco, setBanco] = useState<string>(""); const [operacion, setOperacion] = useState(""); const [fechaOp, setFechaOp] = useState(TODAY);
  const [confirmar, setConfirmar] = useState(false); const [recibo, setRecibo] = useState<string | null>(null); const [felicita, setFelicita] = useState<string | null>(null);

  const permitidos = buscarCreditosPago(db, "", recId, (cid) => !!recId && esCreditoPropio(db, recId, cid));
  const lista = buscarCreditosPago(db, q, recId, (cid) => !!recId && esCreditoPropio(db, recId, cid));
  const { visibles, props } = usePaginacion(lista, q);
  const c = permitidos.find((x) => x.id === id);
  const cli = c ? db.clientes.find((x) => x.id === c.clienteId) : undefined;
  const cond = c ? condicionesCredito(db, c) : null;
  const com = c && cond ? comisionPendiente(db, c, cond) : 0;
  const ec = c && cond ? estadoCuenta(c.cuotas, c.tea, cond.tasaMora, com) : null;
  const pendientes = c ? c.cuotas.filter((x) => pendienteCuota(x) > 0) : [];
  const m = Number(monto); const errM = ec && monto !== "" ? errorMonto(m, ec.deudaTotal) : null;
  const rep = c && cond && ec && monto !== "" && !errM ? repartirPago(c.cuotas, m, c.tea, cond.tasaMora, com) : null;
  const rec = Number(recibido); const errRec = metodo === "efectivo" && recibido !== "" && rec < m ? "El recibido no puede ser menor que el monto a pagar" : null;
  const opDup = metodo === "voucher" && operacionRegistrada(db, operacion);
  const valido = !!rep && (metodo === "efectivo" ? recibido === "" || !errRec : !!foto && !!banco && !!operacion.trim() && !opDup && !!fechaOp && fechaOp <= TODAY);

  const reset = (nuevo = "") => { setId(nuevo); setMonto(""); setRapido(null); setNVarias(1); setRecibido(""); setFoto(null); setBanco(""); setOperacion(""); setFechaOp(TODAY); setMetodo("efectivo"); };
  const usar = (r: Rapido, k = nVarias) => {
    if (!c || !cond || !ec) return; setRapido(r);
    const v = r === "vencido" ? ec.montoVencido : r === "hoy" ? ec.montoVencido + (ec.esHoy ? ec.montoCuota : 0) + (ec.nVencidas ? 0 : com) : r === "varias" ? montoVariasCuotas(c.cuotas, k, cond.tasaMora, com) : r === "cancelar" ? ec.deudaTotal : null;
    if (v !== null) setMonto(Math.min(round2(v), ec.deudaTotal).toFixed(2)); else setMonto("");
  };
  const registrar = () => {
    if (!c || !s || !valido) return;
    try {
      const pid = registrarPago(c.id, m, metodo, metodo === "voucher" ? foto : null, recId, metodo === "voucher" ? { banco, operacion, fechaOperacion: fechaOp } : undefined);
      setConfirmar(false);
      const cancelado = rep?.cancela;
      if (metodo === "voucher") toast.success("Voucher enviado. Se aplicará cuando el prestamista lo valide; la mora puede cambiar si se valida otro día");
      else toast.success("Pago registrado");
      reset();
      if (metodo === "efectivo") {
        if (cancelado) { toast.success(`¡Felicitaciones! El crédito ${c.id} quedó cancelado`); setFelicita(c.id); }
        if (perfil === "r") void nav({ to: "/r/recibo/$id", params: { id: pid } }); else setRecibo(pid);
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo registrar el pago"); }
  };

  return <div className="max-w-3xl space-y-5">
    <section aria-labelledby="sec-credito"><h2 id="sec-credito" className="mb-2 font-semibold">1. Crédito</h2>
      {c ? <Card className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div className="min-w-0"><p className="text-sm font-medium text-primary">{c.id} · {cond?.nombre}</p><p className="truncate font-bold">{nombreCliente(cli)}</p><p className="text-sm text-muted-foreground">DNI {cli?.dni} · Saldo <Money v={saldoCredito(c.cuotas)} /></p></div><Button variant="outline" onClick={() => reset()}>Cambiar</Button></Card> : <>
        <div className="relative"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Buscar crédito" className="h-12 pl-9" placeholder="DNI, nombre, crédito (CR000000008) o cupón (CR000000008-005)" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="mt-3 divide-y rounded-xl border bg-card">{visibles.map((k) => { const kc = db.clientes.find((x) => x.id === k.clienteId); return <button type="button" key={k.id} onClick={() => reset(k.id)} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 text-left text-sm hover:bg-muted/50"><div className="min-w-0"><p className="font-medium text-primary">{k.id} · {condicionesCredito(db, k).nombre}</p><p className="truncate">{nombreCliente(kc)} · DNI {kc?.dni}</p></div><div className="text-right"><p className="text-xs text-muted-foreground">Saldo</p><Money className="font-semibold" v={saldoCredito(k.cuotas)} /></div></button>; })}</div>
        {lista.length ? <Paginacion {...props} /> : q ? <SinResultados onLimpiar={() => setQ("")} /> : <Empty text="No hay créditos vigentes para cobrar" />}
      </>}
    </section>

    {c && cond && ec && <>
      <section aria-labelledby="sec-cuenta"><h2 id="sec-cuenta" className="mb-2 font-semibold">2. Estado de cuenta al {fmtDate(TODAY)}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <Card><p className="text-sm text-muted-foreground">Monto vencido</p><Money className={cn("text-2xl font-bold", ec.montoVencido > 0 && "text-danger")} v={ec.montoVencido} /><p className="text-xs text-muted-foreground">{ec.nVencidas} cuotas · Mora {fmtMoney(ec.mora)}</p></Card>
          <Card><p className="text-sm text-muted-foreground">{ec.esHoy ? "Cuota de hoy" : "Próxima cuota"}</p><Money className="text-2xl font-bold" v={ec.montoCuota} /><p className="text-xs text-muted-foreground">{ec.cuota ? `Vence ${fmtDate(ec.cuota.fecha)}` : "Sin cuotas por vencer"}</p></Card>
          <Card><p className="text-sm text-muted-foreground">Deuda total para cancelar</p><Money className="text-2xl font-bold" v={ec.deudaTotal} /><p className="text-xs text-muted-foreground">Capital, interés a la fecha y mora</p></Card>
        </div>
        <div className="mt-3 overflow-x-auto rounded-xl border bg-card"><table className="w-full min-w-[560px] text-sm"><thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["N.º", "Vencimiento", "Días de atraso", "Cuota", "Mora", "Pagado", "Saldo"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead><tbody>{pendientes.map((x) => { const at = Math.max(0, diffDays(x.fecha, TODAY)); return <tr key={x.n} className={cn("border-t", at > 0 && "bg-danger/8 text-danger")}><td className="px-3 py-2">{x.n}</td><td className="px-3 py-2">{fmtDate(x.fecha)}</td><td className="px-3 py-2">{at}</td><td className="px-3 py-2"><Money v={x.cuota} /></td><td className="px-3 py-2"><Money v={moraCuota(x, cond.tasaMora)} /></td><td className="px-3 py-2"><Money v={x.pagado} /></td><td className="px-3 py-2 font-medium"><Money v={pendienteCuota(x)} /></td></tr>; })}</tbody></table></div>
      </section>

      <section aria-labelledby="sec-monto"><h2 id="sec-monto" className="mb-2 font-semibold">3. ¿Cuánto va a pagar?</h2>
        <div className="flex flex-wrap gap-2">
          {ec.montoVencido > 0 && <Button variant={rapido === "vencido" ? "default" : "outline"} onClick={() => usar("vencido")}>Monto vencido</Button>}
          <Button variant={rapido === "hoy" ? "default" : "outline"} onClick={() => usar("hoy")}>Vencido + cuota de hoy</Button>
          <Button variant={rapido === "varias" ? "default" : "outline"} onClick={() => usar("varias")}>Varias cuotas</Button>
          <Button variant={rapido === "cancelar" ? "default" : "outline"} onClick={() => usar("cancelar")}>Cancelar crédito</Button>
          <Button variant={rapido === "otro" ? "default" : "outline"} onClick={() => { usar("otro"); document.getElementById("monto-pago")?.focus(); }}>Otro monto</Button>
        </div>
        {rapido === "varias" && <div className="mt-3 max-w-xs"><label className="mb-1 block text-sm font-medium">Número de cuotas</label><Select value={String(nVarias)} onValueChange={(v) => { setNVarias(Number(v)); usar("varias", Number(v)); }}><SelectTrigger className="h-11" aria-label="Número de cuotas"><SelectValue /></SelectTrigger><SelectContent>{pendientes.map((x, i) => <SelectItem key={x.n} value={String(i + 1)}>{i + 1} {i ? "cuotas" : "cuota"} · {fmtMoney(Math.min(ec.deudaTotal, montoVariasCuotas(c.cuotas, i + 1, cond.tasaMora, com)))}</SelectItem>)}</SelectContent></Select></div>}
        <div className="mt-3 max-w-sm"><label htmlFor="monto-pago" className="mb-1 block text-sm font-medium">Monto a pagar (S/)</label><Input id="monto-pago" inputMode="decimal" className="h-14 text-2xl font-bold" placeholder="0.00" value={monto} onChange={(e) => setMonto(limpio(e.target.value))} onBlur={() => monto && !Number.isNaN(m) && setMonto(m.toFixed(2))} aria-invalid={!!errM} />{errM && <p className="mt-1 text-sm text-danger">{errM}</p>}</div>
      </section>

      {rep && <section aria-labelledby="sec-reparto"><h2 id="sec-reparto" className="mb-2 font-semibold">4. Así se aplicará el pago</h2>
        <div className="overflow-x-auto rounded-xl border bg-card"><table className="w-full min-w-[560px] text-sm"><thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["Cuota", "Comisión", "Mora", "Interés", "Capital", "Total", "Queda"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead><tbody>{rep.lineas.map((l) => <tr key={l.n} className="border-t"><td className="px-3 py-2">{l.n}</td><td className="px-3 py-2"><Money v={l.comision} /></td><td className="px-3 py-2"><Money v={l.mora} /></td><td className="px-3 py-2"><Money v={l.interes} /></td><td className="px-3 py-2"><Money v={l.capital} /></td><td className="px-3 py-2 font-medium"><Money v={l.total} /></td><td className={cn("px-3 py-2 font-medium", l.pagada ? "text-success" : "text-warning-foreground")}>{l.pagada ? "Pagada" : `Parcial (falta ${fmtMoney(l.falta)})`}</td></tr>)}</tbody></table></div>
        <p className="mt-2 font-semibold">Saldo del crédito después del pago: {fmtMoney(rep.saldoDespues)}</p>
        {rep.cancela && <p className="mt-2 rounded-lg bg-success/15 p-3 text-sm font-semibold text-success">Este pago cancela el crédito</p>}
      </section>}

      <section aria-labelledby="sec-medio"><h2 id="sec-medio" className="mb-2 font-semibold">5. Medio de pago</h2>
        <div className="grid grid-cols-2 gap-3">{(["efectivo", "voucher"] as const).map((k) => <Button key={k} variant={metodo === k ? "default" : "outline"} className="h-14" onClick={() => setMetodo(k)}>{k === "efectivo" ? <Banknote /> : <Receipt />}{k === "efectivo" ? "Efectivo" : "Voucher"}</Button>)}</div>
        {metodo === "efectivo" ? <div className="mt-3 grid gap-3 sm:grid-cols-2"><div><label htmlFor="recibido" className="mb-1 block text-sm font-medium">Recibido (S/)</label><Input id="recibido" inputMode="decimal" className="h-12" placeholder="0.00" value={recibido} onChange={(e) => setRecibido(limpio(e.target.value))} aria-invalid={!!errRec} />{errRec && <p className="mt-1 text-sm text-danger">{errRec}</p>}</div><div><p className="mb-1 text-sm font-medium">Vuelto</p><Money className="text-2xl font-bold" v={recibido && !errRec ? round2(rec - m) : 0} /></div></div> : <div className="mt-3 space-y-3">
          <input type="file" id="voucher-foto" className="hidden" accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setFoto(await leerFoto(f)); } catch (er) { toast.error(er instanceof Error ? er.message : "Error al leer la imagen"); } }} />
          <Button variant="outline" className="h-12 w-full" onClick={() => document.getElementById("voucher-foto")?.click()}><Camera /> Tomar o subir foto del voucher</Button>
          {foto ? <img src={foto} alt="Voucher seleccionado" className="max-h-64 w-full rounded-lg object-contain" /> : <p className="text-sm text-muted-foreground">La foto del voucher es obligatoria.</p>}
          <div className="grid gap-3 sm:grid-cols-3">
            <div><label className="mb-1 block text-sm font-medium">Banco o billetera</label><Select value={banco} onValueChange={setBanco}><SelectTrigger className="h-11" aria-label="Banco o billetera"><SelectValue placeholder="Elegir" /></SelectTrigger><SelectContent>{BANCOS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select></div>
            <div><label htmlFor="operacion" className="mb-1 block text-sm font-medium">N.º de operación</label><Input id="operacion" className="h-11" value={operacion} onChange={(e) => setOperacion(e.target.value)} aria-invalid={opDup} />{opDup && <p className="mt-1 text-sm text-danger">Este número de operación ya fue registrado</p>}</div>
            <div><label htmlFor="fecha-op" className="mb-1 block text-sm font-medium">Fecha de la operación</label><Input id="fecha-op" type="date" max={TODAY} className="h-11" value={fechaOp} onChange={(e) => setFechaOp(e.target.value)} /></div>
          </div>
        </div>}
      </section>

      <Button className="h-14 w-full text-base" disabled={!valido} onClick={() => setConfirmar(true)}><Check /> Registrar pago</Button>
      <p className="text-center text-xs text-muted-foreground">El pago se registra con fecha de hoy, {fmtDate(TODAY)}.</p>
    </>}

    <Dialog open={confirmar} onOpenChange={setConfirmar}><DialogContent><DialogHeader><DialogTitle>Confirmar pago</DialogTitle></DialogHeader><p>¿Registrar pago de {fmtMoney(m || 0)} en {metodo === "efectivo" ? "Efectivo" : "Voucher"} para {c?.id} de {nombreCliente(cli)}?</p><DialogFooter><Button variant="outline" onClick={() => setConfirmar(false)}>Volver</Button><Button onClick={registrar}>Sí, registrar</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!recibo} onOpenChange={(o) => !o && setRecibo(null)}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>Pago aplicado</DialogTitle></DialogHeader>{recibo && <ReciboPago pagoId={recibo} />}</DialogContent></Dialog>
    <Dialog open={!!felicita && !recibo} onOpenChange={(o) => !o && setFelicita(null)}><DialogContent><DialogHeader><DialogTitle className="flex items-center gap-2"><PartyPopper className="text-success" /> ¡Felicitaciones!</DialogTitle></DialogHeader><p>El crédito {felicita} quedó cancelado.</p><DialogFooter><Button onClick={() => setFelicita(null)}>Aceptar</Button></DialogFooter></DialogContent></Dialog>
  </div>;
}
