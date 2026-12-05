import { describe, expect, it } from "vitest";
import { coincideBusqueda, textoBusqueda } from "@/lib/utils";

describe("búsqueda de texto", () => {
  it("ignora tildes, mayúsculas y espacios repetidos", () => {
    expect(textoBusqueda("  Huamán   QUISPE ")).toBe("huaman quispe");
  });
  it("encuentra por DNI o por nombre, con o sin tilde", () => {
    expect(coincideBusqueda("45678912", "45678912", "Rosa Elena", "Huamán Quispe")).toBe(true);
    expect(coincideBusqueda("huaman", "45678912", "Rosa Elena", "Huamán Quispe")).toBe(true);
    expect(coincideBusqueda("rosa elena huamán", "45678912", "Rosa Elena", "Huamán Quispe")).toBe(true);
    expect(coincideBusqueda("pérez", "45678912", "Rosa Elena", "Huamán Quispe")).toBe(false);
  });
  it("sin texto coincide todo", () => {
    expect(coincideBusqueda("  ", "x")).toBe(true);
  });
});
