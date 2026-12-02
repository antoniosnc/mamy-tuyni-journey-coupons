import { describe, expect, it, beforeEach } from "vitest";
import { seedDb } from "@/lib/seed";
import { asignarPerfil, bloqueoAsignarPerfil, candidatosPerfil, esCreditoPropio, fechaAsignacion, quitarPerfil, validarIngreso } from "@/lib/usuarios";
import { aprobar, asignar, crearCredito, desembolsar, renovar } from "@/lib/actions";
import { getDb, update } from "@/lib/store";
import type { Db } from "@/lib/types";

function usuario(d: Db, id: string) {
  const u = d.usuarios.find((u) => u.id === id);
  if (!u) throw new Error(`Falta usuario ${id}`);
  return u;
}
const fecha = "2026-12-02T17:55:00Z";

describe("perfiles adicionales", () => {
  it("busca solo activos sin el perfil por nombre, usuario y DNI", () => {
    const d = seedDb();
    expect(candidatosPerfil(d, "prestamista", "Juan").map((u) => u.id)).toEqual(["u-r1"]);
    expect(candidatosPerfil(d, "prestamista", "jperez").map((u) => u.id)).toEqual(["u-r1"]);
    expect(candidatosPerfil(d, "prestamista", usuario(d, "u-r1").dni).map((u) => u.id)).toEqual(["u-r1"]);
    expect(candidatosPerfil(d, "prestamista", "lrojas")).toEqual([]);
    expect(candidatosPerfil(d, "prestamista", "admin")).toEqual([]);
  });
  it("asigna como adicional, conserva principal y registra fecha e historial", () => {
    const d = seedDb();
    expect(asignarPerfil(d, "u-r1", "prestamista", fecha)).toBeNull();
    const u = usuario(d, "u-r1");
    expect(u.perfiles).toEqual(["recuperador", "prestamista"]);
    expect(fechaAsignacion(u, "prestamista")).toBe(fecha);
    expect(u.historial.at(-1)).toEqual({ fecha, accion: "asignar", perfil: "prestamista" });
    expect(validarIngreso(d, "prestamista", "jperez", "demo1234").ok).toBe(true);
  });
  it("rechaza asignar a inactivo y duplicar perfil", () => {
    const d = seedDb();
    expect(asignarPerfil(d, "u-r3", "prestamista", fecha)).toBe("No se puede asignar un perfil a un usuario desactivado");
    expect(asignarPerfil(d, "u-r1", "recuperador", fecha)).toBe("El usuario ya tiene el perfil Recuperador");
  });
  it("Cliente adicional exige DNI registrado", () => {
    expect(bloqueoAsignarPerfil(seedDb(), "u-r1", "cliente")).toBe("Primero registra al cliente con este DNI");
  });
  it("principal no se quita aquí", () => {
    const d = seedDb();
    expect(quitarPerfil(d, "u-r1", "recuperador", "u-admin", fecha)).toBe("Perfil principal: se cambia en Usuarios");
    expect(usuario(d, "u-r1").perfiles).toEqual(["recuperador"]);
  });
  it("no quita Recuperador con créditos vigentes", () => {
    const d = seedDb();
    usuario(d, "u-r1").perfiles = ["prestamista", "recuperador"];
    expect(quitarPerfil(d, "u-r1", "recuperador", "u-admin", fecha)).toBe("Primero reasigna sus 20 créditos vigentes");
  });
  it("no quita Prestamista a sí mismo", () => {
    const d = seedDb();
    asignarPerfil(d, "u-r1", "prestamista", fecha);
    expect(quitarPerfil(d, "u-r1", "prestamista", "u-r1", fecha)).toBe("No puedes quitarte el perfil Prestamista");
  });
  it("conserva al menos un Prestamista activo", () => {
    const d = seedDb();
    usuario(d, "u-admin").perfiles = ["recuperador", "prestamista"];
    expect(quitarPerfil(d, "u-admin", "prestamista", "otro", fecha)).toBe("Debe quedar al menos un Prestamista activo");
  });
  it("retira adicional, lo registra e impide ingreso con ese perfil", () => {
    const d = seedDb();
    asignarPerfil(d, "u-r1", "prestamista", fecha);
    expect(quitarPerfil(d, "u-r1", "prestamista", "u-admin", fecha)).toBeNull();
    const u = usuario(d, "u-r1");
    expect(u.perfiles).toEqual(["recuperador"]);
    expect(u.historial.at(-1)).toEqual({ fecha, accion: "quitar", perfil: "prestamista" });
    expect(validarIngreso(d, "prestamista", "jperez", "demo1234").ok).toBe(false);
  });
  it("quitar Cliente solo quita portal, no modifica créditos", () => {
    const d = seedDb();
    const u = usuario(d, "u-r2");
    const creditos = structuredClone(d.creditos);
    expect(quitarPerfil(d, u.id, "cliente", "u-admin", fecha)).toBeNull();
    expect(d.creditos).toEqual(creditos);
    expect(u.clienteId).toBeNull();
    expect(u.perfiles).toEqual(["recuperador"]);
    expect(validarIngreso(d, "cliente", u.usuario, "demo1234").ok).toBe(false);
    expect(asignarPerfil(d, u.id, "cliente", fecha)).toBeNull();
    expect(validarIngreso(d, "cliente", u.usuario, "demo1234").ok).toBe(true);
  });
  it("retira Recuperador sin vigentes y desactiva su vínculo", () => {
    const d = seedDb();
    const u = usuario(d, "u-r2");
    u.perfiles = ["cliente", "recuperador"];
    d.creditos.forEach((c) => { if (c.recuperadorId === "r2") c.estado = "cancelado"; });
    expect(quitarPerfil(d, u.id, "recuperador", "u-admin", fecha)).toBeNull();
    expect(d.recuperadores.find((r) => r.id === "r2")?.activo).toBe(false);
    expect(validarIngreso(d, "recuperador", u.usuario, "demo1234").ok).toBe(false);
  });
  it("no inventa fecha para perfiles antiguos", () => {
    expect(fechaAsignacion(usuario(seedDb(), "u-r1"), "recuperador")).toBeNull();
  });
  it("bloquea añadir Cliente o Recuperador cuando ya recupera créditos propios", () => {
    const d = seedDb();
    const u = usuario(d, "u-r2");
    const c = d.creditos[0];
    if (!c || !u.clienteId) throw new Error("Falta crédito o cliente");
    c.clienteId = u.clienteId; c.recuperadorId = "r2";
    u.perfiles = ["recuperador"];
    expect(asignarPerfil(d, u.id, "cliente", fecha)).toMatch(/no puede ser recuperador de sus propios créditos/);
    u.perfiles = ["cliente"];
    expect(asignarPerfil(d, u.id, "recuperador", fecha)).toMatch(/no puede ser recuperador de sus propios créditos/);
  });
});

describe("prohibición de recuperar créditos propios en todas las operaciones", () => {
  beforeEach(() => update((d) => Object.assign(d, seedDb())));
  function propio() {
    const u = usuario(getDb(), "u-r2");
    if (!u.clienteId) throw new Error("Falta cliente vinculado");
    return u.clienteId;
  }
  function preparar() {
    const clienteId = propio();
    update((d) => {
      const c = d.creditos[0];
      if (!c) throw new Error("Falta crédito");
      c.clienteId = clienteId;
    });
    const c = getDb().creditos[0];
    if (!c) throw new Error("Falta crédito");
    return c;
  }
  it("crear crédito no permite recuperador propio", () => {
    expect(() => crearCredito({ clienteId: propio(), producto: "diario", monto: 1000, tea: 0.5, nCuotas: 10, modalidad: "todos", recuperadorId: "r2", desembolso: "2026-12-02" }, null)).toThrow("Una persona no puede ser recuperador de sus propios créditos");
  });
  it("asignación masiva es atómica si incluye crédito propio", () => {
    const c = preparar(); const antes = structuredClone(getDb().creditos);
    expect(() => asignar([c.id, "CR000000002"], "r2", "Prueba")).toThrow(/propios créditos/);
    expect(getDb().creditos).toEqual(antes);
  });
  it("aprobar no permite recuperador propio", () => {
    const c = preparar();
    expect(() => aprobar(c.id, "r2")).toThrow(/propios créditos/);
    expect(getDb().creditos[0]?.recuperadorId).toBe("r1");
  });
  it("desembolsar no permite recuperador propio", () => {
    const c = preparar();
    update((d) => { const k = d.creditos[0]; if (k) k.recuperadorId = "r2"; });
    expect(() => desembolsar(c.id)).toThrow(/propios créditos/);
  });
  it("renovar no permite recuperador propio", () => {
    const c = preparar();
    update((d) => { const k = d.creditos[0]; if (k) k.recuperadorId = "r2"; });
    expect(() => renovar(c.id)).toThrow(/propios créditos/);
  });
  it("quitar portal no habilita la recuperación propia por DNI", () => {
    const clienteId = propio();
    update((d) => { quitarPerfil(d, "u-r2", "cliente", "u-admin", fecha); });
    expect(esCreditoPropio(getDb(), "r2", clienteId)).toBe(true);
    expect(esCreditoPropio(getDb(), "r1", clienteId)).toBe(false);
  });
});
