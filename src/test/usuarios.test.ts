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
    expect(validarIngreso(seedDb(), "prestamista", "admin", "demo1234").ok).toBe(true);
    expect(validarIngreso(seedDb(), "recuperador", "admin", "demo1234").ok).toBe(true);
    expect(validarIngreso(seedDb(), "cliente", "mquispe", "demo1234").ok).toBe(true);
  });
});

describe("asignar perfil", () => {
  it("no asigna un perfil que el usuario ya tiene", () => {
    expect(asignarPerfil(seedDb(), "u-admin", "prestamista")).toBe("El usuario ya tiene el perfil Prestamista");
  });
  it("exige DNI de cliente registrado para el perfil Cliente", () => {
    expect(asignarPerfil(seedDb(), "u-admin", "cliente")).toBe("Primero registra al cliente con este DNI");
  });
  it("asigna Recuperador y permite ingresar", () => {
    const d = seedDb();
    expect(asignarPerfil(d, "u-r1", "prestamista")).toBeNull();
    expect(validarIngreso(d, "prestamista", "jperez", "demo1234").ok).toBe(true);
  });
});

import { bloqueoDesactivar, clasificarPorAtraso, validarCliente, type ClienteDatos } from "@/lib/clientes";
import { clientesVisibles } from "@/lib/demo-access";
import { bloqueoEstado, guardarUsuario, restablecerClave } from "@/lib/usuarios";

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
    expect(guardarUsuario(d, { nombre: "Raúl Espinoza", dni: "40998877", celular: "987001122", correo: "", usuario: "40998877", perfil: "cliente", activo: true }, { clave: "temp1234" })).toEqual([]);
    const r = validarIngreso(d, "cliente", "40998877", "temp1234");
    expect(r.ok && r.cambiarClave).toBe(true);
  });
});

const datos = { nombre: "Ana Prueba", dni: "70000009", celular: "912345678", correo: "", usuario: "aprueba", activo: true };
describe("mantenimiento de usuarios", () => {
  it("perfil Cliente exige un cliente con el mismo DNI", () => {
    expect(guardarUsuario(seedDb(), { ...datos, perfil: "cliente" })).toEqual(["Primero registra al cliente con este DNI en Clientes"]);
  });
  it("DNI y usuario únicos, celular válido", () => {
    const es = guardarUsuario(seedDb(), { ...datos, dni: "40000001", usuario: "admin", celular: "812345678", perfil: "recuperador" });
    expect(es).toEqual(["Ya existe un usuario con ese DNI", "El celular debe tener 9 dígitos y empezar con 9", "Ese usuario ya existe"]);
  });
  it("recuperador con créditos vigentes no se desactiva ni cambia de perfil", () => {
    const d = seedDb(); const u = d.usuarios.find((x) => x.usuario === "jperez")!;
    expect(bloqueoEstado(d, u, false, "u-admin")).toMatch(/^Primero reasigna sus \d+ créditos vigentes en Asignación de créditos$/);
    expect(guardarUsuario(d, { ...datos, id: u.id, dni: u.dni, usuario: u.usuario, perfil: "prestamista" })[0]).toMatch(/^Primero reasigna/);
  });
  it("nadie se desactiva ni se quita Prestamista a sí mismo", () => {
    const d = seedDb(); const u = d.usuarios.find((x) => x.id === "u-admin")!;
    expect(bloqueoEstado(d, u, false, "u-admin")).toBe("No puedes desactivarte a ti mismo");
    expect(guardarUsuario(d, { ...datos, id: u.id, dni: u.dni, usuario: u.usuario, perfil: "cliente" }, { yo: "u-admin" })).not.toEqual([]);
  });
  it("siempre queda un Prestamista activo", () => {
    const d = seedDb(); const u = d.usuarios.find((x) => x.id === "u-admin")!;
    expect(bloqueoEstado(d, u, false, "otro")).toBe("Debe quedar al menos un Prestamista activo");
  });
  it("al cambiar al perfil adicional deja de ser adicional y queda en el historial", () => {
    const d = seedDb(); d.creditos.forEach((k) => { if (k.recuperadorId === "r2") k.estado = "cancelado"; });
    const u = d.usuarios.find((x) => x.usuario === "mquispe")!;
    expect(guardarUsuario(d, { ...datos, id: u.id, dni: u.dni, usuario: u.usuario, perfil: "cliente" }, { fecha: "2026-12-02T10:00" })).toEqual([]);
    expect(u.perfiles).toEqual(["cliente"]);
    expect(u.historial).toEqual([{ fecha: "2026-12-02T10:00", de: "recuperador", a: "cliente" }]);
  });
  it("restablecer contraseña obliga a cambiarla", () => {
    const d = seedDb();
    restablecerClave(d, "u-r1", "nueva123");
    expect(validarIngreso(d, "recuperador", "jperez", "demo1234").ok).toBe(false);
    const r = validarIngreso(d, "recuperador", "jperez", "nueva123");
    expect(r.ok && r.cambiarClave).toBe(true);
  });
  it("usuario inactivo no ingresa", () => {
    const d = seedDb(); d.usuarios.find((x) => x.usuario === "jperez")!.activo = false;
    expect(validarIngreso(d, "recuperador", "jperez", "demo1234").ok).toBe(false);
  });
});
