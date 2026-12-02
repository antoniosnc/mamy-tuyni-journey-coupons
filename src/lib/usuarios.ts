import type { Db, Rol, Sesion, Usuario } from "./types";

export const PERFIL_LABEL: Record<Rol, string> = { prestamista: "Prestamista", recuperador: "Recuperador", cliente: "Cliente" };
export const CLAVE_DEMO = "demo1234";

const base = { clave: CLAVE_DEMO, activo: true, dni: "", celular: "", correo: "", ultimoAcceso: null, debeCambiarClave: false, historial: [], recuperadorId: null, clienteId: null };

/** Keeps a demo user for every collector and links client users by DNI; the user's state drives the collector's active flag. */
export function sincronizarUsuarios(d: Db): Db {
  d.usuarios ??= [];
  for (const u of d.usuarios) { u.dni ??= ""; u.celular ??= ""; u.correo ??= ""; u.ultimoAcceso ??= null; u.debeCambiarClave ??= false; u.historial ??= []; }
  if (!d.usuarios.some((u) => u.perfiles.includes("prestamista"))) {
    d.usuarios.unshift({ ...base, id: "u-admin", usuario: "admin", nombre: "Prestamista principal", perfiles: ["prestamista"], historial: [] });
  }
  for (const r of d.recuperadores) {
    let u = d.usuarios.find((x) => x.recuperadorId === r.id) ?? d.usuarios.find((x) => x.usuario === r.usuario);
    if (!u) { u = { ...base, id: `u-${r.id}`, usuario: r.usuario, nombre: r.nombre, celular: r.celular, activo: r.activo, perfiles: ["recuperador"], historial: [] }; d.usuarios.push(u); }
    u.recuperadorId = r.id;
    r.nombre = u.nombre; r.celular = u.celular || r.celular;
    r.activo = u.activo && u.perfiles.includes("recuperador");
  }
  for (const c of d.clientes) {
    const u = d.usuarios.find((x) => x.clienteId === c.id) ?? d.usuarios.find((x) => (x.dni || x.usuario) === c.dni && x.perfiles.includes("cliente"));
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
  const cambiarClave = u.debeCambiarClave || (rol === "cliente" && !db.clientes.find((c) => c.id === u.clienteId)?.claveCambiada);
  return { ok: true, sesion, cambiarClave };
}

export function usuariosConPerfil(db: Db, rol: Rol) {
  return db.usuarios.filter((u) => u.perfiles.includes(rol));
}
export function usuariosActivosConPerfil(db: Db, rol: Rol) {
  return usuariosConPerfil(db, rol).filter((u) => u.activo && (rol !== "recuperador" || !!db.recuperadores.find((r) => r.id === u.recuperadorId)?.activo)).length;
}
export function candidatosPerfil(db: Db, rol: Rol, busqueda = "") {
  const q = busqueda.trim().toLowerCase();
  return db.usuarios.filter((u) => u.activo && !u.perfiles.includes(rol) && `${u.nombre} ${u.usuario} ${u.dni}`.toLowerCase().includes(q));
}

/** Ownership uses the registered DNI even if portal access has been removed. */
export function esCreditoPropio(db: Db, recuperadorId: string, clienteId: string) {
  const c = db.clientes.find((x) => x.id === clienteId);
  return !!c && db.usuarios.some((u) => u.recuperadorId === recuperadorId && (u.clienteId === clienteId || u.dni === c.dni));
}

export function bloqueoAsignarPerfil(d: Db, usuarioId: string, rol: Rol): string | null {
  const u = d.usuarios.find((x) => x.id === usuarioId);
  if (!u) return "Elige un usuario";
  if (!u.activo) return "No se puede asignar un perfil a un usuario desactivado";
  if (u.perfiles.includes(rol)) return `El usuario ya tiene el perfil ${PERFIL_LABEL[rol]}`;
  if (rol === "cliente") {
    const c = d.clientes.find((x) => x.dni === u.dni);
    if (!c) return "Primero registra al cliente con este DNI";
    if (d.usuarios.some((x) => x.id !== u.id && x.clienteId === c.id && x.perfiles.includes("cliente"))) return "Ese cliente ya tiene otro usuario";
  }
  if ((rol === "cliente" || rol === "recuperador") && u.recuperadorId && d.creditos.some((k) => k.recuperadorId === u.recuperadorId && d.clientes.find((c) => c.id === k.clienteId)?.dni === u.dni)) {
    return "Primero reasigna los créditos propios: una persona no puede ser recuperador de sus propios créditos";
  }
  return null;
}

export function fechaAsignacion(u: Usuario, rol: Rol): string | null {
  if (u.fechasPerfil?.[rol]) return u.fechasPerfil[rol] ?? null;
  const h = [...u.historial].reverse().find((h) => "accion" in h ? h.accion === "asignar" && h.perfil === rol : h.a === rol);
  return h?.fecha ?? null;
}

export function bloqueoQuitarPerfil(db: Db, usuarioId: string, rol: Rol, yo?: string): string | null {
  const u = db.usuarios.find((x) => x.id === usuarioId);
  if (!u || !u.perfiles.includes(rol)) return "El usuario no tiene este perfil";
  if (u.perfiles[0] === rol) return "Perfil principal: se cambia en Usuarios";
  if (rol === "prestamista" && u.id === yo) return "No puedes quitarte el perfil Prestamista";
  if (rol === "prestamista" && !prestamistasActivos(db, u.id)) return "Debe quedar al menos un Prestamista activo";
  if (rol === "recuperador") {
    const n = creditosVigentesRecuperador(db, u);
    if (n) return `Primero reasigna sus ${n} créditos vigentes`;
  }
  return null;
}

export function quitarPerfil(d: Db, usuarioId: string, rol: Rol, yo?: string, fecha = new Date().toISOString()): string | null {
  const b = bloqueoQuitarPerfil(d, usuarioId, rol, yo);
  if (b) return b;
  const u = d.usuarios.find((x) => x.id === usuarioId);
  if (!u) return "Elige un usuario";
  u.perfiles = u.perfiles.filter((p) => p !== rol);
  if (rol === "cliente") u.clienteId = null;
  if (u.fechasPerfil) delete u.fechasPerfil[rol];
  u.historial.push({ fecha, accion: "quitar", perfil: rol });
  sincronizarUsuarios(d);
  return null;
}

/** Returns an error message, or null after assigning the profile to the user in d. */
export function asignarPerfil(d: Db, usuarioId: string, rol: Rol, fecha = new Date().toISOString()): string | null {
  const b = bloqueoAsignarPerfil(d, usuarioId, rol);
  if (b) return b;
  const u = d.usuarios.find((x) => x.id === usuarioId);
  if (!u) return "Elige un usuario";
  if (!u.activo) return "No se puede asignar un perfil a un usuario desactivado";
  if (u.perfiles.includes(rol)) return `El usuario ya tiene el perfil ${PERFIL_LABEL[rol]}`;
  if (rol === "cliente") {
    const c = d.clientes.find((x) => x.dni === u.dni);
    if (!c) return "Primero registra al cliente con este DNI";
    u.clienteId = c.id;
  }
  if (rol === "recuperador") {
    if (!u.recuperadorId || !d.recuperadores.some((r) => r.id === u.recuperadorId)) {
      const id = `r-${u.id}`;
      d.recuperadores.push({ id, nombre: u.nombre, celular: u.celular, usuario: u.usuario, activo: true });
      u.recuperadorId = id;
    }
  }
  u.perfiles.push(rol);
  u.fechasPerfil = { ...u.fechasPerfil, [rol]: fecha };
  u.historial.push({ fecha, accion: "asignar", perfil: rol });
  sincronizarUsuarios(d);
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

export interface UsuarioDatos { id?: string; nombre: string; dni: string; celular: string; correo: string; usuario: string; perfil: Rol | ""; activo: boolean }

export const sugerirUsuario = (nombre: string, dni: string, perfil: Rol | "") => {
  if (perfil === "cliente") return dni;
  const n = nombre.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);
  return n.length ? `${n[0]?.[0] ?? ""}${n[1] ?? ""}`.replace(/[^a-z0-9]/g, "") : "";
};

export const creditosVigentesRecuperador = (db: Db, u: Usuario) => (u.recuperadorId ? db.creditos.filter((k) => k.recuperadorId === u.recuperadorId && k.estado === "vigente").length : 0);
const bloqueoRecuperador = (db: Db, u: Usuario) => { const n = creditosVigentesRecuperador(db, u); return n ? `Primero reasigna sus ${n} créditos vigentes en Asignación de créditos` : null; };
const prestamistasActivos = (db: Db, excepto: string) => db.usuarios.filter((x) => x.id !== excepto && x.activo && x.perfiles.includes("prestamista")).length;

/** Blocking reason for (de)activating a user, or null. */
export function bloqueoEstado(db: Db, u: Usuario, activo: boolean, yo: string | undefined): string | null {
  if (activo || !u.activo) return null;
  if (u.id === yo) return "No puedes desactivarte a ti mismo";
  if (u.perfiles.includes("prestamista") && !prestamistasActivos(db, u.id)) return "Debe quedar al menos un Prestamista activo";
  if (u.perfiles.includes("recuperador")) return bloqueoRecuperador(db, u);
  return null;
}

export function generarClave() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => abc[n % abc.length]).join("");
}

/** Validates and saves a user (create or edit). Returns field-free error messages; on success returns [] and mutates d. */
export function guardarUsuario(d: Db, datos: UsuarioDatos, opts: { yo?: string | undefined; clave?: string; fecha?: string } = {}): string[] {
  const es: string[] = [];
  const usuario = datos.usuario.trim();
  const previo = datos.id ? d.usuarios.find((u) => u.id === datos.id) : undefined;
  if (!datos.nombre.trim()) es.push("Ingresa los nombres y apellidos");
  if (!/^\d{8}$/.test(datos.dni)) es.push("El DNI debe tener 8 dígitos");
  else if (d.usuarios.some((u) => u.id !== datos.id && u.dni === datos.dni)) es.push("Ya existe un usuario con ese DNI");
  if (!/^9\d{8}$/.test(datos.celular)) es.push("El celular debe tener 9 dígitos y empezar con 9");
  if (datos.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo.trim())) es.push("Ingresa un correo válido");
  if (!previo) {
    if (!usuario) es.push("Ingresa el usuario");
    else if (d.usuarios.some((u) => u.usuario.toLowerCase() === usuario.toLowerCase())) es.push("Ese usuario ya existe");
  }
  if (!datos.perfil) es.push("Elige el perfil");
  if (es.length || !datos.perfil) return es;
  const perfil = datos.perfil;
  const cliente = d.clientes.find((c) => c.dni === datos.dni);
  const nuevos = previo ? [perfil, ...previo.perfiles.slice(1).filter((p) => p !== perfil)] : [perfil];
  if (nuevos.includes("cliente")) {
    if (!cliente) return ["Primero registra al cliente con este DNI en Clientes"];
    if (d.usuarios.some((u) => u.id !== datos.id && u.clienteId === cliente.id)) return ["Ese cliente ya tiene otro usuario"];
  }
  if (previo) {
    const quita = previo.perfiles.filter((p) => !nuevos.includes(p));
    if (quita.includes("prestamista") && previo.id === opts.yo) return ["No puedes quitarte el perfil Prestamista"];
    if (quita.includes("prestamista") && !prestamistasActivos(d, previo.id)) return ["Debe quedar al menos un Prestamista activo"];
    if (quita.includes("recuperador")) { const b = bloqueoRecuperador(d, previo); if (b) return [b]; }
    const b = bloqueoEstado(d, previo, datos.activo, opts.yo);
    if (b) return [b];
  }
  const u: Usuario = previo ?? { ...base, id: `u${Date.now()}`, usuario, nombre: "", perfiles: [], historial: [], clave: opts.clave ?? generarClave(), debeCambiarClave: true };
  const principalPrevio = previo?.perfiles[0];
  if (principalPrevio && principalPrevio !== perfil) u.historial.push({ fecha: opts.fecha ?? new Date().toISOString().slice(0, 16), de: principalPrevio, a: perfil });
  Object.assign(u, { nombre: datos.nombre.trim(), dni: datos.dni, celular: datos.celular, correo: datos.correo.trim(), activo: datos.activo, perfiles: nuevos });
  u.clienteId = nuevos.includes("cliente") ? cliente?.id ?? null : null;
  u.fechasPerfil = Object.fromEntries(nuevos.flatMap((p) => {
    const fecha = fechaAsignacion(u, p) ?? (p === perfil && (!previo || principalPrevio !== perfil) ? opts.fecha ?? new Date().toISOString() : null);
    return fecha ? [[p, fecha]] : [];
  }));
  if (nuevos.includes("recuperador") && (!u.recuperadorId || !d.recuperadores.some((r) => r.id === u.recuperadorId))) {
    u.recuperadorId = `r-${u.id}`;
    d.recuperadores.push({ id: u.recuperadorId, nombre: u.nombre, celular: u.celular, usuario: u.usuario, activo: u.activo });
  }
  if (!previo) d.usuarios.push(u);
  return [];
}

/** Sets a new temporary password and forces a change at next login. */
export function restablecerClave(d: Db, usuarioId: string, clave = generarClave()) {
  const u = d.usuarios.find((x) => x.id === usuarioId);
  if (!u) return null;
  u.clave = clave; u.debeCambiarClave = true;
  return clave;
}
