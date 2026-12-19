<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Fuente de verdad

Lee `docs/MASTER.md` antes de cambiar código. Es el documento maestro: reglas de negocio, motor de cálculo, modelo de datos, pantallas, plan por fases y decisiones. Si una regla cambia, se actualiza ahí primero, luego las pruebas y luego el código.

## Bitácora entre laptops

El proyecto se trabaja desde dos laptops y `docs/AVANCE.md` las coordina.

- Al empezar: haz `git fetch`, comprueba que la rama esté al día con GitHub y lee "Estado actual" y la última sesión de `docs/AVANCE.md`. Si hay commits sin traer, avisa antes de cambiar código.
- Al terminar una tarea: actualiza "Estado actual" y la sesión del día (hecho, verificado, pendiente), en el mismo commit que el código. Anota solo lo que ocurrió; nunca claves ni datos reales de clientes.
- Recuerda al usuario hacer `git push` antes de cambiar de laptop.

## Base de datos y desarrollo (decisiones 46 y 47 de docs/MASTER.md)

Este proyecto **no** usa la base de datos de Lovable (Lovable Cloud). Usa un proyecto propio de Supabase. La carpeta `supabase/` (migraciones, seed y pruebas pgTAP) se escribe desde Antigravity con la CLI de Supabase. La regla "Database" del bloque de Lovable solo aplicaría si se activara Lovable Cloud.

## Reglas de oro (sección 2 de docs/MASTER.md)

1. El dinero se calcula en la base de datos, en funciones SQL `fn_*`. El frontend solo las llama. Los helpers de cálculo del prototipo (`src/lib/finance.ts`, `pagos.ts`, `creditos.ts`) quedan solo como referencia para las pruebas.
2. Nunca `float` para dinero: montos `numeric(12,2)`, tasas `numeric(9,6)`.
3. Redondeo como el ROUND de Excel: a 2 decimales, mitad hacia arriba, en cada paso.
4. Los 4 casos de prueba del Excel (sección 6.5) deben pasar siempre.
5. Toda tabla nueva lleva migración SQL versionada y políticas RLS. Nada de cambios manuales en el panel de Supabase.
6. No se borra nada financiero: créditos, cuotas y pagos solo cambian de estado; las anulaciones guardan quién, cuándo y por qué.
7. El recuperador se asigna al crédito (`creditos.recuperador_id`), nunca al cliente.
8. Tasas, tramos, periodos, cuotas, mora, comisión, feriados y nombre del negocio son editables, nunca fijos en el código.
9. Interfaz en español (Perú), mobile-first, fechas `dd/mm/aaaa`, zona horaria `America/Lima`.
10. Cambios pequeños y probados; probar con los 3 perfiles antes de seguir.
11. Un usuario puede tener varios perfiles. Los permisos se validan en la base de datos; el perfil activo solo decide el menú.
12. El perfil de administración se llama "Prestamista" en toda la interfaz.
13. Respeta la base técnica: TanStack Start con rutas por archivos en `src/routes/`; no crees `src/pages/`, no edites `src/routeTree.gen.ts` y no agregues a `vite.config.ts` plugins que ya trae `@lovable.dev/vite-tanstack-config`.
14. Trabaja en ramas: `main` se sincroniza con Lovable y nunca se reescribe.
15. "Hoy" lo da la base de datos (`current_date` en `America/Lima`), nunca una fecha fija ni el reloj del celular.

## Prototype architecture
- Keep this explicitly requested demonstration frontend-only, with deterministic seed data and browser-local demo state; no real authentication or shared storage is implied.
- Use separate TanStack leaf routes under role-specific layouts; menu filtering and demo guards prevent accidental cross-profile navigation.
- Keep financial calculations in pure client-safe helpers with concrete tests; screen actions update a shared prototype store.

- Keep an immutable server snapshot for the prototype store so initial browser hydration matches SSR before local demo state loads.
- Load PDF and spreadsheet exporters on demand in browser handlers to keep initial navigation light.
- Centralize prototype visibility rules for credit and client lists and test them; these are demo guards, not production authorization.
- Manage products through a dedicated Configuration component and pure validation helpers; product saves never delete catalog entries.
- Snapshot product conditions on every credit and upgrade legacy local state before catalog edits; debt and payment calculations must use the snapshot to preserve historical terms.
- Keep daily decimal mora internally and convert annual nominal percentages on a 360-day basis; store fixed commissions in a separate soles field to avoid reinterpreting legacy percentage commissions.
- Keep demo users in Db.usuarios, synced from collectors and clients by sincronizarUsuarios on every store write; login and profile assignment use pure helpers in src/lib/usuarios.ts so their rules stay testable.
- Client classification is computed from days late by normalizarClientes on every store write (thresholds in src/lib/clientes.ts); clients are never deleted, only deactivated.
- Users tab mirrors the Products maintenance UI; account rules (create/edit, principal profile = perfiles[0], deactivate/profile-change blocks, temp passwords) live in guardarUsuario/bloqueoEstado/restablecerClave in src/lib/usuarios.ts and are tested. The user's active flag drives the linked collector's active flag in sincronizarUsuarios.
- Additional profile mutations use pure user helpers with dated assignment/removal events; unknown legacy assignment dates stay unknown instead of being invented.
- Credit creation, approval, disbursement, renewal and bulk assignment share a DNI-based ownership guard so removing portal access cannot permit self-collection.
- Every list uses usePaginacion/Paginacion/SinResultados from src/components/paginacion.tsx (10 per page, "Ver más" on mobile, filter key resets to page 1); paging math lives in src/lib/paginacion.ts and is tested. Daily route, schedules, cuponera and exports are never paginated.
- Credit edit/annul/renew rules live in src/lib/creditos.ts (bloqueoEditarAnular, bloqueoRenovar, deudaRenovacion) and are tested; row and detail actions share CreditoAcciones so both stay identical.
- Renewals are separate credits with renuevaDe; the old credit stays vigente until the renewal is disbursed (desembolsar marks it renovado), so annulled or rejected renewals need no rollback.
- Payment rules (account status, quick amounts, per-installment split commission → mora → interest → capital, cancellation, annul-last-only) live in src/lib/pagos.ts and are tested; mora already collected is tracked per installment in Cuota.moraPagada so it is not charged twice.
- Applied payments snapshot cuotasAntes so annulment restores installments exactly; legacy payments revert by subtracting their applications.
