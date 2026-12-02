import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { ClienteFicha } from "@/components/cliente-ficha";
import { Empty } from "@/components/bits";
import { useDb, useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/clientes/$id")({ head: () => pageHead("Mi cliente", "Ficha y créditos del cliente de tu ruta."), component: Ficha });
function Ficha() { const { id } = Route.useParams(); const db = useDb(); const s = useSesion(); const c = db.clientes.find((c) => c.id === id); const permitido = db.creditos.some((k) => k.clienteId === id && k.recuperadorId === s?.id) || !db.creditos.some((k) => k.clienteId === id); return <><Link to="/r/clientes" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground"><ChevronLeft className="size-4" /> Mis clientes</Link>{c && permitido ? <ClienteFicha c={c} creditoLink={false} /> : <Empty text="Cliente no disponible" />}</>; }
