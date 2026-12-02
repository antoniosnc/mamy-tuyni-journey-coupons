// Reglas puras del módulo Pagos: estado de cuenta, montos rápidos, reparto y anulación.
import { deudaFecha, diffDays, moraCuota, pendienteCuota, round2, saldoCredito, TODAY, type Cuota } from "./finance";
import { deudaRenovacion } from "./creditos";
import type { Credito, Db, Pago, Producto } from "./types";

export const BANCOS = ["BCP", "Interbank", "BBVA", "Scotiabank", "Banco de la Nación", "Yape", "Plin", "Otro"] as const;

export interface EstadoCuenta {
  montoVencido: number; // cuotas vencidas + mora (+ comisión pendiente)
  nVencidas: number;
  mora: number;
  comision: number;
  cuota: Cuota | null; // cuota de hoy o próxima
  esHoy: boolean;
  montoCuota: number;
  deudaTotal: number; // para cancelar hoy
}

/** Comisión fija aún no cobrada del crédito. */
export function comisionPendiente(db: Db, c: Credito, cond: Producto): number {
  const pagada = db.pagos.filter((p) => p.creditoId === c.id && p.estado === "aplicado").reduce((s, p) => s + (p.comision ?? 0), 0);
  return round2(Math.max(0, (cond.comisionFija ?? 0) - pagada));
}

export function estadoCuenta(cuotas: Cuota[], tea: number, tasaMora: number, comision = 0, today = TODAY): EstadoCuenta {
  const d = deudaFecha(cuotas, tasaMora, today);
  const cuota = d.cuotaHoy ?? cuotas.find((q) => q.fecha > today && pendienteCuota(q) > 0) ?? null;
  const hayVencido = d.vencidas.length > 0;
  return {
    montoVencido: round2(d.montoVencido + d.mora + (hayVencido ? comision : 0)), nVencidas: d.vencidas.length, mora: d.mora, comision,
    cuota, esHoy: !!d.cuotaHoy, montoCuota: cuota ? pendienteCuota(cuota) : 0,
    deudaTotal: round2(deudaRenovacion(cuotas, tea, tasaMora, today).total + comision),
  };
}

/** Monto que paga las k cuotas pendientes más antiguas completas, con su mora y la comisión. */
export function montoVariasCuotas(cuotas: Cuota[], k: number, tasaMora: number, comision = 0, today = TODAY): number {
  const pend = cuotas.filter((q) => pendienteCuota(q) > 0).slice(0, Math.max(0, k));
  return round2(comision + pend.reduce((s, q) => s + pendienteCuota(q) + moraCuota(q, tasaMora, today), 0));
}

/** Cronograma para cancelar hoy: las cuotas futuras solo cobran el interés devengado a la fecha. */
export function cuotasCancelacion(cuotas: Cuota[], tea: number, today = TODAY): Cuota[] {
  const i = Math.pow(1 + tea, 1 / 360) - 1;
  let primera = true;
  return cuotas.map((q) => {
    if (q.fecha <= today) return { ...q };
    const intPag = Math.min(q.pagado, q.interes);
    let interes = intPag;
    if (primera) {
      primera = false;
      const d = Math.max(0, Math.min(q.dias, q.dias - diffDays(today, q.fecha)));
      interes = Math.max(intPag, round2(q.saldo * (Math.pow(1 + i, d) - 1)));
    }
    interes = round2(interes);
    return { ...q, interes, cuota: round2(q.capital + interes) };
  });
}

export interface LineaReparto { n: number; comision: number; mora: number; interes: number; capital: number; total: number; pagada: boolean; falta: number }
export interface Reparto { cuotas: Cuota[]; lineas: LineaReparto[]; comision: number; mora: number; interes: number; capital: number; saldoDespues: number; cancela: boolean; sobrante: number }

/** Desde la cuota más antigua; en cada cuota: comisión → mora → interés → capital. Pagar la deuda total cancela el crédito. */
export function repartirPago(cuotas: Cuota[], monto: number, tea: number, tasaMora: number, comision = 0, today = TODAY): Reparto {
  const total = estadoCuenta(cuotas, tea, tasaMora, comision, today).deudaTotal;
  const cancela = monto >= total - 0.005 && total > 0;
  const nuevas = cancela ? cuotasCancelacion(cuotas, tea, today) : cuotas.map((q) => ({ ...q }));
  let resto = round2(monto);
  let comPend = comision;
  const lineas: LineaReparto[] = [];
  for (const q of nuevas) {
    if (resto <= 0) break;
    const mora = moraCuota(q, tasaMora, today);
    const pend = pendienteCuota(q);
    if (pend <= 0 && mora <= 0 && comPend <= 0) continue;
    const take = (v: number) => { const a = round2(Math.min(resto, v)); resto = round2(resto - a); return a; };
    const lc = take(comPend); comPend = round2(comPend - lc);
    const lm = take(mora);
    const li = take(Math.max(0, q.interes - q.pagado));
    const lk = take(pend - Math.max(0, q.interes - q.pagado));
    q.pagado = round2(q.pagado + li + lk);
    if (lm) q.moraPagada = round2((q.moraPagada ?? 0) + lm);
    const falta = round2(pendienteCuota(q) + moraCuota(q, tasaMora, today));
    lineas.push({ n: q.n, comision: lc, mora: lm, interes: li, capital: lk, total: round2(lc + lm + li + lk), pagada: falta <= 0.001, falta });
  }
  const sum = (k: "comision" | "mora" | "interes" | "capital") => round2(lineas.reduce((s, l) => s + l[k], 0));
  return { cuotas: nuevas, lineas, comision: sum("comision"), mora: sum("mora"), interes: sum("interes"), capital: sum("capital"), saldoDespues: saldoCredito(nuevas), cancela, sobrante: resto };
}

export function errorMonto(monto: number, deudaTotal: number): string | null {
  if (!Number.isFinite(monto) || monto <= 0) return "El monto debe ser mayor que 0";
  if (round2(monto) > round2(deudaTotal)) return `El monto no puede ser mayor a la deuda total de S/ ${deudaTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return null;
}

export const operacionRegistrada = (db: Db, op: string) =>
  !!op.trim() && db.pagos.some((p) => p.operacion?.trim().toLowerCase() === op.trim().toLowerCase() && p.estado !== "rechazado" && p.estado !== "anulado");

const clave = (p: Pago) => `${p.fecha}${p.hora}${p.id.padStart(16, "0")}`;
/** Último pago aplicado de un crédito. */
export const ultimoAplicado = (db: Db, creditoId: string) =>
  db.pagos.filter((p) => p.creditoId === creditoId && p.estado === "aplicado").sort((a, b) => clave(b).localeCompare(clave(a)))[0] ?? null;

/** null si el pago se puede anular; si no, el motivo. */
export function bloqueoAnularPago(db: Db, p: Pago): string | null {
  if (p.estado !== "aplicado") return "Solo se anulan pagos aplicados";
  if (ultimoAplicado(db, p.creditoId)?.id !== p.id) return "Solo se puede anular el último pago aplicado del crédito";
  if (p.metodo === "efectivo" && p.cierreId) {
    const ci = db.cierres.find((c) => c.id === p.cierreId);
    if (!ci || ci.estado === "confirmado") return "El cierre de caja de ese día ya fue confirmado";
  }
  return null;
}

/** Cuotas como estaban antes del pago. */
export function revertirCuotas(cuotas: Cuota[], p: Pago): Cuota[] {
  if (p.cuotasAntes) return structuredClone(p.cuotasAntes);
  return cuotas.map((q) => {
    const a = p.aplicaciones.find((x) => x.n === q.n);
    if (!a) return { ...q };
    const capInt = a.capital !== undefined ? round2(a.capital + a.interes) : a.monto;
    return { ...q, pagado: round2(Math.max(0, q.pagado - capInt)), moraPagada: round2(Math.max(0, (q.moraPagada ?? 0) - (a.mora ?? 0))) };
  });
}

/** Créditos que puede cobrar la sesión, filtrados por DNI, nombre, código de crédito o de cupón. */
export function buscarCreditosPago(db: Db, texto: string, recuperadorId: string | null, esPropio: (clienteId: string) => boolean): Credito[] {
  const t = texto.trim().toLowerCase();
  const cod = t.replace(/-\d+$/, "");
  return db.creditos.filter((c) => {
    if (c.estado !== "vigente") return false;
    if (recuperadorId && (c.recuperadorId !== recuperadorId || esPropio(c.clienteId))) return false;
    if (!t) return true;
    const cli = db.clientes.find((x) => x.id === c.clienteId);
    return c.id.toLowerCase() === cod || c.id.toLowerCase().includes(t) || !!cli && (cli.dni.includes(t) || `${cli.nombres} ${cli.apellidos}`.toLowerCase().includes(t) || `${cli.apellidos} ${cli.nombres}`.toLowerCase().includes(t));
  });
}
