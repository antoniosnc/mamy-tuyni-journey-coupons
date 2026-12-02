import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { fmtMoney, type Clasificacion, type EstadoCuota } from "@/lib/finance";
import type { EstadoCredito } from "@/lib/types";

export function Money({ v, className }: { v: number; className?: string }) {
  return <span className={cn("tabular-nums whitespace-nowrap", className)}>{fmtMoney(v)}</span>;
}

const clsMap: Record<Clasificacion, { label: string; cls: string }> = {
  normal: { label: "Normal", cls: "bg-success/15 text-success border-success/30" },
  potencial: { label: "Problema Potencial", cls: "bg-warning/20 text-warning-foreground border-warning/40" },
  perdida: { label: "Pérdida", cls: "bg-danger/12 text-danger border-danger/30" },
};
export const clasLabel = (c: Clasificacion) => clsMap[c].label;

export function ClasBadge({ c }: { c: Clasificacion }) {
  const m = clsMap[c];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap", m.cls)}>
      <span className="size-1.5 rounded-full bg-current" />
      {m.label}
    </span>
  );
}

const estMap: Record<EstadoCredito, { label: string; cls: string }> = {
  por_aprobar: { label: "Por aprobar", cls: "bg-warning/20 text-warning-foreground" },
  aprobado: { label: "Aprobado", cls: "bg-accent text-accent-foreground" },
  vigente: { label: "Vigente", cls: "bg-primary/12 text-primary" },
  cancelado: { label: "Cancelado", cls: "bg-muted text-muted-foreground" },
  renovado: { label: "Renovado", cls: "bg-secondary text-secondary-foreground" },
  rechazado: { label: "Rechazado", cls: "bg-danger/12 text-danger" },
  anulado: { label: "Anulado", cls: "bg-muted text-muted-foreground line-through decoration-1" },
};
export const estadoLabel = (e: EstadoCredito) => estMap[e].label;
export const ESTADOS = Object.keys(estMap) as EstadoCredito[];

export function EstadoBadge({ e }: { e: EstadoCredito }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap", estMap[e].cls)}>{estMap[e].label}</span>;
}

const cuotaMap: Record<EstadoCuota, { label: string; cls: string }> = {
  pagada: { label: "Pagada", cls: "bg-success/15 text-success" },
  parcial: { label: "Parcial", cls: "bg-warning/20 text-warning-foreground" },
  vencida: { label: "Vencida", cls: "bg-danger/12 text-danger" },
  pendiente: { label: "Pendiente", cls: "bg-muted text-muted-foreground" },
};
export function CuotaBadge({ e }: { e: EstadoCuota }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", cuotaMap[e].cls)}>{cuotaMap[e].label}</span>;
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "default", icon }: { label: string; value: ReactNode; hint?: ReactNode; tone?: "default" | "danger" | "success" | "warning"; icon?: ReactNode }) {
  const toneCls = { default: "text-primary bg-primary/10", danger: "text-danger bg-danger/10", success: "text-success bg-success/10", warning: "text-warning-foreground bg-warning/20" }[tone];
  return (
    <div className="rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4", toneCls)}>{icon}</span>}
      </div>
      <p className="stat-value mt-2 font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-xl border bg-card p-4 shadow-xs", className)}>{children}</div>;
}

export function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-0.5 text-sm font-medium break-words">{children}</div>
    </div>
  );
}

/** Imagen de un voucher simulado (Yape / transferencia) generado a partir de los datos. */
export function VoucherImg({ tipo, monto, fecha, hora, src }: { tipo: string | null; monto: number; fecha: string; hora: string; src?: string | null }) {
  if (src && src.startsWith("data:")) return <img src={src} alt="Voucher del pago" className="w-full rounded-xl border object-contain max-h-96" />;
  const yape = tipo === "yape";
  return (
    <div className={cn("mx-auto w-full max-w-xs rounded-2xl border p-5 text-center shadow-sm", yape ? "bg-accent" : "bg-card")}>
      <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase">{yape ? "Yape" : "Transferencia BCP"}</p>
      <p className="mt-3 text-sm">¡Pago exitoso!</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums">{fmtMoney(monto)}</p>
      <p className="mt-3 text-sm font-semibold">MamyTuyni</p>
      <p className="text-xs text-muted-foreground">{fecha.split("-").reverse().join("/")} · {hora}</p>
      <p className="mt-3 text-xs text-muted-foreground">N.º de operación {String(Math.round(monto * 9137)).padStart(8, "0")}</p>
    </div>
  );
}
