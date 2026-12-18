import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2, Camera, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Empty, PageHeader } from "@/components/bits";
import { ConfirmDialog, FormActions, irAlPrimerError, useGuardando, useSalirSinGuardar } from "@/components/interaccion";
import { Paginacion, usePaginacion } from "@/components/paginacion";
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
  const db = useDb();
  const search = Route.useSearch();
  const [tab, setTab] = useState(search.tab ?? "Negocio");
  const [nombre, setNombre] = useState(db.negocio.nombre);
  const [tel, setTel] = useState(db.negocio.telefono);
  const [logo, setLogo] = useState(db.negocio.logo);
  const [pct, setPct] = useState(String(db.negocio.renovacionMinPct ?? 30));
  const [negTocados, setNegTocados] = useState<Set<string>>(() => new Set());
  const [negEnviado, setNegEnviado] = useState(false);
  const [fecha, setFecha] = useState("");
  const [feriado, setFeriado] = useState("");
  const [confirmarReset, setConfirmarReset] = useState(false);

  const negDirty =
    tab === "Negocio" &&
    (nombre !== db.negocio.nombre || tel !== db.negocio.telefono || logo !== db.negocio.logo || pct !== String(db.negocio.renovacionMinPct ?? 30));
  const salida = useSalirSinGuardar(negDirty);
  const { guardando, ejecutar } = useGuardando();

  const feriados = usePaginacion(db.feriados.slice().sort((a, b) => b.fecha.localeCompare(a.fecha)));
  const pctNum = Number(pct);
  const errNombre = !nombre.trim() ? "Ingresa el nombre del negocio" : undefined;
  const errPct = pct === "" || !Number.isFinite(pctNum) || pctNum < 0 || pctNum > 100 ? "El desembolso mínimo debe estar entre 0 y 100%" : undefined;
  const verErrNombre = negEnviado || negTocados.has("negocio-nombre") ? errNombre : undefined;
  const verErrPct = negEnviado || negTocados.has("negocio-renov") ? errPct : undefined;

  const resetNegocio = () => {
    setNombre(db.negocio.nombre);
    setTel(db.negocio.telefono);
    setLogo(db.negocio.logo);
    setPct(String(db.negocio.renovacionMinPct ?? 30));
    setNegTocados(new Set());
    setNegEnviado(false);
  };

  const guardar = () => {
    setNegEnviado(true);
    if (errNombre || errPct) {
      toast.error("Revisa los campos marcados");
      irAlPrimerError();
      return;
    }
    ejecutar(() => {
      update((d) => {
        d.negocio = { nombre: nombre.trim(), telefono: tel.trim(), logo, renovacionMinPct: pctNum };
      });
      setNegEnviado(false);
      setNegTocados(new Set());
      toast.success("Configuración guardada");
    });
  };

  return (
    <>
      <PageHeader title="Configuración" />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="tablist">
        {TABS.map((t) => (
          <Button role="tab" aria-selected={tab === t} key={t} variant={tab === t ? "default" : "outline"} onClick={() => (t === tab ? undefined : salida.pedir(() => setTab(t)))}>
            {t}
          </Button>
        ))}
      </div>
      {tab === "Negocio" && (
        <form
          noValidate
          onBlurCapture={(e) => {
            const id = (e.target as HTMLElement).id;
            if (id && !negTocados.has(id)) setNegTocados((s) => new Set(s).add(id));
          }}
          onSubmit={(e) => {
            e.preventDefault();
            guardar();
          }}
          className="max-w-lg space-y-4"
        >
          <div>
            <label htmlFor="negocio-nombre" className="mb-1 block text-sm font-medium">
              Nombre del negocio <span className="text-danger">*</span>
            </label>
            <Input id="negocio-nombre" aria-invalid={!!verErrNombre} className="h-12" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            {verErrNombre && <p className="mt-1 text-xs text-danger">{verErrNombre}</p>}
          </div>
          <div>
            <label htmlFor="negocio-tel" className="mb-1 block text-sm font-medium">Teléfono</label>
            <Input id="negocio-tel" inputMode="tel" className="h-12" value={tel} onChange={(e) => setTel(e.target.value)} />
          </div>
          <div>
            <label htmlFor="negocio-renov" className="mb-1 block text-sm font-medium">
              Desembolso mínimo en renovación (% de la deuda) <span className="text-danger">*</span>
            </label>
            <Input id="negocio-renov" aria-invalid={!!verErrPct} inputMode="decimal" className="h-12" value={pct} onChange={(e) => setPct(e.target.value.replace(/[^\d.]/g, ""))} />
            {verErrPct && <p className="mt-1 text-xs text-danger">{verErrPct}</p>}
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Logo</p>
            <img src={logo ?? "/favicon.svg"} alt="Logo del negocio" className="mb-2 size-20 rounded-lg object-contain" />
            <input type="file" id="logo" className="hidden" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setLogo(await leerFoto(f)); } catch (er) { toast.error(er instanceof Error ? er.message : "No se pudo cargar el logo"); } }} />
            <Button type="button" variant="outline" onClick={() => document.getElementById("logo")?.click()}><Camera /> Cambiar logo</Button>
          </div>
          <FormActions onCancel={() => salida.pedir(resetNegocio)} guardando={guardando} label="Guardar cambios" disabled={!negDirty} />
        </form>
      )}
      {tab === "Productos" && <ProductosMantenimiento />}
      {tab === "Perfiles" && <PerfilesConfig />}
      {tab === "Feriados" && (
        <div className="grid gap-5 sm:grid-cols-[300px_1fr]">
          <Calendar mode="single" selected={fecha ? new Date(fecha + "T12:00:00") : undefined} onSelect={(d) => d && setFecha(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`)} defaultMonth={new Date("2026-12-01T12:00:00")} />
          <div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input aria-label="Fecha del feriado" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              <Input aria-label="Nombre del feriado" placeholder="Nombre del feriado" value={feriado} onChange={(e) => setFeriado(e.target.value)} />
            </div>
            <Button className="my-3" disabled={!fecha || !feriado.trim()} onClick={() => { update((d) => { d.feriados = d.feriados.filter((f) => f.fecha !== fecha); d.feriados.push({ fecha, nombre: feriado.trim() }); }); setFeriado(""); toast.success("Feriado agregado"); }}>
              <Plus /> Agregar feriado
            </Button>
            {db.feriados.length === 0 ? (
              <Empty text="Aún no hay feriados registrados" />
            ) : (
              <>
                <div className="divide-y">{feriados.visibles.map((f) => <div className="flex items-center justify-between gap-2 py-3 text-sm" key={f.fecha}><span>{fmtDate(f.fecha)} · {f.nombre}</span><Button variant="ghost" size="icon" aria-label={`Eliminar ${f.nombre}`} onClick={() => { update((d) => { d.feriados = d.feriados.filter((x) => x.fecha !== f.fecha); }); toast.success("Feriado eliminado"); }}><Trash2 /></Button></div>)}</div>
                <Paginacion {...feriados.props} />
              </>
            )}
          </div>
        </div>
      )}
      {tab === "Usuarios" && <UsuariosConfig key={`${search.dni}-${search.ver}`} dni={search.dni} ver={search.ver} />}
      <div className="mt-10 border-t pt-4">
        <Button variant="outline" onClick={() => setConfirmarReset(true)}><RotateCcw /> Restablecer demostración</Button>
      </div>
      <ConfirmDialog
        open={confirmarReset}
        onCancel={() => setConfirmarReset(false)}
        title="¿Restablecer todos los datos de demostración?"
        description="Se perderán los cambios guardados en el navegador y se restaurará la semilla inicial."
        confirmLabel="Restablecer"
        destructive
        onConfirm={() => {
          reiniciarDemo();
          window.location.reload();
        }}
      />
      {salida.dialogo}
    </>
  );
}
