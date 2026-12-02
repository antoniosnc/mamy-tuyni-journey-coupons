import type { Db, Producto } from "./types";
import type { Rango } from "./finance";

// Annual nominal percent on the same 360-day basis used by the prototype.
export const moraAnual = (diaria: number) => Number((diaria * 360 * 100).toFixed(8));
export const moraDiaria = (anual: number) => anual / 100 / 360;
export const ordenarTramos = (rangos: Rango[]) =>
  rangos.slice().sort((a, b) => a.min - b.min || a.max - b.max);
export const productosActivos = (db: Db) => db.productos.filter((p) => p.activo);

export function nuevoProducto(id: string): Producto {
  return {
    id,
    nombre: "",
    periodo: 1,
    minCuotas: 1,
    maxCuotas: 1,
    tasaMora: 0,
    comision: 0,
    comisionFija: 0,
    activo: true,
    rangos: [{ min: 0, max: 1000, tea: 0 }],
  };
}

export function validarProducto(p: Producto, productos: Producto[]): string[] {
  const errores: string[] = [];
  const nombre = p.nombre.trim().toLocaleLowerCase("es-PE");
  if (!nombre) errores.push("El nombre es obligatorio.");
  else if (
    productos.some((x) => x.id !== p.id && x.nombre.trim().toLocaleLowerCase("es-PE") === nombre)
  )
    errores.push("Ya existe un producto con ese nombre.");
  if (!Number.isInteger(p.periodo) || p.periodo <= 0)
    errores.push("El periodo debe ser un número entero mayor que 0.");
  if (!Number.isInteger(p.minCuotas) || p.minCuotas < 1)
    errores.push("Las cuotas mínimas deben ser un número entero mayor que 0.");
  if (!Number.isInteger(p.maxCuotas) || p.maxCuotas < 1)
    errores.push("Las cuotas máximas deben ser un número entero mayor que 0.");
  if (p.minCuotas > p.maxCuotas)
    errores.push("Las cuotas mínimas no pueden ser mayores que las máximas.");
  if (!Number.isFinite(p.tasaMora) || p.tasaMora < 0)
    errores.push("La tasa de mora anual debe ser un número mayor o igual que 0.");
  if (!Number.isFinite(p.comisionFija) || p.comisionFija < 0)
    errores.push("La comisión fija debe ser un monto mayor o igual que 0.");
  if (!p.rangos.length) errores.push("El tarifario debe tener al menos un tramo.");
  const ordenados = ordenarTramos(p.rangos);
  ordenados.forEach((r, i) => {
    if (!Number.isFinite(r.min) || !Number.isFinite(r.max) || r.min < 0 || r.max < 0)
      errores.push(`Tramo ${i + 1}: ingresa montos válidos mayores o iguales que 0.`);
    else if (r.min >= r.max)
      errores.push(`Tramo ${i + 1}: el monto desde debe ser menor que el monto hasta.`);
    if (!Number.isFinite(r.tea) || r.tea <= 0)
      errores.push(`Tramo ${i + 1}: la TEA debe ser mayor que 0.`);
    const anterior = ordenados[i - 1];
    // Both range bounds are inclusive in findRate, so equal endpoints overlap.
    if (anterior && r.min <= anterior.max)
      errores.push(`Los tramos ${i} y ${i + 1} no pueden superponerse.`);
  });
  return errores;
}

/** Upgrade browser-local v1 data without rewriting historical credit terms. */
export function normalizarProductos(db: Db): Db {
  const d = structuredClone(db);
  d.productos = d.productos.map((p) => ({
    ...p,
    activo: p.activo ?? true,
    comisionFija: p.comisionFija ?? 0,
  }));
  for (const c of d.creditos) {
    const p = d.productos.find((x) => x.id === c.producto);
    if (!c.condiciones && p) c.condiciones = structuredClone(p);
  }
  d.version = 2;
  return d;
}

export function guardarProductoEnDb(db: Db, producto: Producto): void {
  const errores = validarProducto(producto, db.productos);
  if (errores.length) throw new Error(errores.join(" "));
  // Freeze legacy credits before updating their referenced product.
  for (const c of db.creditos) {
    const original = db.productos.find((x) => x.id === c.producto);
    if (!c.condiciones && original) c.condiciones = structuredClone(original);
  }
  const p = {
    ...structuredClone(producto),
    nombre: producto.nombre.trim(),
    rangos: ordenarTramos(producto.rangos),
  };
  const idx = db.productos.findIndex((x) => x.id === p.id);
  if (idx < 0) db.productos.push(p);
  else db.productos[idx] = p;
}
