import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Clasificacion } from "@/lib/finance";

export function ClienteFiltros({ q, setQ, f, setF }: { q: string; setQ: (s: string) => void; f: Clasificacion | "todos"; setF: (c: Clasificacion | "todos") => void }) {
  const opts: [Clasificacion | "todos", string][] = [["todos", "Todos"], ["normal", "Normal"], ["potencial", "Problema Potencial"], ["perdida", "Pérdida"]];
  return (
    <div className="mb-4 space-y-3">
      <div className="relative"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input className="h-12 pl-9" placeholder="Buscar por DNI, nombre o celular" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {opts.map(([k, l]) => <button key={k} onClick={() => setF(k)} className={cn("h-9 shrink-0 rounded-full border px-4 text-sm font-medium", f === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{l}</button>)}
      </div>
    </div>
  );
}

