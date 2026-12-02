import { useState } from "react";
import { Paginacion, usePaginacion } from "@/components/paginacion";
import { ArrowLeft, Pencil, Plus, Power, Save, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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
  const [errores, setErrores] = useState<string[]>([]);
  const [aviso, setAviso] = useState("");
  const abrir = (p?: Producto) => {
    setDraft(p ? structuredClone(p) : nuevoProducto(`pr-${crypto.randomUUID()}`));
    setEditando(!!p);
    setErrores([]);
    setAviso("");
  };
  const campo = (key: "periodo" | "minCuotas" | "maxCuotas", text: string) =>
    setDraft((p) => (p ? { ...p, [key]: numero(text) } : p));
  const ordenar = () => setDraft((p) => (p ? { ...p, rangos: ordenarTramos(p.rangos) } : p));
  const guardar = () => {
    if (!draft) return;
    const es = validarProducto(draft, db.productos);
    setErrores(es);
    if (es.length) return;
    update((d) => guardarProductoEnDb(d, draft));
    toast.success(editando ? "Producto actualizado" : "Producto creado");
    setAviso(editando ? AVISO : "");
    setDraft(null);
  };
  const { visibles, props } = usePaginacion(db.productos.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
  if (draft)
    return (
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          guardar();
        }}
        className="space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            {editando ? `Editar producto: ${draft.nombre}` : "Nuevo producto"}
          </h2>
          <Button type="button" variant="outline" onClick={() => setDraft(null)}>
            <ArrowLeft /> Volver a productos
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="producto-nombre" className="mb-1 block text-sm font-medium">
              Nombre *
            </label>
            <Input
              id="producto-nombre"
              required
              autoFocus
              value={draft.nombre}
              onChange={(e) => setDraft({ ...draft, nombre: e.target.value })}
              className="h-12"
            />
          </div>
          {(
            [
              ["periodo", "Periodo (días) *"],
              ["minCuotas", "Cuotas mínimas *"],
              ["maxCuotas", "Cuotas máximas *"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label htmlFor={`producto-${key}`} className="mb-1 block text-sm font-medium">
                {label}
              </label>
              <Input
                id={`producto-${key}`}
                type="number"
                inputMode="numeric"
                required
                min="1"
                step="1"
                value={valor(draft[key])}
                onChange={(e) => campo(key, e.target.value)}
                className="h-12"
              />
            </div>
          ))}
          <div>
            <label htmlFor="producto-mora" className="mb-1 block text-sm font-medium">
              Tasa de mora anual (%)
            </label>
            <Input
              id="producto-mora"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={valor(moraAnual(draft.tasaMora))}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  tasaMora: moraDiaria(e.target.value ? Number(e.target.value) : 0),
                })
              }
              className="h-12"
            />
          </div>
          <div>
            <label htmlFor="producto-comision" className="mb-1 block text-sm font-medium">
              Comisión fija (S/)
            </label>
            <Input
              id="producto-comision"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={valor(draft.comisionFija)}
              onChange={(e) =>
                setDraft({ ...draft, comisionFija: e.target.value ? Number(e.target.value) : 0 })
              }
              className="h-12"
            />
          </div>
          <div>
            <label htmlFor="producto-activo" className="mb-1 block text-sm font-medium">
              Estado
            </label>
            <div className="flex h-12 items-center gap-3">
              <Switch
                id="producto-activo"
                checked={draft.activo}
                onCheckedChange={(activo) => setDraft({ ...draft, activo })}
              />
              <span className="text-sm">{draft.activo ? "Activo" : "Inactivo"}</span>
            </div>
          </div>
        </div>
        <section className="border-t pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold">
              Tarifario{" "}
              <span className="font-normal text-muted-foreground">
                ({draft.rangos.length} tramos)
              </span>
            </h3>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const hasta = Math.max(
                  0,
                  ...draft.rangos.map((r) => (Number.isFinite(r.max) ? r.max : 0)),
                );
                setDraft({
                  ...draft,
                  rangos: [
                    ...draft.rangos,
                    {
                      min: draft.rangos.length ? round2(hasta + 0.01) : 0,
                      max: round2(hasta + 1000),
                      tea: 0,
                    },
                  ],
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
                  <th className="relative w-12 p-3">
                    <span className="sr-only">Acciones</span>
                  </th>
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
                              rangos: draft.rangos.map((z, j) =>
                                j === idx
                                  ? {
                                      ...z,
                                      [key]: numero(e.target.value) / (key === "tea" ? 100 : 1),
                                    }
                                  : z,
                              ),
                            })
                          }
                        />
                      </td>
                    ))}
                    <td className="p-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        title="Quitar tramo"
                        aria-label={`Quitar tramo ${idx + 1}`}
                        onClick={() =>
                          setDraft({ ...draft, rangos: draft.rangos.filter((_, j) => j !== idx) })
                        }
                      >
                        <X />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!draft.rangos.length && (
              <p className="p-4 text-sm text-muted-foreground">Sin tramos.</p>
            )}
          </div>
        </section>
        {!!errores.length && (
          <div
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger"
          >
            <p className="mb-2 font-semibold">Revisa los siguientes datos:</p>
            <ul className="list-disc space-y-1 pl-5">
              {errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex flex-wrap gap-3 border-t pt-4">
          <Button type="submit" className="h-12">
            <Save /> Guardar producto
          </Button>
          <Button type="button" variant="outline" className="h-12" onClick={() => setDraft(null)}>
            Cancelar
          </Button>
        </div>
      </form>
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
                        update((d) => guardarProductoEnDb(d, { ...p, activo: !p.activo }));
                        toast.success(`Producto ${p.activo ? "desactivado" : "activado"}`);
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
    </div>
  );
}
