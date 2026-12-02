export const POR_PAGINA = 10;

export const totalPaginas = (total: number) => Math.max(1, Math.ceil(total / POR_PAGINA));

/** Registros visibles: una página en computadora; en celular, los primeros `vistos` ("Ver más"). */
export function paginar<T>(items: T[], pagina: number, movil: boolean, vistos: number): T[] {
  if (movil) return items.slice(0, Math.max(POR_PAGINA, vistos));
  const p = Math.min(Math.max(1, pagina), totalPaginas(items.length));
  return items.slice((p - 1) * POR_PAGINA, p * POR_PAGINA);
}

export function textoRango(total: number, pagina: number): string {
  if (total === 0) return "Mostrando 0 de 0";
  const p = Math.min(Math.max(1, pagina), totalPaginas(total));
  return `Mostrando ${(p - 1) * POR_PAGINA + 1}–${Math.min(total, p * POR_PAGINA)} de ${total}`;
}

/** Números de página con "…" cuando hay muchas: 1 … 4 5 6 … 12 */
export function numerosPagina(actual: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, actual - 1, actual, actual + 1].filter((n) => n >= 1 && n <= total));
  const orden = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  orden.forEach((n, i) => { const prev = orden[i - 1]; if (prev !== undefined && n - prev > 1) out.push("…"); out.push(n); });
  return out;
}

/** Orden "más recientes primero" para ids con número final (cl12, u-cl3…). */
export const numId = (id: string) => Number(id.match(/(\d+)$/)?.[1] ?? 0);
