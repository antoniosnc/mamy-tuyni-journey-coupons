import { describe, expect, it } from "vitest";
import { seedDb } from "@/lib/seed";
import { asignarPerfil, validarIngreso } from "@/lib/usuarios";

describe("ingreso de demostración", () => {
  it("rechaza perfil que el usuario no tiene", () => {
    expect(validarIngreso(seedDb(), "cliente", "jperez", "demo1234")).toEqual({ ok: false, error: "Tu usuario no tiene el perfil Cliente" });
  });
  it("rechaza usuario desactivado", () => {
    expect(validarIngreso(seedDb(), "recuperador", "lrojas", "demo1234")).toEqual({ ok: false, error: "Usuario desactivado, comunícate con el prestamista" });
  });
  it("pide cambiar contraseña al cliente de primer ingreso", () => {
    const r = validarIngreso(seedDb(), "cliente", "45678912", "demo1234");
    expect(r.ok && r.cambiarClave).toBe(true);
  });
  it("permite varios perfiles al mismo usuario", () => {
    expect(validarIngreso(seedDb(), "prestamista", "mquispe", "demo1234").ok).toBe(true);
    expect(validarIngreso(seedDb(), "recuperador", "mquispe", "demo1234").ok).toBe(true);
  });
});

describe("asignar perfil", () => {
  it("no asigna un perfil que el usuario ya tiene", () => {
    expect(asignarPerfil(seedDb(), "u-admin", "prestamista")).toBe("El usuario ya tiene el perfil Prestamista");
  });
  it("exige DNI de cliente registrado para el perfil Cliente", () => {
    expect(asignarPerfil(seedDb(), "u-admin", "cliente")).toMatch(/DNI de un cliente registrado/);
  });
  it("asigna Recuperador y permite ingresar", () => {
    const d = seedDb();
    expect(asignarPerfil(d, "u-admin", "recuperador")).toBeNull();
    expect(validarIngreso(d, "recuperador", "admin", "demo1234").ok).toBe(true);
  });
});
