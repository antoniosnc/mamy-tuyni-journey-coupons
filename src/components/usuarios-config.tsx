import { useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { getDb, update, useDb } from "@/lib/store";
import { crearUsuario, PERFIL_LABEL } from "@/lib/usuarios";
import { cn } from "@/lib/utils";
import type { Rol } from "@/lib/types";

/** All demo users plus the "Nuevo usuario" form; prefilled when opened from a client's file. */
export function UsuariosConfig({ dni, ver }: { dni?: string | undefined; ver?: string | undefined }) {
  const db = useDb();
  const cliente = dni ? db.clientes.find((c) => c.dni === dni) : undefined;
  const [usuario, setUsuario] = useState(dni ?? "");
  const [nombre, setNombre] = useState(cliente ? `${cliente.nombres} ${cliente.apellidos}` : "");
  const [perfiles, setPerfiles] = useState<Rol[]>(dni ? ["cliente"] : []);
  const [error, setError] = useState("");
  useEffect(() => { if (ver) document.getElementById(`usuario-${ver}`)?.scrollIntoView({ block: "center" }); }, [ver]);
  const crear = () => {
    const e = crearUsuario(structuredClone(getDb()), { usuario, nombre, perfiles });
    if (e) return setError(e);
    update((d) => { crearUsuario(d, { usuario, nombre, perfiles }); });
    toast.success("Usuario creado con contraseña demo1234");
    setUsuario(""); setNombre(""); setPerfiles([]); setError("");
  };
  return (
    <div className="space-y-4">
      <h2 className="font-bold">Nuevo usuario</h2>
      <div id="nuevo-usuario" className="space-y-3 rounded-lg border bg-card p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <Input aria-label="Usuario o DNI" placeholder="Usuario (DNI para clientes)" value={usuario} onChange={(e) => { setUsuario(e.target.value); setError(""); }} />
          <Input aria-label="Nombre del usuario" placeholder="Nombres y apellidos" value={nombre} onChange={(e) => { setNombre(e.target.value); setError(""); }} />
        </div>
        <div className="flex flex-wrap gap-4">
          {(Object.keys(PERFIL_LABEL) as Rol[]).map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm"><Checkbox checked={perfiles.includes(r)} onCheckedChange={(v) => { setPerfiles((p) => (v === true ? [...p, r] : p.filter((x) => x !== r))); setError(""); }} /> {PERFIL_LABEL[r]}</label>
          ))}
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button onClick={crear}><UserPlus /> Crear usuario</Button>
      </div>
      <h2 className="pt-3 font-bold">Todos los usuarios</h2>
      <div className="max-h-96 divide-y overflow-y-auto rounded-lg border bg-card">
        {db.usuarios.map((u) => (
          <div key={u.id} id={`usuario-${u.id}`} className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3 text-sm", ver === u.id && "bg-primary/10")}>
            <div className="min-w-0"><p className="truncate font-semibold">{u.nombre}</p><p className="truncate text-xs text-muted-foreground">{u.usuario} · {u.perfiles.map((p) => PERFIL_LABEL[p]).join(", ")}</p></div>
            <Badge variant={u.activo ? "default" : "outline"}>{u.activo ? "Activo" : "Inactivo"}</Badge>
          </div>
        ))}
      </div>
    </div>
  );
}
