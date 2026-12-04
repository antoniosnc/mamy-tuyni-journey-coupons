import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { FilePlus2, KeyRound, MapPin, Pencil, Phone, Power, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Card, ClasBadge, EstadoBadge, Field, Money } from "@/components/bits";
import { ConfirmDialog } from "@/components/interaccion";
import { update, useDb, useSesion } from "@/lib/store";
import { infoCredito, nombreRec } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { creditosVisibles } from "@/lib/demo-access";
import { atrasoCliente, bloqueoDesactivar } from "@/lib/clientes";
import { usuarioCliente } from "@/lib/usuarios";
import type { Cliente } from "@/lib/types";

export function ClienteFicha({ c, perfil }: { c: Cliente; perfil: "p" | "r" }) {
  const db = useDb();
  const sesion = useSesion();
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const [confirmarDesactivar, setConfirmarDesactivar] = useState(false);
  const creditos = creditosVisibles(db, sesion).filter((x) => x.clienteId === c.id);
  const usuario = usuarioCliente(db, c.id);
  const bloqueo = bloqueoDesactivar(db, c.id);
  const toggle = () => {
    if (c.activo && bloqueo) { toast.error(bloqueo); return; }
    if (c.activo) { setConfirmarDesactivar(true); return; }
    update((d) => { const x = d.clientes.find((k) => k.id === c.id); if (x) x.activo = true; });
    toast.success("Cliente activado");
  };
  const fotos = [
    { src: c.fotoDni, alt: "DNI anverso" },
    { src: c.fotoDniReverso, alt: "DNI reverso" },
    { src: c.fotoNegocio, alt: `Negocio: ${c.negocio || "sin nombre"}` },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{c.apellidos}, {c.nombres}</h1>
            <p className="text-sm text-muted-foreground">DNI {c.dni} · {atrasoCliente(db, c.id)} días de atraso</p>
          </div>
          <div className="flex flex-wrap items-center gap-2"><ClasBadge c={c.clasificacion} /><Badge variant={c.activo ? "default" : "outline"}>{c.activo ? "Activo" : "Inactivo"}</Badge></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to={perfil === "p" ? "/p/clientes/$id/editar" : "/r/clientes/$id/editar"} params={{ id: c.id }}><Pencil /> Editar</Link></Button>
          {c.activo && <Button asChild><Link to={perfil === "p" ? "/p/nuevo-credito" : "/r/proponer"} search={{ cliente: c.id }}><FilePlus2 /> Nuevo crédito</Link></Button>}
          {perfil === "p" && <Button variant="outline" onClick={toggle} title={c.activo ? bloqueo ?? undefined : undefined}><Power /> {c.activo ? "Desactivar" : "Activar"}</Button>}
          {perfil === "p" && (usuario
            ? <Button asChild variant="outline"><Link to="/p/configuracion" search={{ tab: "Usuarios", ver: usuario.id }}><UserRound /> Ver usuario</Link></Button>
            : <Button asChild variant="outline"><Link to="/p/configuracion" search={{ tab: "Usuarios", dni: c.dni }}><KeyRound /> Crear acceso al portal</Link></Button>)}
        </div>
        {perfil === "p" && c.activo && bloqueo && <p className="mt-2 text-xs text-muted-foreground">{bloqueo}.</p>}
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Apellidos">{c.apellidos}</Field><Field label="Nombres">{c.nombres}</Field><Field label="Fecha de nacimiento">{fmtDate(c.nacimiento)}</Field>
          <Field label="Celular"><a className="text-primary" href={`tel:${c.celular}`}>{c.celular}</a></Field><Field label="Negocio">{c.negocio || "—"}</Field><Field label="Dirección">{c.direccion}</Field>
          <Field label="Referencia">{c.referencia || "—"}</Field><Field label="Registrado por">{c.registradoPor ? nombreRec(db, c.registradoPor) : "Prestamista"}</Field>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        {fotos.map((f) => (
          <Card key={f.alt}>
            <p className="mb-2 text-sm font-semibold">{f.alt.startsWith("Negocio") ? "Foto del negocio" : f.alt}</p>
            {f.src ? <button type="button" className="block w-full" onClick={() => setZoom({ src: f.src as string, alt: f.alt })} aria-label={`Ampliar ${f.alt}`}><img src={f.src} alt={f.alt} loading="lazy" className="aspect-[1.58] w-full rounded-xl object-cover" /></button> : <p className="text-sm text-muted-foreground">Sin foto</p>}
          </Card>
        ))}
      </div>
      <Card>
        <p className="mb-2 text-sm font-semibold">Ubicación <span className="font-normal text-muted-foreground">({c.lat}, {c.lng})</span></p>
        <iframe title="Mapa del cliente" loading="lazy" className="aspect-[2.4] w-full rounded-xl border" src={`https://www.openstreetmap.org/export/embed.html?bbox=${c.lng - 0.005},${c.lat - 0.004},${c.lng + 0.005},${c.lat + 0.004}&marker=${c.lat},${c.lng}`} />
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary"><MapPin className="size-4" /> Cómo llegar</a>
      </Card>
      <Card>
        <p className="mb-2 font-semibold">Referencias personales</p>
        {c.referencias.length === 0 ? <p className="text-sm text-muted-foreground">Sin referencias</p> : c.referencias.map((r, i) => (
          <div key={i} className="flex items-center justify-between gap-3 border-b py-2 text-sm last:border-0"><span className="min-w-0 truncate">{r.nombre} · {r.relacion}</span><a href={`tel:${r.celular}`} className="flex shrink-0 items-center gap-1 text-primary"><Phone className="size-3.5" />{r.celular}</a></div>
        ))}
      </Card>
      <Card>
        <p className="mb-2 font-semibold">Créditos ({creditos.length})</p>
        {creditos.length === 0 && <p className="text-sm text-muted-foreground">Sin créditos</p>}
        <div className="divide-y">
          {creditos.map((k) => {
            const i = infoCredito(db, k);
            const body = (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 text-sm">
                <div className="min-w-0"><p className="font-semibold">{k.id} · {i.p.nombre}</p><p className="truncate text-muted-foreground">Monto <Money v={k.monto} /> · Saldo <Money v={i.saldo} /> · Recuperador: {nombreRec(db, k.recuperadorId)}</p></div>
                <EstadoBadge e={k.estado} />
              </div>
            );
            return perfil === "p" ? <Link key={k.id} to="/p/creditos/$id" params={{ id: k.id }} className="block hover:bg-muted/40">{body}</Link> : <div key={k.id}>{body}</div>;
          })}
        </div>
      </Card>
      <Dialog open={!!zoom} onOpenChange={(o) => !o && setZoom(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{zoom?.alt}</DialogTitle>
          {zoom && <img src={zoom.src} alt={zoom.alt} className="max-h-[75vh] w-full rounded-lg object-contain" />}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmarDesactivar}
        onCancel={() => setConfirmarDesactivar(false)}
        title={`¿Desactivar al cliente ${c.nombres} ${c.apellidos}?`}
        description="El cliente dejará de aparecer al crear nuevos créditos, pero su historial se conserva."
        confirmLabel="Desactivar"
        destructive
        onConfirm={() => {
          update((d) => { const x = d.clientes.find((k) => k.id === c.id); if (x) x.activo = false; });
          toast.success("Cliente desactivado");
          setConfirmarDesactivar(false);
        }}
      />
    </div>
  );
}
