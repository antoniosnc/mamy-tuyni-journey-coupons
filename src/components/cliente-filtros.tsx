import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Clasificacion } from "@/lib/finance";

type Estado = "todos" | "activo" | "inactivo";
export function ClienteFiltros({ q, setQ, f, setF, estado, setEstado }: { q: string; setQ: (s: string) => void; f: Clasificacion | "todos"; setF: (c: Clasificacion | "todos") => void; estado?: Estado; setEstado?: (e: Estado) => void }) {
  const opts: [Clasificacion | "todos", string][] = [["todos", "Todos"], ["normal", "Normal"], ["potencial", "Problema Potencial"], ["perdida", "Pérdida"]];
  return (
    <div className="mb-4 space-y-3">
      <div className="relative"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input aria-label="Buscar cliente" className="h-12 pl-9" placeholder="Buscar por DNI, nombre o celular" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {opts.map(([k, l]) => <button type="button" key={k} onClick={() => setF(k)} className={cn("h-9 shrink-0 rounded-full border px-4 text-sm font-medium", f === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{l}</button>)}
        </div>
        {setEstado && (
          <select aria-label="Estado" value={estado} onChange={(e) => setEstado(e.target.value as Estado)} className="h-10 rounded-md border border-input bg-background px-3 text-sm sm:ml-auto">
            <option value="todos">Todos los estados</option><option value="activo">Activos</option><option value="inactivo">Inactivos</option>
          </select>
        )}
      </div>
    </div>
  );
}
