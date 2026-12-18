import { buildSchedule, creditCode, deudaFecha, diasAtraso, dueDates, findRate, round2, saldoCredito, TODAY, type Modalidad, type ProductoId } from "./finance";
import { getDb, update } from "./store";
import type { Cliente, Credito, Db, Pago } from "./types";
import { esCreditoPropio } from "./usuarios";
import { bloqueoEditarAnular, bloqueoRenovar } from "./creditos";
import { bloqueoAnularPago, comisionPendiente, errorMonto, estadoCuenta, operacionRegistrada, repartirPago, revertirCuotas } from "./pagos";
import type { Sesion } from "./types";

export function validarRecuperadorCredito(db: Db, rec: string, clienteId: string) {
  if (esCreditoPropio(db, rec, clienteId)) throw new Error("Una persona no puede ser recuperador de sus propios créditos");
}

export const nombreCliente = (c: Cliente | undefined) => (c ? `${c.apellidos}, ${c.nombres}` : "—");
export const producto = (db: Db, id: ProductoId) => {
  const p = db.productos.find((p) => p.id === id);
  if (!p) throw new Error("Producto no encontrado");
  return p;
};
export const nombreRec = (db: Db, id: string | null) => (id ? db.recuperadores.find((r) => r.id === id)?.nombre ?? "—" : "Sin asignar");

export function infoCredito(db: Db, c: Credito) {
  const p = condicionesCredito(db, c);
  const deuda = deudaFecha(c.cuotas, p.tasaMora);
  return { p, deuda, saldo: saldoCredito(c.cuotas), atraso: diasAtraso(c.cuotas), proxima: c.cuotas.find((q) => q.cuota - q.pagado > 0.001) ?? null };
}

export function hora() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export const condicionesCredito = (db: Db, c: Credito) => c.condiciones ?? producto(db, c.producto);

export interface NuevoCredito {
  clienteId: string;
  producto: ProductoId;
  monto: number;
  tea: number;
  nCuotas: number;
  modalidad: Modalidad;
  recuperadorId: string;
  desembolso: string;
  renuevaDe?: string | undefined;
}

export function previewSchedule(db: Db, n: Omit<NuevoCredito, "clienteId" | "recuperadorId">) {
  const p = producto(db, n.producto);
  return buildSchedule(n.monto, n.tea, n.desembolso, dueDates(n.desembolso, n.nCuotas, p.periodo, n.modalidad, db.feriados.map((f) => f.fecha)));
}

export function crearCredito(n: NuevoCredito, propuestoPor: string | null): string {
  const db = getDb();
  const p = producto(db, n.producto);
  validarRecuperadorCredito(db, n.recuperadorId, n.clienteId);
  if (!p.activo) throw new Error("Este producto está inactivo. Selecciona un producto activo.");
  if (db.clientes.find((c) => c.id === n.clienteId)?.activo === false) throw new Error("Este cliente está inactivo. Actívalo antes de crear un crédito.");
  const rango = findRate(p.rangos, n.monto);
  if (!rango || !Number.isInteger(n.nCuotas) || n.nCuotas < p.minCuotas || n.nCuotas > p.maxCuotas) throw new Error("Revisa el monto y las cuotas del producto.");
  if (n.renuevaDe) {
    const ant = db.creditos.find((c) => c.id === n.renuevaDe);
    if (!ant) throw new Error("Crédito a renovar no encontrado");
    const b = bloqueoRenovar(db, ant);
    if (b) throw new Error(b);
  } else delete n.renuevaDe;
  n = { ...n, tea: rango.tea };
  const id = creditCode(db.seq + 1);
  const cuotas = previewSchedule(db, n);
  update((d) => {
    d.seq += 1;
    d.creditos.unshift({
      id, ...n, condiciones: structuredClone(p), estado: propuestoPor ? "por_aprobar" : "aprobado", creado: TODAY, propuestoPor, desembolsado: false, cuotas,
      historial: [{ fecha: TODAY, de: null, a: n.recuperadorId, motivo: "Asignación inicial" }],
    });
  });
  return id;
}

function mutCredito(id: string, fn: (c: Credito, d: Db) => void) {
  update((d) => {
    const c = d.creditos.find((x) => x.id === id);
    if (c) fn(c, d);
  });
}

export const aprobar = (id: string, rec: string) =>
  mutCredito(id, (c, d) => {
    validarRecuperadorCredito(d, rec, c.clienteId);
    if (c.recuperadorId !== rec) c.historial.push({ fecha: TODAY, de: c.recuperadorId, a: rec, motivo: "Confirmado al aprobar" });
    c.recuperadorId = rec;
    c.estado = "aprobado";
  });
export const rechazar = (id: string, motivo: string) => mutCredito(id, (c) => { c.estado = "rechazado"; c.motivoRechazo = motivo; });
export const desembolsar = (id: string) => mutCredito(id, (c, d) => {
  if (c.recuperadorId) validarRecuperadorCredito(d, c.recuperadorId, c.clienteId);
  c.estado = "vigente"; c.desembolsado = true;
  const ant = c.renuevaDe ? d.creditos.find((x) => x.id === c.renuevaDe) : undefined;
  if (ant && ant.estado === "vigente") ant.estado = "renovado";
});

export type EdicionCredito = Omit<NuevoCredito, "clienteId" | "renuevaDe">;
export function editarCredito(id: string, n: EdicionCredito, sesion: Sesion | null) {
  const db = getDb();
  const c = db.creditos.find((x) => x.id === id);
  if (!c) throw new Error("Crédito no encontrado");
  const b = bloqueoEditarAnular(c, sesion);
  if (b) throw new Error(b);
  const p = producto(db, n.producto);
  validarRecuperadorCredito(db, n.recuperadorId, c.clienteId);
  if (!p.activo) throw new Error("Este producto está inactivo. Selecciona un producto activo.");
  const rango = findRate(p.rangos, n.monto);
  if (!rango || !Number.isInteger(n.nCuotas) || n.nCuotas < p.minCuotas || n.nCuotas > p.maxCuotas) throw new Error("Revisa el monto y las cuotas del producto.");
  const datos = { ...n, tea: rango.tea };
  const cuotas = previewSchedule(db, datos);
  mutCredito(id, (x) => {
    if (x.recuperadorId !== n.recuperadorId) x.historial.push({ fecha: TODAY, de: x.recuperadorId, a: n.recuperadorId, motivo: "Cambio al editar el crédito" });
    Object.assign(x, datos, { condiciones: structuredClone(p), cuotas });
  });
}

export function anularCredito(id: string, motivo: string, observacion: string, sesion: Sesion | null, por: string) {
  const c = getDb().creditos.find((x) => x.id === id);
  if (!c) throw new Error("Crédito no encontrado");
  const b = bloqueoEditarAnular(c, sesion);
  if (b) throw new Error(b);
  if (!motivo) throw new Error("Elige el motivo de la anulación");
  if (motivo === "Otro" && !observacion.trim()) throw new Error("Escribe una observación para el motivo Otro");
  mutCredito(id, (x) => { x.estado = "anulado"; x.anulacion = { motivo, observacion: observacion.trim(), por, fecha: TODAY }; });
}
export const cancelarCredito = (id: string) => mutCredito(id, (c) => { c.estado = "cancelado"; });

export function renovar(id: string): string {
  const db = getDb();
  const c = db.creditos.find((x) => x.id === id);
  if (!c) throw new Error("Crédito no encontrado");
  return crearCredito({ clienteId: c.clienteId, producto: c.producto, monto: c.monto, tea: c.tea, nCuotas: c.nCuotas, modalidad: c.modalidad, recuperadorId: c.recuperadorId ?? "r1", desembolso: TODAY, renuevaDe: id }, null);
}

export function asignar(ids: string[], rec: string, motivo: string) {
  update((d) => {
    for (const c of d.creditos.filter((c) => ids.includes(c.id))) validarRecuperadorCredito(d, rec, c.clienteId);
    for (const c of d.creditos) {
      if (!ids.includes(c.id) || c.recuperadorId === rec) continue;
      c.historial.push({ fecha: TODAY, de: c.recuperadorId, a: rec, motivo });
      c.recuperadorId = rec;
    }
  });
}

function aplicar(d: Db, pago: Pago) {
  const c = d.creditos.find((x) => x.id === pago.creditoId);
  if (!c) throw new Error("Crédito no encontrado");
  const p = condicionesCredito(d, c);
  const r = repartirPago(c.cuotas, pago.monto, c.tea, p.tasaMora, comisionPendiente(d, c, p));
  pago.cuotasAntes = structuredClone(c.cuotas);
  pago.estadoAntes = c.estado;
  c.cuotas = r.cuotas;
  pago.mora = r.mora;
  pago.comision = r.comision;
  pago.capital = r.capital;
  pago.interes = r.interes;
  pago.aplicaciones = r.lineas.map((l) => ({ n: l.n, monto: l.total, interes: l.interes, mora: l.mora, comision: l.comision, capital: l.capital }));
  if (r.cancela || saldoCredito(c.cuotas) <= 0) c.estado = "cancelado";
}

export interface DatosVoucher { banco: string; operacion: string; fechaOperacion: string }

/** recId null = lo registra el prestamista. Devuelve el id del pago. */
export function registrarPago(creditoId: string, monto: number, metodo: "efectivo" | "voucher", voucher: string | null, recId: string | null, datos?: DatosVoucher): string {
  const db = getDb();
  const c = db.creditos.find((x) => x.id === creditoId);
  if (!c || c.estado !== "vigente") throw new Error("Solo se registran pagos de créditos vigentes");
  if (recId) validarRecuperadorCredito(db, recId, c.clienteId);
  // Tras el cierre del día el efectivo ya no tendría a qué caja entrar
  if (recId && metodo === "efectivo" && cierreDeHoy(db, recId)) throw new Error("Ya cerraste tu caja de hoy. Registra este pago como voucher o coordina con el prestamista.");
  const cond = condicionesCredito(db, c);
  const err = errorMonto(monto, estadoCuenta(c.cuotas, c.tea, cond.tasaMora, comisionPendiente(db, c, cond)).deudaTotal);
  if (err) throw new Error(err);
  if (metodo === "voucher" && datos) {
    if (!voucher) throw new Error("Sube la foto del voucher");
    if (!datos.operacion.trim()) throw new Error("Escribe el n.º de operación");
    if (operacionRegistrada(db, datos.operacion)) throw new Error("Este número de operación ya fue registrado");
  }
  const id = `pg${Date.now()}`;
  update((d) => {
    const pago: Pago = { id, creditoId, recuperadorId: recId, fecha: TODAY, hora: hora(), monto: round2(monto), mora: 0, interes: 0, metodo, voucher, estado: metodo === "efectivo" ? "aplicado" : "por_validar", aplicaciones: [], cierreId: null,
      ...(recId ? {} : { recibidoPor: "prestamista" as const }),
      ...(datos && metodo === "voucher" ? { banco: datos.banco, operacion: datos.operacion.trim(), fechaOperacion: datos.fechaOperacion } : {}) };
    if (metodo === "efectivo") aplicar(d, pago);
    d.pagos.unshift(pago);
  });
  return id;
}

/** null si el voucher se puede validar hoy; si no, el motivo. El crédito pudo cambiar desde que se registró el voucher. */
export function bloqueoValidarVoucher(db: Db, p: Pago): string | null {
  if (p.estado !== "por_validar") return "Este voucher ya fue revisado";
  const c = db.creditos.find((x) => x.id === p.creditoId);
  if (!c || c.estado !== "vigente") return `El crédito ${p.creditoId} ya no está vigente. Rechaza el voucher y coordina la devolución con el cliente.`;
  const cond = condicionesCredito(db, c);
  const err = errorMonto(p.monto, estadoCuenta(c.cuotas, c.tea, cond.tasaMora, comisionPendiente(db, c, cond)).deudaTotal);
  return err ? `${err}. El crédito recibió otros pagos después de este voucher; recházalo y coordina con el cliente.` : null;
}

export function validarVoucher(id: string) {
  const p = getDb().pagos.find((x) => x.id === id);
  if (!p) throw new Error("Pago no encontrado");
  const b = bloqueoValidarVoucher(getDb(), p);
  if (b) throw new Error(b);
  update((d) => {
    const x = d.pagos.find((k) => k.id === id);
    if (!x) return;
    x.estado = "aplicado";
    aplicar(d, x);
  });
}

export function anularPago(id: string, motivo: string, por: string) {
  const db = getDb();
  const p = db.pagos.find((x) => x.id === id);
  if (!p) throw new Error("Pago no encontrado");
  const b = bloqueoAnularPago(db, p);
  if (b) throw new Error(b);
  if (!motivo.trim()) throw new Error("Escribe el motivo de la anulación");
  update((d) => {
    const x = d.pagos.find((k) => k.id === id);
    const c = d.creditos.find((k) => k.id === x?.creditoId);
    if (!x || !c) return;
    c.cuotas = revertirCuotas(c.cuotas, x);
    if (c.estado === "cancelado") c.estado = x.estadoAntes ?? "vigente";
    const ci = x.cierreId ? d.cierres.find((k) => k.id === x.cierreId) : undefined;
    if (ci && ci.estado === "abierto") ci.sistema = round2(ci.sistema - x.monto);
    x.estado = "anulado";
    x.anulacion = { motivo: motivo.trim(), fecha: TODAY, por };
  });
}
export const rechazarVoucher = (id: string, motivo: string) =>
  update((d) => { const p = d.pagos.find((x) => x.id === id); if (p) { p.estado = "rechazado"; p.motivoRechazo = motivo; } });

/** Cierre de caja de hoy del recuperador, si ya lo hizo (cada recuperador cierra una vez al día). */
export const cierreDeHoy = (db: Db, recId: string) => db.cierres.find((c) => c.recuperadorId === recId && c.fecha === TODAY);

export function cerrarCaja(recId: string, entregado: number) {
  if (cierreDeHoy(getDb(), recId)) throw new Error("Ya cerraste tu caja de hoy");
  update((d) => {
    const pagos = d.pagos.filter((p) => p.recuperadorId === recId && p.fecha === TODAY && p.metodo === "efectivo" && p.estado === "aplicado" && !p.cierreId);
    const id = `ci${Date.now()}`;
    const sistema = round2(pagos.reduce((s, p) => s + p.monto, 0));
    pagos.forEach((p) => (p.cierreId = id));
    d.cierres.unshift({ id, recuperadorId: recId, fecha: TODAY, sistema, entregado: round2(entregado), estado: "abierto" });
  });
}
export const confirmarCierre = (id: string) => update((d) => { const c = d.cierres.find((x) => x.id === id); if (c) c.estado = "confirmado"; });

export function deudaRecuperador(db: Db, recId: string) {
  return round2(db.cierres.filter((c) => c.recuperadorId === recId && c.estado === "confirmado").reduce((s, c) => s + Math.max(0, c.sistema - c.entregado), 0));
}

export function registrarCliente(c: Omit<Cliente, "id" | "claveCambiada" | "clasificacion" | "activo" | "registradoPor">, registradoPor: string | null): string {
  const id = `cl${Date.now()}`;
  update((d) => { d.clientes.unshift({ ...c, id, clasificacion: "normal", claveCambiada: false, activo: true, registradoPor }); });
  return id;
}
export function editarCliente(id: string, c: Omit<Cliente, "id" | "claveCambiada" | "clasificacion" | "activo" | "registradoPor">) {
  update((d) => { const x = d.clientes.find((k) => k.id === id); if (x) Object.assign(x, c); });
}
