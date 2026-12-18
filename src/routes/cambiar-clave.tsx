import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/app-shell";
import { update, useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { destino } from "@/lib/usuarios";

export const Route = createFileRoute("/cambiar-clave")({
  head: () => pageHead("Cambiar contraseña", "Crea tu nueva contraseña para consultar tus créditos."),
  component: CambiarClave,
});

function CambiarClave() {
  const sesion = useSesion();
  const nav = useNavigate();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const err = a.length > 0 && a.length < 8 ? "Mínimo 8 caracteres" : b && a !== b ? "Las contraseñas no coinciden" : "";
  const guardar = () => {
    if (!sesion) return void nav({ to: "/" });
    update((d) => { const c = d.clientes.find((x) => x.id === sesion.id); if (c) c.claveCambiada = true; const u = d.usuarios.find((x) => x.id === sesion.usuarioId) ?? d.usuarios.find((x) => x.clienteId === sesion.id); if (u) { u.clave = a; u.debeCambiarClave = false; } });
    toast.success("Contraseña actualizada");
    void nav({ to: destino(sesion.rol) });
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <Logo className="mb-8 text-xl" />
        <span className="grid size-12 place-items-center rounded-xl bg-primary/10 text-primary"><KeyRound className="size-6" /></span>
        <h1 className="mt-4 text-2xl font-bold">Cambiar contraseña</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tu contraseña es temporal. Crea una contraseña nueva para continuar.</p>
        {/* Formulario para que Enter también guarde */}
        <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); if (!err && a.length >= 8 && a === b) guardar(); }}>
          <div><label className="text-sm font-medium" htmlFor="n1">Nueva contraseña</label><Input id="n1" type="password" autoComplete="new-password" className="mt-1 h-12" value={a} onChange={(e) => setA(e.target.value)} /></div>
          <div><label className="text-sm font-medium" htmlFor="n2">Repite la contraseña</label><Input id="n2" type="password" autoComplete="new-password" className="mt-1 h-12" value={b} onChange={(e) => setB(e.target.value)} /></div>
          {err && <p className="text-sm text-danger">{err}</p>}
          <Button type="submit" size="lg" className="h-12 w-full" disabled={!!err || a.length < 8 || a !== b}>Guardar y continuar</Button>
        </form>
      </div>
    </div>
  );
}
