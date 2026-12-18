import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/app-shell";
import { setSesion, update, useDb, useListo } from "@/lib/store";
import { pageHead } from "@/lib/head";
import { CLAVE_DEMO, destino, PERFIL_LABEL, validarIngreso } from "@/lib/usuarios";
import type { Rol } from "@/lib/types";

export const Route = createFileRoute("/")({
  head: () => pageHead("Iniciar sesión", "Ingresa a MamyTuyni como prestamista, recuperador o cliente."),
  component: Login,
});

const PRUEBA: { rol: Rol; usuario: string; nota: string }[] = [
  { rol: "prestamista", usuario: "admin", nota: "Prestamista y Recuperador" },
  { rol: "recuperador", usuario: "jperez", nota: "Recuperador · Juan Pérez" },
  { rol: "recuperador", usuario: "mquispe", nota: "Recuperador y Cliente · María Quispe" },
  { rol: "cliente", usuario: "45678912", nota: "Cliente · debe cambiar contraseña" },
  { rol: "recuperador", usuario: "lrojas", nota: "Recuperador desactivado" },
];

function Login() {
  const db = useDb();
  const listo = useListo();
  const nav = useNavigate();
  const [rol, setRol] = useState<Rol>("prestamista");
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [ver, setVer] = useState(false);

  const ingresar = (e: React.FormEvent) => {
    e.preventDefault();
    const r = validarIngreso(db, rol, usuario, clave);
    if (!r.ok) return setError(r.error);
    setSesion(r.sesion);
    update((d) => { const u = d.usuarios.find((x) => x.id === r.sesion.usuarioId); if (u) u.ultimoAcceso = new Date().toISOString().slice(0, 16); });
    void nav({ to: r.cambiarClave ? "/cambiar-clave" : destino(rol) });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <Logo className="text-xl text-sidebar-accent-foreground" />
        <div>
          <h2 className="text-4xl leading-tight font-extrabold text-sidebar-accent-foreground">Tus créditos y cobranzas,<br />en orden y al día.</h2>
          <p className="mt-4 max-w-md opacity-80">Cronogramas, rutas de cobro, cierres de caja y morosidad en una sola herramienta pensada para el trabajo en la calle.</p>
        </div>
        <p className="flex items-center gap-2 text-sm opacity-70"><ShieldCheck className="size-4" /> Cada perfil ve solo lo que le corresponde</p>
      </div>
      <div className="flex items-center justify-center p-5">
        <div className="w-full max-w-md">
          <Logo className="mb-8 text-xl lg:hidden" />
          <h1 className="text-2xl font-bold">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-muted-foreground">Elige tu perfil e ingresa tus datos.</p>
          <form className="mt-6 space-y-3" onSubmit={ingresar}>
            <div>
              <label className="text-sm font-medium" htmlFor="perfil">Perfil</label>
              <select id="perfil" value={rol} onChange={(e) => { setRol(e.target.value as Rol); setError(""); }} className="mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-base">
                {(Object.keys(PERFIL_LABEL) as Rol[]).map((r) => <option key={r} value={r}>{PERFIL_LABEL[r]}</option>)}
              </select>
            </div>
            <div><label className="text-sm font-medium" htmlFor="u">{rol === "cliente" ? "DNI" : "Usuario"}</label><Input id="u" className="mt-1 h-12" autoComplete="username" inputMode={rol === "cliente" ? "numeric" : undefined} value={usuario} onChange={(e) => { setUsuario(e.target.value); setError(""); }} /></div>
            <div><label className="text-sm font-medium" htmlFor="pw">Contraseña</label><Input id="pw" type="password" className="mt-1 h-12" autoComplete="current-password" value={clave} onChange={(e) => { setClave(e.target.value); setError(""); }} /></div>
            {error && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm font-medium text-danger">{error}</p>}
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={!listo || !usuario.trim() || !clave}>Ingresar</Button>
          </form>
          <button type="button" onClick={() => setVer((v) => !v)} className="mt-4 text-sm font-medium text-primary underline-offset-4 hover:underline">Ver usuarios de prueba</button>
          {ver && (
            <div className="mt-3 divide-y rounded-xl border bg-card">
              {PRUEBA.map((p) => (
                <button type="button" key={p.usuario} onClick={() => { setRol(p.rol); setUsuario(p.usuario); setClave(CLAVE_DEMO); setError(""); }} className="block w-full p-3 text-left text-sm hover:bg-muted">
                  <span className="font-semibold">{p.usuario}</span> <span className="text-muted-foreground">/ {CLAVE_DEMO}</span>
                  <span className="block text-xs text-muted-foreground">{p.nota}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
