import type { Clasificacion, Cuota, Modalidad, ProductoId, Rango } from "./finance";

export type Rol = "prestamista" | "recuperador" | "cliente";
export type EstadoCredito = "por_aprobar" | "aprobado" | "vigente" | "cancelado" | "renovado" | "rechazado" | "anulado";

export interface Producto {
  id: ProductoId;
  nombre: string;
  periodo: number;
  minCuotas: number;
  maxCuotas: number;
  tasaMora: number; // diaria, decimal
  comision: number; // porcentaje legado, conservado para créditos existentes
  comisionFija: number; // soles
  activo: boolean;
  rangos: Rango[];
}

export interface Recuperador {
  id: string;
  nombre: string;
  celular: string;
  usuario: string;
  activo: boolean;
}

export interface Referencia {
  nombre: string;
  celular: string;
  relacion: string;
}

export interface Cliente {
  id: string;
  dni: string;
  apellidos: string;
  nombres: string;
  nacimiento: string;
  celular: string;
  direccion: string;
  referencia: string;
  negocio: string;
  fotoDni: string | null; // anverso
  fotoDniReverso: string | null;
  fotoNegocio: string | null;
  lat: number;
  lng: number;
  referencias: Referencia[];
  clasificacion: Clasificacion;
  claveCambiada: boolean;
  activo: boolean;
  registradoPor: string | null; // recuperadorId; null = prestamista
}

export interface CambioRecuperador {
  fecha: string;
  de: string | null;
  a: string;
  motivo: string;
}

export interface Credito {
  id: string; // CR000000001
  clienteId: string;
  producto: ProductoId;
  condiciones?: Producto; // copia de las condiciones al crear el crédito
  monto: number;
  tea: number;
  nCuotas: number;
  modalidad: Modalidad;
  desembolso: string;
  recuperadorId: string | null;
  estado: EstadoCredito;
  creado: string;
  propuestoPor: string | null;
  motivoRechazo?: string;
  renuevaDe?: string | undefined; // crédito vigente que esta renovación cancela al desembolsarse
  anulacion?: { motivo: string; observacion: string; por: string; fecha: string };
  desembolsado: boolean;
  cuotas: Cuota[];
  historial: CambioRecuperador[];
}

export interface Pago {
  id: string;
  creditoId: string;
  recuperadorId: string | null;
  fecha: string;
  hora: string;
  monto: number;
  mora: number;
  interes: number;
  metodo: "efectivo" | "voucher";
  voucher: string | null;
  estado: "aplicado" | "por_validar" | "rechazado" | "anulado";
  motivoRechazo?: string;
  aplicaciones: { n: number; monto: number; interes: number; mora?: number; comision?: number; capital?: number }[];
  cierreId: string | null;
  comision?: number;
  capital?: number;
  banco?: string;
  operacion?: string;
  fechaOperacion?: string;
  recibidoPor?: "prestamista";
  anulacion?: { motivo: string; fecha: string; por: string };
  cuotasAntes?: Cuota[]; // cuotas antes de aplicar, para anular
  estadoAntes?: EstadoCredito;
}

export interface Cierre {
  id: string;
  recuperadorId: string;
  fecha: string;
  sistema: number;
  entregado: number;
  estado: "abierto" | "confirmado";
}

export interface Negocio {
  nombre: string;
  telefono: string;
  logo: string | null;
  renovacionMinPct: number; // desembolso mínimo en renovación, % de la deuda
}

export interface Usuario {
  id: string;
  usuario: string;
  nombre: string;
  clave: string; // demo only
  activo: boolean;
  perfiles: Rol[]; // el primero es el perfil principal
  dni: string;
  celular: string;
  correo: string;
  ultimoAcceso: string | null;
  debeCambiarClave: boolean;
  historial: ({ fecha: string; de: Rol; a: Rol } | { fecha: string; accion: "asignar" | "quitar"; perfil: Rol })[];
  fechasPerfil?: Partial<Record<Rol, string>>;
  recuperadorId: string | null;
  clienteId: string | null;
}

export interface Db {
  version: number;
  negocio: Negocio;
  productos: Producto[];
  feriados: { fecha: string; nombre: string }[];
  recuperadores: Recuperador[];
  clientes: Cliente[];
  creditos: Credito[];
  pagos: Pago[];
  cierres: Cierre[];
  usuarios: Usuario[];
  seq: number;
}

export interface Sesion {
  rol: Rol;
  id: string; // recuperadorId o clienteId; "admin" para prestamista
  usuarioId?: string;
}
