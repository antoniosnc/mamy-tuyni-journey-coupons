import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Camera, MapPin, Plus, Trash2, Upload } from "lucide-react";
import { FormActions, irAlPrimerError, useGuardando, useSalirSinGuardar } from "@/components/interaccion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDb } from "@/lib/store";
import { editarCliente, registrarCliente } from "@/lib/actions";
import { validarCliente, type ClienteDatos } from "@/lib/clientes";
import { leerFoto } from "@/lib/files";
import type { Cliente, Referencia } from "@/lib/types";

const vacio: ClienteDatos = { dni: "", apellidos: "", nombres: "", nacimiento: "", celular: "", direccion: "", referencia: "", negocio: "", fotoDni: null, fotoDniReverso: null, fotoNegocio: null, lat: -12.0464, lng: -77.0428, referencias: [] };

function Campo({ id, label, error, req, children }: { id: string; label: string; error?: string | undefined; req?: boolean; children: React.ReactNode }) {
  return <div data-error={error ? "true" : undefined}><label htmlFor={id} className="text-sm font-medium">{label}{req && <span className="text-danger"> *</span>}</label><div className="mt-1">{children}</div>{error && <p className="mt-1 text-xs text-danger">{error}</p>}</div>;
}

function Foto({ id, label, foto, set, error, req }: { id: string; label: string; foto: string | null; set: (s: string) => void; error?: string | undefined; req?: boolean }) {
  const leer = async (f: File | undefined) => { if (!f) return; try { set(await leerFoto(f)); } catch (e) { toast.error(e instanceof Error ? e.message : "Error al leer la foto"); } };
  return (
    <div className="rounded-lg border p-3" data-error={error ? "true" : undefined}>
      <p className="mb-2 text-sm font-medium">{label}{error !== undefined || req ? <span className="text-danger"> *</span> : null}</p>
      {foto ? <img src={foto} alt={label} className="mb-2 aspect-[1.58] w-full rounded-md object-cover" /> : <div className="mb-2 grid aspect-[1.58] place-items-center rounded-md bg-muted text-xs text-muted-foreground">Sin foto</div>}
      <input id={`${id}-cam`} className="hidden" type="file" accept="image/*" capture="environment" onChange={(e) => void leer(e.target.files?.[0])} />
      <input id={`${id}-up`} className="hidden" type="file" accept="image/*" onChange={(e) => void leer(e.target.files?.[0])} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" className="h-11" onClick={() => document.getElementById(`${id}-cam`)?.click()} aria-label={`Tomar ${label}`}><Camera /> Tomar</Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => document.getElementById(`${id}-up`)?.click()} aria-label={`Subir ${label}`}><Upload /> Subir</Button>
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ClienteForm({ cliente, registradoPor, fichaBase, onSaved, onCancel }: { cliente?: Cliente; registradoPor: string | null; fichaBase: "/p/clientes/$id" | "/r/clientes/$id"; onSaved: (id: string) => void; onCancel: () => void }) {
  const db = useDb();
  const [v, setV] = useState<ClienteDatos>(() => (cliente ? (({ id: _i, claveCambiada: _c, clasificacion: _k, activo: _a, registradoPor: _r, ...rest }) => structuredClone(rest))(cliente) : vacio));
  const [enviado, setEnviado] = useState(false);
  const [tocados, setTocados] = useState<Set<string>>(() => new Set());
  const original = useRef(JSON.stringify(v));
  const dirty = JSON.stringify(v) !== original.current;
  const salida = useSalirSinGuardar(dirty);
  const { guardando, ejecutar } = useGuardando();
  const set = <K extends keyof ClienteDatos>(k: K, val: ClienteDatos[K]) => setV((x) => ({ ...x, [k]: val }));
  const errores = validarCliente(db, v, cliente?.id ?? null);
  const campoDe: Record<string, string> = { fotoDni: "foto-dni", fotoDniReverso: "foto-dni-rev", ubicacion: "lat" };
  const err = (k: keyof typeof errores) => (enviado || tocados.has(campoDe[k] ?? k) || (k === "ubicacion" && tocados.has("lng")) || (k === "dni" && v.dni.length === 8) ? errores[k] : undefined);
  const existente = errores.dni === "Este DNI ya está registrado" ? db.clientes.find((c) => c.dni === v.dni) : undefined;
  const setRef = (i: number, k: keyof Referencia, val: string) => set("referencias", v.referencias.map((r, j) => (j === i ? { ...r, [k]: val } : r)));

  const guardar = () => {
    setEnviado(true);
    if (Object.keys(errores).length) { toast.error("Revisa los campos marcados"); irAlPrimerError(); return; }
    const datos = { ...v, apellidos: v.apellidos.trim(), nombres: v.nombres.trim(), direccion: v.direccion.trim() };
    ejecutar(() => {
      let id = cliente?.id;
      if (id) editarCliente(id, datos); else id = registrarCliente(datos, registradoPor);
      toast.success("Cliente guardado");
      salida.permitir();
      onSaved(id);
    });
  };
  const ubicacion = () => navigator.geolocation.getCurrentPosition(
    (p) => { setV((x) => ({ ...x, lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) })); toast.success("Ubicación obtenida"); },
    () => toast.error("No se pudo obtener la ubicación. Revisa los permisos o escríbela a mano."),
  );
  const sec = "space-y-3 rounded-xl border bg-card p-4";
  return (
    <form className="space-y-5" noValidate onBlurCapture={(e) => { const id = (e.target as HTMLElement).id; if (id && !tocados.has(id)) setTocados((t) => new Set(t).add(id)); }} onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <fieldset className={sec}>
        <legend className="px-1 font-bold">1. Datos personales</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo req id="dni" label="DNI" error={err("dni")}>
            <Input id="dni" aria-invalid={!!err("dni")} className="h-12" inputMode="numeric" maxLength={8} value={v.dni} onChange={(e) => set("dni", e.target.value.replace(/\D/g, ""))} />
            {existente && <Link to={fichaBase} params={{ id: existente.id }} className="mt-1 inline-block text-xs font-medium text-primary underline">Ver ficha del cliente</Link>}
          </Campo>
          <Campo req id="celular" label="Celular" error={err("celular")}><Input id="celular" aria-invalid={!!err("celular")} className="h-12" inputMode="tel" maxLength={9} value={v.celular} onChange={(e) => set("celular", e.target.value.replace(/\D/g, ""))} /></Campo>
          <Campo req id="apellidos" label="Apellidos" error={err("apellidos")}><Input id="apellidos" aria-invalid={!!err("apellidos")} className="h-12" value={v.apellidos} onChange={(e) => set("apellidos", e.target.value)} /></Campo>
          <Campo req id="nombres" label="Nombres" error={err("nombres")}><Input id="nombres" aria-invalid={!!err("nombres")} className="h-12" value={v.nombres} onChange={(e) => set("nombres", e.target.value)} /></Campo>
          <Campo req id="nacimiento" label="Fecha de nacimiento" error={err("nacimiento")}><Input id="nacimiento" aria-invalid={!!err("nacimiento")} type="date" className="h-12" value={v.nacimiento} onChange={(e) => set("nacimiento", e.target.value)} /></Campo>
        </div>
      </fieldset>
      <fieldset className={sec}>
        <legend className="px-1 font-bold">2. Domicilio y negocio</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo req id="direccion" label="Dirección" error={err("direccion")}><Input id="direccion" aria-invalid={!!err("direccion")} className="h-12" value={v.direccion} onChange={(e) => set("direccion", e.target.value)} /></Campo>
          <Campo id="referencia" label="Referencia de la dirección"><Input id="referencia" className="h-12" value={v.referencia} onChange={(e) => set("referencia", e.target.value)} /></Campo>
          <Campo id="negocio" label="Nombre o giro del negocio"><Input id="negocio" className="h-12" value={v.negocio} onChange={(e) => set("negocio", e.target.value)} /></Campo>
        </div>
        <Button type="button" variant="outline" className="h-12 w-full" onClick={ubicacion}><MapPin /> Usar mi ubicación</Button>
        <div className="grid grid-cols-2 gap-3">
          <Campo req id="lat" label="Latitud"><Input id="lat" className="h-12" inputMode="decimal" type="number" step="any" value={Number.isFinite(v.lat) ? v.lat : ""} onChange={(e) => set("lat", e.target.value === "" ? NaN : Number(e.target.value))} /></Campo>
          <Campo req id="lng" label="Longitud"><Input id="lng" className="h-12" inputMode="decimal" type="number" step="any" value={Number.isFinite(v.lng) ? v.lng : ""} onChange={(e) => set("lng", e.target.value === "" ? NaN : Number(e.target.value))} /></Campo>
        </div>
        {err("ubicacion") && <p data-error="true" className="text-xs text-danger">{err("ubicacion")}</p>}
      </fieldset>
      <fieldset className={sec}>
        <legend className="px-1 font-bold">3. Fotos</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <Foto id="foto-dni" label="DNI anverso" foto={v.fotoDni} set={(s) => set("fotoDni", s)} error={err("fotoDni")} req />
          <Foto id="foto-dni-rev" label="DNI reverso" foto={v.fotoDniReverso} set={(s) => set("fotoDniReverso", s)} error={err("fotoDniReverso")} req />
          <Foto id="foto-negocio" label="Foto del negocio" foto={v.fotoNegocio} set={(s) => set("fotoNegocio", s)} />
        </div>
      </fieldset>
      <fieldset className={sec}>
        <legend className="px-1 font-bold">4. Referencias personales</legend>
        {v.referencias.length === 0 && <p className="text-sm text-muted-foreground">Sin referencias.</p>}
        {v.referencias.map((r, i) => (
          <div key={i} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <Input className="h-11" aria-label={`Nombre de la referencia ${i + 1}`} placeholder="Nombre" value={r.nombre} onChange={(e) => setRef(i, "nombre", e.target.value)} />
            <Input className="h-11" aria-label={`Celular de la referencia ${i + 1}`} placeholder="Celular" inputMode="tel" maxLength={9} value={r.celular} onChange={(e) => setRef(i, "celular", e.target.value.replace(/\D/g, ""))} />
            <Input className="h-11" aria-label={`Parentesco de la referencia ${i + 1}`} placeholder="Parentesco" value={r.relacion} onChange={(e) => setRef(i, "relacion", e.target.value)} />
            <Button type="button" variant="ghost" className="h-11" onClick={() => set("referencias", v.referencias.filter((_, j) => j !== i))}><Trash2 /> Quitar</Button>
          </div>
        ))}
        {err("referencias") && <p data-error="true" className="text-xs text-danger">{err("referencias")}</p>}
        <Button type="button" variant="outline" onClick={() => set("referencias", [...v.referencias, { nombre: "", celular: "", relacion: "" }])}><Plus /> Agregar referencia</Button>
      </fieldset>
      <FormActions onCancel={() => salida.pedir(onCancel)} guardando={guardando} label="Guardar cliente" />
      {salida.dialogo}
    </form>
  );
}
