import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Briefcase, Bike, User, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/app-shell";
import { cn } from "@/lib/utils";
import { setSesion, useDb, useListo } from "@/lib/store";
import { pageHead } from "@/lib/head";
import type { Rol } from "@/lib/types";

export const Route = createFileRoute("/")({
  head: () => pageHead("Iniciar sesión", "Ingresa a MamyTuyni como prestamista, recuperador o cliente."),
  component: Login,
});

const DEMOS: { rol: Rol; titulo: string; sub: string; usuario: string; icon: typeof User }[] = [
  { rol: "prestamista", titulo: "Prestamista", sub: "Administración completa", usuario: "admin", icon: Briefcase },
  { rol: "recuperador", titulo: "Recuperador", sub: "Juan Pérez", usuario: "jperez", icon: Bike },
  { rol: "cliente", titulo: "Cliente", sub: "DNI 45678912", usuario: "45678912", icon: User },
];

function Login() {
  const db = useDb();
  const listo = useListo();
  const nav = useNavigate();
  const [sel, setSel] = useState<Rol>("prestamista");
  const demo = DEMOS.find((d) => d.rol === sel);
  if (!demo) return null;

  const entrar = () => {
    if (sel === "prestamista") { setSesion({ rol: sel, id: "admin" }); void nav({ to: "/p" }); }
    else if (sel === "recuperador") { setSesion({ rol: sel, id: "r1" }); void nav({ to: "/r" }); }
    else {
      const c = db.clientes.find((x) => x.dni === "45678912");
      if (!c) return;
      setSesion({ rol: sel, id: c.id });
      void nav({ to: c.claveCambiada ? "/c" : "/cambiar-clave" });
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <Logo className="text-xl text-sidebar-accent-foreground" />
        <div>
          <h2 className="text-4xl leading-tight font-extrabold text-sidebar-accent-foreground">Tus créditos y cobranzas,<br />en orden y al día.</h2>
          <p className="mt-4 max-w-md opacity-80">Cronogramas, rutas de cobro, cierres de caja y morosidad en una sola herramienta pensada para el trabajo en la calle.</p>
        </div>
        <p className="flex items-center gap-2 text-sm opacity-70"><ShieldCheck className="size-4" /> Cada perfil ve solo lo que le corresponde</p>
      </div>
      <div className="flex items-center justify-center p-5">
        <div className="w-full max-w-md">
          <Logo className="mb-8 text-xl lg:hidden" />
          <h1 className="text-2xl font-bold">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-muted-foreground">Modo demostración: elige un perfil para entrar.</p>
          <div className="mt-6 grid gap-2">
            {DEMOS.map((d) => (
              <button key={d.rol} onClick={() => setSel(d.rol)} className={cn("flex items-center gap-4 rounded-xl border-2 p-4 text-left transition-colors", sel === d.rol ? "border-primary bg-primary/5" : "bg-card hover:border-primary/40")}>
                <span className={cn("grid size-11 shrink-0 place-items-center rounded-lg", sel === d.rol ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}><d.icon className="size-5" /></span>
                <span className="min-w-0"><span className="block font-semibold">{d.titulo}</span><span className="block text-sm text-muted-foreground">{d.sub}</span></span>
              </button>
            ))}
          </div>
          <div className="mt-6 space-y-3">
            <div><label className="text-sm font-medium" htmlFor="u">{sel === "cliente" ? "DNI" : "Usuario"}</label><Input id="u" className="mt-1 h-12" value={demo.usuario} readOnly /></div>
            <div><label className="text-sm font-medium" htmlFor="pw">Contraseña</label><Input id="pw" type="password" className="mt-1 h-12" value="demo1234" readOnly /></div>
            <Button size="lg" className="h-12 w-full text-base" onClick={entrar} disabled={!listo}>Entrar como {demo.titulo}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
