import { describe, expect, it } from "vitest";
import { enRangoAtraso, errorRangoVencimiento, FILTRO_INICIAL, filtrarMorosidad, hayFiltros } from "@/lib/morosidad";

const fila = (dias: number, clasificacion: "normal" | "potencial" | "perdida", estadoCredito = "vigente", nombre = "Huamán Quispe", vencimiento = "2026-11-20") => ({ dias, clasificacion, estadoCredito, vencimiento, textos: [nombre, "CR1"] });

describe("filtros de morosidad", () => {
  it("rangos de días de atraso con sus bordes", () => {
    expect(enRangoAtraso(7, "1-7")).toBe(true);
    expect(enRangoAtraso(8, "1-7")).toBe(false);
    expect(enRangoAtraso(8, "8-15")).toBe(true);
    expect(enRangoAtraso(60, "31-60")).toBe(true);
    expect(enRangoAtraso(61, "61+")).toBe(true);
    expect(enRangoAtraso(400, "61+")).toBe(true);
    expect(enRangoAtraso(3, "todos")).toBe(true);
  });
  it("solo muestra créditos vigentes, aunque no haya filtros", () => {
    const filas = [fila(5, "normal"), fila(40, "perdida", "cancelado"), fila(12, "potencial", "renovado")];
    expect(filtrarMorosidad(filas, FILTRO_INICIAL)).toHaveLength(1);
  });
  it("combina días de atraso, clasificación y búsqueda", () => {
    const filas = [fila(5, "normal"), fila(10, "potencial"), fila(45, "perdida", "vigente", "Torres Vargas")];
    expect(filtrarMorosidad(filas, { ...FILTRO_INICIAL, atraso: "8-15" }).map((r) => r.dias)).toEqual([10]);
    expect(filtrarMorosidad(filas, { ...FILTRO_INICIAL, clasificacion: "perdida" }).map((r) => r.dias)).toEqual([45]);
    expect(filtrarMorosidad(filas, { ...FILTRO_INICIAL, q: "huaman", atraso: "1-7" }).map((r) => r.dias)).toEqual([5]);
    expect(filtrarMorosidad(filas, { ...FILTRO_INICIAL, q: "torres", atraso: "1-7" })).toHaveLength(0);
  });
  it("detecta si hay filtros aplicados", () => {
    expect(hayFiltros(FILTRO_INICIAL)).toBe(false);
    expect(hayFiltros({ ...FILTRO_INICIAL, atraso: "61+" })).toBe(true);
  });
  it("filtra por fecha de vencimiento, con los dos bordes incluidos", () => {
    const filas = [fila(30, "potencial", "vigente", "A", "2026-11-01"), fila(15, "potencial", "vigente", "B", "2026-11-16"), fila(1, "normal", "vigente", "C", "2026-11-30")];
    const venc = (desde: string, hasta: string) => filtrarMorosidad(filas, { ...FILTRO_INICIAL, desde, hasta }).map((r) => r.vencimiento);
    expect(venc("2026-11-01", "2026-11-16")).toEqual(["2026-11-01", "2026-11-16"]);
    expect(venc("2026-11-17", "")).toEqual(["2026-11-30"]);
    expect(venc("", "2026-11-01")).toEqual(["2026-11-01"]);
    expect(venc("", "")).toHaveLength(3);
    expect(hayFiltros({ ...FILTRO_INICIAL, hasta: "2026-11-01" })).toBe(true);
  });
  it("avisa si la fecha de inicio es posterior a la fecha fin", () => {
    expect(errorRangoVencimiento({ ...FILTRO_INICIAL, desde: "2026-11-20", hasta: "2026-11-10" })).toContain("posterior");
    expect(errorRangoVencimiento({ ...FILTRO_INICIAL, desde: "2026-11-10", hasta: "2026-11-10" })).toBeNull();
  });
});
