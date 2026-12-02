import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Empty } from "@/components/bits";
import { ReciboPago } from "@/components/recibo-pago";
import { useDb, useSesion } from "@/lib/store";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/r/recibo/$id")({ head: () => pageHead("Recibo de pago", "Comprobante de cobranza para imprimir o enviar por WhatsApp."), component: Recibo });
function Recibo() {
  const { id } = Route.useParams(); const db = useDb(); const s = useSesion();
  const p = db.pagos.find((p) => p.id === id && p.recuperadorId === s?.id);
  return <div className="mx-auto max-w-md"><Link className="no-print mb-5 inline-flex items-center gap-1 text-sm text-muted-foreground" to="/r"><ChevronLeft className="size-4" /> Mi ruta</Link>{p ? <ReciboPago pagoId={p.id} /> : <Empty text="Recibo no disponible" />}</div>;
}
