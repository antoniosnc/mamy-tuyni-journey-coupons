import { beforeEach, describe, expect, it } from "vitest";
import { buildSchedule, dueDates, saldoCredito } from "@/lib/finance";
import { bloqueoAnularPago, errorMonto, estadoCuenta, montoVariasCuotas, repartirPago, ultimoAplicado } from "@/lib/pagos";
import { anularPago, bloqueoValidarVoucher, cerrarCaja, registrarPago, validarVoucher } from "@/lib/actions";
import { getDb, reiniciarDemo } from "@/lib/store";
import { seedDb } from "@/lib/seed";

const HOY = "2026-12-01";
const cuotas = buildSchedule(3000, 0.65, "2026-11-05", dueDates("2026-11-05", 8, 7, "todos", []));
const MORA = 0.004;

describe("reparto del pago", () => {
  it("aplica desde la cuota más antigua: mora → interés → capital", () => {
    const r = repartirPago(cuotas, 100, 0.65, MORA, 0, HOY);
    const l = r.lineas[0];
    expect(l?.n).toBe(1);
    expect(l!.mora).toBeGreaterThan(0);
    expect(l!.interes).toBe(cuotas[0]!.interes);
    expect(l!.total).toBe(100);
    expect(l!.pagada).toBe(false);
  });
  it("la comisión se cobra antes que la mora", () => {
    const r = repartirPago(cuotas, 5, 0.65, MORA, 10, HOY);
    expect(r.lineas[0]).toMatchObject({ comision: 5, mora: 0 });
  });
  it("el sobrante pasa a la siguiente cuota completa", () => {
    const k2 = montoVariasCuotas(cuotas, 2, MORA, 0, HOY);
    const r = repartirPago(cuotas, k2, 0.65, MORA, 0, HOY);
    expect(r.lineas.map((l) => l.pagada)).toEqual([true, true]);
  });
  it("pagar la deuda total cancela el crédito y deja saldo 0", () => {
    const ec = estadoCuenta(cuotas, 0.65, MORA, 0, HOY);
    const r = repartirPago(cuotas, ec.deudaTotal, 0.65, MORA, 0, HOY);
    expect(r.cancela).toBe(true);
    expect(r.saldoDespues).toBe(0);
  });
  it("monto vencido = 3 cuotas vencidas + mora", () => {
    const ec = estadoCuenta(cuotas, 0.65, MORA, 0, HOY);
    expect(ec.nVencidas).toBe(3);
    expect(ec.montoVencido).toBe(montoVariasCuotas(cuotas, 3, MORA, 0, HOY));
  });
  it("el monto debe ser mayor que 0 y no superar la deuda total", () => {
    expect(errorMonto(0, 100)).toBe("El monto debe ser mayor que 0");
    expect(errorMonto(100.01, 100)).toBe("El monto no puede ser mayor a la deuda total de S/ 100.00");
    expect(errorMonto(50, 100)).toBeNull();
  });
});

describe("registro y anulación", () => {
  beforeEach(() => { localStorage.clear(); reiniciarDemo(); });
  it("seed: 25 pagos de prueba y CR000000053 con 3 cuotas vencidas", () => {
    const db = seedDb();
    expect(db.pagos.filter((p) => p.id.startsWith("pgx") || p.id.startsWith("pgv")).length).toBe(25);
    expect(db.pagos.filter((p) => p.estado === "rechazado").length).toBe(1);
    expect(db.pagos.filter((p) => p.estado === "anulado").length).toBe(1);
    const c = db.creditos.find((x) => x.id === "CR000000053")!;
    expect(estadoCuenta(c.cuotas, c.tea, 0.004, 0).nVencidas).toBe(3);
  });
  it("anular revierte las cuotas y solo el último pago aplicado", () => {
    const antes = structuredClone(getDb().creditos.find((x) => x.id === "CR000000053")!.cuotas);
    const p1 = registrarPago("CR000000053", 50, "efectivo", null, null);
    const p2 = registrarPago("CR000000053", 30, "efectivo", null, null);
    expect(bloqueoAnularPago(getDb(), getDb().pagos.find((p) => p.id === p1)!)).toBe("Solo se puede anular el último pago aplicado del crédito");
    anularPago(p2, "Error", "Prestamista");
    expect(ultimoAplicado(getDb(), "CR000000053")?.id).toBe(p1);
    anularPago(p1, "Error", "Prestamista");
    expect(getDb().creditos.find((x) => x.id === "CR000000053")!.cuotas).toEqual(antes);
    expect(getDb().pagos.find((p) => p.id === p1)?.estado).toBe("anulado");
  });
  it("cancelar el crédito lo pasa a Cancelado y el prestamista queda como receptor", () => {
    const db = getDb(); const c = db.creditos.find((x) => x.id === "CR000000053")!;
    const total = estadoCuenta(c.cuotas, c.tea, 0.004, 0).deudaTotal;
    const id = registrarPago(c.id, total, "efectivo", null, null);
    expect(getDb().creditos.find((x) => x.id === c.id)?.estado).toBe("cancelado");
    expect(saldoCredito(getDb().creditos.find((x) => x.id === c.id)!.cuotas)).toBe(0);
    expect(getDb().pagos.find((p) => p.id === id)?.recibidoPor).toBe("prestamista");
  });
  it("no anula efectivo con cierre confirmado", () => {
    const db = getDb(); const p = db.pagos.find((x) => x.cierreId === "historico" && x.estado === "aplicado" && ultimoAplicado(db, x.creditoId)?.id === x.id)!;
    expect(bloqueoAnularPago(db, p)).toBe("El cierre de caja de ese día ya fue confirmado");
  });
  it("número de operación repetido se rechaza", () => {
    const op = getDb().pagos.find((p) => p.operacion)!.operacion!;
    expect(() => registrarPago("CR000000053", 10, "voucher", "data:x", null, { banco: "BCP", operacion: op, fechaOperacion: "2026-12-01" })).toThrow("Este número de operación ya fue registrado");
  });
  it("un voucher no se valida si el crédito se canceló mientras esperaba", () => {
    const v = registrarPago("CR000000053", 50, "voucher", "data:x", null, { banco: "BCP", operacion: "OP-TEST-1", fechaOperacion: "2026-12-01" });
    const c = getDb().creditos.find((x) => x.id === "CR000000053")!;
    const cond = c.condiciones!;
    registrarPago(c.id, estadoCuenta(c.cuotas, c.tea, cond.tasaMora).deudaTotal, "efectivo", null, null);
    expect(getDb().creditos.find((x) => x.id === c.id)!.estado).toBe("cancelado");
    expect(() => validarVoucher(v)).toThrow("ya no está vigente");
    expect(getDb().pagos.find((p) => p.id === v)!.estado).toBe("por_validar");
  });
  it("un voucher no se valida si supera la deuda actual del crédito", () => {
    const c = getDb().creditos.find((x) => x.id === "CR000000053")!;
    const deuda = estadoCuenta(c.cuotas, c.tea, c.condiciones!.tasaMora).deudaTotal;
    const v = registrarPago(c.id, deuda, "voucher", "data:x", null, { banco: "BCP", operacion: "OP-TEST-2", fechaOperacion: "2026-12-01" });
    registrarPago(c.id, 100, "efectivo", null, null);
    expect(() => validarVoucher(v)).toThrow("no puede ser mayor a la deuda total");
    expect(bloqueoValidarVoucher(getDb(), getDb().pagos.find((p) => p.id === v)!)).not.toBeNull();
  });
  it("un voucher válido se aplica una sola vez", () => {
    const v = registrarPago("CR000000053", 40, "voucher", "data:x", null, { banco: "BCP", operacion: "OP-TEST-3", fechaOperacion: "2026-12-01" });
    validarVoucher(v);
    expect(getDb().pagos.find((p) => p.id === v)!.estado).toBe("aplicado");
    expect(() => validarVoucher(v)).toThrow("ya fue revisado");
  });
  it("cada recuperador cierra su caja una sola vez al día", () => {
    const c = getDb().creditos.find((x) => x.estado === "vigente" && x.recuperadorId === "r1")!;
    registrarPago(c.id, 10, "efectivo", null, "r1");
    cerrarCaja("r1", 10);
    expect(() => cerrarCaja("r1", 0)).toThrow("Ya cerraste tu caja de hoy");
    expect(getDb().cierres.filter((k) => k.recuperadorId === "r1" && k.fecha === HOY).length).toBe(1);
  });
  it("tras cerrar la caja no se registra más efectivo ese día, pero sí vouchers", () => {
    const c = getDb().creditos.find((x) => x.estado === "vigente" && x.recuperadorId === "r1")!;
    registrarPago(c.id, 10, "efectivo", null, "r1");
    cerrarCaja("r1", 10);
    expect(() => registrarPago(c.id, 10, "efectivo", null, "r1")).toThrow("Ya cerraste tu caja de hoy");
    expect(() => registrarPago(c.id, 10, "voucher", "data:x", "r1", { banco: "BCP", operacion: "OP-TEST-4", fechaOperacion: HOY })).not.toThrow();
    expect(() => registrarPago(c.id, 10, "efectivo", null, null)).not.toThrow();
  });
});
