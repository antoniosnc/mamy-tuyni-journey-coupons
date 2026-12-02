import { Link } from "@tanstack/react-router";
import { MapPin, Phone } from "lucide-react";
import { Card, ClasBadge, EstadoBadge, Field, Money } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { infoCredito, nombreRec, producto } from "@/lib/actions";
import { fmtDate } from "@/lib/finance";
import { creditosVisibles } from "@/lib/demo-access";
import type { Cliente } from "@/lib/types";

export function DniCard({ c }: { c: Cliente }) {
  return (
    <div className="aspect-[1.58] rounded-xl border bg-linear-to-br from-accent to-card p-3 text-[10px] leading-tight shadow-xs">
      <p className="font-bold tracking-wide text-primary">REPÚBLICA DEL PERÚ · DNI</p>
      <div className="mt-2 flex gap-3">
        <div className="grid size-14 shrink-0 place-items-center rounded-md bg-muted text-lg font-bold text-muted-foreground">{c.nombres[0]}{c.apellidos[0]}</div>
        <div className="min-w-0 space-y-0.5"><p className="font-semibold">{c.apellidos.toUpperCase()}</p><p>{c.nombres.toUpperCase()}</p><p className="text-muted-foreground">Nac. {fmtDate(c.nacimiento)}</p><p className="font-mono text-sm font-bold">{c.dni}</p></div>
      </div>
    </div>
  );
}

export function ClienteFicha({ c, creditoLink }: { c: Cliente; creditoLink: boolean }) {
  const db = useDb();
  const sesion = useSesion();
  const creditos = creditosVisibles(db, sesion).filter((x) => x.clienteId === c.id);
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0"><h1 className="text-2xl font-bold">{c.apellidos}, {c.nombres}</h1><p className="text-sm text-muted-foreground">DNI {c.dni}</p></div>
          <ClasBadge c={c.clasificacion} />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Apellidos">{c.apellidos}</Field><Field label="Nombres">{c.nombres}</Field><Field label="Fecha de nacimiento">{fmtDate(c.nacimiento)}</Field>
          <Field label="Celular"><a className="text-primary" href={`tel:${c.celular}`}>{c.celular}</a></Field><Field label="Negocio">{c.negocio}</Field><Field label="Dirección">{c.direccion}</Field>
          <Field label="Referencia">{c.referencia}</Field>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="mb-2 text-sm font-semibold">Foto del DNI</p>{c.fotoDni ? <img src={c.fotoDni} alt="DNI del cliente" className="aspect-[1.58] w-full rounded-xl object-cover" /> : <DniCard c={c} />}</Card>
        <Card><p className="mb-2 text-sm font-semibold">Foto del negocio</p>{c.fotoNegocio ? <img src={c.fotoNegocio} alt={`Negocio: ${c.negocio}`} loading="lazy" className="aspect-[1.58] w-full rounded-xl object-cover" /> : <p className="text-sm text-muted-foreground">Sin foto</p>}</Card>
        <Card>
          <p className="mb-2 text-sm font-semibold">Ubicación</p>
          <iframe title="Mapa del cliente" loading="lazy" className="aspect-[1.58] w-full rounded-xl border" src={`https://www.openstreetmap.org/export/embed.html?bbox=${c.lng - 0.005},${c.lat - 0.004},${c.lng + 0.005},${c.lat + 0.004}&marker=${c.lat},${c.lng}`} />
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-primary"><MapPin className="size-4" /> Cómo llegar</a>
        </Card>
      </div>
      <Card>
        <p className="mb-2 font-semibold">Referencias personales</p>
        {c.referencias.length === 0 ? <p className="text-sm text-muted-foreground">Sin referencias</p> : c.referencias.map((r) => (
          <div key={r.nombre} className="flex items-center justify-between gap-3 border-b py-2 text-sm last:border-0"><span className="min-w-0 truncate">{r.nombre} · {r.relacion}</span><a href={`tel:${r.celular}`} className="flex shrink-0 items-center gap-1 text-primary"><Phone className="size-3.5" />{r.celular}</a></div>
        ))}
      </Card>
      <Card>
        <p className="mb-2 font-semibold">Créditos ({creditos.length})</p>
        <div className="divide-y">
          {creditos.map((k) => {
            const i = infoCredito(db, k);
            const body = (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3 text-sm">
                <div className="min-w-0"><p className="font-semibold">{k.id} · {producto(db, k.producto).nombre}</p><p className="truncate text-muted-foreground">Monto <Money v={k.monto} /> · Saldo <Money v={i.saldo} /> · {nombreRec(db, k.recuperadorId)}</p></div>
                <EstadoBadge e={k.estado} />
              </div>
            );
            return creditoLink ? <Link key={k.id} to="/p/creditos/$id" params={{ id: k.id }} className="block hover:bg-muted/40">{body}</Link> : <div key={k.id}>{body}</div>;
          })}
        </div>
      </Card>
    </div>
  );
}
