# MamyTuyni

Aplicación web responsive (mobile-first) para gestionar microcréditos de un solo prestamista: clientes, créditos y cronogramas, cobranza en campo, vouchers, mora, cierre de caja, cuponeras, recibos por WhatsApp y reportes. Tiene tres perfiles: Prestamista, Recuperador y Cliente.

## Estado

- **Fase 0, prototipo:** terminada. Todas las pantallas funcionan con datos de prueba guardados en el navegador. El avance está en [roadmap.md](roadmap.md).
- **Siguiente paso:** conectar el prototipo a Supabase (fase 1) desde Google Antigravity.

## Documentación

- [docs/MASTER.md](docs/MASTER.md): documento maestro, la fuente única de verdad (reglas de negocio, motor de cálculo, modelo de datos, pantallas, plan por fases y decisiones).
- [docs/AVANCE.md](docs/AVANCE.md): bitácora para continuar entre laptops: dónde quedó el trabajo y qué sigue.
- [AGENTS.md](AGENTS.md): reglas para cualquier IA que trabaje en el código.

## Base técnica

TanStack Start (React 19, Vite 8, SSR con Nitro), Tailwind 4, shadcn/ui, Vitest. Datos: Supabase (desde la fase 1). Despliegue: Vercel.

## Desarrollo local

Requiere Node.js y npm.

```sh
npm install
npm run dev      # servidor de desarrollo
npm run test     # pruebas
npm run build    # compilación de producción
```

Desde la fase 1, crea un archivo `.env.local` (no se sube al repositorio) con:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

## Ramas

`main` se sincroniza con [Lovable](https://lovable.dev/projects/fd5d2c92-231a-4e93-994e-d9f03273ebd4). Cada fase se trabaja en su propia rama y entra a `main` con un pull request. No se reescribe el historial de `main`.
