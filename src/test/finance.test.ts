import { describe, expect, it } from "vitest";
import { buildSchedule, dueDates, findRate, aplicarPago, creditCode, couponCode, round2 } from "@/lib/finance";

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
  it.each([
    ["todos", 1, 252.97, 247.34, 5.63, 252.95, 59.38, 5059.38, "2026-11-29", "2026-12-18"],
    ["sin_domingos", 1, 253.59, 242.31, 11.28, 253.67, 71.88, 5071.88, "2026-11-30", "2026-12-22"],
    ["sin_domingos", 7, 271.3, 231.72, 39.58, 271.21, 425.91, 5425.91, "2026-12-05", "2027-04-17"],
    ["sin_domingos", 15, 297.82, 206.9, 90.92, 297.81, 956.39, 5956.39, "2026-12-14", "2027-09-28"],
  ] as const)("caso Excel %s periodo %s", (mod, per, cuota, cap1, int1, ult, intTot, total, f1, f20) => {
    const fs = dueDates("2026-11-28", 20, per, mod, []);
    const crono = buildSchedule(5000, 0.5, "2026-11-28", fs);
    expect(crono[0]).toMatchObject({ cuota, capital: cap1, interes: int1 });
    expect(crono[19]?.cuota).toBe(ult);
    expect(round2(crono.reduce((a, c) => a + c.interes, 0))).toBe(intTot);
    expect(round2(crono.reduce((a, c) => a + c.cuota, 0))).toBe(total);
    expect(fs[0]).toBe(f1);
    expect(fs[19]).toBe(f20);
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
    expect(r.moraPagada).toBe(2.47);
    expect(r.aplicaciones[0]).toMatchObject({ n: 1, monto: 252.97 });
  });
});

import { seedDb } from "@/lib/seed";
describe("datos de prueba", () => {
  const db = seedDb();
  it("53 créditos, 35 clientes, 4 recuperadores (uno inactivo)", () => {
    expect(db.creditos.length).toBe(53);
    expect(db.clientes.length).toBe(35);
    expect(db.recuperadores.length).toBe(4);
  });
  it("tiene todos los estados", () => {
    const e = new Set(db.creditos.map((c) => c.estado));
    for (const s of ["por_aprobar", "aprobado", "vigente", "cancelado", "renovado", "rechazado", "anulado"]) expect(e.has(s as never)).toBe(true);
  });
});
