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

import { bloqueoDesactivar, clasificarPorAtraso, validarCliente, type ClienteDatos } from "@/lib/clientes";
import { clientesVisibles } from "@/lib/demo-access";
import { crearUsuario } from "@/lib/usuarios";

const nuevo = (x: Partial<ClienteDatos> = {}): ClienteDatos => ({ dni: "70000001", apellidos: "Prueba", nombres: "Ana", nacimiento: "1990-01-01", celular: "912345678", direccion: "Jr. Uno 1", referencia: "", negocio: "", fotoDni: "a", fotoDniReverso: "b", fotoNegocio: null, lat: -12, lng: -77, referencias: [], ...x });

describe("mantenimiento de clientes", () => {
  it("DNI duplicado", () => { expect(validarCliente(seedDb(), nuevo({ dni: "45678912" }), null).dni).toBe("Este DNI ya está registrado"); });
  it("menor de 18 años", () => { expect(validarCliente(seedDb(), nuevo({ nacimiento: "2010-01-01" }), null).nacimiento).toBe("El cliente debe ser mayor de 18 años"); });
  it("celular debe empezar con 9", () => { expect(validarCliente(seedDb(), nuevo({ celular: "812345678" }), null).celular).toBeDefined(); });
  it("fotos del DNI obligatorias al crear", () => {
    const e = validarCliente(seedDb(), nuevo({ fotoDni: null, fotoDniReverso: null }), null);
    expect(e.fotoDni).toBeDefined(); expect(e.fotoDniReverso).toBeDefined();
  });
  it("datos completos no tienen errores", () => { expect(validarCliente(seedDb(), nuevo(), null)).toEqual({}); });
  it("no se desactiva con créditos vigentes", () => {
    expect(bloqueoDesactivar(seedDb(), "cl1")).toBe("No se puede desactivar: el cliente tiene créditos vigentes");
    expect(bloqueoDesactivar(seedDb(), "cl7")).toBeNull();
  });
  it("clasificación según días de atraso", () => {
    expect([0, 8, 9, 60, 61].map(clasificarPorAtraso)).toEqual(["normal", "normal", "potencial", "potencial", "perdida"]);
  });
  it("recuperador ve los que registró y los de sus créditos", () => {
    const ids = clientesVisibles(seedDb(), { rol: "recuperador", id: "r1" }).map((c) => c.id);
    expect(ids).toContain("cl7");
    expect(ids).not.toContain("cl4");
  });
  it("crear acceso al portal con perfil Cliente", () => {
    const d = seedDb();
    expect(crearUsuario(d, { usuario: "40998877", nombre: "Raúl Espinoza", perfiles: ["cliente"] })).toBeNull();
    expect(validarIngreso(d, "cliente", "40998877", "demo1234").ok).toBe(true);
  });
});
