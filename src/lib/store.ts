import { useSyncExternalStore } from "react";
import { seedDb } from "./seed";
import { normalizarProductos } from "./productos";
import { sincronizarUsuarios } from "./usuarios";
import { normalizarClientes } from "./clientes";
import type { Db, Sesion } from "./types";

const KEY = "mamytuyni-db-v2";
const SKEY = "mamytuyni-sesion";

interface State {
  db: Db;
  sesion: Sesion | null;
  listo: boolean;
}

const serverSnapshot: State = { db: seedDb(), sesion: null, listo: false };
let state: State = serverSnapshot;
const subs = new Set<() => void>();

function emit() {
  subs.forEach((f) => f());
}

export function cargar() {
  if (state.listo) return;
  let db = state.db;
  let sesion: Sesion | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = JSON.parse(raw) as Db;
    const s = localStorage.getItem(SKEY);
    if (s) sesion = JSON.parse(s) as Sesion;
  } catch {
    /* datos corruptos: se usa la semilla */
  }
  db.negocio = { ...db.negocio, renovacionMinPct: db.negocio.renovacionMinPct ?? 30 };
  state = { db: sincronizarUsuarios(normalizarClientes(normalizarProductos(db))), sesion, listo: true };
  emit();
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => sel(state),
    () => sel(serverSnapshot),
  );
}

export const useDb = () => useStore((s) => s.db);
export const useSesion = () => useStore((s) => s.sesion);
export const useListo = () => useStore((s) => s.listo);

export function getDb(): Db {
  return state.db;
}

export function update(fn: (d: Db) => void) {
  const d = structuredClone(state.db);
  fn(d);
  normalizarClientes(d);
  sincronizarUsuarios(d);
  state = { ...state, db: d };
  localStorage.setItem(KEY, JSON.stringify(d));
  emit();
}

export function setSesion(s: Sesion | null) {
  state = { ...state, sesion: s };
  if (s) localStorage.setItem(SKEY, JSON.stringify(s));
  else localStorage.removeItem(SKEY);
  emit();
}

export function reiniciarDemo() {
  const d = seedDb();
  state = { ...state, db: d };
  localStorage.setItem(KEY, JSON.stringify(d));
  emit();
}
