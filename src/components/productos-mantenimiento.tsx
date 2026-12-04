import { useRef, useState } from "react";
import { Paginacion, usePaginacion } from "@/components/paginacion";
import { Pencil, Plus, Power, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { BarraInterna, ConfirmDialog, FormActions, irAlPrimerError, useGuardando, useSalirSinGuardar } from "@/components/interaccion";
import { useDb, update } from "@/lib/store";
import { fmtMoney, round2 } from "@/lib/finance";
import {
  guardarProductoEnDb,
  moraAnual,
  moraDiaria,
  nuevoProducto,
  ordenarTramos,
  validarProducto,
} from "@/lib/productos";
import type { Producto } from "@/lib/types";

const AVISO =
  "Los cambios solo aplican a créditos nuevos; los créditos existentes conservan sus condiciones.";
const valor = (n: number) => (Number.isFinite(n) ? n : "");
const numero = (s: string) => (s.trim() ? Number(s) : Number.NaN);

export function ProductosMantenimiento() {
  const db = useDb();
  const [draft, setDraft] = useState<Producto | null>(null);
  const [editando, setEditando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [toggleTarget, setToggleTarget] = useState<Producto | null>(null);
  const abrir = (p?: Producto) => {
    setDraft(p ? structuredClone(p) : nuevoProducto(`pr-${crypto.randomUUID()}`));
    setEditando(!!p);
    setAviso("");
  };
  const { visibles, props } = usePaginacion(db.productos.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
  if (draft)
    return (
      <ProductoForm
        key={draft.id}
        inicial={draft}
        editando={editando}
        onCancel={() => setDraft(null)}
        onSaved={() => {
          setAviso(editando ? AVISO : "");
          setDraft(null);
        }}
      />
    );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Productos</h2>
        <Button onClick={() => abrir()}>
          <Plus /> Nuevo producto
        </Button>
      </div>
      {aviso && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <p>{aviso}</p>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[1050px] text-sm">
          <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
            <tr>
              {[
                "Nombre",
                "Periodo (días)",
                "Cuotas mín.",
                "Cuotas máx.",
                "Mora anual (%)",
                "Comisión fija",
                "Tramos",
                "Estado",
                "Acciones",
              ].map((s) => (
                <th className="p-3" key={s}>
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {visibles.map((p) => (
              <tr key={p.id} className="hover:bg-muted/30">
                <td className="p-3 font-semibold">{p.nombre}</td>
                <td className="p-3">{p.periodo}</td>
                <td className="p-3">{p.minCuotas}</td>
                <td className="p-3">{p.maxCuotas}</td>
                <td className="p-3">
                  {moraAnual(p.tasaMora).toLocaleString("es-PE", { maximumFractionDigits: 4 })}%
                </td>
                <td className="whitespace-nowrap p-3">{fmtMoney(p.comisionFija)}</td>
                <td className="p-3">{p.rangos.length}</td>
                <td className="p-3">
                  <span className={p.activo ? "font-medium text-success" : "text-muted-foreground"}>
                    {p.activo ? "Activo" : "Inactivo"}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Editar ${p.nombre}`}
                      onClick={() => abrir(p)}
                    >
                      <Pencil /> Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`${p.activo ? "Desactivar" : "Activar"} ${p.nombre}`}
                      onClick={() => {
                        if (p.activo) { setToggleTarget(p); return; }
                        update((d) => guardarProductoEnDb(d, { ...p, activo: true }));
                        toast.success("Producto activado");
                      }}
                    >
                      <Power /> {p.activo ? "Desactivar" : "Activar"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginacion {...props} />
      <ConfirmDialog
        open={!!toggleTarget}
        onCancel={() => setToggleTarget(null)}
        title={`¿Desactivar el producto ${toggleTarget?.nombre}?`}
        description="Dejará de aparecer al crear nuevos créditos, pero los créditos existentes conservan sus condiciones."
        confirmLabel="Desactivar"
        destructive
        onConfirm={() => {
          if (!toggleTarget) return;
          update((d) => guardarProductoEnDb(d, { ...toggleTarget, activo: false }));
          toast.success("Producto desactivado");
          setToggleTarget(null);
        }}
      />
    </div>
  );
}

function ProductoForm({
  inicial,
  editando,
  onCancel,
  onSaved,
}: {
  inicial: Producto;
  editando: boolean;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const db = useDb();
  const [draft, setDraft] = useState<Producto>(() => structuredClone(inicial));
  const [enviado, setEnviado] = useState(false);
  const [tocados, setTocados] = useState<Set<string>>(() => new Set());
  const original = useRef(JSON.stringify(inicial));
  const dirty = JSON.stringify(draft) !== original.current;
  const salida = useSalirSinGuardar(dirty);
  const { guardando, ejecutar } = useGuardando();

  const campo = (key: "periodo" | "minCuotas" | "maxCuotas", text: string) =>
    setDraft((p) => ({ ...p, [key]: numero(text) }));
  const ordenar = () => setDraft((p) => ({ ...p, rangos: ordenarTramos(p.rangos) }));

  const nombreNorm = draft.nombre.trim().toLocaleLowerCase("es-PE");
  const campoErr = {
    nombre: !nombreNorm
      ? "El nombre es obligatorio."
      : db.productos.some((x) => x.id !== draft.id && x.nombre.trim().toLocaleLowerCase("es-PE") === nombreNorm)
        ? "Ya existe un producto con ese nombre."
        : undefined,
    periodo: !Number.isInteger(draft.periodo) || draft.periodo <= 0 ? "El periodo debe ser un número entero mayor que 0." : undefined,
    minCuotas:
      !Number.isInteger(draft.minCuotas) || draft.minCuotas < 1
        ? "Las cuotas mínimas deben ser un número entero mayor que 0."
        : draft.minCuotas > draft.maxCuotas
          ? "Las cuotas mínimas no pueden ser mayores que las máximas."
          : undefined,
    maxCuotas: !Number.isInteger(draft.maxCuotas) || draft.maxCuotas < 1 ? "Las cuotas máximas deben ser un número entero mayor que 0." : undefined,
    mora: !Number.isFinite(draft.tasaMora) || draft.tasaMora < 0 ? "La tasa de mora anual debe ser mayor o igual que 0." : undefined,
    comision: !Number.isFinite(draft.comisionFija) || draft.comisionFija < 0 ? "La comisión fija debe ser mayor o igual que 0." : undefined,
  };
  const err = (k: keyof typeof campoErr) => (enviado || tocados.has(k) ? campoErr[k] : undefined);
  const todosErrores = validarProducto(draft, db.productos);
  const mensajesCampo = new Set(Object.values(campoErr).filter(Boolean));
  const erroresTarifario = enviado ? todosErrores.filter((m) => !mensajesCampo.has(m)) : [];

  const guardar = () => {
    setEnviado(true);
    if (todosErrores.length) {
      toast.error("Revisa los campos marcados");
      irAlPrimerError();
      return;
    }
    ejecutar(() => {
      update((d) => guardarProductoEnDb(d, draft));
      toast.success(editando ? "Producto actualizado" : "Producto creado");
      salida.permitir();
      onSaved();
    });
  };

  return (
    <form
      noValidate
      onBlurCapture={(e) => {
        const id = (e.target as HTMLElement).id.replace(/^producto-/, "");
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
        migas={[{ label: "Configuración" }, { label: "Productos" }, { label: editando ? "Editar" : "Nuevo" }]}
      />
      <h2 className="text-xl font-bold">{editando ? `Editar producto: ${draft.nombre}` : "Nuevo producto"}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-3">
          <label htmlFor="producto-nombre" className="mb-1 block text-sm font-medium">
            Nombre <span className="text-danger">*</span>
          </label>
          <Input id="producto-nombre" required autoFocus aria-invalid={!!err("nombre")} value={draft.nombre} onChange={(e) => setDraft({ ...draft, nombre: e.target.value })} className="h-12" />
          {err("nombre") && <p className="mt-1 text-xs text-danger">{err("nombre")}</p>}
        </div>
        {(
          [
            ["periodo", "Periodo (días)"],
            ["minCuotas", "Cuotas mínimas"],
            ["maxCuotas", "Cuotas máximas"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <label htmlFor={`producto-${key}`} className="mb-1 block text-sm font-medium">
              {label} <span className="text-danger">*</span>
            </label>
            <Input
              id={`producto-${key}`}
              type="number"
              inputMode="numeric"
              required
              min="1"
              step="1"
              aria-invalid={!!err(key)}
              value={valor(draft[key])}
              onChange={(e) => campo(key, e.target.value)}
              className="h-12"
            />
            {err(key) && <p className="mt-1 text-xs text-danger">{err(key)}</p>}
          </div>
        ))}
        <div>
          <label htmlFor="producto-mora" className="mb-1 block text-sm font-medium">Tasa de mora anual (%)</label>
          <Input
            id="producto-mora"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            aria-invalid={!!err("mora")}
            value={valor(moraAnual(draft.tasaMora))}
            onChange={(e) => setDraft({ ...draft, tasaMora: moraDiaria(e.target.value ? Number(e.target.value) : 0) })}
            className="h-12"
          />
          {err("mora") && <p className="mt-1 text-xs text-danger">{err("mora")}</p>}
        </div>
        <div>
          <label htmlFor="producto-comision" className="mb-1 block text-sm font-medium">Comisión fija (S/)</label>
          <Input
            id="producto-comision"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            aria-invalid={!!err("comision")}
            value={valor(draft.comisionFija)}
            onChange={(e) => setDraft({ ...draft, comisionFija: e.target.value ? Number(e.target.value) : 0 })}
            className="h-12"
          />
          {err("comision") && <p className="mt-1 text-xs text-danger">{err("comision")}</p>}
        </div>
        <div>
          <label htmlFor="producto-activo" className="mb-1 block text-sm font-medium">Estado</label>
          <div className="flex h-12 items-center gap-3">
            <Switch id="producto-activo" checked={draft.activo} onCheckedChange={(activo) => setDraft({ ...draft, activo })} />
            <span className="text-sm">{draft.activo ? "Activo" : "Inactivo"}</span>
          </div>
        </div>
      </div>
      <section className="border-t pt-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold">
            Tarifario <span className="font-normal text-muted-foreground">({draft.rangos.length} tramos)</span>
          </h3>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              const hasta = Math.max(0, ...draft.rangos.map((r) => (Number.isFinite(r.max) ? r.max : 0)));
              setDraft({
                ...draft,
                rangos: [...draft.rangos, { min: draft.rangos.length ? round2(hasta + 0.01) : 0, max: round2(hasta + 1000), tea: 0 }],
              });
            }}
          >
            <Plus /> Agregar tramo
          </Button>
        </div>
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-muted/60 text-left">
              <tr>
                <th className="p-3">Monto desde (S/)</th>
                <th className="p-3">Monto hasta (S/)</th>
                <th className="p-3">TEA (%)</th>
                <th className="relative w-12 p-3"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {draft.rangos.map((r, idx) => (
                <tr key={idx}>
                  {(["min", "max", "tea"] as const).map((key) => (
                    <td className="p-2 sm:p-3" key={key}>
                      <Input
                        aria-label={`Tramo ${idx + 1}: ${key === "min" ? "monto desde" : key === "max" ? "monto hasta" : "TEA"}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        className="h-11"
                        value={valor(key === "tea" ? Number((r.tea * 100).toFixed(8)) : r[key])}
                        onBlur={key !== "tea" ? ordenar : undefined}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            rangos: draft.rangos.map((z, j) => (j === idx ? { ...z, [key]: numero(e.target.value) / (key === "tea" ? 100 : 1) } : z)),
                          })
                        }
                      />
                    </td>
                  ))}
                  <td className="p-2">
                    <Button type="button" variant="ghost" size="icon" title="Quitar tramo" aria-label={`Quitar tramo ${idx + 1}`} onClick={() => setDraft({ ...draft, rangos: draft.rangos.filter((_, j) => j !== idx) })}>
                      <X />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!draft.rangos.length && <p className="p-4 text-sm text-muted-foreground">Sin tramos.</p>}
        </div>
      </section>
      {!!erroresTarifario.length && (
        <div role="alert" data-error="true" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          <p className="mb-2 font-semibold">Revisa los tramos del tarifario:</p>
          <ul className="list-disc space-y-1 pl-5">
            {erroresTarifario.map((e) => <li key={e}>{e}</li>)}
          </ul>
        </div>
      )}
      <FormActions onCancel={() => salida.pedir(onCancel)} guardando={guardando} label="Guardar producto" />
      {salida.dialogo}
    </form>
  );
}
