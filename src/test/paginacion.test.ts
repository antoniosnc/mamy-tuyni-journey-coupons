import { describe, expect, it } from "vitest";
import { numerosPagina, paginar, textoRango } from "@/lib/paginacion";

const items = Array.from({ length: 35 }, (_, i) => i + 1);
describe("paginación", () => {
  it("muestra 10 registros por página en computadora", () => {
    expect(paginar(items, 1, false, 10)).toEqual(items.slice(0, 10));
    expect(paginar(items, 4, false, 10)).toEqual([31, 32, 33, 34, 35]);
    expect(paginar(items, 9, false, 10)).toEqual([31, 32, 33, 34, 35]);
  });
  it("Ver más en celular agrega los 10 siguientes", () => {
    expect(paginar(items, 1, true, 10)).toHaveLength(10);
    expect(paginar(items, 1, true, 20)).toHaveLength(20);
  });
  it("texto Mostrando", () => {
    expect(textoRango(35, 1)).toBe("Mostrando 1–10 de 35");
    expect(textoRango(35, 4)).toBe("Mostrando 31–35 de 35");
  });
  it("números de página", () => {
    expect(numerosPagina(1, 4)).toEqual([1, 2, 3, 4]);
    expect(numerosPagina(6, 12)).toEqual([1, "…", 5, 6, 7, "…", 12]);
  });
});
