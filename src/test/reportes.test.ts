import { describe, expect, it } from "vitest";
import { seedDb } from "@/lib/seed";
import { datosReporte, ESTADOS_REPORTE, estadoInicial } from "@/lib/reportes";

const db = seedDb();
const DESDE = "2026-01-01", HASTA = "2026-12-31";
const col = (tipo: Parameters<typeof datosReporte>[1], estado: string, nombre: string) => {
  const d = datosReporte(db, tipo, DESDE, HASTA, estado); const i = d.columnas.indexOf(nombre);
  return d.filas.map((f) => f[i]);
};

describe("filtro de estado en reportes", () => {
  it("solo los reportes con estados propios tienen filtro", () => {
    expect(Object.keys(ESTADOS_REPORTE).sort()).toEqual(["Cierres de caja", "Clientes", "Cobranzas", "Créditos"]);
  });
  it("Cobranzas abre con los pagos aplicados; el resto con todos", () => {
    expect(estadoInicial("Cobranzas")).toBe("aplicado");
    expect(estadoInicial("Créditos")).toBe("todos");
    expect(new Set(col("Cobranzas", estadoInicial("Cobranzas"), "Estado"))).toEqual(new Set(["Aplicado"]));
  });
  it("Créditos: el filtro deja solo el estado elegido y 'todos' los suma", () => {
    const todos = datosReporte(db, "Créditos", DESDE, HASTA, "todos").filas.length;
    const vig = col("Créditos", "vigente", "Estado");
    expect(vig.length).toBeGreaterThan(0);
    expect(new Set(vig)).toEqual(new Set(["Vigente"]));
    const suma = ESTADOS_REPORTE["Créditos"]!.reduce((s, e) => s + datosReporte(db, "Créditos", DESDE, HASTA, e.value).filas.length, 0);
    expect(suma).toBe(todos);
  });
  it("Cobranzas, Clientes y Cierres filtran por su propio estado", () => {
    expect(new Set(col("Cobranzas", "por_validar", "Estado"))).toEqual(new Set(["Pendiente de validación"]));
    expect(col("Cobranzas", "anulado", "Estado")).toHaveLength(1);
    expect(new Set(col("Clientes", "activo", "Estado"))).toEqual(new Set(["Activo"]));
    expect(new Set(col("Cierres de caja", "abierto", "Estado"))).toEqual(new Set(["Abierto"]));
  });
  it("Recaudación y Utilidad siguen usando solo pagos aplicados", () => {
    const total = datosReporte(db, "Recaudación por recuperador", DESDE, HASTA).filas.reduce((s, f) => s + Number(f[4]), 0);
    const aplicados = db.pagos.filter((p) => p.estado === "aplicado" && p.recuperadorId).reduce((s, p) => s + p.monto, 0);
    expect(total).toBeCloseTo(aplicados, 2);
  });
});
