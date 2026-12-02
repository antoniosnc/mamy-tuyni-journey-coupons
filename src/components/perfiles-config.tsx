import { useState } from "react";
import { ArrowLeft, Check, Lock, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDb, update, useDb } from "@/lib/store";
import { asignarPerfil, candidatosPerfil, PERFIL_LABEL, PERMISOS, usuariosActivosConPerfil, usuariosConPerfil } from "@/lib/usuarios";
import type { Rol } from "@/lib/types";

const ROLES = Object.keys(PERFIL_LABEL) as Rol[];

export function PerfilesConfig() {
  const db = useDb();
  const [abierto, setAbierto] = useState<Rol | null>(null);
  const [elegido, setElegido] = useState("");
  const [error, setError] = useState("");

  if (!abierto) {
    return (
      <div className="grid gap-3 md:grid-cols-3">
        {ROLES.map((r) => (
          <button key={r} type="button" onClick={() => { setAbierto(r); setElegido(""); setError(""); }} className="rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/50">
            <div className="flex items-start justify-between gap-2"><h3 className="font-bold">{PERFIL_LABEL[r]}</h3><Badge variant="secondary" className="shrink-0"><Lock className="size-3" /> Perfil del sistema</Badge></div>
            <p className="mt-1 text-sm text-muted-foreground">{PERMISOS[r].descripcion}</p>
            <p className="mt-3 text-sm font-semibold">{usuariosActivosConPerfil(db, r)} usuarios activos</p>
          </button>
        ))}
      </div>
    );
  }

  const rol = abierto;
  const usuarios = usuariosConPerfil(db, rol);
  const candidatos = candidatosPerfil(db, rol);
  const asignar = () => {
    const err = asignarPerfil(structuredClone(getDb()), elegido, rol);
    if (err) return setError(err);
    update((d) => { asignarPerfil(d, elegido, rol); });
    setElegido(""); setError("");
    toast.success(`Perfil ${PERFIL_LABEL[rol]} asignado`);
  };

  return (
    <div className="space-y-5">
      <Button variant="ghost" className="px-0" onClick={() => setAbierto(null)}><ArrowLeft /> Volver a perfiles</Button>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0"><h2 className="text-xl font-bold">{PERFIL_LABEL[rol]}</h2><p className="text-sm text-muted-foreground">{PERMISOS[rol].descripcion}</p></div>
        <Badge variant="secondary"><Lock className="size-3" /> Perfil del sistema</Badge>
      </div>
      <p className="text-xs text-muted-foreground">Los perfiles del sistema no se crean, eliminan ni renombran, y sus permisos no se editan.</p>
      <section>
        <h3 className="mb-2 font-bold">Permisos</h3>
        <ul className="divide-y rounded-lg border bg-card">
          {PERMISOS[rol].permisos.map((p) => <li key={p} className="flex items-start gap-3 p-3 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-primary" /> {p}</li>)}
        </ul>
      </section>
      <section>
        <h3 className="mb-2 font-bold">Usuarios con este perfil ({usuarios.length})</h3>
        <div className="max-h-80 divide-y overflow-y-auto rounded-lg border bg-card">
          {usuarios.map((u) => { const activo = u.activo && (rol !== "recuperador" || !!db.recuperadores.find((r) => r.id === u.recuperadorId)?.activo); return (
            <div key={u.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3 text-sm">
              <div className="min-w-0"><p className="truncate font-semibold">{u.nombre}</p><p className="text-xs text-muted-foreground">{u.usuario} · {u.perfiles.map((p) => PERFIL_LABEL[p]).join(", ")}</p></div>
              <Badge variant={activo ? "default" : "outline"}>{activo ? "Activo" : "Inactivo"}</Badge>
            </div>
          ); })}
        </div>
      </section>
      <section>
        <h3 className="mb-2 font-bold">Asignar a un usuario</h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select aria-label="Usuario a asignar" value={elegido} onChange={(e) => { setElegido(e.target.value); setError(""); }} className="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm">
            <option value="">Elige un usuario</option>
            {candidatos.map((u) => <option key={u.id} value={u.id}>{u.nombre} ({u.usuario}){u.activo ? "" : " · inactivo"}</option>)}
          </select>
          <Button onClick={asignar} disabled={!elegido}><UserPlus /> Asignar a un usuario</Button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </section>
    </div>
  );
}
