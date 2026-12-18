import { useState } from "react";
import { Paginacion, usePaginacion } from "@/components/paginacion";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Lock, Search, UserMinus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { update, useDb, useSesion } from "@/lib/store";
import { asignarPerfil, bloqueoAsignarPerfil, bloqueoQuitarPerfil, candidatosPerfil, fechaAsignacion, PERFIL_LABEL, PERMISOS, quitarPerfil, usuariosActivosConPerfil, usuariosConPerfil } from "@/lib/usuarios";
import { fmtDate } from "@/lib/finance";
import type { Rol } from "@/lib/types";

const ROLES = Object.keys(PERFIL_LABEL) as Rol[];

export function PerfilesConfig() {
  const db = useDb();
  const sesion = useSesion();
  const [abierto, setAbierto] = useState<Rol | null>(null);
  const [asignando, setAsignando] = useState(false);
  const [quitando, setQuitando] = useState<string | null>(null);
  const [elegido, setElegido] = useState("");
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const roles = usePaginacion(ROLES.slice().sort((a, b) => PERFIL_LABEL[a].localeCompare(PERFIL_LABEL[b], "es")));

  if (!abierto) return (
    <><div className="grid gap-3 md:grid-cols-3">
      {roles.visibles.map((r) => (
        <Button variant="choice" className="h-auto" key={r} onClick={() => { setAbierto(r); setError(""); }}>
          <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-bold">{PERFIL_LABEL[r]}</h3><Badge variant="secondary"><Lock className="size-3" /> Perfil del sistema</Badge></div>
          <p className="mt-1 text-sm text-muted-foreground">{PERMISOS[r].descripcion}</p>
          <p className="mt-3 text-sm font-semibold">{usuariosActivosConPerfil(db, r)} usuarios activos</p>
        </Button>
      ))}
    </div><Paginacion {...roles.props} /></>
  );

  const rol = abierto;
  const usuarios = usuariosConPerfil(db, rol);
  const candidatos = candidatosPerfil(db, rol, q);
  const seleccionado = db.usuarios.find((u) => u.id === elegido);
  const retirado = db.usuarios.find((u) => u.id === quitando);
  const bloqueo = asignando && elegido ? bloqueoAsignarPerfil(db, elegido, rol) : quitando ? bloqueoQuitarPerfil(db, quitando, rol, sesion?.usuarioId) : null;
  const mensaje = error || bloqueo;
  const persona = asignando ? seleccionado : retirado;
  const ayuda = mensaje ? (
    <div role="alert" className="space-y-3 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm">
      <p className="text-danger">{mensaje}</p>
      {mensaje === "Primero registra al cliente con este DNI" && <Button variant="outline" asChild><Link to="/p/clientes/nuevo"><UserPlus /> Nuevo cliente</Link></Button>}
      {mensaje.startsWith("Primero reasigna") && persona?.recuperadorId && <Button variant="outline" asChild><Link to="/p/asignacion" search={{ recuperador: persona.recuperadorId }}>Asignación de créditos <ArrowLeft className="rotate-180" /></Link></Button>}
    </div>
  ) : null;
  const confirmar = () => {
    const id = asignando ? elegido : quitando;
    if (!id || !persona) return;
    let err: string | null = null;
    update((d) => { err = asignando ? asignarPerfil(d, id, rol) : quitarPerfil(d, id, rol, sesion?.usuarioId); });
    if (err) return setError(err);
    toast.success(`Se ${asignando ? "asignó" : "quitó"} ${PERFIL_LABEL[rol]} a ${persona.nombre}`);
    setAsignando(false); setQuitando(null); setElegido(""); setError("");
  };

  return (
    <div className="space-y-5">
      <Button variant="ghost" className="px-0" onClick={() => setAbierto(null)}><ArrowLeft /> Volver a perfiles</Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-xl font-bold">{PERFIL_LABEL[rol]}</h2><p className="text-sm text-muted-foreground">{PERMISOS[rol].descripcion}</p></div>
        <Badge variant="secondary"><Lock className="size-3" /> Perfil del sistema</Badge>
      </div>
      <p className="text-xs text-muted-foreground">Los perfiles del sistema no se crean, eliminan ni renombran, y sus permisos no se editan.</p>
      <section>
        <h3 className="mb-2 font-bold">Permisos</h3>
        <ul className="divide-y rounded-lg border bg-card">{PERMISOS[rol].permisos.map((p) => <li key={p} className="flex items-start gap-3 p-3 text-sm"><Check className="mt-0.5 size-4 shrink-0 text-primary" />{p}</li>)}</ul>
      </section>
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold">Usuarios con este perfil ({usuarios.length})</h3>
          <Button onClick={() => { setAsignando(true); setElegido(""); setQ(""); setError(""); }}><UserPlus /> Asignar a un usuario</Button>
        </div>
        <div className="divide-y rounded-lg border bg-card">
          {usuarios.map((u) => {
            const principal = u.perfiles[0] === rol;
            const fecha = fechaAsignacion(u, rol);
            const activo = u.activo && (rol !== "recuperador" || !!db.recuperadores.find((r) => r.id === u.recuperadorId)?.activo);
            return <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div className="min-w-0 flex-1 basis-48">
                <p className="break-words font-semibold">{u.nombre}</p><p className="break-words text-xs text-muted-foreground">{u.usuario} · DNI {u.dni || "—"}</p>
                <div className="mt-2 flex flex-wrap gap-2"><Badge variant={principal ? "default" : "secondary"}>{principal ? "Principal" : "Adicional"}</Badge><Badge variant={activo ? "default" : "outline"}>{activo ? "Activo" : "Inactivo"}</Badge></div>
                <p className="mt-2 text-xs text-muted-foreground">Asignado: {fecha ? fmtDate(fecha.slice(0, 10)) : "Sin fecha registrada"}</p>
                {principal && <p className="mt-1 text-xs text-muted-foreground">Perfil principal: se cambia en Usuarios</p>}
              </div>
              {!principal && <Button variant="outline" size="sm" aria-label={`Quitar ${PERFIL_LABEL[rol]} a ${u.nombre}`} onClick={() => { setQuitando(u.id); setError(""); }}><UserMinus /> Quitar</Button>}
            </div>;
          })}
          {!usuarios.length && <p className="p-4 text-sm text-muted-foreground">Ningún usuario tiene este perfil.</p>}
        </div>
      </section>
      <section>
        <h3 className="mb-2 font-bold">Historial de perfiles</h3>
        <div className="max-h-64 divide-y overflow-y-auto rounded-lg border bg-card">
          {db.usuarios.flatMap((u) => u.historial.filter((h) => "accion" in h && h.perfil === rol).map((h, i) => ({ u, h, i }))).sort((a, b) => b.h.fecha.localeCompare(a.h.fecha)).map(({ u, h, i }) => <p key={`${u.id}-${i}`} className="p-3 text-sm">{u.nombre} · {"accion" in h && h.accion === "asignar" ? "Asignación" : "Retiro"}<span className="ml-2 text-xs text-muted-foreground">{fmtDate(h.fecha.slice(0, 10))} {h.fecha.slice(11, 16)}</span></p>)}
          {!db.usuarios.some((u) => u.historial.some((h) => "accion" in h && h.perfil === rol)) && <p className="p-3 text-sm text-muted-foreground">Sin movimientos registrados.</p>}
        </div>
      </section>
      <Dialog open={asignando || !!quitando} onOpenChange={(o) => { if (!o) { setAsignando(false); setQuitando(null); setError(""); } }}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader><DialogTitle>{asignando ? `Asignar ${PERFIL_LABEL[rol]} a un usuario` : `¿Quitar ${PERFIL_LABEL[rol]} a ${retirado?.nombre}?`}</DialogTitle><DialogDescription>{asignando ? "Se agregará como perfil adicional, sin cambiar el principal." : rol === "cliente" ? "Solo se quitará el acceso al portal. Sus créditos no cambian." : "Se retirará el acceso con este perfil."}</DialogDescription></DialogHeader>
          {asignando && <>
            <div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" /><Input aria-label="Buscar usuarios activos" placeholder="Nombre, usuario o DNI" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="max-h-52 space-y-2 overflow-y-auto">
              {candidatos.map((u) => <Button variant="choice" key={u.id} aria-pressed={elegido === u.id} className={elegido === u.id ? "h-auto border-primary bg-primary/5" : "h-auto"} onClick={() => { setElegido(u.id); setError(""); }}><p className="break-words font-semibold">{u.nombre}</p><p className="break-words text-xs text-muted-foreground">{u.usuario} · DNI {u.dni || "—"}</p></Button>)}
              {!candidatos.length && <p className="py-3 text-sm text-muted-foreground">No hay usuarios activos disponibles.</p>}
            </div>
            {seleccionado && <div className="space-y-2 text-sm"><p>Perfil principal: <strong>{seleccionado.perfiles[0] ? PERFIL_LABEL[seleccionado.perfiles[0]] : "—"}</strong></p><p>Adicionales: {seleccionado.perfiles.slice(1).map((p) => PERFIL_LABEL[p]).join(", ") || "Ninguno"}</p></div>}
          </>}
          {ayuda}
          <DialogFooter><Button variant="outline" onClick={() => { setAsignando(false); setQuitando(null); }}>Cancelar</Button><Button variant={asignando ? "default" : "destructive"} disabled={!!bloqueo || (asignando && !elegido)} onClick={confirmar}>{asignando ? <UserPlus /> : <UserMinus />}{asignando ? "Confirmar asignación" : "Quitar perfil"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
