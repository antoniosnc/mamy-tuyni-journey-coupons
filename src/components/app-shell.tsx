import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Users, FilePlus2, FileText, Inbox, UserCog, Receipt, AlertTriangle, Wallet, BarChart3, Settings,
  MapPin, HandCoins, UserPlus, Send, PiggyBank, CreditCard, LogOut, Menu, Loader2,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { setSesion, useDb, useListo, useSesion } from "@/lib/store";
import type { Rol } from "@/lib/types";

const NAV = {
  prestamista: [
    { to: "/p", label: "Panel", icon: LayoutDashboard },
    { to: "/p/clientes", label: "Clientes", icon: Users },
    { to: "/p/creditos", label: "Créditos", icon: FileText },
    { to: "/p/aprobacion", label: "Aprobación", icon: Inbox },
    { to: "/p/nuevo-credito", label: "Nuevo crédito", icon: FilePlus2 },
    { to: "/p/asignacion", label: "Asignación", icon: UserCog },
    { to: "/p/vouchers", label: "Vouchers", icon: Receipt },
    { to: "/p/morosidad", label: "Morosidad", icon: AlertTriangle },
    { to: "/p/cierres", label: "Cierres de caja", icon: Wallet },
    { to: "/p/reportes", label: "Reportes", icon: BarChart3 },
    { to: "/p/configuracion", label: "Configuración", icon: Settings },
  ],
  recuperador: [
    { to: "/r", label: "Mi ruta", icon: MapPin },
    { to: "/r/cobrar", label: "Cobrar", icon: HandCoins },
    { to: "/r/clientes", label: "Clientes", icon: UserPlus },
    { to: "/r/proponer", label: "Proponer", icon: Send },
    { to: "/r/caja", label: "Mi caja", icon: PiggyBank },
  ],
  cliente: [{ to: "/c", label: "Mis créditos", icon: CreditCard }],
} as const;

const ROL_LABEL: Record<Rol, string> = { prestamista: "Prestamista", recuperador: "Recuperador", cliente: "Cliente" };

function useActive() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (to: string) => (to.length <= 2 ? path === to || path === to + "/" : path.startsWith(to));
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <img src="/favicon.svg" alt="" className="size-8" />
      MamyTuyni
    </span>
  );
}

export function AppShell({ rol, children }: { rol: Rol; children: ReactNode }) {
  const listo = useListo();
  const sesion = useSesion();
  const db = useDb();
  const nav = useNavigate();
  const active = useActive();
  const [more, setMore] = useState(false);
  const items = NAV[rol];

  const cliente = rol === "cliente" ? db.clientes.find((c) => c.id === sesion?.id) : undefined;
  const ok = listo && sesion?.rol === rol;
  useEffect(() => {
    if (!listo) return;
    if (sesion?.rol !== rol) void nav({ to: "/" });
    else if (rol === "cliente" && cliente && !cliente.claveCambiada) void nav({ to: "/cambiar-clave" });
  }, [listo, sesion, rol, cliente, nav]);

  if (!ok) {
    return (
      <div className="grid min-h-screen place-items-center text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }
  const nombre =
    rol === "prestamista" ? "Administrador" : rol === "recuperador" ? db.recuperadores.find((r) => r.id === sesion.id)?.nombre : cliente ? `${cliente.nombres.split(" ")[0]} ${cliente.apellidos.split(" ")[0]}` : "";
  const salir = () => {
    setSesion(null);
    void nav({ to: "/" });
  };
  const bottom = rol === "prestamista" ? items.slice(0, 4) : items;

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="px-5 py-5"><Logo className="text-lg text-sidebar-accent-foreground" /></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {items.map((it) => (
            <Link key={it.to} to={it.to} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent", active(it.to) && "bg-sidebar-accent text-sidebar-primary")}>
              <it.icon className="size-4" /> {it.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{nombre}</p>
          <p className="text-xs opacity-70">{ROL_LABEL[rol]}</p>
          <button onClick={salir} className="mt-3 flex items-center gap-2 text-sm opacity-80 hover:opacity-100"><LogOut className="size-4" /> Cerrar sesión</button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b bg-card/95 px-4 py-3 backdrop-blur md:hidden">
          <Logo className="text-base" />
          <div className="flex items-center gap-2">
            <span className="max-w-32 truncate text-xs text-muted-foreground">{nombre}</span>
            <button onClick={salir} aria-label="Cerrar sesión" className="grid size-10 place-items-center rounded-lg hover:bg-muted"><LogOut className="size-5" /></button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-10">{children}</main>
      </div>

      {items.length > 1 && (
        <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid border-t bg-card md:hidden" style={{ gridTemplateColumns: `repeat(${bottom.length + (rol === "prestamista" ? 1 : 0)}, minmax(0,1fr))`, paddingBottom: "env(safe-area-inset-bottom)" }}>
          {bottom.map((it) => (
            <Link key={it.to} to={it.to} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground", active(it.to) && "text-primary")}>
              <it.icon className="size-5" />
              {it.label}
            </Link>
          ))}
          {rol === "prestamista" && (
            <button onClick={() => setMore(true)} className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Menu className="size-5" /> Más
            </button>
          )}
        </nav>
      )}
      <Sheet open={more} onOpenChange={setMore}>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader><SheetTitle>Menú</SheetTitle></SheetHeader>
          <div className="grid grid-cols-3 gap-2 p-4 pt-0">
            {items.slice(4).map((it) => (
              <Link key={it.to} to={it.to} onClick={() => setMore(false)} className="flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-medium hover:bg-muted">
                <it.icon className="size-5 text-primary" /> {it.label}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
