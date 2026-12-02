import { beforeEach, describe, expect, it } from "vitest";
import {
  guardarProductoEnDb,
  moraAnual,
  moraDiaria,
  normalizarProductos,
  nuevoProducto,
  ordenarTramos,
  productosActivos,
  validarProducto,
} from "@/lib/productos";
import { seedDb } from "@/lib/seed";
import { crearCredito, infoCredito, registrarPago, renovar } from "@/lib/actions";
import { getDb, reiniciarDemo, update } from "@/lib/store";

const valido = () => ({
  ...nuevoProducto("nuevo"),
  nombre: "Mensual",
  rangos: [{ min: 1000, max: 5000, tea: 0.5 }],
});
describe("mantenimiento de productos", () => {
  it("conserva los tres productos originales y su tarifario", () => {
    expect(
      seedDb().productos.map((p) => [p.nombre, p.periodo, p.rangos.map((r) => r.tea)]),
    ).toEqual([
      ["Diario", 1, [0.5, 0.75, 0.85]],
      ["Semanal", 7, [0.65, 0.75, 0.85]],
      ["Quincenal", 15, [0.7, 0.85, 0.6]],
    ]);
  });
  it("nombre obligatorio", () =>
    expect(validarProducto({ ...valido(), nombre: " " }, []).length).toBe(1));
  it("nombre único sin distinguir espacios ni mayúsculas", () =>
    expect(validarProducto({ ...valido(), nombre: " diario " }, seedDb().productos).length).toBe(
      1,
    ));
  it("permite editar manteniendo el nombre", () => {
    const p = seedDb().productos[0];
    if (!p) throw new Error("Sin semilla");
    expect(validarProducto(p, seedDb().productos)).toEqual([]);
  });
  it.each([0, -1, 1.5, Number.NaN])("periodo %s no es entero positivo", (periodo) =>
    expect(validarProducto({ ...valido(), periodo }, []).length).toBe(1),
  );
  it.each([1, 7, 15])("acepta periodo %s", (periodo) =>
    expect(validarProducto({ ...valido(), periodo }, [])).toEqual([]),
  );
  it.each(["minCuotas", "maxCuotas"] as const)("%s requiere entero positivo", (campo) => {
    expect(validarProducto({ ...valido(), [campo]: Number.NaN }, []).length).toBe(1);
    expect(validarProducto({ ...valido(), [campo]: 0.5 }, []).length).toBeGreaterThan(0);
  });
  it("mínima no supera máxima", () =>
    expect(validarProducto({ ...valido(), minCuotas: 5, maxCuotas: 4 }, []).length).toBe(1));
  it("mora anual por defecto cero", () => expect(moraAnual(nuevoProducto("p").tasaMora)).toBe(0));
  it("comisión fija por defecto cero soles", () => expect(nuevoProducto("p").comisionFija).toBe(0));
  it("mora anual y comisión no negativas", () =>
    expect(validarProducto({ ...valido(), tasaMora: -1, comisionFija: -1 }, []).length).toBe(2));
  it("convierte mora anual sin cambiar la mora diaria original", () => {
    expect(moraAnual(0.005)).toBe(180);
    expect(moraDiaria(180)).toBe(0.005);
  });
  it("desde debe ser menor que hasta", () =>
    expect(
      validarProducto({ ...valido(), rangos: [{ min: 5000, max: 5000, tea: 0.5 }] }, []).length,
    ).toBe(1));
  it("tramos no se superponen", () =>
    expect(
      validarProducto(
        {
          ...valido(),
          rangos: [
            { min: 1000, max: 5000, tea: 0.5 },
            { min: 4000, max: 6000, tea: 0.7 },
          ],
        },
        [],
      ).length,
    ).toBe(1));
  it("límites inclusivos compartidos se superponen", () =>
    expect(
      validarProducto(
        {
          ...valido(),
          rangos: [
            { min: 1000, max: 5000, tea: 0.5 },
            { min: 5000, max: 6000, tea: 0.7 },
          ],
        },
        [],
      ).length,
    ).toBe(1));
  it.each([0, -0.5, Number.NaN])("TEA %s no es positiva", (tea) =>
    expect(
      validarProducto({ ...valido(), rangos: [{ min: 1000, max: 5000, tea }] }, []).length,
    ).toBe(1),
  );
  it("requiere al menos un tramo", () =>
    expect(validarProducto({ ...valido(), rangos: [] }, []).length).toBe(1));
  it("ordena automáticamente por monto sin mutar la entrada", () => {
    const rangos = [
      { min: 5000.01, max: 15000, tea: 0.75 },
      { min: 1000, max: 5000, tea: 0.5 },
    ];
    expect(ordenarTramos(rangos).map((r) => r.min)).toEqual([1000, 5000.01]);
    expect(rangos[0]?.min).toBe(5000.01);
    const db = seedDb();
    guardarProductoEnDb(db, { ...valido(), rangos });
    expect(db.productos.at(-1)?.rangos.map((r) => r.min)).toEqual([1000, 5000.01]);
  });
  it("desactivar conserva el producto pero lo excluye de nuevos créditos", () => {
    const db = seedDb();
    const p = db.productos[0];
    if (!p) throw new Error("Sin semilla");
    guardarProductoEnDb(db, { ...p, activo: false });
    expect(db.productos.length).toBe(3);
    expect(productosActivos(db).map((p) => p.nombre)).toEqual(["Semanal", "Quincenal"]);
    guardarProductoEnDb(db, { ...p, activo: true });
    expect(productosActivos(db).length).toBe(3);
  });
  it("actualiza datos antiguos conservando las condiciones de sus créditos", () => {
    const legacy = seedDb();
    legacy.version = 1;
    for (const c of legacy.creditos) delete c.condiciones;
    const db = normalizarProductos(legacy);
    expect(db.version).toBe(2);
    expect(db.creditos[0]?.condiciones?.tasaMora).toBe(0.005);
    expect(legacy.creditos[0]?.condiciones).toBeUndefined();
  });
});

describe("condiciones del crédito", () => {
  beforeEach(() => reiniciarDemo());
  const entrada = {
    clienteId: "cl1",
    producto: "diario",
    monto: 5000,
    tea: 0.5,
    nCuotas: 20,
    modalidad: "todos" as const,
    recuperadorId: "r1",
    desembolso: "2026-11-28",
  };
  it("bloquea crear o renovar con producto inactivo sin alterar el original", () => {
    update((d) => {
      const p = d.productos[0];
      if (p) guardarProductoEnDb(d, { ...p, activo: false });
    });
    expect(() => crearCredito(entrada, null)).toThrow();
    expect(() => renovar("CR000000001")).toThrow();
    expect(getDb().creditos[0]?.estado).toBe("vigente");
    expect(getDb().creditos.length).toBe(52);
  });
  it("ediciones solo aplican a créditos nuevos, incluidas mora, comisión, TEA y cronograma", () => {
    const original = getDb().creditos[0];
    if (!original) throw new Error("Sin crédito");
    const antes = infoCredito(getDb(), original);
    const cuotas = structuredClone(original.cuotas);
    update((d) => {
      const p = d.productos[0];
      if (p)
        guardarProductoEnDb(d, {
          ...p,
          nombre: "Diario editado",
          periodo: 2,
          tasaMora: moraDiaria(36),
          comisionFija: 25,
          rangos: [{ min: 1000, max: 30000, tea: 0.9 }],
        });
    });
    const anterior = getDb().creditos.find((c) => c.id === original.id);
    if (!anterior) throw new Error("Sin crédito");
    expect(anterior.cuotas).toEqual(cuotas);
    expect(anterior.tea).toBe(0.5);
    expect(infoCredito(getDb(), anterior).deuda).toEqual(antes.deuda);
    expect(infoCredito(getDb(), anterior).p.nombre).toBe("Diario");
    const id = crearCredito(entrada, null);
    const nuevo = getDb().creditos.find((c) => c.id === id);
    expect(nuevo?.tea).toBe(0.9);
    expect(nuevo?.condiciones?.comisionFija).toBe(25);
    expect(nuevo?.condiciones?.tasaMora).toBe(0.001);
    expect(nuevo?.cuotas[0]?.fecha).toBe("2026-11-30");
    const pago = registrarPago(original.id, 100, "efectivo", null, "r1");
    expect(getDb().pagos.find((p) => p.id === pago)?.mora).toBe(antes.deuda.mora);
  });
});
