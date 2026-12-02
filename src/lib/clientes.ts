import { diasAtraso, saldoCredito, TODAY, type Clasificacion } from "./finance";
import type { Cliente, Db } from "./types";

/** Days late at which a client moves to Problema Potencial and Pérdida. */
export const UMBRAL_POTENCIAL = 9;
export const UMBRAL_PERDIDA = 31;

export function clasificarPorAtraso(dias: number): Clasificacion {
  if (dias >= UMBRAL_PERDIDA) return "perdida";
  if (dias >= UMBRAL_POTENCIAL) return "potencial";
  return "normal";
}

export const creditosVigentes = (db: Db, clienteId: string) => db.creditos.filter((k) => k.clienteId === clienteId && k.estado === "vigente");
export const saldoCliente = (db: Db, clienteId: string) => creditosVigentes(db, clienteId).reduce((t, k) => t + saldoCredito(k.cuotas), 0);
export const atrasoCliente = (db: Db, clienteId: string) => Math.max(0, ...creditosVigentes(db, clienteId).map((k) => diasAtraso(k.cuotas)));

/** Fills fields missing from older saved data and recalculates every classification. */
export function normalizarClientes(d: Db): Db {
  for (const c of d.clientes) {
    c.activo ??= true;
    c.registradoPor ??= null;
    c.fotoDniReverso ??= null;
    c.clasificacion = clasificarPorAtraso(atrasoCliente(d, c.id));
  }
  return d;
}

export function edad(nacimiento: string, hoy = TODAY): number {
  const [y, m, dd] = nacimiento.split("-").map(Number);
  const [hy, hm, hd] = hoy.split("-").map(Number);
  if (!y || !m || !dd || !hy || !hm || !hd) return 0;
  return hy - y - (hm < m || (hm === m && hd < dd) ? 1 : 0);
}

export type ClienteDatos = Omit<Cliente, "id" | "claveCambiada" | "clasificacion" | "activo" | "registradoPor">;
export type ErroresCliente = Partial<Record<"dni" | "apellidos" | "nombres" | "nacimiento" | "celular" | "direccion" | "fotoDni" | "fotoDniReverso" | "ubicacion" | "referencias", string>>;

export function validarCliente(db: Db, c: ClienteDatos, editandoId: string | null): ErroresCliente {
  const e: ErroresCliente = {};
  if (!/^\d{8}$/.test(c.dni)) e.dni = "El DNI debe tener 8 dígitos";
  else if (db.clientes.some((x) => x.dni === c.dni && x.id !== editandoId)) e.dni = "Este DNI ya está registrado";
  if (!c.apellidos.trim()) e.apellidos = "Ingresa los apellidos";
  if (!c.nombres.trim()) e.nombres = "Ingresa los nombres";
  if (!c.nacimiento) e.nacimiento = "Ingresa la fecha de nacimiento";
  else if (edad(c.nacimiento) < 18) e.nacimiento = "El cliente debe ser mayor de 18 años";
  if (!/^9\d{8}$/.test(c.celular)) e.celular = "El celular debe tener 9 dígitos y empezar con 9";
  if (!c.direccion.trim()) e.direccion = "Ingresa la dirección";
  if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng) || Math.abs(c.lat) > 90 || Math.abs(c.lng) > 180) e.ubicacion = "Revisa la latitud y la longitud";
  if (!editandoId) {
    if (!c.fotoDni) e.fotoDni = "La foto del DNI (anverso) es obligatoria";
    if (!c.fotoDniReverso) e.fotoDniReverso = "La foto del DNI (reverso) es obligatoria";
  }
  if (c.referencias.some((r) => !r.nombre.trim() || !/^9\d{8}$/.test(r.celular) || !r.relacion.trim())) e.referencias = "Completa nombre, celular (9 dígitos, empieza con 9) y parentesco de cada referencia";
  return e;
}

/** Returns why a client cannot be deactivated, or null. */
export function bloqueoDesactivar(db: Db, clienteId: string): string | null {
  return creditosVigentes(db, clienteId).length ? "No se puede desactivar: el cliente tiene créditos vigentes" : null;
}
