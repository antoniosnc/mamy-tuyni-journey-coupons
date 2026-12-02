import { describe, expect, it } from "vitest";
import { buildSchedule, dueDates, findRate, aplicarPago, creditCode, couponCode } from "@/lib/finance";

describe("cronograma", () => {
  const fechas = dueDates("2026-11-28", 20, 1, "todos", []);
  const s = buildSchedule(5000, 0.5, "2026-11-28", fechas);
  it("cuota fija de S/ 252.97 para 5,000 al 50% en 20 cuotas diarias", () => {
    expect(s[0]?.cuota).toBe(252.97);
  });
  it("la última cuota paga el saldo: S/ 252.95", () => {
    expect(s[19]?.cuota).toBe(252.95);
  });
  it("primer vencimiento al día siguiente del desembolso", () => {
    expect(fechas[0]).toBe("2026-11-29");
  });
  it("sin domingos salta el domingo", () => {
    const f = dueDates("2026-11-28", 2, 1, "sin_domingos", []);
    expect(f).toEqual(["2026-11-30", "2026-12-01"]);
  });
});

describe("tarifario", () => {
  const rangos = [
    { min: 1000, max: 5000, tea: 0.5 },
    { min: 5000.01, max: 15000, tea: 0.75 },
    { min: 15000.01, max: 30000, tea: 0.85 },
  ];
  it("elige la tasa del rango", () => {
    expect(findRate(rangos, 5000)?.tea).toBe(0.5);
    expect(findRate(rangos, 5000.01)?.tea).toBe(0.75);
  });
  it("fuera de rango no tiene tasa", () => {
    expect(findRate(rangos, 999)).toBeNull();
    expect(findRate(rangos, 30001)).toBeNull();
  });
});

describe("códigos y pagos", () => {
  it("formatos de código", () => {
    expect(creditCode(1)).toBe("CR000000001");
    expect(couponCode("CR000000001", 1)).toBe("CR000000001-001");
  });
  it("el pago cubre primero la mora y luego la cuota más antigua", () => {
    const s = buildSchedule(5000, 0.5, "2026-11-28", dueDates("2026-11-28", 20, 1, "todos", []));
    const r = aplicarPago(s, 300, 0.01, "2026-11-30");
    expect(r.moraPagada).toBe(2.53);
    expect(r.aplicaciones[0]).toMatchObject({ n: 1, monto: 252.97 });
  });
});

import { seedDb } from "@/lib/seed";
describe("datos de prueba", () => {
  const db = seedDb();
  it("52 créditos, 35 clientes, 4 recuperadores (uno inactivo)", () => {
    expect(db.creditos.length).toBe(52);
    expect(db.clientes.length).toBe(35);
    expect(db.recuperadores.length).toBe(4);
  });
  it("tiene todos los estados", () => {
    const e = new Set(db.creditos.map((c) => c.estado));
    for (const s of ["por_aprobar", "aprobado", "vigente", "cancelado", "renovado", "rechazado", "anulado"]) expect(e.has(s as never)).toBe(true);
  });
});
