import type { Cliente, Credito, Db, Sesion } from "./types";

/** Prototype navigation visibility only; never use this instead of real server authorization. */
export function creditosVisibles(db: Db, sesion: Sesion | null): Credito[] {
  if (!sesion) return [];
  if (sesion.rol === "prestamista") return db.creditos;
  return db.creditos.filter((c) => sesion.rol === "cliente" ? c.clienteId === sesion.id : c.recuperadorId === sesion.id);
}
export function clientesVisibles(db: Db, sesion: Sesion | null): Cliente[] {
  if (!sesion) return [];
  if (sesion.rol === "prestamista") return db.clientes;
  if (sesion.rol === "cliente") return db.clientes.filter((c) => c.id === sesion.id);
  const ids = new Set(creditosVisibles(db, sesion).map((c) => c.clienteId));
  return db.clientes.filter((c) => ids.has(c.id) || !db.creditos.some((k) => k.clienteId === c.id));
}
