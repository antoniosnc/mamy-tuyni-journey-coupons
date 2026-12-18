import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import { numerosPagina, paginar, POR_PAGINA, textoRango, totalPaginas } from "@/lib/paginacion";

/** Paginación común: `clave` resume búsqueda y filtros; al cambiar vuelve a la página 1. */
export function usePaginacion<T>(items: T[], clave = "") {
  const movil = useIsMobile();
  const [st, setSt] = useState({ clave, pagina: 1, vistos: POR_PAGINA });
  const cur = st.clave === clave ? st : { clave, pagina: 1, vistos: POR_PAGINA };
  if (cur !== st) setSt(cur);
  const paginas = totalPaginas(items.length);
  const pagina = Math.min(cur.pagina, paginas);
  return {
    visibles: paginar(items, pagina, movil, cur.vistos),
    props: { total: items.length, pagina, vistos: cur.vistos, irA: (p: number) => setSt({ ...cur, pagina: p }), verMas: () => setSt({ ...cur, vistos: cur.vistos + POR_PAGINA }) },
  };
}

export function Paginacion({ total, pagina, vistos, irA, verMas }: { total: number; pagina: number; vistos: number; irA: (p: number) => void; verMas: () => void }) {
  if (total === 0) return null;
  const paginas = totalPaginas(total);
  return (
    <>
      <div className="mt-3 hidden items-center justify-between gap-3 md:flex">
        <p className="text-sm text-muted-foreground">{textoRango(total, pagina)}</p>
        {paginas > 1 && (
          <nav aria-label="Paginación" className="flex items-center gap-1">
            <Button variant="outline" size="sm" aria-label="Página anterior" disabled={pagina === 1} onClick={() => irA(pagina - 1)}><ChevronLeft /> Anterior</Button>
            {numerosPagina(pagina, paginas).map((n, i) => n === "…" ? <span key={`e${i}`} className="px-2 text-sm text-muted-foreground">…</span> : (
              <Button key={n} size="sm" variant={n === pagina ? "default" : "outline"} aria-current={n === pagina ? "page" : undefined} aria-label={`Página ${n}`} onClick={() => irA(n)}>{n}</Button>
            ))}
            <Button variant="outline" size="sm" aria-label="Página siguiente" disabled={pagina === paginas} onClick={() => irA(pagina + 1)}>Siguiente <ChevronRight /></Button>
          </nav>
        )}
      </div>
      <div className="mt-3 space-y-2 md:hidden">
        <p className="text-center text-sm text-muted-foreground">Mostrando {Math.min(vistos, total)} de {total}</p>
        {vistos < total && <Button variant="outline" className="h-12 w-full" onClick={verMas}>Ver más</Button>}
      </div>
    </>
  );
}

export function SinResultados({ onLimpiar }: { onLimpiar?: (() => void) | undefined }) {
  return (
    <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      <p>No se encontraron resultados</p>
      {onLimpiar && <Button variant="outline" className="mt-3" onClick={onLimpiar}><RotateCcw /> Limpiar filtros</Button>}
    </div>
  );
}
