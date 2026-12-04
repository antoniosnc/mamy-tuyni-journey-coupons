import { sincronizarUsuarios } from "./usuarios";
import { normalizarClientes } from "./clientes";
import n1 from "@/assets/negocio1.jpg.asset.json";
import n2 from "@/assets/negocio2.jpg.asset.json";
import n3 from "@/assets/negocio3.jpg.asset.json";
import { addDays, aplicarPago, buildSchedule, creditCode, dueDates, findRate, round2, saldoCredito, TODAY, type Clasificacion, type ProductoId } from "./finance";
import { repartirPago } from "./pagos";
import type { Cliente, Credito, Db, EstadoCredito, Pago, Producto, Usuario } from "./types";

const rangos = (a: number, b: number, c: number) => [
  { min: 1000, max: 5000, tea: a },
  { min: 5000.01, max: 15000, tea: b },
  { min: 15000.01, max: 30000, tea: c },
];

export const productosSeed: Producto[] = [
  { id: "diario", nombre: "Diario", periodo: 1, minCuotas: 10, maxCuotas: 60, tasaMora: 0.005, comision: 0.01, comisionFija: 0, activo: true, rangos: rangos(0.5, 0.75, 0.85) },
  { id: "semanal", nombre: "Semanal", periodo: 7, minCuotas: 4, maxCuotas: 26, tasaMora: 0.004, comision: 0.01, comisionFija: 0, activo: true, rangos: rangos(0.65, 0.75, 0.85) },
  { id: "quincenal", nombre: "Quincenal", periodo: 15, minCuotas: 2, maxCuotas: 12, tasaMora: 0.003, comision: 0.01, comisionFija: 0, activo: true, rangos: rangos(0.7, 0.85, 0.6) },
];

const fotos = [n1.url, n2.url, n3.url];
const dniSvg = (lado: string, linea1: string, linea2: string) =>
  "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="316" height="200"><rect width="316" height="200" rx="14" fill="#e6f2f1"/><text x="16" y="28" font-family="sans-serif" font-size="13" font-weight="700" fill="#0f6b66">REPÚBLICA DEL PERÚ · DNI ${lado}</text><rect x="16" y="46" width="70" height="88" rx="6" fill="#c9dcda"/><text x="100" y="72" font-family="sans-serif" font-size="13" fill="#1f2a2a">${linea1}</text><text x="100" y="94" font-family="sans-serif" font-size="12" fill="#1f2a2a">${linea2}</text></svg>`);

type C = [string, string, string, string, string, string, string, string, Clasificacion];
const clientesRaw: C[] = [
  ["45678912", "Huamán Quispe", "Rosa Elena", "1985-03-14", "987654321", "Jr. Las Begonias 245, San Juan de Lurigancho", "Frente al mercado Santa Rosa", "Bodega", "normal"],
  ["41237856", "Mamani Condori", "Julio César", "1979-07-02", "956123478", "Av. Próceres 1120, SJL", "Al costado de la farmacia", "Puesto de frutas", "normal"],
  ["47851236", "Flores Rojas", "Carmen Lucía", "1990-11-23", "945781236", "Calle Los Pinos 88, Comas", "Cerca al colegio 2050", "Taller de costura", "potencial"],
  ["43219876", "Torres Vargas", "Miguel Ángel", "1982-01-30", "912345678", "Mz. B Lt. 12, Villa El Salvador", "Paradero 5", "Venta de menú", "normal"],
  ["46543210", "Ccori Huanca", "Luz Marina", "1988-06-17", "934567812", "Jr. Huáscar 432, Independencia", "Detrás de la iglesia", "Venta de ropa", "perdida"],
  ["42345671", "Ramos Salazar", "José Luis", "1975-09-05", "978123456", "Av. Túpac Amaru 3010, Carabayllo", "Grifo Primax", "Ferretería", "normal"],
  ["48765432", "Chávez Paredes", "Ana María", "1993-12-11", "965432187", "Calle Sol 17, Ate", "Losa deportiva", "Peluquería", "normal"],
  ["44112233", "Quispe Apaza", "Pedro Pablo", "1980-04-08", "923456781", "Jr. Ayacucho 560, Cercado", "Mercado Central", "Venta de abarrotes", "normal"],
  ["45667788", "Gutiérrez Soto", "Elena Patricia", "1987-08-19", "998877665", "Av. Universitaria 2201, Los Olivos", "Frente a Plaza Norte", "Juguería", "potencial"],
  ["40998877", "Espinoza Lara", "Raúl Alberto", "1972-02-26", "987001122", "Mz. K Lt. 4, Puente Piedra", "Cruce con Panamericana", "Mototaxi", "normal"],
  ["47332211", "Vílchez Cruz", "Sofía Isabel", "1995-05-03", "955667788", "Calle Las Flores 330, SMP", "Parque Zonal", "Venta de golosinas", "normal"],
  ["43556677", "Paucar Ticona", "Hugo Martín", "1984-10-15", "944332211", "Jr. Junín 77, Rímac", "Puente Trujillo", "Zapatería", "normal"],
  ["46112233", "Quispe Salas", "María", "1988-06-12", "987333444", "Jr. Tacna 410, Cercado de Lima", "Frente a la iglesia", "Venta de abarrotes", "normal"],
];

// Clientes adicionales generados de forma determinista para probar la paginación.
const APE = ["Rojas", "Mendoza", "Castillo", "Vargas", "Silva", "Herrera", "Medina", "Aguilar", "Cárdenas", "Navarro", "Ponce", "Salinas"];
const NOM = ["Lucía", "Carlos", "Gloria", "Fernando", "Milagros", "Óscar", "Diana", "Walter", "Yolanda", "Marco", "Karina", "Álvaro"];
const NEG = ["Bodega", "Venta de pollos", "Librería", "Lavandería", "Cevichería", "Panadería", "Taller mecánico", "Venta de celulares"];
const DIST = ["SJL", "Comas", "Ate", "Los Olivos", "Villa El Salvador", "Carabayllo", "SMP", "Independencia"];
for (let j = 0; j < 22; j++) {
  const ap = `${APE[j % 12]} ${APE[(j * 5 + 3) % 12]}`;
  clientesRaw.push([String(48100000 + j * 7919), ap, `${NOM[(j * 7) % 12]} ${NOM[(j + 4) % 12]}`, `19${70 + (j % 25)}-0${1 + (j % 9)}-1${j % 9}`, `9${String(51234567 + j * 123457).slice(0, 8)}`, `Jr. Comercio ${100 + j * 13}, ${DIST[j % 8]}`, "Cerca al paradero", NEG[j % 8] ?? "Bodega", "normal"]);
}

const clientes: Cliente[] = clientesRaw.map((r, i) => ({
  id: `cl${i + 1}`,
  dni: r[0], apellidos: r[1], nombres: r[2], nacimiento: r[3], celular: r[4], direccion: r[5], referencia: r[6], negocio: r[7],
  clasificacion: r[8],
  fotoDni: dniSvg("ANVERSO", r[1].toUpperCase(), r[2].toUpperCase()),
  fotoDniReverso: dniSvg("REVERSO", `DNI ${r[0]}`, r[5].slice(0, 30)),
  activo: true,
  registradoPor: i === 6 || i === 10 ? "r1" : i > 12 && i % 4 === 0 ? (i % 8 === 0 ? "r1" : "r2") : null,
  fotoNegocio: fotos[i % 3] ?? null,
  lat: -12.0 - (i * 0.013) % 0.12,
  lng: -77.0 - (i * 0.017) % 0.09,
  referencias: [
    { nombre: "Familiar " + r[1].split(" ")[0], celular: "9" + r[4].slice(1, 8) + "0", relacion: "Hermano(a)" },
  ],
  claveCambiada: false,
}));

type K = [number, ProductoId, number, number, string, string | null, EstadoCredito, number];
// cliente, producto, monto, cuotas, desembolso, recuperador, estado, cuotas pagadas
const creditosRaw: K[] = [
  [0, "diario", 5000, 20, "2026-11-28", "r1", "vigente", 2],
  [1, "diario", 3000, 30, "2026-11-10", "r1", "vigente", 18],
  [2, "semanal", 8000, 12, "2026-09-15", "r1", "vigente", 7],
  [3, "quincenal", 12000, 8, "2026-08-01", "r2", "vigente", 7],
  [4, "diario", 2000, 40, "2026-09-01", "r1", "vigente", 15],
  [5, "semanal", 18000, 20, "2026-10-01", "r2", "vigente", 8],
  [7, "quincenal", 6000, 6, "2026-10-20", null, "vigente", 2],
  [8, "diario", 4000, 30, "2026-10-25", "r2", "vigente", 10],
  [9, "semanal", 5000, 8, "2026-07-01", "r1", "cancelado", 8],
  [11, "diario", 2500, 20, "2026-08-10", "r2", "cancelado", 20],
  [0, "diario", 3000, 20, "2026-10-01", "r1", "renovado", 20],
  [10, "diario", 2000, 20, "2026-12-01", "r1", "por_aprobar", 0],
  [9, "quincenal", 10000, 6, "2026-12-02", "r2", "por_aprobar", 0],
  [11, "semanal", 4000, 8, "2026-12-03", "r2", "aprobado", 0],
  [2, "diario", 20000, 30, "2026-11-30", "r1", "rechazado", 0],
];
// 35 créditos adicionales; cuotas pagadas negativas = cuotas vencidas menos ese atraso.
const PRODS: [ProductoId, number, number][] = [["diario", 30, 2500], ["semanal", 12, 6000], ["quincenal", 8, 9000], ["diario", 45, 4000], ["semanal", 20, 16000]];
const LAG = [0, 1, 0, 2, 4, 0, 1, 6, 0, 3];
for (let j = 0; j < 35; j++) {
  const [pid, n, base] = PRODS[j % 5] ?? ["diario", 30, 2500];
  const cancelado = j % 9 === 8;
  creditosRaw.push([13 + (j % 22), pid, base + (j % 7) * 500, n, addDays(TODAY, cancelado ? -(n * (pid === "diario" ? 1 : pid === "semanal" ? 7 : 15) + 20) : -(5 + ((j * 23) % Math.floor(n * (pid === "diario" ? 1 : pid === "semanal" ? 7 : 15) * 0.8)))), j % 2 ? "r2" : "r1", cancelado ? "cancelado" : "vigente", cancelado ? n : -(LAG[j % 10] ?? 0)]);
}
// Datos de prueba del módulo Créditos: un anulado (idx 50) y una renovación en trámite de CR000000002 (idx 51).
creditosRaw.push([6, "diario", 3000, 20, "2026-12-03", "r1", "anulado", 0], [1, "diario", 3500, 30, "2026-12-03", "r1", "por_aprobar", 0]);
// Módulo Pagos: CR000000053 con 3 cuotas semanales vencidas y mora, para probar los botones rápidos.
creditosRaw.push([30, "semanal", 3000, 8, "2026-11-05", "r1", "vigente", -3]);

function build(): Db {
  const creditos: Credito[] = [];
  const pagos: Pago[] = [];
  creditosRaw.forEach((k, idx) => {
    const [ci, pid, monto, n, des, rec, estado] = k; let pagadas = k[7];
    const p = productosSeed.find((x) => x.id === pid);
    if (!p) return;
    const tea = findRate(p.rangos, monto)?.tea ?? 0.5;
    let cuotas = buildSchedule(monto, tea, des, dueDates(des, n, p.periodo, "todos", []));
    const id = creditCode(idx + 1);
    if (pagadas < 0 || (pagadas === 0 && estado === "vigente" && idx >= 15)) pagadas = Math.max(0, cuotas.filter((c) => c.fecha < TODAY).length + pagadas);
    for (let j = 0; j < pagadas && j < cuotas.length; j++) {
      const c = cuotas[j];
      if (!c) continue;
      const res = aplicarPago(cuotas, c.cuota - c.pagado, 0, c.fecha);
      cuotas = res.cuotas;
      pagos.push({
        id: `pg${pagos.length + 1}`, creditoId: id, recuperadorId: rec, fecha: c.fecha, hora: "10:" + String(10 + (j % 40)).padStart(2, "0"),
        monto: c.cuota, mora: 0, interes: res.aplicaciones.reduce((s, a) => s + a.interes, 0), metodo: "efectivo", voucher: null,
        estado: "aplicado", aplicaciones: res.aplicaciones, cierreId: c.fecha < TODAY ? "historico" : null,
      });
    }
    creditos.push({
      id, clienteId: `cl${ci + 1}`, producto: pid, condiciones: structuredClone(p), monto, tea, nCuotas: n, modalidad: "todos", desembolso: des,
      recuperadorId: rec, estado, creado: addDays(des, -1), propuestoPor: estado === "por_aprobar" ? rec : null,
      desembolsado: !["por_aprobar", "aprobado", "rechazado", "anulado"].includes(estado), cuotas,
      historial: rec ? [{ fecha: addDays(des, -1), de: null, a: rec, motivo: "Asignación inicial" }] : [],
      ...(estado === "rechazado" ? { motivoRechazo: "Excede capacidad de pago" } : {}),
      ...(estado === "anulado" ? { anulacion: { motivo: "Cliente desistió", observacion: "", por: "Prestamista principal", fecha: "2026-12-01" } } : {}),
      ...(idx === 51 ? { renuevaDe: "CR000000002" } : {}),
    });
  });
  // Pagos por validar (voucher) y un pago en efectivo hoy
  pagos.push(
    { id: "pgv1", creditoId: "CR000000004", recuperadorId: "r2", fecha: TODAY, hora: "09:20", monto: 1580, mora: 0, interes: 0, metodo: "voucher", voucher: "yape", estado: "por_validar", aplicaciones: [], cierreId: null },
    { id: "pgv2", creditoId: "CR000000008", recuperadorId: "r2", fecha: TODAY, hora: "11:05", monto: 410, mora: 0, interes: 0, metodo: "voucher", voucher: "bcp", estado: "por_validar", aplicaciones: [], cierreId: null },
  );
  // 23 pagos de prueba variados del módulo Pagos (más los 2 vouchers anteriores = 25).
  const BAN = ["BCP", "Yape", "Interbank", "Plin", "BBVA", "Banco de la Nación", "Scotiabank", "Yape", "BCP", "Plin"];
  const objetivo = creditos.filter((c) => c.estado === "vigente" && c.recuperadorId && c.id !== "CR000000053" && c.id !== "CR000000004" && c.id !== "CR000000008" && saldoCredito(c.cuotas) > 0);
  const extra = (k: number, fecha: string, hora: string, metodo: "efectivo" | "voucher", estado: Pago["estado"], prest = false) => {
    const c = objetivo[k % objetivo.length];
    if (!c) return;
    const cond = productosSeed.find((x) => x.id === c.producto);
    const q = c.cuotas.find((x) => x.cuota - x.pagado > 0.001);
    if (!cond || !q) return;
    const monto = round2(q.cuota - q.pagado);
    const base: Pago = { id: `pgx${k + 1}`, creditoId: c.id, recuperadorId: prest ? null : c.recuperadorId, fecha, hora, monto, mora: 0, interes: 0, metodo, voucher: metodo === "voucher" ? (BAN[k % 10] === "Yape" ? "yape" : "bcp") : null, estado, aplicaciones: [], cierreId: null,
      ...(prest ? { recibidoPor: "prestamista" as const } : {}),
      ...(metodo === "voucher" ? { banco: BAN[k % 10] ?? "BCP", operacion: String(70451230 + k * 137), fechaOperacion: fecha } : {}) };
    if (estado === "aplicado" || estado === "anulado") {
      const r = repartirPago(c.cuotas, monto, c.tea, cond.tasaMora, 0, fecha);
      Object.assign(base, { mora: r.mora, interes: r.interes, capital: r.capital, comision: 0, aplicaciones: r.lineas.map((l) => ({ n: l.n, monto: l.total, interes: l.interes, mora: l.mora, comision: 0, capital: l.capital })) });
      if (estado === "aplicado") { base.cuotasAntes = structuredClone(c.cuotas); base.estadoAntes = c.estado; c.cuotas = r.cuotas; }
      else base.anulacion = { motivo: "Monto registrado por error", fecha: "2026-11-30", por: "Prestamista principal" };
    }
    if (estado === "rechazado") base.motivoRechazo = "El voucher no corresponde al monto";
    pagos.push(base);
  };
  const dias = ["2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"];
  for (let k = 0; k < 10; k++) extra(k, dias[k % 5] ?? TODAY, `1${k % 6}:${String(5 + k * 5).padStart(2, "0")}`, "voucher", "aplicado");
  for (let k = 10; k < 15; k++) extra(k, TODAY, `${String(k - 2).padStart(2, "0")}:30`, "efectivo", "aplicado");
  extra(15, TODAY, "12:10", "efectivo", "aplicado", true);
  extra(16, "2026-11-30", "16:40", "efectivo", "aplicado", true);
  for (let k = 17; k < 21; k++) extra(k, TODAY, `1${k - 15}:15`, "voucher", "por_validar");
  extra(21, "2026-11-29", "15:20", "voucher", "rechazado");
  extra(22, "2026-11-30", "09:45", "efectivo", "anulado", true);
  return {
    version: 2,
    negocio: { nombre: "MamyTuyni", telefono: "01 456 7890", logo: null, renovacionMinPct: 30 },
    productos: structuredClone(productosSeed),
    feriados: [
      { fecha: "2026-12-08", nombre: "Inmaculada Concepción" },
      { fecha: "2026-12-09", nombre: "Batalla de Ayacucho" },
      { fecha: "2026-12-25", nombre: "Navidad" },
      { fecha: "2027-01-01", nombre: "Año Nuevo" },
    ],
    recuperadores: [
      { id: "r1", nombre: "Juan Pérez", celular: "987111222", usuario: "jperez", activo: true },
      { id: "r2", nombre: "María Quispe", celular: "987333444", usuario: "mquispe", activo: true },
      { id: "r3", nombre: "Luis Rojas", celular: "987555666", usuario: "lrojas", activo: false },
      { id: "r-u-admin", nombre: "Prestamista principal", celular: "987000111", usuario: "admin", activo: true },
    ],
    clientes,
    creditos,
    pagos,
    cierres: [
      { id: "ci1", recuperadorId: "r1", fecha: "2026-11-29", sistema: 1240.5, entregado: 1240.5, estado: "confirmado" },
      { id: "ci2", recuperadorId: "r2", fecha: "2026-11-29", sistema: 980, entregado: 950, estado: "confirmado" },
      { id: "ci3", recuperadorId: "r1", fecha: "2026-11-30", sistema: 1315.2, entregado: 1300, estado: "abierto" },
    ],
    usuarios: [
      usr({ id: "u-admin", usuario: "admin", nombre: "Prestamista principal", dni: "40000001", celular: "987000111", correo: "admin@mamytuyni.pe", perfiles: ["prestamista", "recuperador"], recuperadorId: "r-u-admin", ultimoAcceso: "2026-12-01T18:20" }),
      ...clientes.slice(0, 6).map((c) => usr({ id: `u-${c.id}`, usuario: c.dni, nombre: `${c.nombres} ${c.apellidos}`, dni: c.dni, celular: c.celular, perfiles: ["cliente"], clienteId: c.id })),
      usr({ id: "u-r1", usuario: "jperez", nombre: "Juan Pérez", dni: "41000002", celular: "987111222", perfiles: ["recuperador"], recuperadorId: "r1", ultimoAcceso: "2026-12-02T08:05" }),
      usr({ id: "u-r2", usuario: "mquispe", nombre: "María Quispe", dni: "46112233", celular: "987333444", perfiles: ["recuperador", "cliente"], recuperadorId: "r2", clienteId: "cl13", ultimoAcceso: "2026-12-02T07:50" }),
      usr({ id: "u-r3", usuario: "lrojas", nombre: "Luis Rojas", dni: "42000003", celular: "987555666", activo: false, perfiles: ["recuperador"], recuperadorId: "r3" }),
    ],
    seq: creditos.length,
  };
}

const usr = (u: Partial<Usuario> & Pick<Usuario, "id" | "usuario" | "nombre" | "perfiles">): Usuario => ({ clave: "demo1234", activo: true, recuperadorId: null, clienteId: null, dni: "", celular: "", correo: "", ultimoAcceso: null, debeCambiarClave: false, historial: [], ...u });

export function seedDb(): Db {
  return sincronizarUsuarios(normalizarClientes(build()));
}
