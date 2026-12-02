import type { Db, Rol, Sesion, Usuario } from "./types";

export const PERFIL_LABEL: Record<Rol, string> = { prestamista: "Prestamista", recuperador: "Recuperador", cliente: "Cliente" };
export const CLAVE_DEMO = "demo1234";

/** Keeps a demo user for every collector, links client users by DNI, so login and profile assignment share one list. */
export function sincronizarUsuarios(d: Db): Db {
  d.usuarios ??= [];
  if (!d.usuarios.some((u) => u.perfiles.includes("prestamista"))) {
    d.usuarios.unshift({ id: "u-admin", usuario: "admin", nombre: "Prestamista principal", clave: CLAVE_DEMO, activo: true, perfiles: ["prestamista"], recuperadorId: null, clienteId: null });
  }
  for (const r of d.recuperadores) {
    let u = d.usuarios.find((x) => x.recuperadorId === r.id) ?? d.usuarios.find((x) => x.usuario === r.usuario);
    if (!u) { u = { id: `u-${r.id}`, usuario: r.usuario, nombre: r.nombre, clave: CLAVE_DEMO, activo: true, perfiles: [], recuperadorId: null, clienteId: null }; d.usuarios.push(u); }
    u.recuperadorId = r.id;
    if (!u.perfiles.includes("recuperador")) u.perfiles.push("recuperador");
  }
  for (const c of d.clientes) {
    const u = d.usuarios.find((x) => x.clienteId === c.id) ?? d.usuarios.find((x) => x.usuario === c.dni && x.perfiles.includes("cliente"));
    if (u) u.clienteId = c.id;
  }
  return d;
}

export function sesionPara(u: Usuario, rol: Rol): Sesion | null {
  const id = rol === "prestamista" ? "admin" : rol === "recuperador" ? u.recuperadorId : u.clienteId;
  return id ? { rol, id, usuarioId: u.id } : null;
}

export type ResultadoIngreso = { ok: true; sesion: Sesion; cambiarClave: boolean } | { ok: false; error: string };

/** Prototype login check only; not real authentication. */
export function validarIngreso(db: Db, rol: Rol, usuario: string, clave: string, verificarClave = true): ResultadoIngreso {
  const u = db.usuarios.find((x) => x.usuario.toLowerCase() === usuario.trim().toLowerCase());
  if (!u || (verificarClave && u.clave !== clave)) return { ok: false, error: rol === "cliente" ? "DNI o contraseña incorrectos" : "Usuario o contraseña incorrectos" };
  if (!u.activo) return { ok: false, error: "Usuario desactivado, comunícate con el prestamista" };
  if (!u.perfiles.includes(rol)) return { ok: false, error: `Tu usuario no tiene el perfil ${PERFIL_LABEL[rol]}` };
  if (rol === "recuperador" && !db.recuperadores.find((r) => r.id === u.recuperadorId)?.activo) return { ok: false, error: "Usuario desactivado, comunícate con el prestamista" };
  const sesion = sesionPara(u, rol);
  if (!sesion) return { ok: false, error: `Tu usuario no tiene el perfil ${PERFIL_LABEL[rol]}` };
  const cambiarClave = rol === "cliente" && !db.clientes.find((c) => c.id === u.clienteId)?.claveCambiada;
  return { ok: true, sesion, cambiarClave };
}

export function usuariosConPerfil(db: Db, rol: Rol) {
  return db.usuarios.filter((u) => u.perfiles.includes(rol));
}
export function usuariosActivosConPerfil(db: Db, rol: Rol) {
  return usuariosConPerfil(db, rol).filter((u) => u.activo && (rol !== "recuperador" || !!db.recuperadores.find((r) => r.id === u.recuperadorId)?.activo)).length;
}
export function candidatosPerfil(db: Db, rol: Rol) {
  return db.usuarios.filter((u) => !u.perfiles.includes(rol));
}

/** Returns an error message, or null after assigning the profile to the user in d. */
export function asignarPerfil(d: Db, usuarioId: string, rol: Rol): string | null {
  const u = d.usuarios.find((x) => x.id === usuarioId);
  if (!u) return "Elige un usuario";
  if (!u.activo) return "No se puede asignar un perfil a un usuario desactivado";
  if (u.perfiles.includes(rol)) return `El usuario ya tiene el perfil ${PERFIL_LABEL[rol]}`;
  if (rol === "cliente") {
    const c = d.clientes.find((x) => x.dni === u.usuario);
    if (!c) return "Para el perfil Cliente, el usuario debe ser el DNI de un cliente registrado";
    if (d.usuarios.some((x) => x.clienteId === c.id)) return "Ese cliente ya tiene otro usuario";
    u.clienteId = c.id;
  }
  if (rol === "recuperador") {
    const id = `r-${u.id}`;
    d.recuperadores.push({ id, nombre: u.nombre, celular: "", usuario: u.usuario, activo: true });
    u.recuperadorId = id;
  }
  u.perfiles.push(rol);
  return null;
}

export const PERMISOS: Record<Rol, { descripcion: string; permisos: string[] }> = {
  prestamista: {
    descripcion: "Administración completa del negocio.",
    permisos: ["Panel completo", "Clientes", "Créditos", "Aprobación y desembolso", "Asignación de créditos", "Cobranza", "Validación de vouchers", "Anulación de pagos", "Morosidad", "Cierres de caja", "Reportes", "Configuración: negocio, productos, feriados, usuarios y perfiles"],
  },
  recuperador: {
    descripcion: "Cobranza en la calle y registro de clientes.",
    permisos: ["Mi ruta de hoy", "Cobrar en efectivo y con voucher", "Mis clientes: ver, crear y editar los que registró o los de sus créditos", "Proponer crédito", "Ver sus créditos asignados", "Cuponera y recibos de sus créditos", "Mi caja y su cobranza del día"],
  },
  cliente: {
    descripcion: "Consulta de sus propios créditos.",
    permisos: ["Consulta de sus créditos", "Cronograma", "Saldo", "Próximas cuotas", "Historial de pagos", "Cambio de su contraseña"],
  },
};

export const destino = (rol: Rol) => (rol === "prestamista" ? "/p" : rol === "recuperador" ? "/r" : "/c");

export const usuarioCliente = (db: Db, clienteId: string) => db.usuarios.find((u) => u.clienteId === clienteId && u.perfiles.includes("cliente"));

/** Creates a demo user; returns an error message or null. Uses the same rules as profile assignment. */
export function crearUsuario(d: Db, datos: { usuario: string; nombre: string; perfiles: Rol[] }): string | null {
  const usuario = datos.usuario.trim();
  if (!usuario) return "Ingresa el usuario";
  if (!datos.nombre.trim()) return "Ingresa el nombre";
  if (!datos.perfiles.length) return "Elige al menos un perfil";
  if (d.usuarios.some((u) => u.usuario.toLowerCase() === usuario.toLowerCase())) return "Ese usuario ya existe";
  const prueba = structuredClone(d);
  const id = `u${Date.now()}`;
  prueba.usuarios.push({ id, usuario, nombre: datos.nombre.trim(), clave: CLAVE_DEMO, activo: true, perfiles: [], recuperadorId: null, clienteId: null });
  for (const p of datos.perfiles) { const e = asignarPerfil(prueba, id, p); if (e) return e; }
  Object.assign(d, prueba);
  return null;
}
