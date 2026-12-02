import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Save, Plus, Trash2, Camera, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { PageHeader } from "@/components/bits";
import { ProductosMantenimiento } from "@/components/productos-mantenimiento";
import { PerfilesConfig } from "@/components/perfiles-config";
import { UsuariosConfig } from "@/components/usuarios-config";
import { useDb, update, reiniciarDemo } from "@/lib/store";
import { fmtDate } from "@/lib/finance";
import { leerFoto } from "@/lib/files";
import { pageHead } from "@/lib/head";
const TABS = ["Negocio", "Productos", "Feriados", "Usuarios", "Perfiles"];
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
export const Route = createFileRoute("/p/configuracion")({
  head: () => pageHead("Configuración", "Negocio, productos, tasas, feriados y recuperadores."),
  validateSearch: (s: Record<string, unknown>): { tab?: string | undefined; dni?: string | undefined; ver?: string | undefined } => ({ tab: TABS.includes(String(s["tab"])) ? String(s["tab"]) : undefined, dni: str(s["dni"]), ver: str(s["ver"]) }),
  component: Configuracion,
});
function Configuracion() {
  const db = useDb(); const search = Route.useSearch(); const [tab, setTab] = useState(search.tab ?? "Negocio"); const [nombre, setNombre] = useState(db.negocio.nombre); const [tel, setTel] = useState(db.negocio.telefono); const [logo, setLogo] = useState(db.negocio.logo);
  const [fecha, setFecha] = useState(""); const [feriado, setFeriado] = useState(""); const [usuario, setUsuario] = useState(""); const [cel, setCel] = useState(""); const [rn, setRn] = useState("");
  const guardar = () => { update((d) => { d.negocio = { nombre: nombre.trim() || "MamyTuyni", telefono: tel, logo }; }); toast.success("Configuración guardada"); };
  return <><PageHeader title="Configuración" actions={tab === "Negocio" ? <Button onClick={guardar}><Save /> Guardar cambios</Button> : undefined} /><div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist">{TABS.map((t) => <Button role="tab" aria-selected={tab === t} key={t} variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)}>{t}</Button>)}</div>
    {tab === "Negocio" && <div className="max-w-lg space-y-4"><div><label htmlFor="negocio-nombre" className="mb-1 block text-sm font-medium">Nombre del negocio</label><Input id="negocio-nombre" className="h-12" value={nombre} onChange={(e) => setNombre(e.target.value)} /></div><div><label htmlFor="negocio-tel" className="mb-1 block text-sm font-medium">Teléfono</label><Input id="negocio-tel" className="h-12" value={tel} onChange={(e) => setTel(e.target.value)} /></div><div><p className="mb-2 text-sm font-medium">Logo</p><img src={logo ?? "/favicon.svg"} alt="Logo del negocio" className="mb-2 size-20 rounded-lg object-contain" /><input type="file" id="logo" className="hidden" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setLogo(await leerFoto(f)); } catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo cargar el logo"); } }} /><Button variant="outline" onClick={() => document.getElementById("logo")?.click()}><Camera /> Cambiar logo</Button></div></div>}
    {tab === "Productos" && <ProductosMantenimiento />}
    {tab === "Perfiles" && <PerfilesConfig />}
    {tab === "Feriados" && <div className="grid gap-5 sm:grid-cols-[300px_1fr]"><Calendar mode="single" selected={fecha ? new Date(fecha + "T12:00:00") : undefined} onSelect={(d) => d && setFecha(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)} defaultMonth={new Date("2026-12-01T12:00:00")} /><div><div className="grid gap-2 sm:grid-cols-2"><Input aria-label="Fecha del feriado" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /><Input aria-label="Nombre del feriado" placeholder="Nombre del feriado" value={feriado} onChange={(e) => setFeriado(e.target.value)} /></div><Button className="my-3" disabled={!fecha || !feriado.trim()} onClick={() => { update((d) => { d.feriados = d.feriados.filter((f) => f.fecha !== fecha); d.feriados.push({ fecha, nombre: feriado.trim() }); }); setFeriado(""); toast.success("Feriado agregado"); }}><Plus /> Agregar feriado</Button><div className="divide-y">{db.feriados.slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).map((f) => <div className="flex items-center justify-between gap-2 py-3 text-sm" key={f.fecha}><span>{fmtDate(f.fecha)} · {f.nombre}</span><Button variant="ghost" size="icon" aria-label={`Eliminar ${f.nombre}`} onClick={() => update((d) => { d.feriados = d.feriados.filter((x) => x.fecha !== f.fecha); })}><Trash2 /></Button></div>)}</div></div></div>}
    {tab === "Usuarios" && <div className="space-y-4"><h2 className="font-bold">Recuperadores</h2><div className="divide-y rounded-lg border bg-card">{db.recuperadores.map((r) => <div key={r.id} className="flex items-center justify-between gap-3 p-4"><div><p className="font-semibold">{r.nombre}</p><p className="text-xs text-muted-foreground">{r.usuario} · {r.celular}</p></div><Switch checked={r.activo} aria-label={`Activar ${r.nombre}`} onCheckedChange={(v) => { update((d) => { const rec = d.recuperadores.find((x) => x.id === r.id); if (rec) rec.activo = v; }); toast.success(v ? "Recuperador activado" : "Recuperador desactivado"); }} /></div>)}</div><h2 className="pt-3 font-bold">Crear recuperador</h2><div className="grid gap-2 sm:grid-cols-3"><Input aria-label="Nombre del recuperador" placeholder="Nombres y apellidos" value={rn} onChange={(e) => setRn(e.target.value)} /><Input aria-label="Usuario del recuperador" placeholder="Usuario" value={usuario} onChange={(e) => setUsuario(e.target.value)} /><Input aria-label="Celular del recuperador" placeholder="Celular" inputMode="tel" value={cel} onChange={(e) => setCel(e.target.value)} /></div><Button disabled={!rn.trim() || !usuario.trim() || !/^9\d{8}$/.test(cel) || db.recuperadores.some((r) => r.usuario === usuario)} onClick={() => { update((d) => d.recuperadores.push({ id: `r${Date.now()}`, nombre: rn, usuario, celular: cel, activo: true })); setRn(""); setUsuario(""); setCel(""); toast.success("Recuperador creado"); }}><Plus /> Crear recuperador</Button><div className="pt-4"><UsuariosConfig key={`${search.dni}-${search.ver}`} dni={search.dni} ver={search.ver} /></div></div>}
    <div className="mt-10 border-t pt-4"><Button variant="outline" onClick={() => { if (window.confirm("¿Restablecer todos los datos de demostración?")) { reiniciarDemo(); window.location.reload(); } }}><RotateCcw /> Restablecer demostración</Button></div>
  </>;
}
