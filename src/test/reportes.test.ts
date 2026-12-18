import { describe, expect, it } from "vitest";
import { seedDb } from "@/lib/seed";
import { diffDays, pendienteCuota, TODAY } from "@/lib/finance";
import {
  aniosUtilidad, datosReporte, describirFiltro, errorFiltroReporte, FILTRO_REPORTE_INICIAL as F0, filtroReporteCambiado,
  REPORTES, reportePorSlug, utilidadPorMes, type FiltroReporte, type SlugReporte,
} from "@/lib/reportes";

const db = seedDb();
const col = (slug: SlugReporte, f: Partial<FiltroReporte>, nombre: string) => {
  const d = datosReporte(db, slug, { ...F0, ...f }); const i = d.columnas.indexOf(nombre);
  expect(i).toBeGreaterThanOrEqual(0);
  return d.filas.map((x) => x[i]);
};
const iso = (ddmmaaaa: unknown) => String(ddmmaaaa).split("/").reverse().join("-");

describe("submenú de reportes", () => {
  it("tiene los 6 reportes en orden y sin Deudores", () => {
    expect(REPORTES.map((r) => r.titulo)).toEqual(["Padrón de clientes", "Padrón de créditos", "Padrón de cobranza", "Resumen de cobranza", "Utilidad mensual", "Cierre de caja"]);
    expect(reportePorSlug("deudores")).toBeUndefined();
  });
  it("cada reporte muestra solo sus filtros", () => {
    const filtros = Object.fromEntries(REPORTES.map((r) => [r.slug, [...r.filtros]]));
    expect(filtros).toEqual({
      padron: ["fechas"], creditos: ["fechas", "estado", "recuperador", "clasificacion"], cobranzas: ["fechas", "atraso", "clasificacion"],
      recaudacion: ["fechas"], utilidad: ["anio"], cierres: ["fechas"],
    });
  });
});

describe("validación de filtros", () => {
  it("rechaza rangos invertidos y atrasos no enteros; con error el reporte queda vacío", () => {
    expect(errorFiltroReporte(F0)).toBeNull();
    expect(errorFiltroReporte({ ...F0, desde: "2026-12-01", hasta: "2026-11-01" })).toMatch(/fecha/);
    expect(errorFiltroReporte({ ...F0, atrasoDesde: "10", atrasoHasta: "5" })).toMatch(/atraso/);
    expect(errorFiltroReporte({ ...F0, atrasoDesde: "-1" })).toMatch(/enteros/);
    expect(datosReporte(db, "creditos", { ...F0, desde: "2026-12-01", hasta: "2026-11-01" }).filas).toHaveLength(0);
  });
  it("Limpiar filtros solo se ofrece si algo cambió", () => {
    expect(filtroReporteCambiado(F0)).toBe(false);
    expect(filtroReporteCambiado({ ...F0, rec: "none" })).toBe(true);
  });
});

describe("Padrón de clientes", () => {
  it("sin fechas lista a todos los clientes; con rango, solo los que tienen un desembolso en él", () => {
    expect(datosReporte(db, "padron").filas).toHaveLength(db.clientes.length);
    const desde = "2026-10-01", hasta = "2026-11-30";
    const esperados = new Set(db.creditos.filter((c) => c.desembolsado && c.desembolso >= desde && c.desembolso <= hasta).map((c) => db.clientes.find((x) => x.id === c.clienteId)!.dni));
    const dnis = col("padron", { desde, hasta }, "DNI");
    expect(esperados.size).toBeGreaterThan(0);
    expect(new Set(dnis)).toEqual(esperados);
  });
});

describe("Padrón de créditos", () => {
  it("filtra por fecha de desembolso (ambos días incluidos)", () => {
    const desde = "2026-10-01", hasta = "2026-11-30";
    const fechas = col("creditos", { desde, hasta }, "Desembolso").map(iso);
    expect(fechas.length).toBe(db.creditos.filter((c) => c.desembolso >= desde && c.desembolso <= hasta).length);
    expect(fechas.every((d) => d >= desde && d <= hasta)).toBe(true);
  });
  it("filtra por estado, recuperador y clasificación", () => {
    expect(new Set(col("creditos", { estado: "vigente" }, "Estado"))).toEqual(new Set(["Vigente"]));
    const rec = db.recuperadores[0]!;
    expect(new Set(col("creditos", { rec: rec.id }, "Recuperador"))).toEqual(new Set([rec.nombre]));
    expect(col("creditos", { rec: "none" }, "Código")).toEqual(db.creditos.filter((c) => !c.recuperadorId).sort((a, b) => b.desembolso.localeCompare(a.desembolso) || b.id.localeCompare(a.id)).map((c) => c.id));
    const perdida = col("creditos", { clasificacion: "perdida" }, "Clasificación");
    expect(perdida.length).toBeGreaterThan(0);
    expect(new Set(perdida)).toEqual(new Set(["Pérdida"]));
  });
});

describe("Padrón de cobranza", () => {
  const vigentes = db.creditos.filter((c) => c.estado === "vigente");
  const pendientes = vigentes.flatMap((c) => c.cuotas.filter((q) => pendienteCuota(q) > 0).map((q) => ({ c, q, atraso: Math.max(0, diffDays(q.fecha, TODAY)) })));
  it("lista las cuotas pendientes de créditos vigentes, vencidas o por vencer", () => {
    const codigos = col("cobranzas", {}, "Crédito");
    expect(codigos).toHaveLength(pendientes.length);
    expect(new Set(codigos).size).toBeLessThanOrEqual(vigentes.length);
    expect(codigos.every((id) => vigentes.some((c) => c.id === id))).toBe(true);
  });
  it("filtra por días de atraso desde y hasta", () => {
    const atrasos = col("cobranzas", { atrasoDesde: "8", atrasoHasta: "30" }, "Atraso (días)").map(Number);
    expect(atrasos.length).toBe(pendientes.filter((r) => r.atraso >= 8 && r.atraso <= 30).length);
    expect(atrasos.every((d) => d >= 8 && d <= 30)).toBe(true);
    expect(col("cobranzas", { atrasoDesde: "1" }, "Atraso (días)").length).toBe(pendientes.filter((r) => r.atraso >= 1).length);
  });
  it("filtra por fecha de vencimiento y por clasificación", () => {
    const venc = col("cobranzas", { desde: TODAY, hasta: "2026-12-31" }, "Vencimiento").map(iso);
    expect(venc.length).toBe(pendientes.filter((r) => r.q.fecha >= TODAY && r.q.fecha <= "2026-12-31").length);
    expect(new Set(col("cobranzas", { clasificacion: "normal" }, "Clasificación"))).toEqual(new Set(["Normal"]));
  });
});

describe("Resumen de cobranza, Utilidad y Cierre de caja", () => {
  it("Resumen de cobranza suma los pagos aplicados del rango de fecha de pago", () => {
    const total = (f: Partial<FiltroReporte>) => col("recaudacion", f, "Total (S/)").reduce<number>((s, v) => s + Number(v), 0);
    const aplicados = db.pagos.filter((p) => p.estado === "aplicado" && p.recuperadorId);
    expect(total({})).toBeCloseTo(aplicados.reduce((s, p) => s + p.monto, 0), 2);
    expect(total({ desde: TODAY, hasta: TODAY })).toBeCloseTo(aplicados.filter((p) => p.fecha === TODAY).reduce((s, p) => s + p.monto, 0), 2);
  });
  it("Utilidad muestra solo los meses del año elegido", () => {
    expect(aniosUtilidad(db)[0]).toBe(TODAY.slice(0, 4));
    const meses = col("utilidad", { anio: "2026" }, "Mes");
    expect(meses.length).toBeGreaterThan(0);
    expect(meses.every((m) => String(m).startsWith("2026-"))).toBe(true);
    expect(col("utilidad", { anio: "2019" }, "Mes")).toHaveLength(0);
  });
  it("el gráfico de Utilidad tiene los 12 meses y cuadra con la tabla", () => {
    const meses = utilidadPorMes(db, "2026");
    expect(meses.map((m) => m.mes)).toEqual(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, "0")}`));
    const tabla = datosReporte(db, "utilidad", { ...F0, anio: "2026" }).filas;
    expect(tabla.length).toBeGreaterThan(0);
    for (const fila of tabla) {
      const m = meses.find((x) => x.mes === fila[0])!;
      expect([m.intereses, m.mora, m.comisiones, m.utilidad]).toEqual(fila.slice(1));
    }
    expect(meses.filter((m) => !tabla.some((f) => f[0] === m.mes)).every((m) => m.utilidad === 0)).toBe(true);
  });
  it("Cierre de caja filtra por fecha del cierre", () => {
    const fechas = col("cierres", { desde: TODAY, hasta: TODAY }, "Fecha").map(iso);
    expect(fechas.length).toBe(db.cierres.filter((c) => c.fecha === TODAY).length);
  });
  it("el PDF describe los filtros aplicados", () => {
    expect(describirFiltro(db, reportePorSlug("creditos")!, { ...F0, desde: "2026-11-01", estado: "vigente", rec: "none" })).toBe("Fecha de desembolso: desde 01/11/2026 · Estado: Vigente · Recuperador: Sin asignar");
    expect(describirFiltro(db, reportePorSlug("utilidad")!, F0)).toBe(`Año ${TODAY.slice(0, 4)}`);
  });
});
