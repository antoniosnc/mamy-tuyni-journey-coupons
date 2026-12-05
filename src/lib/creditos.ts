import { deudaFecha, diffDays, round2, TODAY, type Cuota } from "./finance";
import type { Credito, Db, Sesion } from "./types";
import { coincideBusqueda } from "./utils";

export const MOTIVOS_ANULACION = ["Cliente desistió", "Error de registro", "Otro"] as const;
export const MSG_DESEMBOLSADO = "Un crédito desembolsado no se edita ni se anula";

/** Renovación activa (aún no desembolsada) de un crédito vigente. */
export const renovacionEnTramite = (db: Db, id: string) =>
  db.creditos.find((c) => c.renuevaDe === id && (c.estado === "por_aprobar" || c.estado === "aprobado")) ?? null;
/** Crédito desembolsado que renovó a este (enlace "Renovado por"). */
export const renovadoPor = (db: Db, id: string) => db.creditos.find((c) => c.renuevaDe === id && c.desembolsado) ?? null;

/** null si la sesión puede editar o anular el crédito; si no, el motivo. */
export function bloqueoEditarAnular(c: Credito, sesion: Sesion | null): string | null {
  if (c.desembolsado || ["vigente", "cancelado", "renovado"].includes(c.estado)) return MSG_DESEMBOLSADO;
  if (c.estado !== "por_aprobar" && c.estado !== "aprobado") return `Un crédito ${c.estado === "anulado" ? "anulado" : "rechazado"} no se edita ni se anula`;
  if (!sesion || sesion.rol === "cliente") return "No tienes permiso para modificar este crédito";
  if (sesion.rol === "recuperador" && (c.estado !== "por_aprobar" || c.propuestoPor !== sesion.id)) return "Solo puedes modificar tus propias propuestas por aprobar";
  return null;
}

export function bloqueoRenovar(db: Db, c: Credito): string | null {
  if (c.estado !== "vigente") return "Solo se renueva un crédito vigente";
  if (renovacionEnTramite(db, c.id)) return "Este crédito ya tiene una renovación en trámite";
  return null;
}

export interface DeudaRenovacion { capital: number; interes: number; nVencidas: number; montoVencido: number; mora: number; total: number }

/** Deuda para renovar: capital pendiente + interés compuesto devengado a la fecha + mora. Las cuotas vencidas son informativas (ya incluidas). */
export function deudaRenovacion(cuotas: Cuota[], tea: number, tasaMora: number, today = TODAY): DeudaRenovacion {
  const i = Math.pow(1 + tea, 1 / 360) - 1;
  let capital = 0, interes = 0, prev: string | null = null, actual = true;
  for (const q of cuotas) {
    const intPag = Math.min(q.pagado, q.interes);
    capital += Math.max(0, q.capital - (q.pagado - intPag));
    if (q.fecha <= today) interes += q.interes - intPag;
    else if (actual) {
      actual = false;
      const inicio = prev ?? q.fecha;
      const d = Math.max(0, Math.min(q.dias, q.dias - diffDays(today, q.fecha)));
      const devengado = q.dias > 0 && inicio ? q.saldo * (Math.pow(1 + i, d) - 1) : 0;
      interes += Math.max(0, devengado - intPag);
    }
    prev = q.fecha;
  }
  const dd = deudaFecha(cuotas, tasaMora, today);
  capital = round2(capital); interes = round2(interes);
  return { capital, interes, nVencidas: dd.vencidas.length, montoVencido: dd.montoVencido, mora: dd.mora, total: round2(capital + interes + dd.mora) };
}

export const minimoDesembolso = (deuda: number, pct: number) => round2((deuda * pct) / 100);

/** Filtros de la lista de Créditos. desde/hasta: fecha de desembolso (aaaa-mm-dd); vacío = sin límite. */
export interface FiltroCreditos { q: string; estado: string; rec: string; desde: string; hasta: string }
/** La lista abre con los créditos vigentes (decisión 59). */
export const FILTRO_CREDITOS_INICIAL: FiltroCreditos = { q: "", estado: "vigente", rec: "todos", desde: "", hasta: "" };
export const errorRangoFechas = (desde: string, hasta: string) => (desde && hasta && desde > hasta ? "La fecha de inicio no puede ser posterior a la fecha fin." : null);
/** true si algún filtro difiere del inicial (para ofrecer "Limpiar filtros"). */
export const filtrosCreditosCambiados = (f: FiltroCreditos) => (Object.keys(f) as (keyof FiltroCreditos)[]).some((k) => f[k].trim() !== FILTRO_CREDITOS_INICIAL[k]);

export function filtrarCreditos(db: Db, f: FiltroCreditos): Credito[] {
  return db.creditos.filter((c) => {
    if (f.estado !== "todos" && c.estado !== f.estado) return false;
    if (f.rec !== "todos" && (f.rec === "none" ? !!c.recuperadorId : c.recuperadorId !== f.rec)) return false;
    if (f.desde && c.desembolso < f.desde) return false;
    if (f.hasta && c.desembolso > f.hasta) return false;
    const cl = db.clientes.find((x) => x.id === c.clienteId);
    // Por DNI o nombre (en cualquier orden) o por código, sin importar tildes
    return coincideBusqueda(f.q, cl?.dni, cl?.nombres, cl?.apellidos, c.id) || coincideBusqueda(f.q, cl?.apellidos, cl?.nombres);
  }).sort((a, b) => b.creado.localeCompare(a.creado) || b.id.localeCompare(a.id));
}
