// Pure financial and date logic for MamyTuyni. Dates are ISO strings (YYYY-MM-DD) in UTC.
export const TODAY = "2026-12-01";

export type ProductoId = string;
export type Modalidad = "todos" | "sin_domingos";
export type Clasificacion = "normal" | "potencial" | "perdida";

export interface Rango {
  min: number;
  max: number;
  tea: number; // decimal, 0.5 = 50%
}

export interface Cuota {
  n: number;
  fecha: string;
  dias: number;
  saldo: number; // saldo de capital al inicio del periodo
  capital: number;
  interes: number;
  cuota: number;
  pagado: number;
  moraPagada?: number; // mora ya cobrada de esta cuota
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Days from a to b (b - a). */
export function diffDays(a: string, b: string): number {
  return Math.round(
    (Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000,
  );
}

export function isSunday(iso: string): boolean {
  return new Date(iso + "T00:00:00Z").getUTCDay() === 0;
}

export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function fmtMoney(n: number): string {
  const s = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${n < 0 ? "-" : ""}S/ ${s}`;
}

export function creditCode(seq: number): string {
  return "CR" + String(seq).padStart(9, "0");
}

export function couponCode(credit: string, n: number): string {
  return `${credit}-${String(n).padStart(3, "0")}`;
}

/** Finds the TEA for an amount, or null when it is outside every range. */
export function findRate(rangos: Rango[], monto: number): Rango | null {
  return rangos.find((r) => monto >= r.min && monto <= r.max) ?? null;
}

export function dueDates(
  desembolso: string,
  n: number,
  periodo: number,
  modalidad: Modalidad,
  feriados: string[],
): string[] {
  const out: string[] = [];
  let base = desembolso;
  for (let k = 0; k < n; k++) {
    base = addDays(base, periodo);
    let d = base;
    if (modalidad === "sin_domingos") {
      while (isSunday(d) || feriados.includes(d)) d = addDays(d, 1);
      base = d;
    }
    out.push(d);
  }
  return out;
}

export function buildSchedule(monto: number, tea: number, desembolso: string, fechas: string[]): Cuota[] {
  const i = Math.pow(1 + tea, 1 / 360) - 1;
  const suma = fechas.reduce((s, f) => s + Math.pow(1 + i, -diffDays(desembolso, f)), 0);
  const fija = round2(monto / suma);
  let saldo = monto;
  let prev = desembolso;
  return fechas.map((fecha, idx) => {
    const dias = diffDays(prev, fecha);
    prev = fecha;
    const interes = round2(saldo * (Math.pow(1 + i, dias) - 1));
    const last = idx === fechas.length - 1;
    const capital = last ? round2(saldo) : Math.min(round2(saldo), Math.max(0, round2(fija - interes)));
    const cuota = last ? round2(saldo + interes) : fija;
    const row: Cuota = { n: idx + 1, fecha, dias, saldo: round2(saldo), capital, interes, cuota, pagado: 0 };
    saldo = round2(saldo - capital);
    return row;
  });
}

export type EstadoCuota = "pagada" | "parcial" | "vencida" | "pendiente";

export function estadoCuota(c: Cuota, today = TODAY): EstadoCuota {
  if (c.pagado >= c.cuota - 0.001) return "pagada";
  if (c.fecha < today) return "vencida";
  if (c.pagado > 0) return "parcial";
  return "pendiente";
}

export function pendienteCuota(c: Cuota): number {
  return round2(Math.max(0, c.cuota - c.pagado));
}

/** Capital pendiente de una cuota (asumiendo prelación interés → capital en `pagado`). */
export function capitalPendienteCuota(c: Cuota): number {
  const intPag = Math.min(c.pagado, c.interes);
  const capPag = Math.max(0, c.pagado - intPag);
  return round2(Math.max(0, c.capital - capPag));
}

/** Mora: tasa diaria (decimal) sobre el capital pendiente de la cuota por cada día de atraso. */
export function moraCuota(c: Cuota, tasaMoraDiaria: number, today = TODAY): number {
  const dias = diffDays(c.fecha, today);
  if (dias <= 0) return 0;
  return round2(Math.max(0, capitalPendienteCuota(c) * tasaMoraDiaria * dias - (c.moraPagada ?? 0)));
}

export function saldoCredito(cuotas: Cuota[]): number {
  return round2(cuotas.reduce((s, c) => s + pendienteCuota(c), 0));
}

export function diasAtraso(cuotas: Cuota[], today = TODAY): number {
  const first = cuotas.find((c) => pendienteCuota(c) > 0 && c.fecha < today);
  return first ? diffDays(first.fecha, today) : 0;
}

export interface DeudaFecha {
  vencidas: Cuota[];
  montoVencido: number;
  mora: number;
  cuotaHoy: Cuota | null;
  montoHoy: number;
  total: number;
}

export function deudaFecha(cuotas: Cuota[], tasaMora: number, today = TODAY): DeudaFecha {
  const vencidas = cuotas.filter((c) => c.fecha < today && pendienteCuota(c) > 0);
  const montoVencido = round2(vencidas.reduce((s, c) => s + pendienteCuota(c), 0));
  const mora = round2(vencidas.reduce((s, c) => s + moraCuota(c, tasaMora, today), 0));
  const cuotaHoy = cuotas.find((c) => c.fecha === today && pendienteCuota(c) > 0) ?? null;
  const montoHoy = cuotaHoy ? pendienteCuota(cuotaHoy) : 0;
  return { vencidas, montoVencido, mora, cuotaHoy, montoHoy, total: round2(montoVencido + mora + montoHoy) };
}

export interface Aplicacion {
  n: number;
  monto: number;
  interes: number;
}

/**
 * Aplica un pago: primero la mora, luego las cuotas en orden.
 * Devuelve las cuotas actualizadas, la mora cobrada y lo aplicado a cada cuota.
 */
export function aplicarPago(cuotas: Cuota[], monto: number, tasaMora: number, today = TODAY) {
  const moraTotal = deudaFecha(cuotas, tasaMora, today).mora;
  let resto = round2(monto);
  const moraPagada = round2(Math.min(resto, moraTotal));
  resto = round2(resto - moraPagada);
  const aplicaciones: Aplicacion[] = [];
  const nuevas = cuotas.map((c) => ({ ...c }));
  for (const c of nuevas) {
    if (resto <= 0) break;
    const pend = pendienteCuota(c);
    if (pend <= 0) continue;
    const a = round2(Math.min(resto, pend));
    const interesPend = Math.max(0, c.interes - c.pagado);
    const interes = round2(Math.min(a, interesPend));
    c.pagado = round2(c.pagado + a);
    resto = round2(resto - a);
    aplicaciones.push({ n: c.n, monto: a, interes });
  }
  return { cuotas: nuevas, moraPagada, aplicaciones, sobrante: resto };
}
