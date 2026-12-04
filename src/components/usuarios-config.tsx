import { useRef, useState } from "react";
import { Paginacion, SinResultados, usePaginacion } from "@/components/paginacion";
import { CheckCircle2, Copy, KeyRound, MessageCircle, Pencil, Plus, Power, Search } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BarraInterna, ConfirmDialog, FormActions, irAlPrimerError, useGuardando, useSalirSinGuardar } from "@/components/interaccion";
import { getDb, update, useDb, useSesion } from "@/lib/store";
import { bloqueoEstado, generarClave, guardarUsuario, PERFIL_LABEL, restablecerClave, sugerirUsuario, type UsuarioDatos } from "@/lib/usuarios";
import { cn } from "@/lib/utils";
import type { Rol, Usuario } from "@/lib/types";

const PERFILES = Object.keys(PERFIL_LABEL) as Rol[];
const FILTROS: [Rol | "todos", string][] = [["todos", "Todos"], ["prestamista", "Prestamistas"], ["recuperador", "Recuperadores"], ["cliente", "Clientes"]];
const fmtAcceso = (s: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)} ${s.slice(11, 16)}` : "Nunca");

/** Account maintenance only (same layout as Productos); prefilled from a client's file via dni/ver. */
export function UsuariosConfig({ dni, ver }: { dni?: string | undefined; ver?: string | undefined }) {
  const db = useDb();
  const sesion = useSesion();
  const inicial = (): UsuarioDatos | null => {
    const c = dni ? db.clientes.find((x) => x.dni === dni) : undefined;
    return c ? { nombre: `${c.nombres} ${c.apellidos}`, dni: c.dni, celular: c.celular, correo: "", usuario: c.dni, perfil: "cliente", activo: true } : null;
  };
  const [draft, setDraft] = useState<UsuarioDatos | null>(inicial);
  const [aviso, setAviso] = useState("");
  const [filtro, setFiltro] = useState<Rol | "todos">("todos");
  const [q, setQ] = useState("");
  const [clave, setClave] = useState<{ nombre: string; usuario: string; celular: string; clave: string } | null>(null);
  const [reset, setReset] = useState<Usuario | null>(null);
  const [desactivar, setDesactivar] = useState<Usuario | null>(null);

  const abrir = (u?: Usuario) => {
    setDraft(u ? { id: u.id, nombre: u.nombre, dni: u.dni, celular: u.celular, correo: u.correo, usuario: u.usuario, perfil: u.perfiles[0] ?? "", activo: u.activo } : { nombre: "", dni: "", celular: "", correo: "", usuario: "", perfil: "", activo: true });
    setAviso("");
  };
  const alternar = (u: Usuario) => {
    const b = bloqueoEstado(db, u, !u.activo, sesion?.usuarioId);
    if (b) return void toast.error(b);
    if (u.activo) { setDesactivar(u); return; }
    update((d) => { const x = d.usuarios.find((y) => y.id === u.id); if (x) x.activo = true; });
    toast.success("Usuario activado");
  };

  const dialogos = (
    <>
      <ConfirmDialog
        open={!!desactivar}
        onCancel={() => setDesactivar(null)}
        title={`¿Desactivar al usuario ${desactivar?.nombre}?`}
        description="El usuario no podrá iniciar sesión con ningún perfil hasta que lo reactives."
        confirmLabel="Desactivar"
        destructive
        onConfirm={() => {
          if (!desactivar) return;
          update((d) => { const x = d.usuarios.find((y) => y.id === desactivar.id); if (x) x.activo = false; });
          toast.success("Usuario desactivado");
          setDesactivar(null);
        }}
      />
      <AlertDialog open={!!reset} onOpenChange={(o) => !o && setReset(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Restablecer la contraseña de {reset?.nombre}?</AlertDialogTitle><AlertDialogDescription>Se generará una contraseña temporal y deberá cambiarla en su próximo ingreso.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { if (!reset) return; const nueva = generarClave(); update((d) => { restablecerClave(d, reset.id, nueva); }); setClave({ nombre: reset.nombre, usuario: reset.usuario, celular: reset.celular, clave: nueva }); setReset(null); }}>Restablecer</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={!!clave} onOpenChange={(o) => !o && setClave(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Contraseña temporal</DialogTitle><DialogDescription>Cópiala o envíala ahora: no se volverá a mostrar. {clave?.nombre} deberá cambiarla al ingresar.</DialogDescription></DialogHeader>
          <p className="rounded-lg border bg-muted/50 p-4 text-center font-mono text-2xl font-bold tracking-widest" data-testid="clave-temporal">{clave?.clave}</p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { if (clave) void navigator.clipboard?.writeText(clave.clave).then(() => toast.success("Contraseña copiada"), () => toast.error("No se pudo copiar")); }}><Copy /> Copiar</Button>
            <Button variant="outline" onClick={() => { if (clave) window.open(`https://wa.me/51${clave.celular}?text=${encodeURIComponent(`Hola ${clave.nombre}, tu usuario de MamyTuyni es ${clave.usuario} y tu contraseña temporal es ${clave.clave}. Deberás cambiarla al ingresar.`)}`, "_blank", "noopener"); }}><MessageCircle /> Enviar por WhatsApp</Button>
            <Button onClick={() => setClave(null)}>Listo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

  const t = q.trim().toLowerCase();
  const lista = db.usuarios.filter((u) => (filtro === "todos" || u.perfiles.includes(filtro)) && (!t || `${u.nombre} ${u.usuario} ${u.dni}`.toLowerCase().includes(t))).reverse();
  const limpiar = () => { setQ(""); setFiltro("todos"); };
  const { visibles, props } = usePaginacion(lista, `${q}|${filtro}`);
  if (draft)
    return (
      <>
        <UsuarioForm
          key={draft.id ?? "nuevo"}
          inicial={draft}
          onCancel={() => setDraft(null)}
          onSaved={(nueva) => {
            if (nueva) setClave(nueva);
            setAviso(draft.id ? "Los cambios del usuario se guardaron." : "");
            setDraft(null);
          }}
        />
        {dialogos}
      </>
    );

  const acciones = (u: Usuario, columna = false) => (
    <div className={cn("flex gap-1", columna ? "flex-col items-start whitespace-nowrap" : "flex-wrap")}>
      <Button variant="outline" size="sm" aria-label={`Editar ${u.usuario}`} onClick={() => abrir(u)}><Pencil /> Editar</Button>
      <Button variant="ghost" size="sm" aria-label={`${u.activo ? "Desactivar" : "Activar"} ${u.usuario}`} onClick={() => alternar(u)}><Power /> {u.activo ? "Desactivar" : "Activar"}</Button>
      <Button variant="ghost" size="sm" aria-label={`Restablecer contraseña de ${u.usuario}`} onClick={() => setReset(u)}><KeyRound /> Restablecer contraseña</Button>
    </div>
  );
  const perfiles = (u: Usuario) => (
    <>
      {u.perfiles[0] && <Badge>{PERFIL_LABEL[u.perfiles[0]]}</Badge>}
      {u.perfiles.slice(1).map((p) => <Badge key={p} variant="secondary" className="ml-1 bg-primary/10 text-primary">{PERFIL_LABEL[p]}</Badge>)}
    </>
  );
  const estado = (u: Usuario) => <span className={u.activo ? "font-medium text-success" : "text-muted-foreground"}>{u.activo ? "Activo" : "Inactivo"}</span>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Usuarios</h2>
        <Button onClick={() => abrir()}><Plus /> Nuevo usuario</Button>
      </div>
      {aviso && <div role="status" className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /><p>{aviso}</p></div>}
      <div className="space-y-3">
        <div className="relative"><Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" /><Input aria-label="Buscar usuario" className="h-12 pl-9" placeholder="Buscar por nombre, usuario o DNI" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTROS.map(([k, l]) => <button type="button" key={k} aria-pressed={filtro === k} onClick={() => setFiltro(k)} className={cn("h-9 shrink-0 rounded-full border px-4 text-sm font-medium", filtro === k ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{l}</button>)}
        </div>
      </div>
      <div className="hidden overflow-x-auto rounded-lg border bg-card md:block">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
            <tr>{["Nombre, usuario y DNI", "Perfil principal", "Perfiles adicionales", "Celular", "Último acceso", "Estado", "Acciones"].map((s) => <th className="p-3" key={s}>{s}</th>)}</tr>
          </thead>
          <tbody className="divide-y">
            {visibles.map((u) => (
              <tr key={u.id} className={cn("hover:bg-muted/30", !u.activo && "text-muted-foreground opacity-60", ver === u.id && "bg-primary/10")}>
                <td className="p-3"><p className="font-semibold">{u.nombre}</p><p className="text-xs text-muted-foreground">{u.usuario} · DNI {u.dni || "—"}</p></td>
                <td className="p-3">{u.perfiles[0] && <Badge>{PERFIL_LABEL[u.perfiles[0]]}</Badge>}</td>
                <td className="p-3">{u.perfiles.slice(1).map((p) => <Badge key={p} variant="secondary" className="mr-1 bg-primary/10 text-primary">{PERFIL_LABEL[p]}</Badge>)}{u.perfiles.length < 2 && "—"}</td>
                <td className="p-3">{u.celular || "—"}</td>
                <td className="whitespace-nowrap p-3">{fmtAcceso(u.ultimoAcceso)}</td>
                <td className="p-3">{estado(u)}</td>
                <td className="p-3">{acciones(u, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 md:hidden">
        {visibles.map((u) => (
          <div key={u.id} className={cn("rounded-lg border bg-card p-4", !u.activo && "opacity-60", ver === u.id && "border-primary")}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="min-w-0"><p className="truncate font-semibold">{u.nombre}</p><p className="truncate text-xs text-muted-foreground">{u.usuario} · DNI {u.dni || "—"}</p></div>
              <span className="text-sm">{estado(u)}</span>
            </div>
            <div className="mt-2">{perfiles(u)}</div>
            <p className="mt-2 text-xs text-muted-foreground">Cel. {u.celular || "—"} · Último acceso: {fmtAcceso(u.ultimoAcceso)}</p>
            <div className="mt-3">{acciones(u)}</div>
          </div>
        ))}
      </div>
      {lista.length ? <Paginacion {...props} /> : <SinResultados onLimpiar={limpiar} />}
      {dialogos}
    </div>
  );
}

function UsuarioForm({
  inicial,
  onCancel,
  onSaved,
}: {
  inicial: UsuarioDatos;
  onCancel: () => void;
  onSaved: (clave: { nombre: string; usuario: string; celular: string; clave: string } | null) => void;
}) {
  const db = useDb();
  const sesion = useSesion();
  const [draft, setDraft] = useState<UsuarioDatos>(() => structuredClone(inicial));
  const [usuarioTocado, setUsuarioTocado] = useState(!!inicial.id);
  const [enviado, setEnviado] = useState(false);
  const [tocados, setTocados] = useState<Set<string>>(() => new Set());
  const [erroresExtra, setErroresExtra] = useState<string[]>([]);
  const original = useRef(JSON.stringify(inicial));
  const dirty = JSON.stringify(draft) !== original.current;
  const salida = useSalirSinGuardar(dirty);
  const { guardando, ejecutar } = useGuardando();

  const cambiar = (p: Partial<UsuarioDatos>) =>
    setDraft((d) => {
      const n = { ...d, ...p };
      if (!d.id && !usuarioTocado && !("usuario" in p)) n.usuario = sugerirUsuario(n.nombre, n.dni, n.perfil);
      return n;
    });

  const campoErr = {
    nombre: !draft.nombre.trim() ? "Ingresa los nombres y apellidos" : undefined,
    dni: !/^\d{8}$/.test(draft.dni)
      ? "El DNI debe tener 8 dígitos"
      : db.usuarios.some((u) => u.id !== draft.id && u.dni === draft.dni)
        ? "Ya existe un usuario con ese DNI"
        : undefined,
    celular: !/^9\d{8}$/.test(draft.celular) ? "El celular debe tener 9 dígitos y empezar con 9" : undefined,
    correo: draft.correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.correo.trim()) ? "Ingresa un correo válido" : undefined,
    usuario: !draft.id
      ? !draft.usuario.trim()
        ? "Ingresa el usuario"
        : db.usuarios.some((u) => u.usuario.toLowerCase() === draft.usuario.trim().toLowerCase())
          ? "Ese usuario ya existe"
          : undefined
      : undefined,
    perfil: !draft.perfil ? "Elige el perfil" : undefined,
  };
  const err = (k: keyof typeof campoErr) => (enviado || tocados.has(k) ? campoErr[k] : undefined);

  const guardar = () => {
    setEnviado(true);
    const nueva = draft.id ? undefined : generarClave();
    const opts = { yo: sesion?.usuarioId, ...(nueva ? { clave: nueva } : {}) };
    const es = guardarUsuario(structuredClone(getDb()), draft, opts);
    const mensajesCampo = new Set(Object.values(campoErr).filter(Boolean));
    setErroresExtra(es.filter((m) => !mensajesCampo.has(m)));
    if (es.length) {
      toast.error("Revisa los campos marcados");
      irAlPrimerError();
      return;
    }
    ejecutar(() => {
      update((d) => {
        guardarUsuario(d, draft, opts);
      });
      toast.success(draft.id ? "Usuario actualizado" : "Usuario creado");
      salida.permitir();
      onSaved(nueva ? { nombre: draft.nombre.trim(), usuario: draft.usuario.trim(), celular: draft.celular, clave: nueva } : null);
    });
  };

  const titulo = draft.id ? `Editar usuario: ${draft.usuario}` : "Nuevo usuario";
  return (
    <form
      noValidate
      onBlurCapture={(e) => {
        const id = (e.target as HTMLElement).id.replace(/^usuario-/, "");
        if (id && !tocados.has(id)) setTocados((t) => new Set(t).add(id));
      }}
      onSubmit={(e) => {
        e.preventDefault();
        guardar();
      }}
      className="space-y-6"
    >
      <BarraInterna
        onVolver={() => salida.pedir(onCancel)}
        migas={[{ label: "Configuración" }, { label: "Usuarios" }, { label: draft.id ? "Editar" : "Nuevo" }]}
      />
      <h2 className="text-xl font-bold">{titulo}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="usuario-nombre" className="mb-1 block text-sm font-medium">
            Nombres y apellidos <span className="text-danger">*</span>
          </label>
          <Input id="usuario-nombre" autoFocus aria-invalid={!!err("nombre")} className="h-12" value={draft.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />
          {err("nombre") && <p className="mt-1 text-xs text-danger">{err("nombre")}</p>}
        </div>
        <div>
          <label htmlFor="usuario-dni" className="mb-1 block text-sm font-medium">
            DNI <span className="text-danger">*</span>
          </label>
          <Input id="usuario-dni" inputMode="numeric" maxLength={8} aria-invalid={!!err("dni")} className="h-12" value={draft.dni} onChange={(e) => cambiar({ dni: e.target.value.replace(/\D/g, "") })} />
          {err("dni") && <p className="mt-1 text-xs text-danger">{err("dni")}</p>}
        </div>
        <div>
          <label htmlFor="usuario-celular" className="mb-1 block text-sm font-medium">
            Celular <span className="text-danger">*</span>
          </label>
          <Input id="usuario-celular" inputMode="tel" maxLength={9} aria-invalid={!!err("celular")} className="h-12" value={draft.celular} onChange={(e) => cambiar({ celular: e.target.value.replace(/\D/g, "") })} />
          {err("celular") && <p className="mt-1 text-xs text-danger">{err("celular")}</p>}
        </div>
        <div>
          <label htmlFor="usuario-correo" className="mb-1 block text-sm font-medium">Correo</label>
          <Input id="usuario-correo" type="email" aria-invalid={!!err("correo")} className="h-12" value={draft.correo} onChange={(e) => cambiar({ correo: e.target.value })} />
          {err("correo") && <p className="mt-1 text-xs text-danger">{err("correo")}</p>}
        </div>
        <div>
          <label htmlFor="usuario-usuario" className="mb-1 block text-sm font-medium">
            Usuario <span className="text-danger">*</span>
          </label>
          <Input id="usuario-usuario" aria-invalid={!!err("usuario")} className="h-12" disabled={!!draft.id} placeholder="jperez" value={draft.usuario} onChange={(e) => { setUsuarioTocado(true); cambiar({ usuario: e.target.value }); }} />
          {draft.id && <p className="mt-1 text-xs text-muted-foreground">El usuario no se puede cambiar.</p>}
          {err("usuario") && <p className="mt-1 text-xs text-danger">{err("usuario")}</p>}
        </div>
        <div>
          <label htmlFor="usuario-perfil" className="mb-1 block text-sm font-medium">
            Perfil <span className="text-danger">*</span>
          </label>
          <select id="usuario-perfil" aria-invalid={!!err("perfil")} className="h-12 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.perfil} onChange={(e) => cambiar({ perfil: e.target.value as Rol | "" })}>
            <option value="">Elige un perfil</option>
            {PERFILES.map((r) => <option key={r} value={r}>{PERFIL_LABEL[r]}</option>)}
          </select>
          {err("perfil") && <p className="mt-1 text-xs text-danger">{err("perfil")}</p>}
          <p className="mt-1 text-xs text-muted-foreground">Para darle otro perfil, ve a Configuración → Perfiles</p>
        </div>
        <div>
          <label htmlFor="usuario-activo" className="mb-1 block text-sm font-medium">Estado</label>
          <div className="flex h-12 items-center gap-3"><Switch id="usuario-activo" checked={draft.activo} onCheckedChange={(activo) => cambiar({ activo })} /><span className="text-sm">{draft.activo ? "Activo" : "Inactivo"}</span></div>
        </div>
      </div>
      {!!erroresExtra.length && (
        <div role="alert" data-error="true" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          <p className="mb-2 font-semibold">No se pudo guardar:</p>
          <ul className="list-disc space-y-1 pl-5">{erroresExtra.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <FormActions onCancel={() => salida.pedir(onCancel)} guardando={guardando} label="Guardar usuario" />
      {salida.dialogo}
    </form>
  );
}
