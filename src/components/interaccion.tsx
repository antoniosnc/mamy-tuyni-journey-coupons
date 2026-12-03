import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useRouter, type LinkOptions } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** Diálogo de confirmación común: Cancelar + acción; Esc o tocar fuera = Cancelar. */
export function ConfirmDialog({ open, onCancel, title, description, confirmLabel, onConfirm, destructive = false, confirmDisabled = false, cancelLabel = "Cancelar", children }: {
  open: boolean; onCancel: () => void; title: ReactNode; description?: ReactNode; confirmLabel: string; onConfirm: () => void; destructive?: boolean; confirmDisabled?: boolean; cancelLabel?: string; children?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={destructive ? "destructive" : "default"} disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Protege un formulario con cambios sin guardar: bloquea la navegación (menú, atrás, enlaces)
 * y ofrece `pedir(accion)` para salidas dentro de la misma pantalla (p. ej. Cancelar).
 * `permitir()` desactiva el bloqueo justo antes de salir tras guardar.
 */
export function useSalirSinGuardar(dirty: boolean) {
  const libre = useRef(false);
  const [pendiente, setPendiente] = useState<(() => void) | null>(null);
  const blocker = useBlocker({ shouldBlockFn: () => dirty && !libre.current, withResolver: true, enableBeforeUnload: () => dirty && !libre.current });
  const pedir = useCallback((accion: () => void) => {
    if (dirty && !libre.current) setPendiente(() => accion); else accion();
  }, [dirty]);
  const permitir = useCallback(() => { libre.current = true; }, []);
  useEffect(() => { if (!dirty) libre.current = false; }, [dirty]);
  const abierto = blocker.status === "blocked" || !!pendiente;
  const seguir = () => { if (blocker.status === "blocked") blocker.reset(); setPendiente(null); };
  const salir = () => {
    if (blocker.status === "blocked") { libre.current = true; blocker.proceed(); return; }
    const a = pendiente; setPendiente(null); libre.current = true; a?.();
  };
  const dialogo = (
    <ConfirmDialog open={abierto} onCancel={seguir} title="¿Salir sin guardar?" description="Se perderán los cambios." cancelLabel="Seguir editando" confirmLabel="Salir sin guardar" destructive onConfirm={salir} />
  );
  return { pedir, permitir, dialogo };
}

/** Estado "Guardando…": bloquea el botón para evitar registros dobles. */
export function useGuardando() {
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);
  const ejecutar = useCallback((fn: () => void) => {
    if (enCurso.current) return;
    enCurso.current = true; setGuardando(true);
    window.setTimeout(() => { try { fn(); } finally { enCurso.current = false; setGuardando(false); } }, 350);
  }, []);
  return { guardando, ejecutar };
}

/** Barra inferior de formularios: Cancelar (izq.) y Guardar (der.); fija al pie en celular. */
export function FormActions({ onCancel, guardando, label = "Guardar", disabled = false, type = "submit", onSave }: { onCancel: () => void; guardando: boolean; label?: string; disabled?: boolean; type?: "submit" | "button"; onSave?: () => void }) {
  return (
    <div className="sticky bottom-16 z-20 -mx-4 flex gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-t md:bg-transparent md:px-0 md:pt-4 md:pb-0 md:backdrop-blur-none">
      <Button type="button" variant="outline" className="h-12 flex-1 md:flex-none" onClick={onCancel} disabled={guardando}>Cancelar</Button>
      <Button type={type} className="h-12 flex-1 md:ml-auto md:flex-none" disabled={guardando || disabled} {...(onSave ? { onClick: onSave } : {})}>
        {guardando ? <><Loader2 className="animate-spin" /> Guardando…</> : <><Save /> {label}</>}
      </Button>
    </div>
  );
}

/** Lleva la pantalla al primer campo con error (tras el render). */
export function irAlPrimerError() {
  window.requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>("[aria-invalid='true'], [data-error='true']");
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    if (el.matches("input, select, textarea, button")) el.focus({ preventScroll: true });
  });
}

export type Miga = { label: string; link?: LinkOptions };

/** Cabecera de pantallas internas: "← Volver" y, en computadora, ruta de navegación. */
export function BarraInterna({ volver, migas, onVolver }: { volver?: LinkOptions; migas: Miga[]; onVolver?: () => void }) {
  const router = useRouter();
  const atras = () => {
    if (onVolver) return onVolver();
    if (volver) return void router.navigate(volver);
    router.history.back();
  };
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
      <Button type="button" variant="ghost" size="sm" className="-ml-2 h-10 text-muted-foreground" onClick={atras}><ArrowLeft /> Volver</Button>
      <nav aria-label="Ruta de navegación" className="hidden min-w-0 md:block">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          {migas.map((m, i) => (
            <li key={`${m.label}-${i}`} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden="true">›</span>}
              {m.link && i < migas.length - 1 ? <Link {...m.link} className="hover:text-foreground hover:underline">{m.label}</Link> : <span className={cn(i === migas.length - 1 && "font-medium text-foreground")} aria-current={i === migas.length - 1 ? "page" : undefined}>{m.label}</span>}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}

/** Filas de carga para listas mientras se leen los datos. */
export function ListaCargando({ filas = 5 }: { filas?: number }) {
  return (
    <div className="space-y-2 rounded-xl border bg-card p-3" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: filas }, (_, i) => <Skeleton key={i} className="h-12 w-full" />)}
    </div>
  );
}
