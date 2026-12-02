import { useState } from "react";
import { Camera, MapPin, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDb } from "@/lib/store";
import { registrarCliente } from "@/lib/actions";
import { leerFoto } from "@/lib/files";

export function ClienteForm({ onSaved }: { onSaved: (id: string) => void }) {
  const db = useDb();
  const [dni, setDni] = useState(""); const [apellidos, setApellidos] = useState(""); const [nombres, setNombres] = useState(""); const [nacimiento, setNacimiento] = useState("");
  const [celular, setCelular] = useState(""); const [direccion, setDireccion] = useState(""); const [referencia, setReferencia] = useState(""); const [negocio, setNegocio] = useState("");
  const [fotoDni, setFotoDni] = useState<string | null>(null); const [fotoNegocio, setFotoNegocio] = useState<string | null>(null);
  const [lat, setLat] = useState(-12.0464); const [lng, setLng] = useState(-77.0428); const [ubicado, setUbicado] = useState(false);
  const [rn, setRn] = useState(""); const [rc, setRc] = useState(""); const [rr, setRr] = useState("");
  const duplicado = db.clientes.some((c) => c.dni === dni);
  const guardar = () => {
    const id = registrarCliente({ dni, apellidos: apellidos.trim(), nombres: nombres.trim(), nacimiento, celular, direccion: direccion.trim(), referencia, negocio, fotoDni, fotoNegocio, lat, lng, referencias: rn.trim() ? [{ nombre: rn, celular: rc, relacion: rr }] : [] });
    toast.success("Cliente registrado"); onSaved(id);
  };
  const ubicacion = () => navigator.geolocation.getCurrentPosition((p) => { setLat(p.coords.latitude); setLng(p.coords.longitude); setUbicado(true); toast.success("Ubicación guardada"); }, () => toast.error("No se pudo obtener la ubicación. Revisa los permisos del celular."));
  return <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
    <div className="grid gap-3 sm:grid-cols-2">
      <div><label htmlFor="dni" className="text-sm font-medium">DNI</label><Input id="dni" className="mt-1 h-12" inputMode="numeric" required pattern="[0-9]{8}" maxLength={8} value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))} />{duplicado && <p className="text-xs text-danger">Este DNI ya está registrado</p>}</div>
      <div><label htmlFor="celular" className="text-sm font-medium">Celular</label><Input id="celular" className="mt-1 h-12" inputMode="tel" required pattern="[0-9]{9}" maxLength={9} value={celular} onChange={(e) => setCelular(e.target.value.replace(/\D/g, ""))} /></div>
      <div><label htmlFor="apellidos" className="text-sm font-medium">Apellidos</label><Input id="apellidos" className="mt-1 h-12" required value={apellidos} onChange={(e) => setApellidos(e.target.value)} /></div>
      <div><label htmlFor="nombres" className="text-sm font-medium">Nombres</label><Input id="nombres" className="mt-1 h-12" required value={nombres} onChange={(e) => setNombres(e.target.value)} /></div>
      <div><label htmlFor="nacimiento" className="text-sm font-medium">Fecha de nacimiento</label><Input id="nacimiento" type="date" className="mt-1 h-12" required value={nacimiento} onChange={(e) => setNacimiento(e.target.value)} /></div>
      <div><label htmlFor="negocio" className="text-sm font-medium">Negocio</label><Input id="negocio" className="mt-1 h-12" required value={negocio} onChange={(e) => setNegocio(e.target.value)} /></div>
      <div><label htmlFor="direccion" className="text-sm font-medium">Dirección</label><Input id="direccion" className="mt-1 h-12" required value={direccion} onChange={(e) => setDireccion(e.target.value)} /></div>
      <div><label htmlFor="referencia" className="text-sm font-medium">Referencia de dirección</label><Input id="referencia" className="mt-1 h-12" value={referencia} onChange={(e) => setReferencia(e.target.value)} /></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">{([{ label: "Foto del DNI", foto: fotoDni, set: setFotoDni, id: "foto-dni" }, { label: "Foto del negocio", foto: fotoNegocio, set: setFotoNegocio, id: "foto-negocio" }]).map((f) => <div key={f.id}><input id={f.id} className="hidden" type="file" accept="image/*" capture="environment" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { f.set(await leerFoto(file)); } catch (e) { toast.error(e instanceof Error ? e.message : "Error al leer la foto"); } }} /><Button type="button" variant="outline" className="h-12 w-full" onClick={() => document.getElementById(f.id)?.click()}><Camera /> {f.label}</Button>{f.foto && <img className="mt-2 h-36 w-full rounded-lg object-cover" src={f.foto} alt={f.label} />}</div>)}</div>
    <Button type="button" variant="outline" className="h-12 w-full" onClick={ubicacion}><MapPin /> {ubicado ? "Ubicación guardada" : "Usar mi ubicación"}</Button>
    <fieldset><legend className="mb-2 font-semibold">Referencia personal</legend><div className="grid gap-3 sm:grid-cols-3"><Input className="h-12" aria-label="Nombre de referencia" placeholder="Nombre" value={rn} onChange={(e) => setRn(e.target.value)} /><Input className="h-12" aria-label="Celular de referencia" placeholder="Celular" inputMode="tel" value={rc} onChange={(e) => setRc(e.target.value)} /><Input className="h-12" aria-label="Relación de referencia" placeholder="Relación" value={rr} onChange={(e) => setRr(e.target.value)} /></div></fieldset>
    <Button type="submit" className="h-12 w-full" disabled={duplicado}><Save /> Guardar cliente</Button>
  </form>;
}
