import { beforeEach, describe, expect, it } from "vitest";
import { seedDb } from "@/lib/seed";
import { creditosVisibles, clientesVisibles } from "@/lib/demo-access";
import { findRate, dueDates } from "@/lib/finance";
import { asignar, crearCredito, deudaRecuperador, confirmarCierre, registrarPago, validarVoucher } from "@/lib/actions";
import { getDb, reiniciarDemo } from "@/lib/store";

describe("tarifario solicitado", () => {
  const db = seedDb();
  it.each([
    ["diario", 1000, 0.50], ["diario", 5000, 0.50], ["diario", 5000.01, 0.75], ["diario", 15000.01, 0.85],
    ["semanal", 1000, 0.65], ["semanal", 5000.01, 0.75], ["semanal", 15000.01, 0.85],
    ["quincenal", 1000, 0.70], ["quincenal", 5000.01, 0.85], ["quincenal", 15000.01, 0.60],
  ])("%s monto %s aplica TEA %s", (id, monto, tea) => {
    const p = db.productos.find((p) => p.id === id);
    expect(findRate(p?.rangos ?? [], Number(monto))?.tea).toBe(tea);
  });
  it("productos cada 1, 7 y 15 días", () => {
    expect(db.productos.map((p) => p.periodo)).toEqual([1, 7, 15]);
  });
  it("no cobrar feriados pasa al siguiente día hábil", () => {
    expect(dueDates("2026-12-07", 2, 1, "sin_domingos", ["2026-12-08", "2026-12-09"])).toEqual(["2026-12-10", "2026-12-11"]);
  });
  it("DNI de ocho dígitos", () => {
    expect(db.clientes.every((c) => /^\d{8}$/.test(c.dni))).toBe(true);
  });
});

describe("visibilidad de demostración", () => {
  const db = seedDb();
  it("cliente solo consulta sus créditos", () => {
    const cs = creditosVisibles(db, { rol: "cliente", id: "cl1" });
    expect(cs.map((c) => c.id)).toEqual(["CR000000001", "CR000000011"]);
  });
  it("recuperador solo ve créditos asignados a él", () => {
    const cs = creditosVisibles(db, { rol: "recuperador", id: "r1" });
    expect(cs.length).toBeGreaterThan(0);
    expect(cs.every((c) => c.recuperadorId === "r1")).toBe(true);
    expect(clientesVisibles(db, { rol: "recuperador", id: "r1" }).some((c) => c.id === "cl9")).toBe(false);
  });
  it("cliente de primer ingreso necesita cambiar contraseña", () => {
    expect(db.clientes.find((c) => c.dni === "45678912")?.claveCambiada).toBe(false);
  });
});

describe("operaciones del prototipo", () => {
  beforeEach(() => reiniciarDemo());
  it("asignación por crédito no altera otros créditos del mismo cliente", () => {
    asignar(["CR000000001"], "r2", "Cambio de ruta");
    const db = getDb();
    expect(db.creditos.find((c) => c.id === "CR000000001")?.recuperadorId).toBe("r2");
    expect(db.creditos.find((c) => c.id === "CR000000011")?.recuperadorId).toBe("r1");
    expect(db.creditos.find((c) => c.id === "CR000000001")?.historial.at(-1)?.motivo).toBe("Cambio de ruta");
  });
  it("propuesta del recuperador queda por aprobar", () => {
    const id = crearCredito({ clienteId: "cl1", producto: "diario", monto: 5000, tea: 0.5, nCuotas: 20, modalidad: "todos", recuperadorId: "r1", desembolso: "2026-11-28" }, "r1");
    expect(getDb().creditos.find((c) => c.id === id)?.estado).toBe("por_aprobar");
  });
  it("faltante confirmado queda como deuda del recuperador", () => {
    confirmarCierre("ci3");
    expect(deudaRecuperador(getDb(), "r1")).toBe(15.2);
    expect(deudaRecuperador(getDb(), "r2")).toBe(30);
  });
  it("voucher no reduce saldo hasta ser validado", () => {
    const antes = getDb().creditos.find((c) => c.id === "CR000000001")?.cuotas.map((q) => q.pagado);
    const id = registrarPago("CR000000001", 100, "voucher", "yape", "r1");
    expect(getDb().creditos.find((c) => c.id === "CR000000001")?.cuotas.map((q) => q.pagado)).toEqual(antes);
    validarVoucher(id);
    expect(getDb().creditos.find((c) => c.id === "CR000000001")?.cuotas.map((q) => q.pagado)).not.toEqual(antes);
  });
});

import { bloqueoEditarAnular, deudaRenovacion, minimoDesembolso, MSG_DESEMBOLSADO } from "@/lib/creditos";
describe("módulo Créditos", () => {
  const db = seedDb();
  const get = (e: string) => db.creditos.find((c) => c.estado === e)!;
  it("un crédito desembolsado no se edita ni se anula", () => {
    for (const e of ["vigente", "cancelado", "renovado"]) expect(bloqueoEditarAnular(get(e), { rol: "prestamista", id: "admin" })).toBe(MSG_DESEMBOLSADO);
  });
  it("el recuperador solo modifica sus propias propuestas por aprobar", () => {
    const p = get("por_aprobar");
    expect(bloqueoEditarAnular(p, { rol: "recuperador", id: p.propuestoPor! })).toBeNull();
    expect(bloqueoEditarAnular(p, { rol: "recuperador", id: "otro" })).not.toBeNull();
    expect(bloqueoEditarAnular(get("aprobado"), { rol: "recuperador", id: get("aprobado").recuperadorId! })).not.toBeNull();
    expect(bloqueoEditarAnular(get("aprobado"), { rol: "prestamista", id: "admin" })).toBeNull();
  });
  it("desembolso mínimo es el 30% de la deuda", () => {
    expect(minimoDesembolso(1000, 30)).toBe(300);
  });
  it("deuda actual = capital + interés + mora y sin pagos equivale al monto más interés devengado", () => {
    const c = get("vigente");
    const d = deudaRenovacion(c.cuotas, c.tea, 0.001);
    expect(d.total).toBeCloseTo(d.capital + d.interes + d.mora, 2);
    const nuevo = deudaRenovacion(c.cuotas.map((q) => ({ ...q, pagado: 0 })), c.tea, 0, c.desembolso);
    expect(nuevo.capital).toBeCloseTo(c.monto, 0);
    expect(nuevo.interes).toBe(0);
  });
});
