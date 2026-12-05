import type { Clasificacion } from "@/lib/finance";
import { coincideBusqueda } from "@/lib/utils";

/** Rangos del filtro "Días de atraso" (max null = sin tope). */
export const RANGOS_ATRASO = [
  { id: "1-7", label: "1 a 7 días", min: 1, max: 7 },
  { id: "8-15", label: "8 a 15 días", min: 8, max: 15 },
  { id: "16-30", label: "16 a 30 días", min: 16, max: 30 },
  { id: "31-60", label: "31 a 60 días", min: 31, max: 60 },
  { id: "61+", label: "Más de 60 días", min: 61, max: null },
] as const;

/** desde/hasta: rango de fecha de vencimiento (aaaa-mm-dd); vacío = sin límite. */
export interface FiltroMorosidad { q: string; atraso: string; clasificacion: Clasificacion | "todas"; desde: string; hasta: string }
export const FILTRO_INICIAL: FiltroMorosidad = { q: "", atraso: "todos", clasificacion: "todas", desde: "", hasta: "" };

/** Error del rango de vencimiento, o null si es válido. */
export const errorRangoVencimiento = (f: FiltroMorosidad) => (f.desde && f.hasta && f.desde > f.hasta ? "La fecha de inicio no puede ser posterior a la fecha fin." : null);

export function enRangoAtraso(dias: number, rangoId: string): boolean {
  const r = RANGOS_ATRASO.find((x) => x.id === rangoId);
  if (!r) return true; // "todos" o un valor desconocido no filtra
  return dias >= r.min && (r.max === null || dias <= r.max);
}

/** Fila de morosidad: una cuota vencida de un crédito. Solo entran créditos vigentes. */
export interface FilaMora { estadoCredito: string; vencimiento: string; dias: number; clasificacion: Clasificacion | undefined; textos: string[] }

export function filtrarMorosidad<T extends FilaMora>(filas: T[], f: FiltroMorosidad): T[] {
  return filas.filter((r) =>
    r.estadoCredito === "vigente" &&
    enRangoAtraso(r.dias, f.atraso) &&
    (!f.desde || r.vencimiento >= f.desde) &&
    (!f.hasta || r.vencimiento <= f.hasta) &&
    (f.clasificacion === "todas" || r.clasificacion === f.clasificacion) &&
    coincideBusqueda(f.q, ...r.textos));
}

export const hayFiltros = (f: FiltroMorosidad) => !!f.q.trim() || f.atraso !== "todos" || f.clasificacion !== "todas" || !!f.desde || !!f.hasta;
