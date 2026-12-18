import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Users, FileText, Inbox, UserCog, Receipt, AlertTriangle, Wallet, BarChart3, Settings,
  MapPin, HandCoins, UserPlus, Send, PiggyBank, CreditCard, LogOut, Menu, Loader2, Repeat, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { setSesion, useDb, useListo, useSesion } from "@/lib/store";
import type { Rol } from "@/lib/types";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { destino, PERFIL_LABEL, validarIngreso } from "@/lib/usuarios";
import { REPORTES } from "@/lib/reportes";

const NAV = {
  prestamista: [
    { to: "/p", label: "Panel", icon: LayoutDashboard },
    { to: "/p/clientes", label: "Clientes", icon: Users },
    { to: "/p/creditos", label: "Créditos", icon: FileText },
    { to: "/p/aprobacion", label: "Aprobación", icon: Inbox },
    { to: "/p/asignacion", label: "Asignación", icon: UserCog },
    { to: "/p/pagos", label: "Pagos", icon: Receipt },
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

const ROL_LABEL = PERFIL_LABEL;

function useRuta() {
  return useRouterState({ select: (s) => s.location.pathname });
}

function useActive() {
  const path = useRuta();
  // El asistente de Nuevo crédito vive dentro de Créditos: marca esa opción del menú
  const ruta = path.startsWith("/p/nuevo-credito") ? "/p/creditos" : path;
  return (to: string) => (to.length <= 2 ? ruta === to || ruta === to + "/" : ruta.startsWith(to));
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <img src="/favicon.svg" alt="" className="size-8" />
      MamyTuyni
    </span>
  );
}

/** Grupo desplegable "Reportes" del menú lateral: un submenú por reporte. Abre solo si se está en un reporte. */
function GrupoReportes({ activo }: { activo: boolean }) {
  const ruta = useRuta();
  const [abierto, setAbierto] = useState(activo);
  useEffect(() => { if (activo) setAbierto(true); }, [activo]);
  return (
    <div>
      <button type="button" aria-expanded={abierto} aria-controls="submenu-reportes" onClick={() => setAbierto((x) => !x)} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent", activo && "text-sidebar-primary")}>
        <BarChart3 className="size-4" /> Reportes
        <ChevronDown className={cn("ml-auto size-4 transition-transform", abierto && "rotate-180")} />
      </button>
      {abierto && (
        <div id="submenu-reportes" className="mt-0.5 ml-5 space-y-0.5 border-l border-sidebar-border pl-2">
          {REPORTES.map((r) => (
            <Link key={r.slug} to="/p/reportes/$tipo" params={{ tipo: r.slug }} className={cn("block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent", ruta.replace(/\/$/, "") === `/p/reportes/${r.slug}` && "bg-sidebar-accent font-medium text-sidebar-primary")}>
              {r.titulo}
            </Link>
          ))}
        </div>
      )}
    </div>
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
  const recuperador = db.recuperadores.find((r) => r.id === sesion?.id);
  const usuario = db.usuarios.find((u) => u.id === sesion?.usuarioId);
  const requiereClave = !!usuario?.debeCambiarClave || (rol === "cliente" && !!cliente && !cliente.claveCambiada);
  const ok = listo && sesion?.rol === rol && !!usuario?.activo && !requiereClave && (rol !== "recuperador" || !!recuperador?.activo);
  useEffect(() => {
    if (!listo) return;
    if (sesion && sesion.rol !== rol) void nav({ to: destino(sesion.rol) });
    else if (!sesion || !usuario?.activo || (rol === "recuperador" && !recuperador?.activo)) void nav({ to: "/" });
    else if (requiereClave) void nav({ to: "/cambiar-clave" });
  }, [listo, sesion, rol, usuario, requiereClave, recuperador, nav]);

  if (!ok) {
    return (
      <div className="grid min-h-screen place-items-center text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }
  const nombre =
    rol === "prestamista" ? (usuario?.nombre ?? "Prestamista") : rol === "recuperador" ? recuperador?.nombre : cliente ? `${cliente.nombres.split(" ")[0]} ${cliente.apellidos.split(" ")[0]}` : "";
  const salir = () => {
    setSesion(null);
    void nav({ to: "/" });
  };
  const otros = (usuario?.perfiles ?? []).filter((p) => p !== rol);
  const cambiar = (p: Rol) => {
    if (!usuario) return;
    const r = validarIngreso(db, p, usuario.usuario, "", false);
    if (!r.ok) return;
    setSesion(r.sesion);
  };
  const perfilMenu = (claro: boolean) => otros.length === 0 ? null : (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className={cn("h-10 gap-2 px-2 text-sm", claro && "justify-start px-0 opacity-80 hover:bg-sidebar-accent hover:text-sidebar-foreground")}><Repeat className="size-4" /> Cambiar de perfil</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Perfil activo: {ROL_LABEL[rol]}</DropdownMenuLabel>
        {otros.map((p) => <DropdownMenuItem key={p} onSelect={() => cambiar(p)}>Entrar como {ROL_LABEL[p]}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const bottom = rol === "prestamista" ? items.slice(0, 4) : items;

  return (
    <div className="min-h-screen bg-background md:flex">
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="px-5 py-5"><Logo className="text-lg text-sidebar-accent-foreground" /></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {items.map((it) => it.to === "/p/reportes" ? <GrupoReportes key={it.to} activo={active(it.to)} /> : (
            <Link key={it.to} to={it.to} className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-sidebar-accent", active(it.to) && "bg-sidebar-accent text-sidebar-primary")}>
              <it.icon className="size-4" /> {it.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border p-4">
          <p className="truncate text-sm font-semibold text-sidebar-accent-foreground">{nombre}</p>
          <p className="text-xs opacity-70">Perfil: {ROL_LABEL[rol]}</p>
          <div className="mt-2">{perfilMenu(true)}</div>
          <Button variant="ghost" onClick={salir} className="mt-3 h-10 justify-start px-0 text-sm opacity-80 hover:bg-sidebar-accent hover:text-sidebar-foreground"><LogOut className="size-4" /> Cerrar sesión</Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b bg-card/95 px-4 py-3 backdrop-blur md:hidden">
          <Logo className="text-base" />
          <div className="flex items-center gap-2">
            <span className="max-w-32 truncate text-right text-xs text-muted-foreground">{nombre}<span className="block font-semibold text-foreground">{ROL_LABEL[rol]}</span></span>
            {otros.length > 0 && <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Cambiar de perfil" className="size-10"><Repeat className="size-5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuLabel>Perfil activo: {ROL_LABEL[rol]}</DropdownMenuLabel>{otros.map((p) => <DropdownMenuItem key={p} onSelect={() => cambiar(p)}>Entrar como {ROL_LABEL[p]}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>}
            <Button variant="ghost" size="icon" onClick={salir} aria-label="Cerrar sesión" className="size-10"><LogOut className="size-5" /></Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 md:px-8 md:pt-8 md:pb-10">{children}</main>
      </div>

      {items.length > 1 && (
        <nav className="mobile-nav no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-card md:hidden">
          {bottom.map((it) => (
            <Link key={it.to} to={it.to} className={cn("flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground", active(it.to) && "text-primary")}>
              <it.icon className="size-5" />
              {it.label}
            </Link>
          ))}
          {rol === "prestamista" && (
            <Button variant="ghost" onClick={() => setMore(true)} className="h-auto min-h-16 flex-col gap-1 rounded-none text-[11px] font-medium text-muted-foreground">
              <Menu className="size-5" /> Más
            </Button>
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
