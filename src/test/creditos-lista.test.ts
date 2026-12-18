import { describe, expect, it } from "vitest";
import { seedDb } from "@/lib/seed";
import { errorRangoFechas, FILTRO_CREDITOS_INICIAL, filtrarCreditos, filtrosCreditosCambiados } from "@/lib/creditos";

const db = seedDb();
const F = FILTRO_CREDITOS_INICIAL;

describe("lista de Créditos", () => {
  it("abre solo con los vigentes", () => {
    const l = filtrarCreditos(db, F);
    expect(l.length).toBe(db.creditos.filter((c) => c.estado === "vigente").length);
    expect(l.every((c) => c.estado === "vigente")).toBe(true);
    expect(filtrarCreditos(db, { ...F, estado: "todos" })).toHaveLength(db.creditos.length);
  });
  it("filtra por fecha de desembolso con los dos bordes incluidos", () => {
    const todos = { ...F, estado: "todos" };
    const fechas = [...new Set(db.creditos.map((c) => c.desembolso))].sort();
    const d = fechas[Math.floor(fechas.length / 2)]!;
    const exacto = filtrarCreditos(db, { ...todos, desde: d, hasta: d });
    expect(exacto.length).toBeGreaterThan(0);
    expect(exacto.every((c) => c.desembolso === d)).toBe(true);
    const antes = filtrarCreditos(db, { ...todos, hasta: d }).length, despues = filtrarCreditos(db, { ...todos, desde: d }).length;
    expect(antes + despues - exacto.length).toBe(db.creditos.length);
  });
  it("combina estado, búsqueda sin tildes y fechas", () => {
    const l = filtrarCreditos(db, { ...F, q: "huaman" });
    expect(l.length).toBeGreaterThan(0);
    expect(l.every((c) => c.estado === "vigente")).toBe(true);
    expect(filtrarCreditos(db, { ...F, q: "huaman", desde: "2099-01-01" })).toHaveLength(0);
  });
  it("sabe si los filtros cambiaron y valida el rango", () => {
    expect(filtrosCreditosCambiados(F)).toBe(false);
    expect(filtrosCreditosCambiados({ ...F, estado: "todos" })).toBe(true);
    expect(filtrosCreditosCambiados({ ...F, q: "  " })).toBe(false);
    expect(errorRangoFechas("2026-11-20", "2026-11-10")).toContain("posterior");
    expect(errorRangoFechas("2026-11-10", "")).toBeNull();
  });
});
