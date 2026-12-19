# MamyTuyni — Documento maestro del proyecto

> **Versión:** 1.4 · **Fecha:** 05/12/2026
> **Cambios en v1.4:** revisión de punta a punta del prototipo antes de Supabase (fase 0). Validar voucher con controles, cierre de caja una vez al día, Nuevo crédito fuera del menú y con clientes paginados, búsqueda en Créditos, filtros nuevos en Morosidad y Reportes, y convenciones de interfaz para no repetir errores (decisiones 51 a 58; sección 10.2).
> **Cambios en v1.3:** el prototipo (fase 0) está terminado y el desarrollo pasa a Google Antigravity. Se documenta la base técnica real del repositorio (TanStack Start), el paso del prototipo a Supabase, el despliegue en Vercel, el trabajo en ramas y el prompt inicial para Antigravity (decisiones 46 a 50).
> **Cambios en v1.2:** pantalla Usuarios con el diseño de Productos y perfil principal + perfiles adicionales; listados de 10 por página y Top 10 en el panel; producto y monto en un solo paso; renovación con mínimo del 30%; editar y anular créditos (estado Anulado); módulo Pagos; reglas generales de interfaz (decisiones 38 a 45).
> **Cambios en v1.1:** usuarios con uno o varios perfiles, inicio de sesión con desplegable de perfil, pantalla de Perfiles de acceso, mantenimientos de usuarios, productos y clientes, y prompts del prototipo.
> **Propósito:** fuente única de verdad para construir MamyTuyni con vibe coding: Lovable (prototipo, terminado) → Google Antigravity (desarrollo) → Supabase → Vercel.
> **Cómo usarlo:** vive en el repositorio como `docs/MASTER.md`. Pégalo o enlázalo al inicio de cada sesión con una IA. Si una regla cambia, cámbiala **aquí primero** y luego en el código.

---

## Índice

1. [Resumen del proyecto](#1-resumen-del-proyecto)
2. [Reglas de oro para la IA](#2-reglas-de-oro-para-la-ia)
3. [Glosario](#3-glosario)
4. [Perfiles y permisos](#4-perfiles-y-permisos)
5. [Reglas de negocio](#5-reglas-de-negocio)
6. [Motor de cálculo](#6-motor-de-cálculo)
7. [Modelo de datos en Supabase](#7-modelo-de-datos-en-supabase)
8. [Pantallas por perfil](#8-pantallas-por-perfil)
9. [Reportes, cuponera, WhatsApp y panel de control](#9-reportes-cuponera-whatsapp-y-panel-de-control)
10. [Arquitectura y estructura del repositorio](#10-arquitectura-y-estructura-del-repositorio)
11. [Plan por fases](#11-plan-por-fases)
12. [Prompts para Lovable y Antigravity](#12-prompts-para-lovable-y-antigravity)
13. [Flujo de trabajo de vibe coding](#13-flujo-de-trabajo-de-vibe-coding)
14. [Registro de decisiones](#14-registro-de-decisiones)
15. [Pendientes y fuera de alcance](#15-pendientes-y-fuera-de-alcance)
16. [Anexo A — Implementación de referencia del motor (Python)](#anexo-a--implementación-de-referencia-del-motor-python)
17. [Anexo B — Función SQL sugerida para el cronograma](#anexo-b--función-sql-sugerida-para-el-cronograma)

---

## 1. Resumen del proyecto

MamyTuyni es una aplicación web responsive para **un solo prestamista**. Reemplaza el cuaderno y los formatos impresos por un sistema que:

- calcula cronogramas idénticos al Excel oficial,
- registra las cobranzas en campo desde el celular,
- muestra la mora del día,
- emite cuponeras y recibos,
- y consolida reportes.

| Aspecto | Definición |
| --- | --- |
| Problema | Registro manual de clientes, cronogramas, cuponeras y cobranzas: errores de cálculo, saldos inconsistentes, reportes lentos, riesgo de pérdida de información |
| Usuarios | Personas con una sola cuenta y uno o varios perfiles: Prestamista (dueño/administrador), Recuperador (cobrador) y Cliente |
| Escala | 50 clientes al inicio, 200 al cabo de un año |
| Zona | Ciudad, con buena conectividad (no hace falta modo sin conexión) |
| Moneda | Soles (S/). Sin obligaciones tributarias en el MVP |
| Stack | Frontend: TanStack Start (React 19, Vite 8, rutas por archivos, SSR con Nitro), Tailwind 4, shadcn/ui, generado por Lovable (prototipo). Desarrollo: Google Antigravity sobre el mismo repo de GitHub. Datos: Supabase (Postgres, Auth, Storage, funciones SQL, pg_cron). Despliegue: Vercel. Detalle en la sección 10 |
| Fuente oficial del cálculo | `Calculo de interes.xlsx` (4 hojas) y `Tarifario.xlsx` |

**Alcance del MVP:** mantenimientos de clientes, productos (con tarifario), usuarios y perfiles de acceso; plazos y modalidades, feriados, créditos y cronogramas, asignación de créditos a recuperadores, cobranza (efectivo y voucher), mora y clasificación, renovación, cierre de caja, cuponeras en PDF, recibos por WhatsApp, reportes, panel de control e inicio de sesión para 3 perfiles. La foto del DNI se guarda desde el MVP; el llenado automático a partir de esa foto (OCR) llega en la fase 5.

---

## 2. Reglas de oro para la IA

Estas reglas aplican a **cualquier** herramienta de IA que toque el código (Lovable, Antigravity, Claude, etc.). Cópialas también a `AGENTS.md` en la raíz del repo.

1. **El dinero se calcula en la base de datos.** Cronogramas, aplicación de pagos, mora, deuda a la fecha y renovaciones viven en funciones SQL `fn_*` de Supabase. El frontend solo las llama y muestra resultados. Nunca dupliques una fórmula en TypeScript. Los helpers de cálculo del prototipo (`src/lib/finance.ts`, `pagos.ts`, `creditos.ts`) quedan solo como referencia para las pruebas; las pantallas no los usan en producción.
2. **Nunca `float` para dinero.** Montos `numeric(12,2)`, tasas `numeric(9,6)`. En el frontend, formatear con `Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })`.
3. **Redondeo = ROUND de Excel:** a 2 decimales, mitad hacia arriba, en cada paso (`round(x, 2)` de Postgres sobre `numeric`).
4. **Los 4 casos de prueba del Excel deben pasar siempre** (sección 6.5). Si un cambio rompe un caso, el cambio está mal.
5. **Toda tabla nueva lleva migración SQL versionada y políticas RLS.** Nada de cambios manuales en el panel de Supabase sin migración.
6. **No se borra nada financiero.** Créditos, cuotas y pagos solo cambian de estado. Las anulaciones guardan quién, cuándo y por qué.
7. **El recuperador se asigna al crédito, nunca al cliente** (`creditos.recuperador_id`).
8. **Parámetros editables, nunca fijos en código:** tasas, tramos, periodos, mínimos y máximos de cuotas, tasa moratoria, comisión, feriados, nombre del negocio.
9. **Interfaz en español (Perú), mobile-first.** Fechas `dd/mm/aaaa`, zona horaria `America/Lima`.
10. **Cambios pequeños y probados.** Un prompt = una funcionalidad. Probar con los 3 perfiles antes de seguir.
11. **Un usuario puede tener varios perfiles.** Los permisos se validan en la base de datos según los perfiles que tiene el usuario; el perfil activo (elegido al iniciar sesión) solo decide qué menú y qué pantallas ve.
12. **En toda la interfaz el perfil de administración se llama "Prestamista".**
13. **Respeta la base técnica del repo.** TanStack Start con rutas por archivos en `src/routes/`: no crees `src/pages/` ni convenciones de Next.js o Remix, no edites `src/routeTree.gen.ts` (se genera solo) y no agregues a `vite.config.ts` los plugins que ya trae `@lovable.dev/vite-tanstack-config`.
14. **Trabaja en ramas.** `main` se sincroniza con Lovable: nunca la reescribas (nada de force push ni de rebase de commits ya publicados). Cada fase va en su rama y entra a `main` con una revisión.
15. **"Hoy" lo da la base de datos** (`current_date` en `America/Lima`), nunca una fecha fija en el código ni el reloj del celular.

---

## 3. Glosario

| Término | Significado |
| --- | --- |
| Usuario | Una persona con una sola cuenta de acceso (usuario y contraseña), identificada por su DNI |
| Perfil de acceso | Conjunto de permisos: Prestamista, Recuperador o Cliente. Un usuario puede tener varios |
| Perfil activo | El perfil con el que el usuario entró (o al que cambió); define el menú que ve |
| Prestamista | Perfil de administración del dueño; puede asignarse a más de una persona |
| Recuperador | Perfil del cobrador de campo; registra clientes, propone créditos y cobra |
| TEA | Tasa efectiva anual, la que se configura en el tarifario |
| TED | Tasa efectiva diaria: `(1 + TEA)^(1/360) − 1` |
| Producto | Diario (periodo 1 día), Semanal (7 días), Quincenal (15 días) |
| Tarifario | Tabla de TEA por producto y tramo de monto |
| Modalidad | "Cobra todos los días" o "No cobra domingos ni feriados" |
| Cuota | Pago programado: capital + interés + comisión |
| Mora | Interés moratorio simple sobre el capital vencido de la cuota |
| Deuda de cancelación | Lo que el cliente debe pagar hoy para cerrar el crédito |
| Renovación | Nuevo crédito que absorbe la deuda del anterior y entrega un monto nuevo |
| Cuponera | PDF A4 con un cupón recortable por cuota |
| Cierre de caja | Cuadre diario del efectivo cobrado por un recuperador |
| Clasificación | Normal, Problema Potencial o Pérdida, según los días de atraso |

---

## 4. Perfiles y permisos

Cada **usuario** es una persona con una sola cuenta (usuario y contraseña, DNI único). A esa cuenta se le asignan **uno o varios perfiles de acceso**: Prestamista, Recuperador y/o Cliente. Por ejemplo, el dueño puede ser Prestamista y Recuperador; un recuperador puede ser también Cliente. Solo el perfil Prestamista aprueba, desembolsa, valida vouchers, anula pagos, asigna créditos, cierra cajas y administra usuarios y perfiles.

### 4.1 Permisos por perfil

| Acción | Prestamista | Recuperador | Cliente |
| --- | --- | --- | --- |
| Configurar productos, tarifario, feriados y negocio | Sí | No | No |
| Crear usuarios, asignar perfiles y asignar o reasignar créditos a recuperadores | Sí | No | No |
| Registrar y editar clientes | Todos | Solo los que él registró o los que tienen un crédito asignado a él; el cliente queda activo de inmediato | No |
| Ver clientes y créditos | Todos | Solo los créditos asignados a él y los clientes de esos créditos | Solo los propios |
| Proponer crédito | Sí (queda Aprobado) | Sí (queda Por aprobar) | No |
| Aprobar crédito y registrar desembolso | Sí | No | No |
| Editar o anular un crédito antes del desembolso | Sí (Por aprobar o Aprobado), con motivo al anular | Solo sus propuestas en Por aprobar | No |
| Renovar un crédito | Sí (queda Aprobado) | Sí, de sus créditos asignados (queda Por aprobar) | No |
| Registrar pago en efectivo | Sí | Sí, se aplica al instante | No |
| Registrar pago con voucher | Sí | Sí, queda pendiente | No |
| Validar o rechazar vouchers | Sí | No | No |
| Anular un pago | Sí, con motivo | No | No |
| Cierre de caja | Recibe y cierra | Declara lo entregado | No |
| Imprimir cuponera y enviar recibo por WhatsApp | Sí | Sí, de sus créditos | No |
| Reportes y panel | Todo | Solo su cobranza del día y sus créditos | No |
| Ver cronograma, saldo, próximas cuotas e historial | Sí | Sí | Solo lo propio |

### 4.2 Usuarios

- Datos: nombres y apellidos, DNI (8 dígitos, único: una persona = un usuario), celular (9 dígitos que empiezan con 9), correo (opcional), usuario (único; se sugiere primera letra del nombre + apellido, por ejemplo "jperez"; para quien solo es Cliente, se sugiere su DNI).
- La pantalla Usuarios es una sola lista de todos los usuarios del sistema, con crear, editar, activar/desactivar y restablecer contraseña. No hay secciones ni formularios separados por perfil (nada de "Recuperadores" o "Crear recuperador").
- La pantalla Usuarios solo administra cuentas de acceso: no muestra créditos, cobranza, cajas ni fichas de clientes. El formulario tiene solo datos de la persona, usuario, perfil principal y estado. No existe la vista "Ver usuario": la información del recuperador se consulta en Asignación de créditos, Cierres de caja y Reportes. El filtro rápido "Recuperadores" lista a quienes tienen ese perfil, para editarlos o desactivarlos.
- Perfiles: cada usuario tiene un **perfil principal**, elegido en Usuarios con un combo desplegable de selección única cuyas opciones salen de Configuración → Perfiles (no son casillas fijas), para que un perfil nuevo aparezca solo. Los **perfiles adicionales** se asignan y se quitan solo desde Configuración → Perfiles (sección 4.4). Ambos dan el mismo acceso; en el login se puede entrar con cualquiera.
- Perfil Cliente: solo se asigna si existe un cliente registrado con el mismo DNI. La app enlaza la cuenta a ese cliente de forma interna, sin mostrarlo en el formulario.
- Contraseña temporal: se genera automáticamente (8 caracteres, letras y números), se muestra una sola vez con "Copiar" y "Enviar por WhatsApp" (mensaje con nombre del negocio, usuario, contraseña temporal y perfiles). El usuario queda obligado a cambiarla en su primer ingreso.
- Restablecer contraseña: acción del Prestamista en cada usuario; pide confirmación, genera otra contraseña temporal con el mismo mecanismo (mostrada una sola vez con "Copiar" y "Enviar por WhatsApp") y vuelve a obligar a cambiarla en el siguiente ingreso. La contraseña actual nunca se muestra.
- No se eliminan; se desactivan. Un usuario inactivo no puede iniciar sesión con ningún perfil.
- Validaciones al quitar un perfil o desactivar:
  - Recuperador con créditos vigentes asignados: no se permite; se ofrece ir a Asignación de créditos filtrada por esa persona.
  - Prestamista: nadie se quita a sí mismo el perfil ni se desactiva a sí mismo, y no se puede dejar el sistema sin ningún Prestamista activo.
  - Cliente: quitarlo solo quita el acceso al portal; sus créditos no cambian.
- Una persona que es Recuperador y Cliente nunca puede quedar asignada como recuperador de sus propios créditos.
- Cada cambio de perfiles queda en un historial (quién, cuándo, qué se agregó o quitó).

### 4.3 Inicio de sesión

- Formulario con: **Perfil** (desplegable: Prestamista, Recuperador, Cliente), **Usuario** y **Contraseña**. Si se elige Cliente, la etiqueta del campo Usuario cambia a "DNI".
- Si el usuario no tiene el perfil elegido: "Tu usuario no tiene el perfil Recuperador" (con el nombre del perfil elegido).
- Si está inactivo: "Usuario desactivado, comunícate con el prestamista".
- Si debe cambiar la contraseña: pantalla "Cambiar contraseña" (nueva y confirmación, mínimo 8 caracteres) antes de continuar.
- En la cabecera se muestra el perfil activo. Si el usuario tiene varios perfiles, un menú "Cambiar de perfil" le permite pasar a otro sin cerrar sesión.
- Implementación sugerida en Supabase Auth: correo sintético `<usuario>@usuarios.mamytuyni.local` + contraseña; el perfil elegido se guarda en la sesión del frontend.

### 4.4 Perfiles de acceso

- Pantalla Configuración → Perfiles con los 3 perfiles del sistema: Prestamista, Recuperador y Cliente.
- Cada perfil muestra nombre, descripción, número de usuarios activos y su matriz de permisos (la de la sección 4.1), en modo lectura.
- Desde el perfil se ve la lista de usuarios que lo tienen, indicando si es "Principal" o "Adicional". "Asignar a un usuario" le agrega el perfil como adicional, y "Quitar" quita solo un perfil adicional (el principal se cambia en Usuarios). Se aplican las validaciones de 4.2 y todo cambio queda en el historial de perfiles.
- En el MVP los perfiles del sistema no se crean, no se eliminan, no se renombran y sus permisos no se editan. Los perfiles personalizados quedan fuera del MVP (sección 15).

### 4.5 Seguridad y auditoría

- Los permisos se aplican en la base de datos con RLS, según los perfiles que tenga el usuario, no solo en la interfaz.
- Toda creación, edición, desactivación, anulación, validación, asignación de perfiles y reasignación de créditos guarda quién la hizo, cuándo, y los valores antes y después.

---

## 5. Reglas de negocio

### 5.1 Productos y tarifario

Valores iniciales (TEA), editables desde la interfaz:

| Producto | Periodo (días) | S/ 1,000.00 – 5,000.00 | S/ 5,000.01 – 15,000.00 | S/ 15,000.01 – 30,000.00 |
| --- | --- | --- | --- | --- |
| Diario | 1 | 50% | 75% | 85% |
| Semanal | 7 | 65% | 75% | 85% |
| Quincenal | 15 | 70% | 85% | 60% (intencional) |

- Cada producto tiene: nombre, periodo en días, mínimo y máximo de cuotas, tasa moratoria (TEA, inicial 0%) y comisión fija (inicial S/ 0, sin uso en el MVP).
- El tramo se busca por el **monto total del crédito**: `monto_desde ≤ monto ≤ monto_hasta`. Un monto fuera de todos los tramos **se rechaza**.
- Al guardar el tarifario se valida que los tramos de un producto no se superpongan.
- Cambiar una tasa no altera créditos ya creados: cada crédito guarda copia de su TEA, TED, periodo y modalidad.

### 5.2 Modalidades y feriados

- **Cobra todos los días:** cada vencimiento = el anterior + periodo. No considera domingos ni feriados.
- **No cobra domingos ni feriados:** cada vencimiento = el anterior + periodo; si cae domingo o feriado, avanza día por día hasta un día hábil. **El siguiente vencimiento se cuenta desde la fecha ya movida** (así lo hace el Excel; las fechas se van corriendo).
- En ambas modalidades el interés corre todos los días calendario, incluidos domingos y feriados.
- El prestamista elige la modalidad y el número de cuotas (dentro del rango del producto) al crear cada crédito.
- Hay una pantalla de feriados (fecha única + descripción).

### 5.3 Aplicación de pagos

1. Un pago se aplica desde la cuota más antigua con saldo.
2. Dentro de cada cuota, en este orden: **comisión → mora → interés → capital**.
3. Lo que no completa una cuota queda como abono parcial en ella.
4. Lo que sobra pasa a la siguiente cuota, que se paga completa con su interés del cronograma. No hay descuento de intereses por pagar antes.
5. Un pago no puede superar la deuda total del crédito a la fecha.
6. **Efectivo:** se aplica al registrarlo. **Voucher:** se sube la foto, queda pendiente y se aplica cuando el prestamista lo valida (en la fecha de validación).
7. Solo el prestamista anula pagos, con motivo; la anulación revierte la aplicación y queda auditada.
   - Solo se anula el **último pago aplicado** de cada crédito, para no tener que reaplicar pagos posteriores.
   - Un pago en efectivo solo se anula si el cierre de caja de ese día aún no fue confirmado.
8. **Cuánto paga el cliente:** el monto es libre (puede ser parcial), mayor que 0 y como máximo la deuda total para cancelar.
   - Atajos de monto: Monto vencido; Vencido + cuota de hoy; Varias cuotas (N cuotas completas más la mora, desde la más antigua); Cancelar crédito (deuda de la sección 5.5).
   - Antes de confirmar, siempre se muestra la vista previa del reparto por cuota y el saldo resultante.
9. Si el monto es igual a la deuda total para cancelar, se aplica como **cancelación anticipada**: las cuotas futuras se dan por pagadas con el interés a la fecha y el crédito pasa a Cancelado.
10. La fecha del pago es siempre la del día; no se registran pagos con fecha pasada.
11. **Voucher:** foto, banco o billetera, número de operación (único: se avisa si se repite) y fecha de la operación.
12. **Efectivo:** se registra el monto recibido y se calcula el vuelto.
    - Si cobra un recuperador, el monto entra en su caja del día.
    - Si cobra el prestamista, queda como "recibido por el prestamista" y no pasa por un cierre de caja.

### 5.4 Mora y días de atraso

- Días de atraso de una cuota = **fecha actual − fecha de vencimiento**, si la cuota tiene saldo.
- Mora = capital pendiente de la cuota × (tasa moratoria anual ÷ 360) × días de atraso. Interés simple; no modifica el interés del cronograma.
- La mora se calcula al aplicar el pago. Un pago con voucher se aplica al validarse, así que la mora corre hasta ese día.

### 5.5 Cancelación anticipada

Deuda para cancelar hoy = saldo de capital + interés de ese saldo desde el último vencimiento (o el desembolso) hasta hoy + cuotas vencidas impagas + mora.
Interés a la fecha = saldo × ((1 + TED)^días − 1).

### 5.6 Renovación

- Solo se renueva un crédito Vigente que no tenga otra renovación en trámite.
- **Deuda actual (D)** = deuda de cancelación a la fecha (sección 5.5): saldo de capital + interés compuesto a la fecha + cuotas vencidas + mora.
- **Monto a desembolsar (N)** = dinero nuevo que recibe el cliente en efectivo.
  - Por defecto: `round(D × % mínimo de renovación, 2)`.
  - Mínimo: ese mismo valor.
  - El % mínimo de renovación se configura en Configuración → Negocio y vale 30% por defecto.
- **Capital del nuevo crédito** = D + N. Por lo tanto, siempre es al menos D × 1,30.
- El tramo del tarifario se busca con el capital del nuevo crédito. Si queda fuera de los tramos del producto elegido, no se puede continuar.
- Asistente de renovación: es el mismo asistente de Nuevo crédito, con dos diferencias.
  - El primer paso, "Monto a desembolsar", reemplaza al paso Cliente. El cliente sale del crédito que se renueva.
  - En el paso "Producto y monto", el monto queda fijo (solo lectura) con el capital del nuevo crédito.
  - Los demás pasos son iguales: cuotas, modalidad, recuperador, vista previa y guardar.
- Estados:
  - El nuevo crédito sigue el flujo normal: Aprobado si lo crea el prestamista, Por aprobar si lo propone un recuperador.
  - Mientras no se desembolse, el anterior sigue Vigente con la etiqueta "Renovación en trámite".
  - **Al desembolsar el nuevo**, el anterior pasa a **Renovado** y queda enlazado (`credito_origen_id`).
  - Si la renovación se anula o se rechaza, el anterior sigue Vigente sin cambios.
- D se calcula a la fecha de desembolso prevista (hoy por defecto). Si el desembolso se registra otro día, el sistema recalcula D, el capital y el cronograma, y los muestra para confirmar antes de desembolsar. N no cambia.
- Un cliente puede tener varios créditos activos a la vez.

### 5.6.1 Edición y anulación de créditos

- **Editar** solo se permite en los estados Por aprobar o Aprobado, es decir, antes del desembolso.
  - Se abre el mismo asistente con los datos cargados.
  - El cliente no se cambia: para otro cliente se anula y se crea uno nuevo.
  - Se regenera la vista previa del cronograma.
  - Se conservan el código CR y el estado.
  - El cambio queda en la auditoría.
- **Anular** solo se permite en los estados Por aprobar o Aprobado, para cuando el cliente desiste o hubo un error.
  - Motivo obligatorio: "Cliente desistió", "Error de registro" u "Otro" (con observación obligatoria).
  - El crédito pasa a **Anulado**. No se borra y su código no se reutiliza.
- **Diferencia con Rechazado:** Rechazado es una decisión del prestamista sobre una propuesta. Anulado es un desistimiento o error.
- **Créditos Vigente, Cancelado, Renovado, Rechazado o Anulado:** no se editan ni se anulan. Para un crédito Vigente existen la cancelación anticipada y la renovación.
- **Quién puede:**
  - el Prestamista, en cualquier crédito Por aprobar o Aprobado;
  - el Recuperador, solo en sus propias propuestas en Por aprobar.

### 5.7 Clasificación del cliente

Automática. Se recalcula cada día (pg_cron) con el **mayor atraso** entre todos sus créditos activos. Si se pone al día, vuelve a Normal.

| Clasificación | Días de atraso |
| --- | --- |
| Normal | 0 – 8 |
| Problema Potencial | 9 – 30 |
| Pérdida | Más de 30 |

### 5.8 Asignación de créditos a recuperadores

- El recuperador se guarda en `creditos.recuperador_id`, **nunca en el cliente**. Un cliente puede tener dos créditos con recuperadores distintos.
- Es obligatorio para aprobar un crédito. Si lo propone un recuperador, queda él por defecto.
- Cada cambio queda en `asignaciones` (crédito, anterior, nuevo, fecha, quién, motivo).
- Los pagos y cierres ya registrados conservan el recuperador que cobró.
- No se puede desactivar un recuperador con créditos Vigentes asignados.

### 5.9 Cierre de caja

- Cada recuperador cierra su caja una vez al día. Después de cerrarla ya no registra pagos en efectivo ese día (sí vouchers); el efectivo restante lo cobra el prestamista.
- El sistema suma lo cobrado en efectivo; el recuperador declara lo entregado; el prestamista confirma lo recibido.
- Si falta dinero, el cierre se registra y el faltante queda como **deuda del recuperador** hasta que lo regularice.
- Los vouchers no entran en el efectivo del cierre.
- El desembolso lo entrega siempre el dueño; no afecta la caja del recuperador.

### 5.10 Numeración

- Crédito: `CR` + 9 dígitos correlativos → `CR000000001`.
- Cupón: código del crédito + guion + número de cuota con 3 dígitos → `CR000000001-001`.

### 5.11 Estados del crédito

```mermaid
stateDiagram-v2
    [*] --> PorAprobar: lo propone un recuperador
    [*] --> Aprobado: lo crea el prestamista
    PorAprobar --> Aprobado: aprueba
    PorAprobar --> Rechazado: rechaza
    PorAprobar --> Anulado: cliente desiste o error
    Aprobado --> Anulado: cliente desiste o error
    Aprobado --> Vigente: desembolsa
    Vigente --> Cancelado: paga todo
    Vigente --> Renovado: renueva
```

Al renovar, el nuevo crédito empieza su propio recorrido (Aprobado o Por aprobar). El anterior pasa a Renovado cuando se desembolsa el nuevo. Editar y anular solo son posibles antes del desembolso (sección 5.6.1). Ningún crédito se borra.

### 5.12 Reglas de los mantenimientos

| Registro | Se elimina | Se desactiva | No se puede desactivar si… | Efecto de estar inactivo |
| --- | --- | --- | --- | --- |
| Producto | No | Sí | — | No aparece al crear créditos nuevos; los créditos existentes no cambian |
| Cliente | No | Sí | Tiene créditos vigentes | No aparece al crear créditos nuevos |
| Usuario | No | Sí | Es Recuperador con créditos vigentes, es uno mismo o es el último Prestamista activo | No puede iniciar sesión con ningún perfil |

Validaciones comunes:

- DNI: 8 dígitos, único (en clientes y en usuarios).
- Celular: 9 dígitos que empiezan con 9.
- Cliente: mayor de 18 años; fotos del DNI (anverso y reverso) obligatorias al crearlo.
- Producto: nombre único; periodo entero mayor que 0; cuotas mínimas ≤ cuotas máximas; al menos un tramo de tarifario; tramos sin superposición, con monto desde < monto hasta y TEA mayor que 0.
- Editar un producto o su tarifario solo afecta a créditos nuevos; al guardar se muestra ese aviso.
- La clasificación del cliente no se edita a mano: la calcula el sistema.

---

## 6. Motor de cálculo

Un solo algoritmo, el de **factores de descuento por días reales**, reproduce las 4 hojas del Excel centavo por centavo (verificado con la implementación de referencia del Anexo A). Cuando los periodos son regulares, da el mismo resultado que la función PMT.

### 6.1 Fórmulas

```
TED        = (1 + TEA)^(1/360) − 1
t_k        = días acumulados desde el desembolso hasta el vencimiento k
d_k        = días desde el vencimiento anterior (o el desembolso) hasta el vencimiento k
Cuota      = round( Capital / Σ_{k=1..n} (1 + TED)^(−t_k) , 2 )
Interés_k  = round( Saldo_{k−1} × ((1 + TED)^{d_k} − 1) , 2 )
Capital_k  = min(Saldo_{k−1}, max(0, round(Cuota − Interés_k, 2)))   (k < n)
Capital_n  = Saldo_{n−1}                                             (la última cuota lleva todo el saldo)
Saldo_k    = round(Saldo_{k−1} − Capital_k, 2)
Comisión_k = comisión fija del producto (0 en el MVP)
Total_k    = Capital_k + Interés_k + Comisión_k
```

La última cuota absorbe la diferencia por redondeo, por eso puede ser unos céntimos mayor o menor que la cuota fija.

### 6.2 Algoritmo de fechas

1. `fecha_anterior = fecha_desembolso`.
2. Para cada cuota: `fecha = fecha_anterior + periodo`.
3. Si la modalidad es `sin_domingos`: mientras `fecha` sea domingo o feriado, `fecha = fecha + 1`.
4. `fecha_anterior = fecha`; repetir.

### 6.3 Funciones en Supabase

| Función | Qué hace |
| --- | --- |
| `fn_obtener_tea(producto_id, monto)` | Devuelve la TEA del tramo; error si el monto está fuera de rango |
| `fn_simular_cronograma(producto_id, monto, n_cuotas, modalidad, fecha_desembolso)` | Devuelve las filas sin guardar nada (vista previa) |
| `fn_desembolsar_credito(credito_id, fecha)` | Genera y guarda el cronograma definitivo y pasa el crédito a Vigente |
| `fn_deuda_a_la_fecha(credito_id, fecha)` | Cuotas vencidas, mora, interés a la fecha y deuda de cancelación |
| `fn_aplicar_pago(pago_id)` | Reparte el monto según el orden de aplicación, en una sola transacción |
| `fn_anular_pago(pago_id, motivo)` | Revierte la aplicación y marca el pago como anulado |
| `fn_renovar_credito(credito_id, monto_nuevo, …)` | Valida N ≥ D × % mínimo y crea el nuevo crédito enlazado; el anterior pasa a Renovado al desembolsar el nuevo |
| `fn_editar_credito(credito_id, …)` | Solo en Por aprobar o Aprobado; recalcula condiciones y deja auditoría |
| `fn_anular_credito(credito_id, motivo, observacion)` | Solo en Por aprobar o Aprobado; pasa a Anulado |
| `fn_asignar_creditos(credito_ids[], recuperador_id, motivo)` | Asigna o reasigna y registra en `asignaciones` |
| `fn_recalcular_clasificacion()` | Job diario (pg_cron) |

Todas `security definer`, validando al inicio con `fn_tiene_perfil(...)` que el usuario autenticado tenga el perfil necesario.

### 6.4 Datos de entrada de los casos de prueba

Capital S/ 5,000 · TEA 50% · 20 cuotas · desembolso 28/11/2026 (sábado) · sin feriados registrados.

### 6.5 Casos de prueba obligatorios (los 4 son hojas del Excel oficial)

| Caso (hoja del Excel) | Cuota | Cuota 1 (capital / interés) | Última cuota | Interés total | Total pagado | Primer vencimiento | Último vencimiento |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Todos los días, periodo 1 ("cobra todos los dias") | 252.97 | 247.34 / 5.63 | 252.95 | 59.38 | 5,059.38 | 29/11/2026 | 18/12/2026 |
| Sin domingos, periodo 1 ("No cobra domingos 1") | 253.59 | 242.31 / 11.28 | 253.67 | 71.88 | 5,071.88 | 30/11/2026 | 22/12/2026 |
| Sin domingos, periodo 7 ("No cobra domingos") | 271.30 | 231.72 / 39.58 | 271.21 | 425.91 | 5,425.91 | 05/12/2026 | 17/04/2027 |
| Sin domingos, periodo 15 ("No cobra domingos 15") | 297.82 | 206.90 / 90.92 | 297.81 | 956.39 | 5,956.39 | 14/12/2026 | 28/09/2027 |

**Pruebas adicionales requeridas:**

- Feriado en el lunes siguiente a un domingo (debe pasar al martes).
- Monto en el borde de tramo: 5,000.00 → 50% (Diario); 5,000.01 → 75%.
- Monto fuera de rango (999.99 y 30,000.01) → error.
- Número de cuotas fuera del rango del producto → error.
- Pago parcial, pago exacto, pago que cubre varias cuotas, pago mayor que la deuda (error).
- Mora con tasa moratoria distinta de 0.
- Cancelación anticipada a mitad de cronograma.
- Renovación: monto a desembolsar por defecto y mínimo = 30% de la deuda actual; capital nuevo = deuda + monto a desembolsar; el anterior pasa a Renovado solo al desembolsar el nuevo; si la renovación se anula, el anterior sigue Vigente.
- Editar y anular un crédito: solo en Por aprobar o Aprobado; anular exige motivo y deja el crédito en Anulado.
- Pago igual a la deuda total para cancelar: el crédito pasa a Cancelado.
- Anulación de un pago: las cuotas vuelven a su estado previo.

---

## 7. Modelo de datos en Supabase

Son 18 tablas en Postgres. Montos `numeric(12,2)`, tasas `numeric(9,6)`, fechas `date`. Todas las tablas llevan `id uuid`, `created_at` y `created_by`.

| Tabla | Campos principales | Notas |
| --- | --- | --- |
| `negocio` | nombre (MamyTuyni), logo, teléfono, pct_min_renovacion (30 por defecto) | Una sola fila; se usa en cuponeras, recibos y renovaciones |
| `usuarios` | auth_user_id, usuario, dni, nombres, apellidos, celular, correo, activo, debe_cambiar_clave, ultimo_acceso | Una persona = una cuenta. Usuario y DNI únicos. Enlazada a `auth.users` |
| `perfiles_acceso` | codigo (prestamista, recuperador, cliente), nombre, descripción, es_sistema | Catálogo fijo de 3 perfiles en el MVP |
| `usuario_perfiles` | usuario_id, perfil_codigo, es_principal, cliente_id (solo para el perfil cliente), asignado_por, asignado_en | Un usuario puede tener varios perfiles; único por (usuario_id, perfil_codigo); exactamente uno con es_principal = true por usuario. Los cambios van a `auditoria` |
| `clientes` | dni, apellidos, nombres, fecha_nacimiento, celular, dirección, referencia, negocio, latitud, longitud, clasificación, max_dias_atraso, activo | DNI único de 8 dígitos. **Sin recuperador_id**. Su acceso al portal se da con `usuario_perfiles` |
| `cliente_archivos` | cliente_id, tipo (dni_anverso, dni_reverso, negocio), ruta | Archivos en Storage, bucket privado |
| `cliente_referencias` | cliente_id, nombre, celular, parentesco | 0 o más por cliente |
| `productos` | nombre, periodo_dias, min_cuotas, max_cuotas, tea_moratoria, comision_fija, activo | Diario, Semanal, Quincenal |
| `tarifario` | producto_id, monto_desde, monto_hasta, tea, vigente_desde | Sin superposición por producto |
| `feriados` | fecha, descripción | Fecha única |
| `creditos` | codigo, cliente_id, producto_id, recuperador_id, capital, monto_entregado, tea, ted, periodo_dias, n_cuotas, modalidad, cuota, fecha_desembolso, estado, credito_origen_id, deuda_renovada, anulado_por, anulado_en, motivo_anulacion, observacion_anulacion | Estados: por_aprobar, aprobado, vigente, cancelado, renovado, rechazado, anulado. Copia de las condiciones; `recuperador_id` = responsable actual de la cobranza |
| `cuotas` | credito_id, numero, codigo_cupon, fecha_vencimiento, dias, saldo_capital, capital, interes, comision, total, pagado_capital, pagado_interes, pagado_mora, pagado_comision, estado | pendiente, parcial, pagada |
| `pagos` | credito_id, recuperador_id, registrado_por, fecha_pago, monto, monto_recibido, medio (efectivo, voucher), voucher_ruta, banco, numero_operacion (único para vouchers), fecha_operacion, estado, validado_por, validado_en, anulado_por, motivo_anulacion, cierre_id | aplicado, pendiente_validacion, rechazado, anulado |
| `pago_detalle` | pago_id, cuota_id, comision, mora, interes, capital | Cómo se repartió cada pago |
| `cierres_caja` | recuperador_id, fecha, total_sistema, total_entregado, faltante, estado, recibido_por | Uno por recuperador y día |
| `deudas_recuperador` | recuperador_id, cierre_id, monto, saldo, estado | Faltantes por regularizar |
| `asignaciones` | credito_id, recuperador_anterior, recuperador_nuevo, fecha, hecho_por, motivo | Historial de asignaciones de créditos |
| `auditoria` | tabla, registro_id, acción, antes, después, usuario, fecha | Llenada por triggers |

### 7.1 Seguridad (RLS)

- Funciones auxiliares: `fn_tiene_perfil(perfil)` devuelve si el usuario autenticado tiene ese perfil activo en `usuario_perfiles`; `fn_usuario_actual()` devuelve su `usuarios.id`. Las políticas las usan en lugar de un campo de rol único.
- Un usuario con varios perfiles recibe la suma de sus permisos en la base de datos; la interfaz muestra solo el menú del perfil activo.
- **Prestamista:** acceso total, incluida la administración de usuarios y la asignación de perfiles.
- **Recuperador:** lee y escribe solo los créditos donde `creditos.recuperador_id = fn_usuario_actual()`, con sus cuotas y pagos, y los clientes de esos créditos o que él registró (`created_by`). No puede cambiar tarifario, productos, asignaciones ni el estado de un crédito.
- **Cliente:** solo lectura de sus propios créditos, cuotas y pagos aplicados.
- `cuotas`, `pagos`, `pago_detalle`, `asignaciones` y `usuario_perfiles` se modifican **únicamente** mediante las funciones `fn_*` (por ejemplo `fn_asignar_perfiles(usuario_id, perfiles[])`, que aplica las validaciones de la sección 4.2); sin políticas de escritura directa.
- `fn_asignar_creditos` rechaza asignar un crédito a un recuperador que es el propio cliente de ese crédito.
- Storage: bucket privado `clientes` y `vouchers`; acceso con URLs firmadas.

---

## 8. Pantallas por perfil

Mobile-first. En celular, barra de navegación inferior; en computadora, menú lateral.

**Reglas generales de interfaz (todas las pantallas):**

- **Formularios** (cliente, usuario, producto, feriado, negocio, pago):
  - Abajo, "Cancelar" (secundario, a la izquierda) y "Guardar" (principal, a la derecha). En celular, esa barra queda fija al pie de la pantalla.
  - Cancelar vuelve a la pantalla anterior sin guardar.
  - Si hay cambios sin guardar (al Cancelar, al usar el menú o al ir atrás), aparece "¿Salir sin guardar? Se perderán los cambios", con los botones "Seguir editando" y "Salir sin guardar".
  - Los campos obligatorios llevan asterisco (*). Los errores se muestran debajo de cada campo al salir de él y al guardar; al guardar, la pantalla baja al primer error.
  - Al guardar, el botón muestra "Guardando…" y se bloquea para evitar dobles registros. Al terminar, aparece un mensaje breve de éxito ("Cliente guardado").
- **Asistentes** (Nuevo crédito, Renovar, Editar crédito):
  - Botones "Cancelar", "Atrás" y "Siguiente". En el último paso, "Siguiente" se convierte en "Guardar crédito".
  - Cancelar pide confirmación: "¿Cancelar el nuevo crédito? No se guardará nada".
  - Al ir Atrás se conservan los datos ya ingresados. Los pasos ya completados de la barra de progreso se pueden tocar para volver a ellos.
- **Diálogos de confirmación:**
  - Siempre tienen "Cancelar" y la acción, y el texto nombra el registro afectado.
  - Las acciones que no se deshacen (Anular, Desactivar, Rechazar) van en rojo.
  - La tecla Esc o tocar fuera del diálogo equivale a Cancelar.
- **Navegación:**
  - Cada pantalla interna tiene un título y un botón "← Volver".
  - En computadora, además, una ruta de navegación, por ejemplo: Configuración › Usuarios › Editar.
- **Estados de las listas:**
  - Mientras carga: filas de carga (esqueleto).
  - Sin datos: mensaje y botón para crear el primero.
  - Sin resultados al buscar: "Limpiar filtros".
- **Formatos:**
  - Montos con "S/", separador de miles y 2 decimales, alineados a la derecha.
  - Fechas dd/mm/aaaa.
  - Los campos de DNI, celular y montos abren el teclado numérico en el celular.

**Regla general de listados (todas las pantallas):**

- 10 registros por página. En computadora: "Anterior / Siguiente", números de página y el texto "Mostrando 1–10 de N". En celular: botón "Ver más", que agrega los 10 siguientes.
- El buscador y los filtros actúan sobre todos los registros, no solo sobre la página visible. Al buscar o filtrar se vuelve a la página 1.
- Si no hay resultados: mensaje "No se encontraron resultados" y botón "Limpiar filtros".
- Orden por defecto:
  - los más recientes primero;
  - Morosidad y Asignación de créditos: más días de atraso primero;
  - Productos y Perfiles: por nombre.
- Excepciones sin paginación:
  - la Ruta de hoy del recuperador (muestra todas las cuotas del día);
  - el cronograma de un crédito (muestra todas sus cuotas);
  - la cuponera impresa.
- Las exportaciones e impresiones de reportes incluyen todos los registros filtrados, no solo la página.
- Con base de datos: la consulta pide solo la página actual (`range(desde, hasta)` en Supabase, con `count` para el total). Nunca se trae la tabla completa al navegador.

### 8.1 Prestamista

| Pantalla | Qué hace |
| --- | --- |
| Panel de control | Indicadores del día y del mes; alertas (créditos por aprobar, vouchers por validar, cierres abiertos) |
| Clientes | Buscar por DNI, nombre o celular; ficha con datos, fotos, mapa, clasificación e historial de créditos |
| Nuevo crédito | Cliente → producto y monto (un solo paso: combo de producto + monto con la TEA del tramo) → cuotas → modalidad → recuperador → vista previa del cronograma → guardar |
| Créditos | Botón "Nuevo crédito" (el asistente solo se abre desde aquí, desde la ficha del cliente o al renovar; no es una opción del menú); lista que abre solo con los créditos **Vigentes**, con búsqueda por DNI o nombre del cliente (sin importar tildes ni mayúsculas), filtros por estado y recuperador y rango de fecha de desembolso (desde y hasta, ambas incluidas; vacías = sin límite); columnas Código / producto, Cliente, Desembolso, Monto, Saldo, Recuperador, Estado y Acciones; "Limpiar filtros" vuelve a Vigentes; acciones según estado: Ver, Editar y Anular (Por aprobar / Aprobado), Renovar (Vigente); detalle con cronograma, pagos, deuda a la fecha, historial de asignaciones |
| Renovar crédito | Monto a desembolsar (deuda actual + mínimo 30%) → producto y monto fijo → cuotas → modalidad → recuperador → vista previa → guardar |
| Bandeja de aprobación | Créditos propuestos: aprobar (confirmando recuperador), ajustar o rechazar; luego registrar el desembolso |
| Asignación de créditos | Ver 8.2 |
| Vouchers por validar | Foto del voucher junto a los datos del pago: validar (se aplica) o rechazar con motivo |
| Pagos | Pestañas: Registrar pago (crédito → estado de cuenta → cuánto va a pagar con atajos → vista previa del reparto → efectivo o voucher → confirmar → recibo), Historial (todos los pagos, filtros, ver, recibo, anular el último pago) y Vouchers por validar |
| Morosidad | Cuotas vencidas de créditos vigentes (los demás estados no aparecen): días de atraso, monto, mora, recuperador y clasificación. Búsqueda por cliente, DNI, crédito o recuperador; filtros por días de atraso (1–7, 8–15, 16–30, 31–60, más de 60), por clasificación y por fecha de vencimiento de la cuota (desde y hasta, ambas incluidas; vacías = sin límite). Los totales siguen a los filtros |
| Cierres de caja | Cierres del día por recuperador, confirmar lo recibido, faltantes pendientes |
| Reportes | Grupo desplegable del menú con un submenú por reporte: Padrón de clientes, Padrón de créditos, Padrón de cobranza, Resumen de cobranza, Utilidad mensual y Cierre de caja (sección 9.2). Cada reporte tiene sus propios filtros y la exportación los respeta |
| Configuración | Pestañas Negocio, Productos (con tarifario), Feriados, Usuarios y Perfiles (ver 8.6) |

### 8.2 Asignación de créditos a recuperadores (prestamista)

- **Al crear o aprobar:** selector de recuperador, obligatorio para aprobar. Si lo propuso un recuperador, queda él por defecto y se puede cambiar.
- **Pantalla:** lista de créditos Por aprobar, Aprobados y Vigentes con columnas código, cliente, producto, saldo, días de atraso, clasificación y recuperador actual.
- **Filtros:** recuperador (incluida "Sin asignar"), cliente, producto, estado y clasificación.
- **Acción:** selección múltiple + botón "Asignar a…" (selector de recuperador + motivo). También desde el detalle del crédito, uno a uno.
- **Registro:** cada cambio va a `asignaciones`; el historial se ve en el detalle del crédito.
- **Efecto:** el crédito aparece de inmediato en "Mi ruta de hoy" del nuevo recuperador y sale de la del anterior.

### 8.3 Recuperador

| Pantalla | Qué hace |
| --- | --- |
| Mi ruta de hoy | Créditos asignados a él con cuota que vence hoy o está vencida, ordenados por atraso; botón para abrir Google Maps |
| Cobrar | La misma pantalla Registrar pago del prestamista, solo con sus créditos asignados |
| Mis clientes | Registrar cliente (fotos del DNI y del negocio, GPS) y ver su ficha |
| Proponer crédito | Igual que Nuevo crédito, pero termina en Por aprobar |
| Mi caja | Total cobrado en efectivo hoy, detalle de pagos, declarar lo entregado y cerrar |

### 8.4 Cliente

| Pantalla | Qué hace |
| --- | --- |
| Primer ingreso | Cambio obligatorio de la contraseña temporal |
| Mis créditos | Créditos vigentes con saldo, próxima cuota y días de atraso |
| Detalle | Cronograma, pagos aplicados e historial de créditos anteriores |

### 8.5 Flujo de cobro en campo

1. El recuperador abre "Mi ruta de hoy" y elige al cliente.
2. El sistema muestra el estado de cuenta a la fecha: monto vencido, cuota de hoy, deuda total y cuotas pendientes.
3. Elige cuánto va a pagar (con atajos u otro monto) y revisa la vista previa del reparto.
4. Elige el medio de pago: efectivo (con vuelto) o voucher (foto, banco y n.º de operación).
5. Efectivo: se aplica de inmediato. Voucher: queda pendiente de validación.
6. Aparece el recibo con dos botones: **Enviar por WhatsApp** e **Imprimir**.

### 8.6 Mantenimientos

Las reglas de alta, edición y desactivación están en la sección 5.12; las de usuarios y perfiles, en las secciones 4.2 a 4.4.

**Productos (Configuración → Productos):**

- Lista: nombre, periodo, cuotas mínimas y máximas, tasa de mora, comisión, número de tramos y estado. Acciones: Nuevo, Editar, Activar/Desactivar.
- Formulario: nombre, periodo en días, cuotas mínimas y máximas, tasa de mora anual (%), comisión fija (S/), estado y, en el mismo formulario, la tabla editable de tramos del tarifario (monto desde, monto hasta, TEA) con "Agregar tramo" y "Quitar tramo", ordenados por monto.

**Usuarios (Configuración → Usuarios):**

- Una sola lista de todos los usuarios (sin secciones por perfil): nombre, usuario, DNI, etiquetas de perfiles, celular, estado y último acceso. Buscador por nombre, usuario o DNI; filtros por perfil y estado. Botón "Nuevo usuario"; acciones por fila: Editar, Restablecer contraseña, Activar/Desactivar.
- Nuevo usuario (formulario con el mismo diseño que Productos): datos de la persona → combo de selección única "Perfil" (principal), cargado desde Configuración → Perfiles (si es Cliente, se enlaza al cliente con el mismo DNI o se pide registrarlo primero) → guardar → contraseña temporal con "Copiar" y "Enviar por WhatsApp". Los perfiles adicionales se dan en Configuración → Perfiles.
- Filtros rápidos: Todos, Prestamistas, Recuperadores y Clientes (incluyen perfiles principales y adicionales).
- Editar usuario: el mismo formulario (el usuario no se cambia); un cambio del perfil principal se guarda en el historial.
- Sin vista "Ver usuario". El formulario no muestra relaciones con clientes, créditos ni cajas. Los bloqueos al desactivar se informan solo con un mensaje.

**Perfiles (Configuración → Perfiles):**

- Lista de los 3 perfiles del sistema con descripción y número de usuarios activos.
- Detalle: matriz de permisos en modo lectura (sección 4.1), usuarios que tienen el perfil (Principal / Adicional), botón "Asignar a un usuario" (como adicional) y acción "Quitar" para los adicionales.

**Clientes (menú Clientes):**

- Lista (tarjetas en celular): DNI, nombre, celular, negocio, clasificación, créditos vigentes, saldo y estado. Buscador por DNI, nombre o celular; filtros por clasificación y estado. Acciones: Nuevo, Ver, Editar.
- Formulario en secciones: datos personales (DNI con aviso si ya existe, apellidos, nombres, fecha de nacimiento, celular) → domicilio y negocio (dirección, referencia, negocio, "Usar mi ubicación" o latitud/longitud a mano) → fotos (DNI anverso y reverso obligatorias, negocio opcional) → referencias personales (0 o más).
- Ficha: datos, fotos ampliables, ubicación, referencias, clasificación, créditos vigentes e históricos con su recuperador, y botones Editar, Nuevo crédito y "Crear acceso al portal" (abre Nuevo usuario con el perfil Cliente marcado; solo Prestamista).
- El recuperador no se elige en el cliente: se asigna en cada crédito.

---

## 9. Reportes, cuponera, WhatsApp y panel de control

Reportes es un grupo desplegable del menú del Prestamista; cada reporte es un submenú con su propia pantalla. Todos se exportan a PDF y Excel con los registros filtrados, y el PDF indica los filtros aplicados.

### 9.1 Panel de control (prestamista)

| Indicador | Cálculo |
| --- | --- |
| Cobranza del día | Pagos aplicados hoy (total y por recuperador) frente a lo programado para hoy |
| Cartera activa | Saldo de capital de los créditos vigentes y número de créditos |
| Cuotas vencidas | Número y monto pendiente, con mora |
| Monto pendiente de cobro | Total por cobrar de los créditos vigentes (capital + interés programado) |
| Cartera por clasificación | Clientes y saldo en Normal, Problema Potencial y Pérdida |
| Utilidad del mes | Interés + mora + comisiones **cobrados** en el mes (criterio de caja) |
| Pendientes | Créditos por aprobar, vouchers por validar, cierres abiertos, faltantes de recuperadores |
| Top 10 con más atraso | Los 10 créditos con más días de atraso (cliente, días, monto vencido), con enlace "Ver todos" a Morosidad |
| Top 10 saldos más altos | Los 10 créditos vigentes con mayor saldo, con enlace "Ver todos" a Créditos |

### 9.2 Reportes

| Reporte (submenú) | Filtros | Contenido |
| --- | --- | --- |
| Padrón de clientes | Fecha de desembolso desde y hasta. Con rango, solo clientes con al menos un crédito desembolsado en él; sin rango, todos (también los que no tienen créditos) | DNI, cliente, celular, negocio, clasificación y estado actual |
| Padrón de créditos | Fecha de desembolso desde y hasta, estado del crédito, recuperador (incluye "Sin asignar") y clasificación del cliente | Código, cliente, desembolso, monto, saldo, estado, recuperador y clasificación |
| Padrón de cobranza | Solo créditos vigentes. Fecha de vencimiento desde y hasta, días de atraso desde y hasta (números enteros) y clasificación | Una fila por cuota pendiente, vencida o por vencer: vencimiento, cliente, crédito, cuota, días de atraso (0 si aún no vence), monto por cobrar, mora, recuperador y clasificación. Reemplaza al antiguo reporte Deudores |
| Resumen de cobranza | Fecha de pago desde y hasta | Por recuperador: número de pagos aplicados, efectivo, voucher y total |
| Utilidad mensual | Año (los años con pagos aplicados y el actual; abre en el año actual) | Gráfico de barras apiladas con los 12 meses del año (intereses, mora y comisiones; el detalle de cada mes y el total del año al pasar el mouse o tocar la barra) y, debajo, la tabla por mes con intereses, mora, comisiones y utilidad cobrados (criterio de caja). La exportación lleva la tabla |
| Cierre de caja | Fecha del cierre desde y hasta | Fecha, recuperador, sistema, entregado, faltante y estado |

Reglas comunes de los filtros: "desde" y "hasta" incluyen ambos días y vacío = sin límite (todos abren sin fechas); si "desde" es posterior a "hasta", o los días de atraso no son enteros desde 0 o están invertidos, se muestra un aviso en rojo, el reporte queda vacío y no se puede exportar. Al cambiar de reporte, los filtros vuelven a su valor inicial (decisión 60).

### 9.3 Cuponera

- PDF A4, varios cupones por página, separados por líneas de corte punteadas.
- Cada cupón: nombre del negocio, código de cupón (`CR000000001-001`), nombre del deudor, número de cuota, fecha de vencimiento y monto.
- Para todo el crédito o solo las cuotas pendientes.

### 9.4 Recibo de pago y WhatsApp

- Mismos datos del cupón + fecha de pago, monto pagado y saldo pendiente.
- Se genera como imagen PNG y como PDF imprimible.
- **WhatsApp (sin costo, sin API de WhatsApp Business):** en el celular se usa la Web Share API para compartir la imagen; además se abre `https://wa.me/51<celular>?text=<mensaje>` con el texto listo. En computadora, se descarga la imagen y se abre el enlace.
- El mismo mecanismo envía la contraseña temporal del cliente.

---

## 10. Arquitectura y estructura del repositorio

Repositorio: GitHub `antoniosnc/mamy-tuyni-journey-coupons`, conectado a Lovable por la rama `main`.

```
Navegador (TanStack Start + React 19, mobile-first)
   │  supabase-js (Auth, RPC a fn_*, consultas con RLS, Storage)
   ▼
Supabase
   ├─ Postgres: tablas + RLS + funciones fn_* (motor) + triggers de auditoría
   ├─ pg_cron: fn_recalcular_clasificacion() diario 00:05 America/Lima
   ├─ Auth: prestamista, recuperadores, clientes
   └─ Storage: buckets privados clientes/ y vouchers/
Servidor de la app: TanStack Start con SSR, empaquetado por Nitro
Vercel: hosting (variables VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY)
GitHub: repositorio único compartido por Lovable y Antigravity
```

### 10.1 Base técnica del repositorio

| Pieza | Qué usa |
| --- | --- |
| Framework | TanStack Start 1.168 + TanStack Router 1.170 (rutas por archivos, SSR), React 19, Vite 8 |
| Configuración de Vite | `@lovable.dev/vite-tanstack-config`: ya incluye TanStack Start, React, Tailwind, alias `@`, variables `VITE_*` y Nitro. Nada de esto se agrega a mano en `vite.config.ts` |
| Servidor | Nitro, que Lovable deja con destino Cloudflare (por eso existen `.wrangler/` y `src/server.ts`) |
| Interfaz | Tailwind 4, shadcn/ui (Radix), lucide-react, sonner (avisos), vaul (paneles en celular) |
| Formularios | react-hook-form + zod |
| Datos en pantalla | TanStack Query (ya instalado; se usará con Supabase) |
| Gráficos | recharts |
| PDF y Excel | jspdf + jspdf-autotable (cuponera, recibos, reportes), xlsx (exportaciones; ver sección 15) |
| Pruebas | Vitest + Testing Library (`src/test/`) |
| Scripts | `npm run dev`, `npm run build`, `npm run test`, `npm run lint` |

### 10.2 Convenciones que ya sigue el código

- **Rutas** en `src/routes/`, con un prefijo por perfil y un layout por perfil:
  - `p.tsx` y `p.*.tsx`: Prestamista (panel, clientes, créditos, nuevo crédito, aprobación, asignación, vouchers, pagos, morosidad, cierres, reportes, configuración);
  - `r.tsx` y `r.*.tsx`: Recuperador (ruta de hoy, cobrar, recibo, clientes, proponer crédito, caja);
  - `c.tsx` y `c.*.tsx`: Cliente (mis créditos y su detalle);
  - además: `index.tsx` (inicio de sesión), `cambiar-clave.tsx`, `cuponera.$id.tsx` y `__root.tsx`, que es el único layout raíz.
- **Reglas en helpers puros** de `src/lib/`, cada uno con sus pruebas en `src/test/`:
  - `finance.ts`: cronograma, mora y fechas;
  - `pagos.ts`: estado de cuenta, atajos de monto, reparto y anulación del último pago;
  - `creditos.ts`: editar, anular y renovar;
  - `usuarios.ts`: usuarios, perfiles y contraseñas temporales;
  - `clientes.ts`: clasificación;
  - `productos.ts`: validación del tarifario;
  - `paginacion.ts`: 10 por página.
- **Store de demostración:** `src/lib/store.ts` y `src/lib/seed.ts` (35 clientes, 50 créditos), guardado en el navegador. Para que la primera carga del servidor (SSR) coincida con la del navegador, el store parte de una copia fija del servidor.
- **Listados:** todos usan `usePaginacion`, `Paginacion` y `SinResultados` de `src/components/paginacion.tsx`.
- **Exportaciones:** el PDF y el Excel se cargan solo cuando se usan, para que la navegación inicial sea liviana.
- **Reportes:** un solo catálogo `REPORTES` en `src/lib/reportes.ts` (slug, título, etiqueta de fechas y filtros de cada reporte) alimenta el submenú del menú lateral, la fila de reportes en celular y la ruta `p.reportes.$tipo.tsx`; `p.reportes.index.tsx` y un slug desconocido llevan al primer reporte. Filas, validación de filtros y texto del PDF van en `datosReporte`, `errorFiltroReporte` y `describirFiltro`, con pruebas en `src/test/reportes.test.ts`. Para agregar un reporte basta con una entrada en el catálogo y su rama en `datosReporte`. El gráfico de Utilidad mensual (`src/components/grafico-utilidad.tsx`, recharts) usa `utilidadPorMes`, que devuelve los 12 meses y cuadra con la tabla (probado); sus 3 colores están validados para daltonismo y la tabla queda siempre debajo como lectura alternativa. En celular, la fila de reportes se desplaza para mostrar el reporte abierto.
- **Grupos del menú:** una opción con submenús (hoy solo Reportes) se despliega en el menú lateral y abre sola cuando se está en una de sus pantallas. En celular la opción del menú "Más" abre la primera pantalla del grupo, y las demás se eligen desde una fila de botones arriba de la pantalla.
- **Búsquedas:** usan `coincideBusqueda` de `src/lib/utils.ts`, que ignora tildes, mayúsculas y espacios repetidos ("huaman" encuentra "Huamán"). Si se busca por nombre, se acepta nombre + apellido y apellido + nombre.
- **Filtros de listados:** buscador con ícono a la izquierda y combos de filtro en la misma fila (dos columnas en celular). El texto de "Todos los …" debe verse completo. "Limpiar filtros" (en `SinResultados`) devuelve todos los filtros, incluida la búsqueda y las fechas, a su valor inicial. Los totales de la pantalla siguen a los filtros. Las reglas de filtrado van en un helper puro con pruebas (ejemplo: `src/lib/morosidad.ts`).
- **Rangos de fechas:** "desde" y "hasta" incluyen ambos días; vacío = sin límite; si "desde" es posterior a "hasta" se muestra un aviso en rojo y la lista queda vacía.
- **Tarjetas de opción** (`Button variant="choice"`): crecen con su contenido (el alto y el relleno los fija la variante, no el tamaño). Dentro de una grilla tienen el mismo alto, con la misma estructura en todas (título truncado con `title`, datos secundarios y pie con etiqueta). Si son más de 10, se paginan como cualquier listado.
- **Nombres accesibles únicos:** dos botones visibles no comparten el mismo nombre en una pantalla (la paginación usa "Página siguiente" y "Página anterior" para no confundirse con el "Siguiente" del asistente).
- **Acciones que pueden fallar** (validar, cerrar caja, registrar pago): la regla vive en un helper `bloqueo*` que devuelve el motivo o `null`; la acción lanza el error y la pantalla lo muestra con `toast.error`, nunca falla en silencio.
- **Datos de prueba:** las horas se escriben con `padStart(2, "0")` ("08:30", "12:30"; nunca "012:30").

### 10.3 Del prototipo a producción

| Hoy (prototipo) | En producción |
| --- | --- |
| `store.ts` + `seed.ts` en el navegador | Tablas de Supabase + `supabase/seed.sql` con los mismos usuarios y datos de prueba |
| Cálculo en `finance.ts`, `pagos.ts` y `creditos.ts` | Funciones `fn_*` en SQL. Los `.ts` y sus pruebas quedan como referencia para las pruebas pgTAP (igual que `tools/motor_referencia.py`) |
| Acceso de demostración (`demo-access.ts`, `usuarios.ts`) | Supabase Auth + `usuario_perfiles` + RLS. Los filtros de visibilidad del prototipo no son seguridad |
| Fecha fija `TODAY = "2026-12-01"` en `finance.ts` | `current_date` de la base en `America/Lima` |
| Paginación en memoria | La misma interfaz, con consultas `range(desde, hasta)` y `count` |
| Pruebas Vitest | Se mantienen para la interfaz y los helpers que sigan en uso; el motor se prueba con pgTAP en `supabase/tests/` |

Cada fase reemplaza el store solo en las pantallas que conecta, y el resto del prototipo sigue funcionando con datos de prueba hasta su fase.

- **Sesión y SSR:** la sesión de Supabase vive en el navegador. Las pantallas con datos de la sesión los cargan en el cliente con TanStack Query. Las funciones de servidor de TanStack Start no calculan dinero.
- **Despliegue en Vercel:** Nitro viene con destino Cloudflare. En la fase 1 hay que:
  - cambiar el destino a Vercel con la opción de Nitro que acepte `defineConfig` de `@lovable.dev/vite-tanstack-config` (verificarla en su documentación);
  - comprobarlo con una vista previa de Vercel, sin esperar a la fase 5.

### 10.4 Estructura del repositorio

```
mamy-tuyni-journey-coupons/
├─ AGENTS.md                  # bloque de Lovable + reglas del proyecto (sección 2)
├─ roadmap.md                 # avance del prototipo (lo mantiene Lovable)
├─ docs/
│  ├─ MASTER.md               # este documento
│  ├─ AVANCE.md               # bitácora entre laptops: estado actual y sesiones
│  └─ excel/                  # Calculo de interes.xlsx, Tarifario.xlsx (por subir)
├─ supabase/                  # nuevo en la fase 1
│  ├─ migrations/             # SQL versionado: tablas, RLS, funciones, cron
│  ├─ seed.sql                # productos, tarifario, negocio, usuarios de prueba
│  └─ tests/                  # pruebas pgTAP del motor (casos de la sección 6.5)
├─ tools/
│  └─ motor_referencia.py     # Anexo A: referencia para comparar resultados
├─ vite.config.ts             # @lovable.dev/vite-tanstack-config
└─ src/
   ├─ routes/                 # __root.tsx; p.* Prestamista, r.* Recuperador, c.* Cliente
   ├─ components/             # ui/ (shadcn) y componentes comunes (paginacion.tsx, etc.)
   ├─ hooks/
   ├─ lib/                    # helpers puros, store de demostración; supabase.ts (nuevo)
   ├─ test/                   # pruebas Vitest
   ├─ router.tsx, start.ts, server.ts
   └─ routeTree.gen.ts        # se genera solo: no editar
```

**Variables de entorno:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (la clave publishable o "anon" de Supabase), en un archivo `.env.local` que no se sube al repositorio, y en Vercel. La clave `service_role` **nunca** va al frontend ni al repositorio.

---

## 11. Plan por fases

Cada fase termina en algo usable y probado. La fase 0 se hizo en Lovable. Desde la fase 1 todo se construye en Antigravity: cada fase conecta a Supabase las pantallas que ya existen en el prototipo, sin rehacerlas.

**Estado al 04/12/2026:** fase 0 terminada (prompts P0 a P8, detalle en `roadmap.md`). Siguiente paso: prompt inicial para Antigravity (sección 12.3) y luego la fase 1.

| Fase | Contenido | Criterio de terminado |
| --- | --- | --- |
| 0. Prototipo (sin base de datos) — **terminada** | Todas las pantallas con datos de prueba (prompts P0 a P8 de la sección 12.1) | El dueño y un recuperador recorren los flujos en el celular y los aprueban |
| 1. Base y configuración | Proyecto propio de Supabase, CLI y `supabase-js`, carpeta `supabase/`, despliegue de prueba en Vercel, usuarios con varios perfiles, perfiles de acceso, login con desplegable de perfil, menú por perfil activo, negocio, mantenimiento de productos y tarifario, feriados, auditoría | Un usuario con 2 perfiles entra con cada uno y ve el menú correcto; el tarifario rechaza tramos superpuestos |
| 2. Clientes | Mantenimiento de clientes con fotos y GPS, búsqueda, ficha, referencias, acceso al portal | Un recuperador registra un cliente desde el celular con fotos y ubicación; no ve clientes ajenos |
| 3. Motor y créditos | Funciones SQL del cronograma + pruebas, nuevo crédito con vista previa, aprobación, desembolso, renovación, edición y anulación, asignación de créditos | Los 4 casos de la sección 6.5 pasan; un crédito propuesto por recuperador se aprueba, se asigna y se desembolsa |
| 4. Cobranza y caja | Módulo Pagos (registrar, historial, vouchers), aplicación, mora, clasificación diaria, anulaciones, cierre de caja y faltantes | Un día completo de cobro simulado cuadra en caja; la clasificación cambia con el atraso |
| 5. Salidas y portal | Cuponera PDF, recibo + WhatsApp, reportes, panel, portal del cliente, OCR del DNI, despliegue a producción en Vercel | El cliente entra con su DNI y ve su cronograma; la cuponera se imprime bien en A4 |

---

## 12. Prompts para Lovable y Antigravity

Hay tres juegos de prompts:

- **12.1 Prototipo (fase 0):** solo interfaz con datos de prueba. Estos prompts **no** mencionan stack técnico, base de datos ni integraciones externas, porque Lovable usa sus propias tecnologías y todavía no se conecta nada.
- **12.1 está terminado**: sirve como historial de lo que se pidió a Lovable.
- **12.2 Construcción (fases 1 a 5), en Antigravity:** conectan Supabase y aplican las reglas de oro de la sección 2.
- **12.3 Prompt inicial para Antigravity:** se envía una sola vez, antes de la fase 1.

### 12.1 Prototipo (sin base de datos)

Enviar en este orden, uno por mensaje, probando cada uno antes del siguiente: P0 → P1 → P2 → P3. Si ya se envió una versión anterior de Usuarios, enviar P2b.

#### P0 — Prototipo inicial

```markdown
Crea una web app llamada "MamyTuyni" para gestionar microcréditos y cobranzas de un prestamista y sus cobradores. Debe ser un prototipo navegable, en español (Perú), con datos de prueba para que todas las pantallas se vean y funcionen.

## Diseño y estética
- Diseño profesional, limpio y confiable, con un color principal sobrio (verde azulado).
- Colores para la clasificación de clientes: Normal (verde), Problema Potencial (ámbar), Pérdida (rojo).
- Montos en soles con formato "S/ 1,234.56". Fechas en formato dd/mm/aaaa.
- Botones grandes y fáciles de tocar: el cobrador usa la app en la calle, con una mano.

## Navegación
- En celular: barra de navegación inferior. En computadora: menú lateral.
- Inicio de sesión con un desplegable de Perfil (Prestamista, Recuperador, Cliente), Usuario y Contraseña.
- Cada perfil ve solo su propio menú y sus pantallas.
- El cliente que entra por primera vez ve una pantalla de "Cambiar contraseña" antes de continuar.

## Datos de prueba
- Productos: Diario (pago cada 1 día), Semanal (cada 7 días), Quincenal (cada 15 días).
- Tarifario de tasas anuales (TEA) por monto:
  - Diario: S/ 1,000 a 5,000 = 50%; S/ 5,000.01 a 15,000 = 75%; S/ 15,000.01 a 30,000 = 85%.
  - Semanal: 65%, 75%, 85% en los mismos rangos.
  - Quincenal: 70%, 85%, 60% en los mismos rangos.
- 2 recuperadores, 12 clientes peruanos con DNI de 8 dígitos y distintas clasificaciones.
- 15 créditos en distintos estados: Por aprobar, Aprobado, Vigente, Cancelado, Renovado, Rechazado y Anulado.
- Códigos de crédito con el formato "CR000000001". Códigos de cupón con el formato "CR000000001-001" (crédito + guion + número de cuota con 3 dígitos).
- Ejemplo de cronograma: préstamo de S/ 5,000, TEA 50%, 20 cuotas diarias, desembolso 28/11/2026. Cuota de S/ 252.97; la última cuota es de S/ 252.95.
- Para la vista previa del cronograma usa este cálculo:
  - Tasa diaria = (1 + TEA)^(1/360) − 1.
  - Cuota fija = monto ÷ suma de (1 + tasa diaria)^(−días desde el desembolso hasta cada vencimiento), redondeada a 2 decimales.
  - La última cuota paga todo el saldo que quede.

## Páginas del PRESTAMISTA
1. Panel de control: tarjetas de cobranza del día frente a lo programado, cartera activa (saldo y número de créditos), cuotas vencidas (cantidad y monto), monto pendiente de cobro y utilidad del mes (intereses y mora cobrados); gráfico de barras de clientes por clasificación; lista de pendientes (créditos por aprobar, vouchers por validar, cierres de caja abiertos).
2. Clientes: búsqueda y ficha (ver P3).
3. Nuevo crédito, asistente paso a paso: cliente → producto y monto en un solo paso (combo de producto; al escribir el monto muestra la tasa del rango o un error si está fuera de rango) → número de cuotas → modalidad ("Cobra todos los días" o "No cobra domingos ni feriados") → recuperador → vista previa del cronograma (n.º, fecha, días, saldo, capital, interés, cuota) → guardar.
4. Créditos: lista con filtros por estado y recuperador; detalle con cronograma y estado de cada cuota (pendiente, parcial, pagada, vencida), pagos, deuda a la fecha, historial de cambios de recuperador y botones Renovar, Cancelar e Imprimir cuponera.
5. Bandeja de aprobación: créditos propuestos por recuperadores, con Aprobar (confirmando el recuperador), Rechazar con motivo y Registrar desembolso.
6. Asignación de créditos: tabla con código, cliente, producto, saldo, días de atraso, clasificación y recuperador actual; filtros (incluido "Sin asignar"); selección múltiple; botón "Asignar a…" con elección de recuperador y motivo. El recuperador se asigna a cada crédito, no al cliente.
7. Vouchers por validar: imagen del voucher junto a los datos del pago, con Validar y Rechazar con motivo.
8. Morosidad: cuotas vencidas con cliente, crédito, días de atraso, monto, mora, recuperador y clasificación.
9. Cierres de caja: por recuperador y día, efectivo según el sistema, monto entregado y faltante; botón Confirmar recepción; los faltantes quedan como deuda del recuperador.
10. Reportes: menú desplegable con los submenús Padrón de clientes, Padrón de créditos, Padrón de cobranza, Resumen de cobranza, Utilidad mensual y Cierre de caja, cada uno con sus filtros (sección 9.2) y botones "Exportar PDF" y "Exportar Excel".
11. Configuración: pestañas Negocio, Productos, Feriados, Usuarios y Perfiles.

## Páginas del RECUPERADOR
1. Mi ruta de hoy: tarjetas de sus créditos con cuota que vence hoy o está vencida, ordenadas por días de atraso, con el monto a cobrar y un botón "Cómo llegar".
2. Cobrar: elegir cliente → ver deuda a la fecha (cuotas vencidas, mora, cuota de hoy) → monto recibido → Efectivo o Voucher (tomar o subir foto) → confirmar → recibo.
3. Recibo: nombre del negocio, código de cupón, cliente, cuota, vencimiento, fecha de pago, monto pagado y saldo, con botones "Enviar por WhatsApp" e "Imprimir".
4. Mis clientes: lista y registro de clientes.
5. Proponer crédito: el mismo asistente de Nuevo crédito, que termina en "Por aprobar".
6. Mi caja: total cobrado en efectivo hoy, lista de pagos, campo "Monto entregado" y botón "Cerrar caja".

## Páginas del CLIENTE (solo consulta)
1. Mis créditos: tarjetas con saldo, próxima cuota, fecha de vencimiento y días de atraso.
2. Detalle: cronograma, pagos aplicados e historial de créditos anteriores.

## Cuponera
Vista de impresión en hoja A4 con varios cupones por página, separados por líneas de corte punteadas. Cada cupón muestra: nombre del negocio, código de cupón, nombre del deudor, número de cuota, fecha de vencimiento y monto.

## Notas importantes
- Mobile first: todo debe verse y usarse bien en un celular de 375 px de ancho.
- Diseño profesional y consistente en todas las pantallas.
- Toda la navegación debe funcionar con los datos de prueba.
- Cada perfil ve solo lo que le corresponde.
```

#### P1 — Mantenimiento de productos y tarifario

```markdown
Agrega al menú del Prestamista, dentro de Configuración, un mantenimiento completo de Productos con su tarifario.

Lista de productos:
- Tabla con nombre, periodo (días), cuotas mínimas y máximas, tasa de mora, comisión, número de tramos del tarifario y estado (Activo / Inactivo).
- Botón "Nuevo producto" y, en cada fila, acciones Editar y Activar/Desactivar.
- Un producto no se elimina, solo se desactiva. Un producto inactivo no aparece al crear créditos nuevos.

Formulario de producto (crear y editar):
- Nombre (obligatorio, único).
- Periodo en días (obligatorio, número entero mayor que 0; ejemplos: 1 diario, 7 semanal, 15 quincenal).
- Cuotas mínimas y cuotas máximas (obligatorias, enteros, la mínima no puede ser mayor que la máxima).
- Tasa de mora anual en % (por defecto 0).
- Comisión fija en S/ (por defecto 0).
- Estado Activo / Inactivo.

Tarifario dentro del mismo formulario:
- Tabla editable de tramos con monto desde, monto hasta y TEA en %. Botones "Agregar tramo" y "Quitar tramo".
- Validaciones con mensajes claros: "monto desde" menor que "monto hasta"; los tramos no pueden superponerse; la TEA debe ser mayor que 0; debe haber al menos un tramo.
- Ordena los tramos por monto de forma automática.

Al guardar un producto editado, muestra el aviso: "Los cambios solo aplican a créditos nuevos; los créditos existentes conservan sus condiciones."

Usa como datos de prueba los 3 productos y el tarifario que ya existen: Diario, Semanal y Quincenal.
```

#### P2 — Usuarios con varios perfiles, Perfiles de acceso e inicio de sesión

```markdown
Corrige Configuración → Usuarios y agrega Configuración → Perfiles. Cada usuario es una persona con una sola cuenta (usuario y contraseña), y a esa cuenta se le asignan uno o varios perfiles de acceso: Prestamista, Recuperador y/o Cliente. En toda la app el perfil de administración se llama "Prestamista".

## Usuarios
Lista:
- Tabla (tarjetas en celular) con nombre completo, usuario, DNI, perfiles asignados (una etiqueta de color por perfil), celular, estado (Activo / Inactivo) y último acceso.
- Buscador por nombre, usuario o DNI; filtros por perfil y por estado.
- Una sola lista para todos los perfiles: no hay secciones ni formularios separados por perfil.
- Botón "Nuevo usuario"; en cada fila: Editar, Restablecer contraseña y Activar/Desactivar.
- Los usuarios no se eliminan, solo se desactivan.

Nuevo usuario:
1. Datos de la persona: nombres y apellidos (obligatorio); DNI (8 dígitos, obligatorio, único); celular (9 dígitos que empiezan con 9, obligatorio); correo (opcional); usuario (obligatorio, único; se sugiere primera letra del nombre + apellido, por ejemplo "jperez"; si solo será Cliente, se sugiere su DNI).
2. Perfiles: combo desplegable de selección única (perfil principal) cuyas opciones se cargan de la lista de Configuración → Perfiles (hoy Prestamista, Recuperador, Cliente; si mañana hay más, aparecen solos); los perfiles adicionales se asignan en Configuración → Perfiles. Si se marca Cliente, se busca un cliente registrado con el mismo DNI y se enlaza, mostrando su nombre y clasificación; si no existe, se muestra "Primero registra al cliente con este DNI" con un botón a Nuevo cliente con el DNI ya escrito.
3. Contraseña temporal: se genera automáticamente (8 caracteres, letras y números) y se muestra una sola vez, con los botones "Copiar" y "Enviar por WhatsApp". El mensaje incluye el nombre del negocio, el usuario, la contraseña temporal y los perfiles asignados.
4. Guardar: el usuario queda Activo y marcado como "debe cambiar la contraseña".

Editar usuario: el mismo formulario con los datos cargados (el campo usuario no se cambia). En el combo se cambia el perfil principal; los adicionales se gestionan en Configuración → Perfiles. Todo cambio queda en el historial de perfiles.

Reglas:
- Debe quedar al menos un perfil; para quitar todos, se desactiva el usuario.
- Recuperador con créditos vigentes asignados: no se puede quitar ese perfil ni desactivar al usuario; mensaje "Primero reasigna sus N créditos vigentes" con botón a Asignación de créditos filtrada por esa persona.
- Prestamista: nadie se quita a sí mismo el perfil ni se desactiva a sí mismo; no se puede dejar sin ningún Prestamista activo.
- Cliente: quitar el perfil solo quita el acceso al portal; sus créditos no cambian.
- Restablecer contraseña: pide confirmación ("¿Restablecer la contraseña de [nombre]?"), genera una nueva contraseña temporal, la muestra una sola vez con "Copiar" y "Enviar por WhatsApp" y vuelve a ser obligatorio cambiarla. La contraseña actual nunca se muestra.
- Solo las personas con perfil Recuperador activo aparecen en los selectores de recuperador, y nunca para los créditos donde ellas mismas son el cliente.

Sin vista "Ver usuario": el formulario queda limpio de relaciones con clientes, créditos y cajas.

## Perfiles
- Lista de los 3 perfiles del sistema (Prestamista, Recuperador, Cliente) con descripción, número de usuarios activos y la etiqueta "Perfil del sistema".
- Al abrir un perfil: su matriz de permisos en modo lectura, la lista de usuarios que lo tienen (Principal / Adicional) y el botón "Asignar a un usuario", que lo agrega como perfil adicional a un usuario que aún no lo tiene; "Quitar" en los adicionales. Mismas validaciones que en Usuarios.
- Los perfiles del sistema no se crean, no se eliminan, no se renombran y sus permisos no se editan.
- Permisos que muestra cada perfil:
  - Prestamista: todo — panel completo, clientes, créditos, aprobación y desembolso, asignación de créditos, cobranza, validación de vouchers, anulación de pagos, morosidad, cierres de caja, reportes y configuración (negocio, productos, feriados, usuarios y perfiles).
  - Recuperador: mi ruta de hoy, cobrar (efectivo y voucher), mis clientes (ver, crear y editar los que registró o los de sus créditos), proponer crédito, ver sus créditos asignados, cuponera y recibos de sus créditos, mi caja y su cobranza del día.
  - Cliente: solo consulta de sus créditos, cronograma, saldo, próximas cuotas e historial, y cambio de su contraseña.

## Inicio de sesión
- Reemplaza las tarjetas de perfiles por un formulario con: Perfil (desplegable: Prestamista, Recuperador, Cliente), Usuario y Contraseña, y el botón "Ingresar". Si se elige Cliente, la etiqueta Usuario cambia a "DNI".
- Si el usuario no tiene el perfil elegido: "Tu usuario no tiene el perfil Recuperador" (con el nombre del perfil elegido).
- Si está inactivo: "Usuario desactivado, comunícate con el prestamista".
- Si debe cambiar la contraseña: pantalla "Cambiar contraseña" (nueva y confirmación, mínimo 8 caracteres) antes de continuar.
- En la cabecera se muestra el perfil activo; si el usuario tiene varios perfiles, un menú "Cambiar de perfil" permite pasar a otro sin cerrar sesión.
- Debajo del formulario, un enlace "Ver usuarios de prueba" que muestra las credenciales de prueba y las llena al tocarlas.

## Datos de prueba
- "admin" (dueño): Prestamista y Recuperador; contraseña "admin123".
- "jperez" (Juan Pérez): Recuperador; contraseña "demo1234".
- "mquispe" (María Quispe): Recuperador y Cliente, con un crédito propio vigente asignado a Juan Pérez; contraseña "demo1234".
- 1 recuperador inactivo.
- 2 clientes con solo el perfil Cliente (usuario = su DNI, por ejemplo 45678912), uno con "debe cambiar la contraseña" activado; contraseña "demo1234".
```

#### P2b — Ajuste si ya se envió una versión anterior de Usuarios

```markdown
Ajusta el inicio de sesión y agrega la pestaña Perfiles, sin cambiar lo demás que ya funciona en Usuarios.

1. En toda la app, el perfil de administración se llama "Prestamista" (reemplaza "Administrador").
2. Inicio de sesión: reemplaza las tarjetas de perfiles por un formulario con Perfil (desplegable: Prestamista, Recuperador, Cliente), Usuario y Contraseña, y el botón "Ingresar". Si se elige Cliente, la etiqueta Usuario cambia a "DNI". Si el usuario no tiene el perfil elegido, muestra "Tu usuario no tiene el perfil [perfil]". Elimina la pantalla "¿Con qué perfil quieres entrar?": el perfil se elige en el login. Mantén en la cabecera el menú "Cambiar de perfil" para usuarios con varios perfiles. Agrega debajo del formulario un enlace "Ver usuarios de prueba" que muestre las credenciales de prueba y las llene al tocarlas.
3. Agrega en Configuración la pestaña "Perfiles", con los 3 perfiles del sistema (Prestamista, Recuperador, Cliente): descripción, número de usuarios activos y etiqueta "Perfil del sistema". Al abrir un perfil: matriz de permisos en modo lectura, lista de usuarios que lo tienen y botón "Asignar a un usuario" (con las mismas validaciones que en Usuarios). Los perfiles del sistema no se crean, no se eliminan, no se renombran y sus permisos no se editan.
4. Permisos que muestra cada perfil:
   - Prestamista: todo — panel completo, clientes, créditos, aprobación y desembolso, asignación de créditos, cobranza, validación de vouchers, anulación de pagos, morosidad, cierres de caja, reportes y configuración.
   - Recuperador: mi ruta de hoy, cobrar, mis clientes, proponer crédito, sus créditos asignados, cuponera y recibos de sus créditos, mi caja y su cobranza del día.
   - Cliente: solo consulta de sus créditos, cronograma, saldo, próximas cuotas e historial, y cambio de su contraseña.
```

#### P2c — Corrección de la pantalla Usuarios (con el mismo diseño de Productos)

```markdown
Rehaz Configuración → Usuarios para que se vea y funcione igual que Configuración → Productos: mismo diseño de tabla, misma ubicación del botón "Nuevo", mismas acciones por fila, mismo estilo de formulario, mensajes y confirmaciones. No cambies Productos ni el inicio de sesión. Esta pantalla solo administra cuentas de acceso: no muestra créditos, cobranza, cajas ni fichas de clientes.

Quita lo que hay hoy: la sección "Recuperadores" con interruptores, el formulario "Crear recuperador", el bloque fijo "Nuevo usuario" con casillas y la lista "Todos los usuarios".

Lista de usuarios (como la lista de productos):
- Tabla (tarjetas en celular) con:
  - nombre completo, usuario y DNI;
  - perfil principal;
  - perfiles adicionales (etiquetas más claras);
  - celular, último acceso y estado (Activo / Inactivo).
- Encima de la tabla: filtros rápidos (Todos, Prestamistas, Recuperadores y Clientes) y un buscador por nombre, usuario o DNI.
- Los filtros rápidos incluyen al usuario si tiene ese perfil, sea principal o adicional.
- Botón "Nuevo usuario" en el mismo lugar que "Nuevo producto".
- En cada fila, las mismas acciones que en Productos (Editar y Activar/Desactivar) más "Restablecer contraseña".
- Un usuario no se elimina, solo se desactiva. Un usuario inactivo se ve en gris, no puede iniciar sesión y se puede reactivar.

Formulario de usuario (crear y editar, con el mismo estilo que el formulario de producto), solo con estos campos:
- Nombres y apellidos (obligatorio).
- DNI (obligatorio, 8 dígitos, único).
- Celular (obligatorio, 9 dígitos que empiezan con 9).
- Correo (opcional).
- Usuario (obligatorio, único; se sugiere "jperez", o el DNI si solo será Cliente). En Editar no se puede cambiar.
- Perfil:
  - Combo desplegable de selección ÚNICA (obligatorio), con las opciones cargadas desde Configuración → Perfiles, para que un perfil nuevo aparezca solo.
  - Es el perfil principal del usuario.
  - Debajo, un texto de ayuda: "Para darle otro perfil, ve a Configuración → Perfiles".
- Estado Activo / Inactivo, igual que en el formulario de producto.

Al guardar:
- Al crear: muestra la contraseña temporal una sola vez, con "Copiar" y "Enviar por WhatsApp".
- Si el perfil es Cliente, la app lo relaciona sola con el cliente del mismo DNI, sin mostrar nada en el formulario. Si no hay un cliente con ese DNI, no guarda y muestra "Primero registra al cliente con este DNI en Clientes".
- Al cambiar el perfil en Editar: si el nuevo perfil ya era adicional, deja de ser adicional, y el cambio se guarda en el historial.

Restablecer contraseña:
- Pide confirmación: "¿Restablecer la contraseña de [nombre]?".
- Genera una nueva contraseña temporal, la muestra una sola vez con "Copiar" y "Enviar por WhatsApp", y marca al usuario como "debe cambiar la contraseña".
- La contraseña actual nunca se muestra.

Reglas al desactivar o cambiar el perfil (solo mensajes de bloqueo, sin mostrar detalle):
- Si un Recuperador tiene créditos vigentes asignados, no se puede desactivar ni cambiarle el perfil Recuperador. Muestra "Primero reasigna sus N créditos vigentes en Asignación de créditos".
- Nadie se quita a sí mismo el perfil Prestamista ni se desactiva a sí mismo.
- Siempre queda al menos un Prestamista activo.

Usa los usuarios de prueba que ya existen:
- "admin": perfil principal Prestamista, adicional Recuperador.
- "mquispe": perfil principal Recuperador, adicional Cliente.
- Los demás: un solo perfil.
```

#### P2d — Perfiles adicionales desde Configuración → Perfiles

```markdown
En Configuración → Perfiles, permite asignar a un usuario perfiles adicionales a su perfil principal (el que se elige en Usuarios). No cambies Usuarios ni el inicio de sesión.

Al abrir un perfil (Prestamista, Recuperador o Cliente):
- Mantén la matriz de permisos en modo lectura.
- La lista de usuarios que tienen ese perfil muestra, en cada uno:
  - si lo tiene como "Principal" o "Adicional";
  - su estado;
  - la fecha en que se le asignó.
- Botón "Asignar a un usuario":
  - Abre un diálogo con un buscador de usuarios activos (por nombre, usuario o DNI) que aún no tienen este perfil.
  - Al elegir uno, muestra su perfil principal y sus adicionales.
  - Al confirmar, agrega este perfil como adicional.
- En cada usuario con el perfil como Adicional, la acción "Quitar" (con confirmación) se lo quita.
- El perfil Principal no se quita aquí: se cambia en Usuarios. Muestra el texto "Perfil principal: se cambia en Usuarios".

Validaciones:
- Cliente como adicional: solo si hay un cliente registrado con el mismo DNI. Si no lo hay, muestra "Primero registra al cliente con este DNI" con un botón a Nuevo cliente.
- Quitar Recuperador: si tiene créditos vigentes asignados, no se permite. Muestra "Primero reasigna sus N créditos vigentes" con un botón a Asignación de créditos filtrada por esa persona.
- Quitar Prestamista: nadie se lo quita a sí mismo, y siempre queda al menos un Prestamista activo.
- Quitar Cliente: solo quita el acceso al portal; sus créditos no cambian.
- Una persona que es Recuperador y Cliente nunca puede ser recuperador de sus propios créditos.

Al asignar o quitar un perfil:
- Muestra un mensaje de éxito: "Se asignó Recuperador a Juan Pérez" o "Se quitó Recuperador a Juan Pérez".
- Lo guarda en el historial de perfiles del usuario.
- La etiqueta del perfil aparece o desaparece en la lista de Usuarios.
- En el inicio de sesión, el usuario ya puede (o ya no puede) entrar con ese perfil.

Los perfiles del sistema siguen sin poder crearse, eliminarse, renombrarse ni editar sus permisos.
```

#### P3 — Mantenimiento de clientes

```markdown
Mejora el módulo Clientes para que sea un mantenimiento completo (crear, ver, editar, activar/desactivar). Lo usan los perfiles Prestamista y Recuperador.

Lista de clientes:
- Tabla (tarjetas en celular) con DNI, apellidos y nombres, celular, negocio, clasificación (Normal, Problema Potencial, Pérdida), créditos vigentes, saldo total y estado (Activo / Inactivo).
- Buscador por DNI, nombre o celular; filtros por clasificación y estado.
- Botón "Nuevo cliente"; en cada fila, Ver y Editar.
- El Prestamista ve todos los clientes. El Recuperador ve solo los clientes que él registró y los que tienen un crédito asignado a él.

Formulario de cliente (crear y editar), en secciones:
1. Datos personales: DNI (obligatorio, 8 dígitos, único; si ya existe, avisa "Este DNI ya está registrado" con enlace a la ficha); apellidos y nombres (obligatorios); fecha de nacimiento (obligatoria; mayor de 18 años); celular (obligatorio, 9 dígitos que empiezan con 9).
2. Domicilio y negocio: dirección (obligatoria) y referencia; nombre o giro del negocio; botón "Usar mi ubicación" que llena latitud y longitud, con opción de escribirlas a mano.
3. Fotos: DNI anverso, DNI reverso y foto del negocio, con botones para tomar o subir la foto y vista previa. Las fotos del DNI son obligatorias para crear el cliente.
4. Referencias personales: lista de 0 o más con nombre, celular y parentesco; botones "Agregar referencia" y "Quitar".

Reglas:
- El cliente queda Activo apenas se guarda.
- El recuperador NO se elige en el cliente; se asigna después, en cada crédito.
- Un cliente no se elimina, solo se desactiva. No se puede desactivar si tiene créditos vigentes. Un cliente inactivo no aparece al crear créditos nuevos.
- La clasificación no se edita a mano: la calcula el sistema según los días de atraso.
- Al guardar, muestra un mensaje de éxito y abre la ficha del cliente.

Ficha del cliente:
- Datos, fotos ampliables, ubicación, referencias y clasificación con su color.
- Créditos del cliente (vigentes e históricos) con su recuperador asignado.
- Botones "Editar", "Nuevo crédito" (abre el asistente con el cliente ya elegido) y, solo para el Prestamista, "Crear acceso al portal" (abre Nuevo usuario con el DNI del cliente y el perfil Cliente marcado) o, si ya tiene acceso, la etiqueta "Tiene acceso al portal".

Usa los 12 clientes de prueba existentes y completa los datos que les falten.
```

#### P4 — Paginación de listados (10 por página)

```markdown
Aplica en TODOS los listados de la app (Clientes, Créditos, Pagos (Historial y Vouchers por validar), Morosidad, Asignación de créditos, Cierres de caja, Reportes, Configuración → Usuarios, Productos, Feriados y Perfiles) esta regla general. No cambies nada más del diseño.

Paginación:
- Muestra 10 registros por página.
- En computadora: debajo de la tabla, botones "Anterior" y "Siguiente", números de página y el texto "Mostrando 1–10 de N".
- En celular: botón "Ver más" al final de la lista, que agrega los 10 siguientes.
- Usa un mismo componente de paginación en todas las pantallas, con el estilo de la lista de Productos.

Búsqueda y filtros:
- El buscador y los filtros buscan en todos los registros, no solo en los 10 visibles.
- Al buscar o cambiar un filtro, vuelve a la página 1.
- Si no hay resultados: "No se encontraron resultados" con un botón "Limpiar filtros".

Orden por defecto:
- Los más recientes primero.
- Cobranza, Morosidad y Asignación de créditos: más días de atraso primero.
- Productos y Perfiles: por nombre.

No pagines:
- la Ruta de hoy del recuperador (muestra todas las cuotas del día);
- el cronograma de un crédito (muestra todas sus cuotas);
- la cuponera para imprimir.
Imprimir o exportar un reporte incluye todos los registros filtrados, no solo la página.

Panel de control: agrega dos tarjetas.
- "Top 10 con más atraso": cliente, días de atraso y monto vencido.
- "Top 10 saldos más altos": cliente, crédito y saldo.
- Cada tarjeta tiene un enlace "Ver todos" que abre Morosidad o Créditos.

Para poder probarlo, amplía los datos de prueba a unos 35 clientes y 50 créditos, así varias listas tienen más de una página.
```

#### P5 — Nuevo crédito: Producto y Monto en un solo paso

```markdown
En el asistente "Nuevo crédito" (y en "Proponer crédito", que usa el mismo asistente), une los pasos "Producto" y "Monto" en un solo paso llamado "Producto y monto". Renumera los pasos y la barra de progreso (pasa de 8 a 7 pasos). No cambies los demás pasos. Al hacerlo, corrige el texto superpuesto que hoy tienen las tarjetas de producto.

Paso "Producto y monto":
1. Producto: combo desplegable (obligatorio).
   - Solo muestra los productos activos.
   - Cada opción dice, por ejemplo: "Semanal — pago cada 7 días".
   - Al elegir un producto, debajo del combo se muestra en una línea: "10 a 60 cuotas · Montos de S/ 1,000.00 a S/ 30,000.00".
2. Monto del préstamo (S/): campo numérico (obligatorio).
   - Queda deshabilitado hasta elegir el producto.
   - Acepta hasta 2 decimales; al salir del campo se muestra con separador de miles (5,000.00).
3. Tarjeta "Tasa que corresponde":
   - Se actualiza al escribir: muestra "TEA 50%" y el rango del tramo ("S/ 1,000.00 a S/ 5,000.00").
   - Debajo, la lista de tramos del producto elegido, con el tramo que corresponde resaltado.
4. Validación:
   - Si el monto está fuera de los tramos del producto, la tarjeta se pone en rojo con "El monto debe estar entre S/ 1,000.00 y S/ 30,000.00 para el producto Semanal".
   - "Siguiente" queda deshabilitado hasta que haya producto y un monto válido.
5. Si se cambia de producto, se conserva el monto y se recalcula la tasa con los tramos del nuevo producto. Si el número de cuotas ya elegido queda fuera del rango del nuevo producto, se borra y se avisa en el paso de cuotas.
6. En una renovación (ver P6), el monto llega fijo desde el paso "Monto a desembolsar": se muestra en solo lectura y la tasa se busca con ese capital.

Diseño: en celular, combo, monto y tarjeta uno debajo del otro; en computadora, combo y monto en una fila y la tarjeta debajo. Botones "Atrás" y "Siguiente" iguales a los de hoy.
```

#### P6 — Créditos: Nuevo crédito, Editar, Anular y Renovar

```markdown
Mejora el módulo Créditos con estas funciones. Respeta el diseño de lista de Productos, la paginación de 10 por página y el asistente de Nuevo crédito ya hecho (con el paso "Producto y monto"). No cambies otras pantallas.

## 1. Lista de créditos
- Botón "Nuevo crédito" arriba a la derecha (mismo lugar que "Nuevo producto"). Abre el asistente de Nuevo crédito.
- Filtros por estado (agrega el estado "Anulado", en gris) y por recuperador.
- Acciones por fila según el estado:
  - Por aprobar / Aprobado: Ver, Editar, Anular.
  - Vigente: Ver, Renovar, Imprimir cuponera.
  - Cancelado, Renovado, Rechazado, Anulado: solo Ver.
- Un crédito Vigente con una renovación pendiente muestra la etiqueta "Renovación en trámite" y no permite renovar otra vez.
- Las mismas acciones aparecen como botones en el detalle del crédito.

## 2. Editar crédito (solo antes del desembolso)
- Abre el mismo asistente con los datos cargados.
- El cliente se ve pero no se puede cambiar.
- Se pueden cambiar producto, monto, cuotas, modalidad y recuperador. Se regenera la vista previa del cronograma.
- Al guardar se mantienen el código CR y el estado. Aviso: "Crédito CR000000012 actualizado".
- El Recuperador solo puede editar sus propias propuestas en Por aprobar.

## 3. Anular crédito (solo antes del desembolso, por ejemplo si el cliente desiste)
- Diálogo de confirmación "¿Anular el crédito CR000000012 de [cliente]?" con:
  - Motivo (combo obligatorio): Cliente desistió, Error de registro, Otro.
  - Observación (obligatoria si el motivo es Otro).
- El crédito pasa a "Anulado". No se borra, sigue visible con el filtro y su código no se reutiliza.
- En el detalle se muestran el motivo, quién lo anuló y la fecha.
- Anulado no es lo mismo que Rechazado: Rechazado es cuando el prestamista no aprueba una propuesta.
- Un crédito Vigente, Cancelado o Renovado no se edita ni se anula. Si alguien lo intenta: "Un crédito desembolsado no se edita ni se anula".
- El Recuperador solo puede anular sus propias propuestas en Por aprobar.

## 4. Renovar crédito (flujo propio dentro del mismo asistente)
Se abre desde "Renovar" en un crédito Vigente. El título es "Renovar crédito CR000000005". El asistente es igual al de Nuevo crédito, salvo el primer paso.

Paso 1, "Monto a desembolsar" (reemplaza al paso Cliente):
- Cliente y crédito que se renueva, en solo lectura.
- Tarjeta "Deuda actual al [fecha de hoy]":
  - saldo de capital;
  - interés compuesto a la fecha;
  - cuotas vencidas;
  - mora;
  - total = Deuda actual.
- Campo "Monto a desembolsar (S/)":
  - Es el dinero nuevo que recibe el cliente.
  - Por defecto aparece el 30% de la deuda actual.
  - Mínimo: ese mismo 30%. Si es menor, el campo se pone en rojo con "El monto mínimo a desembolsar es S/ X (30% de la deuda actual)" y "Siguiente" queda deshabilitado.
- Resumen que se actualiza al escribir:
  - "Capital del nuevo crédito = Deuda actual + Monto a desembolsar".
  - Debajo: "Mínimo: S/ [deuda × 1.30]".
  - Debajo: "El cliente recibe en efectivo: S/ [monto a desembolsar]".

Paso 2, "Producto y monto":
- El combo de producto funciona igual que en Nuevo crédito.
- El monto aparece fijo, en solo lectura, con el capital del nuevo crédito y un candado con el texto "Definido en el paso 1".
- La tarjeta de tasa usa ese capital.
- Si el capital queda fuera de los tramos del producto, muestra el error y el botón "Volver al paso 1".

Resto de pasos: iguales a Nuevo crédito (cuotas, modalidad, recuperador, vista previa del cronograma con el capital del nuevo crédito, guardar). El monto ya no se modifica en ningún paso.

Al guardar:
- Si lo hace el Prestamista, el nuevo crédito queda Aprobado; si lo propone un Recuperador, queda Por aprobar.
- El crédito anterior sigue Vigente con la etiqueta "Renovación en trámite" hasta que se desembolse el nuevo. Al registrar ese desembolso, el anterior pasa a "Renovado" y en ambos detalles se ve el enlace "Renueva a / Renovado por".
- Si la renovación se anula o se rechaza, el crédito anterior queda Vigente sin cambios.

## 5. Configuración → Negocio
- Agrega el campo "Desembolso mínimo en renovación (% de la deuda)", con valor 30.
- El paso 1 de Renovar usa este valor.

## Datos de prueba
- Agrega 1 crédito Anulado con motivo "Cliente desistió".
- Agrega 1 crédito Vigente con "Renovación en trámite" y su renovación en Por aprobar.
```

#### P7 — Módulo Pagos: registrar el pago de un préstamo e historial

```markdown
Agrega el módulo "Pagos" para registrar cuánto paga el cliente de su préstamo. Respeta el diseño de lista de Productos, la paginación de 10 por página y la pantalla "Vouchers por validar" ya hecha. No cambies otras pantallas.

## Menú
- Prestamista: reemplaza "Cobranza" por "Pagos", con tres pestañas:
  - "Registrar pago";
  - "Historial";
  - "Vouchers por validar", con un contador de pendientes.
- Recuperador: su opción "Cobrar" abre la misma pantalla "Registrar pago", solo con los créditos asignados a él.
- Botones de acceso directo: "Registrar pago" en el detalle de un crédito Vigente y "Cobrar" en cada cliente de "Mi ruta de hoy". Ambos abren la pantalla con el crédito ya elegido.

## Registrar pago (una sola pantalla, en este orden)

1. Crédito
   - Buscador por DNI, nombre del cliente, código de crédito (CR000000008) o código de cupón (CR000000008-005).
   - Solo aparecen créditos Vigentes. Si el cliente tiene varios, se elige uno de la lista (código, producto y saldo).
   - El Recuperador solo ve sus créditos asignados y nunca un crédito donde él mismo es el cliente.

2. Estado de cuenta al día de hoy
   - Tres tarjetas:
     - "Monto vencido" = cuotas vencidas + mora, en rojo si es mayor que 0.
     - "Cuota de hoy" o "Próxima cuota", con su fecha.
     - "Deuda total para cancelar" = saldo de capital + interés a la fecha + cuotas vencidas + mora.
   - Tabla de cuotas pendientes: n.º, vencimiento, días de atraso, cuota, mora, pagado y saldo. Las vencidas van resaltadas.

3. ¿Cuánto va a pagar?
   - Botones rápidos que llenan el monto:
     - "Monto vencido" (solo si hay atraso);
     - "Vencido + cuota de hoy";
     - "Varias cuotas" (un selector de 1 a N cuotas que suma las cuotas completas más la mora, desde la más antigua);
     - "Cancelar crédito" (la deuda total para cancelar);
     - "Otro monto".
   - Campo "Monto a pagar (S/)", editable siempre, con 2 decimales.
   - Validaciones:
     - Mayor que 0.
     - No puede superar la deuda total: "El monto no puede ser mayor a la deuda total de S/ X".
   - Se permiten pagos parciales.

4. Así se aplicará el pago (vista previa que se actualiza al escribir el monto)
   - Tabla por cuota con lo que se paga de comisión, mora, interés y capital, y cómo queda: "Pagada" o "Parcial (falta S/ X)".
   - Debajo: "Saldo del crédito después del pago: S/ X".
   - Orden de aplicación: desde la cuota más antigua; en cada cuota, comisión → mora → interés → capital. Lo que sobra pasa a la siguiente cuota completa, sin descuento de intereses.
   - Si el monto es igual a la deuda total, muestra "Este pago cancela el crédito".

5. Medio de pago
   - Efectivo:
     - Campo "Recibido (S/)" con el cálculo del vuelto.
     - El recibido no puede ser menor que el monto a pagar.
   - Voucher:
     - Foto del voucher (obligatoria; tomar o subir, con vista previa).
     - Banco o billetera (combo: BCP, Interbank, BBVA, Scotiabank, Banco de la Nación, Yape, Plin, Otro).
     - N.º de operación (obligatorio). Si ya existe, avisa "Este número de operación ya fue registrado".
     - Fecha de la operación.

6. Botón "Registrar pago", con confirmación: "¿Registrar pago de S/ X en [Efectivo/Voucher] para CR000000008 de [cliente]?".
   - Efectivo: el pago queda "Aplicado" y aparece el recibo con "Enviar por WhatsApp" e "Imprimir".
     - Si lo registra un Recuperador, el monto se suma a "Mi caja" del día.
     - Si lo registra el Prestamista, se marca "Recibido por el prestamista".
   - Voucher: el pago queda "Pendiente de validación" y aparece en "Vouchers por validar". Mensaje: "Voucher enviado. Se aplicará cuando el prestamista lo valide; la mora puede cambiar si se valida otro día". El recibo se genera al validarlo.
   - Si el pago cancela el crédito, este pasa a "Cancelado" y se muestra un aviso de felicitación.

La fecha del pago es siempre la de hoy: no se registran pagos con fecha pasada.

## Historial (solo Prestamista)
- Lista con fecha y hora, crédito, cliente, monto, medio (Efectivo / Voucher), recuperador y estado (Aplicado, Pendiente de validación, Rechazado, Anulado).
- Filtros por rango de fechas, medio, estado y recuperador; buscador por cliente, DNI o código.
- Acciones por fila:
  - "Ver": el detalle del reparto por cuota y, si es voucher, la foto, el banco y el n.º de operación.
  - "Recibo": enviar por WhatsApp o imprimir.
  - "Anular", con un motivo obligatorio:
    - Solo se puede anular el último pago aplicado de cada crédito.
    - En efectivo, solo si el cierre de caja de ese día aún no fue confirmado.
    - Al anular, se revierte el reparto, las cuotas vuelven a su estado anterior y el pago queda "Anulado" (no se borra).

## Datos de prueba
- 25 pagos variados: efectivo y voucher, aplicados, pendientes, 1 rechazado y 1 anulado.
- 1 crédito con 3 cuotas vencidas y mora, para probar los botones rápidos.
```

#### P8 — Reglas generales de interfaz (Cancelar, confirmaciones, navegación)

```markdown
Revisa TODAS las pantallas de la app y aplica estas reglas generales de forma uniforme, con componentes reutilizables. No cambies la lógica ni los datos, solo la interacción.

## 1. Formularios (Nuevo/Editar cliente, usuario, producto, feriado, negocio y Registrar pago)
- Abajo del formulario, dos botones:
  - "Cancelar" (secundario, a la izquierda): vuelve a la pantalla anterior sin guardar.
  - "Guardar" (principal, a la derecha).
- En celular, esa barra de botones queda fija al pie de la pantalla.
- Si hay cambios sin guardar y se toca Cancelar, el menú o el botón atrás, muestra "¿Salir sin guardar? Se perderán los cambios", con los botones "Seguir editando" y "Salir sin guardar".
- Campos obligatorios con asterisco (*).
- Errores debajo de cada campo, al salir del campo y al guardar. Al guardar con errores, lleva la pantalla al primer error.
- Al guardar: el botón cambia a "Guardando…" y se bloquea, para evitar registros dobles. Al terminar, muestra un aviso breve de éxito (por ejemplo, "Cliente guardado") y vuelve a la lista o a la ficha.

## 2. Asistentes (Nuevo crédito, Renovar crédito, Editar crédito)
- Botones "Cancelar", "Atrás" y "Siguiente". En el último paso, "Siguiente" se convierte en "Guardar crédito".
- Cancelar pide confirmación: "¿Cancelar el nuevo crédito? No se guardará nada" (o "la renovación" / "los cambios"), con "Seguir" y "Sí, cancelar".
- Al volver Atrás se conservan los datos ya ingresados.
- Los pasos ya completados de la barra de progreso se pueden tocar para volver a ellos.

## 3. Diálogos de confirmación
- Siempre tienen "Cancelar" y la acción.
- El texto nombra el registro afectado, por ejemplo: "¿Desactivar al cliente Elena Gutiérrez?".
- Las acciones que no se deshacen (Anular, Desactivar, Rechazar) van en botón rojo.
- La tecla Esc o tocar fuera del diálogo equivale a Cancelar.

## 4. Navegación
- Cada pantalla interna (ficha, detalle, formulario, asistente) tiene título y un botón "← Volver".
- En computadora, además, una ruta de navegación, por ejemplo: Configuración › Usuarios › Editar.

## 5. Listas
- Mientras carga: filas de carga (esqueleto).
- Sin datos: un mensaje y un botón para crear el primero, por ejemplo: "Aún no hay clientes" + "Nuevo cliente".
- Sin resultados al buscar: "No se encontraron resultados" + "Limpiar filtros".

## 6. Formatos
- Montos con "S/", separador de miles y 2 decimales, alineados a la derecha en las tablas.
- Fechas dd/mm/aaaa.
- Los campos de DNI, celular y montos abren el teclado numérico en el celular.

Al terminar, lista qué pantallas modificaste.
```

### 12.2 Construcción por fases (con base de datos, en Antigravity)

**Antes de cada prompt:** pide a Antigravity que lea `docs/MASTER.md` y `AGENTS.md`. Cada prompt conecta las pantallas que ya existen en el prototipo; no se crea una app nueva. Empieza siempre por el prompt inicial de la sección 12.3. Divide cada fase en tareas pequeñas (primero tablas y RLS, luego funciones y pruebas, luego pantallas) y revisa cada migración.

#### Prompt fase 1

```markdown
Conecta a Supabase el prototipo existente de MamyTuyni (TanStack Start, React, Tailwind, shadcn/ui). No crees una app nueva: reutiliza las rutas y componentes del repo y reemplaza el store de demostración (src/lib/store.ts, seed.ts) por datos reales, pantalla por pantalla. Instala @supabase/supabase-js, crea src/lib/supabase.ts y la carpeta supabase/ (migrations, seed.sql, tests) con la CLI de Supabase.

Autenticación con Supabase Auth. Un usuario puede tener varios perfiles:
- `usuarios` (auth_user_id, usuario único, dni único, nombres, apellidos, celular, correo, activo, debe_cambiar_clave, ultimo_acceso).
- `perfiles_acceso` (codigo: prestamista, recuperador, cliente; nombre; descripción; es_sistema), con los 3 perfiles del sistema como datos iniciales.
- `usuario_perfiles` (usuario_id, perfil_codigo, es_principal, cliente_id solo para el perfil cliente, asignado_por, asignado_en), único por usuario y perfil, con exactamente un perfil principal por usuario. Se modifica solo con la función fn_asignar_perfiles, que aplica las validaciones de la sección 4.2 del documento maestro.
- Funciones fn_tiene_perfil(perfil) y fn_usuario_actual() para las políticas RLS.

Login con desplegable de Perfil (Prestamista, Recuperador, Cliente), Usuario y Contraseña; valida que el usuario esté activo y tenga el perfil elegido; si debe cambiar la contraseña, lo obliga antes de continuar. El perfil elegido es el perfil activo: define el menú. En la cabecera, menú "Cambiar de perfil" para usuarios con varios perfiles. Menú lateral en escritorio y barra inferior en celular.

Crea con migraciones SQL y políticas RLS (solo el prestamista escribe):
- `negocio` (nombre, logo, teléfono, pct_min_renovacion con valor 30), una sola fila.
- `productos` (nombre, periodo_dias, min_cuotas, max_cuotas, tea_moratoria, comision_fija, activo). Datos iniciales: Diario 1 día, Semanal 7 días, Quincenal 15 días; tea_moratoria 0 y comision_fija 0.
- `tarifario` (producto_id, monto_desde, monto_hasta, tea). Valida que los tramos de un producto no se superpongan. Datos iniciales: Diario 1000–5000 50%, 5000.01–15000 75%, 15000.01–30000 85%; Semanal 65%, 75%, 85%; Quincenal 70%, 85%, 60%.
- `feriados` (fecha única, descripción).
- `auditoria` llenada por triggers (tabla, registro_id, acción, antes, después, usuario, fecha).

Pantallas de Configuración para el Prestamista, conectadas a estas tablas y con el mismo diseño del prototipo aprobado: Negocio, Productos (con su tarifario editable, sin eliminar, solo desactivar), Feriados (calendario y lista), Usuarios (mismo diseño que Productos: crear con contraseña temporal, perfil principal en un combo de selección única, restablecer contraseña, activar o desactivar) y Perfiles (los 3 perfiles del sistema con su matriz de permisos en modo lectura, y asignar o quitar perfiles adicionales). Montos en soles con formato S/ 1,234.56. Usa numeric para montos y tasas, nunca float. Aplica las reglas generales de interfaz y de listados (10 por página, consultas con range y count) de la sección 8 del documento maestro.
```

#### Prompt fase 2

```markdown
Agrega el módulo Clientes a MamyTuyni.

Tablas con RLS: `clientes` (dni único de 8 dígitos, apellidos, nombres, fecha_nacimiento, celular, dirección, referencia, negocio, latitud, longitud, clasificación con valor por defecto Normal, max_dias_atraso, activo), `cliente_referencias` (nombre, celular, parentesco), `cliente_archivos` (tipo: dni_anverso, dni_reverso, negocio; ruta en un bucket privado de Storage).

Permisos: el prestamista ve y edita todo. El recuperador ve y edita los clientes que él registró (created_by); en la fase 3 también verá los clientes de los créditos asignados a él. El cliente queda activo de inmediato. El recuperador NO se guarda en el cliente: se asigna por crédito.

Conecta a estas tablas el mantenimiento de clientes del prototipo aprobado (mismo diseño, sección 8.6 del documento maestro): lista con búsqueda por DNI, nombre o celular y filtros por clasificación y estado; formulario por secciones (datos personales, domicilio y negocio con botón "Usar mi ubicación", fotos con cámara del celular, referencias); ficha con datos, fotos, mapa, enlace a Google Maps, sección de créditos (vacía por ahora) y, solo para el Prestamista, "Crear acceso al portal" (abre Nuevo usuario con el perfil Cliente marcado) o, si ya tiene acceso, la etiqueta "Tiene acceso al portal".

Validaciones en la base de datos y en el formulario: DNI de 8 dígitos y único (aviso con enlace a la ficha si ya existe); celular de 9 dígitos que empieza con 9; mayor de 18 años; fotos del DNI anverso y reverso obligatorias al crear. Los clientes no se eliminan: solo se desactivan, y no se puede desactivar uno con créditos vigentes (esta validación se activa cuando exista la tabla de créditos en la fase 3). Un cliente inactivo no aparece al crear créditos nuevos. La clasificación no se edita a mano.
```

#### Prompt fase 3

```markdown
Agrega Créditos a MamyTuyni. El cálculo vive en funciones SQL de Supabase; el frontend solo las llama.

Tablas: `creditos` (codigo CR + 9 dígitos correlativos, cliente_id, producto_id, recuperador_id, capital, monto_entregado, tea, ted, periodo_dias, n_cuotas, modalidad 'todos_los_dias' | 'sin_domingos', cuota, fecha_desembolso, estado: por_aprobar, aprobado, vigente, cancelado, renovado, rechazado, anulado, credito_origen_id, deuda_renovada, anulado_por, anulado_en, motivo_anulacion, observacion_anulacion) y `cuotas` (numero, codigo_cupon = codigo del crédito + '-' + número con 3 dígitos, fecha_vencimiento, dias, saldo_capital, capital, interes, comision, total, montos pagados por concepto, estado).

Motor (numeric, redondeo a 2 decimales medio hacia arriba):
- TED = (1+TEA)^(1/360) - 1. La TEA sale del tramo del tarifario donde monto_desde <= capital <= monto_hasta; si no hay tramo, error.
- Fechas: cada vencimiento = anterior + periodo_dias. En modalidad sin_domingos, si cae domingo o feriado, sumar 1 día hasta que no lo sea; el siguiente se cuenta desde la fecha movida.
- Cuota = redondear(capital / suma((1+TED)^(-días acumulados desde el desembolso)), 2).
- Interés k = redondear(saldo anterior * ((1+TED)^(días desde el vencimiento anterior) - 1), 2). Capital k = cuota - interés k; la última cuota lleva todo el saldo.

Funciones: fn_obtener_tea, fn_simular_cronograma, fn_desembolsar_credito, fn_deuda_a_la_fecha, fn_renovar_credito, fn_asignar_creditos. Crea pruebas SQL con estos casos (capital 5000, TEA 50%, 20 cuotas, desembolso 2026-11-28): periodo 1 todos los días → cuota 252.97, última 252.95, interés total 59.38; periodo 1 sin domingos → cuota 253.59, última 253.67, interés 71.88; periodo 7 sin domingos → cuota 271.30, última 271.21, interés 425.91; periodo 15 sin domingos → cuota 297.82, última 297.81, interés 956.39.

Pantallas: lista de Créditos con botón "Nuevo crédito" y acciones según estado (Ver; Editar y Anular en por_aprobar o aprobado; Renovar en vigente). Nuevo crédito (cliente, producto y monto en un solo paso con la TEA del tramo, número de cuotas dentro del rango del producto, modalidad, recuperador, fecha) con vista previa del cronograma; si lo crea un recuperador queda por_aprobar y él como recuperador. Bandeja de aprobación y registro de desembolso para el prestamista. Detalle del crédito con cronograma, deuda a la fecha e historial de asignaciones. Renovar (sección 5.6): monto a desembolsar ≥ deuda actual × negocio.pct_min_renovacion; nuevo capital = deuda + monto a desembolsar; el anterior pasa a renovado al desembolsar el nuevo. Editar y anular (sección 5.6.1) solo en por_aprobar o aprobado, con fn_editar_credito y fn_anular_credito.

Asignación de créditos: el recuperador se guarda en creditos.recuperador_id, nunca en clientes; obligatorio para aprobar. Tabla `asignaciones` (credito_id, recuperador_anterior, recuperador_nuevo, fecha, hecho_por, motivo). Pantalla "Asignación de créditos" solo para el prestamista: lista de créditos por aprobar, aprobados y vigentes con filtros por recuperador (incluido "sin asignar"), cliente, producto y clasificación; selección múltiple; botón "Asignar a…" con selector de recuperador y motivo. Los pagos ya registrados conservan el recuperador que cobró. RLS: el recuperador solo ve los créditos donde creditos.recuperador_id es él, sus cuotas y pagos, y los clientes de esos créditos o que él registró.
```

#### Prompt fase 4

```markdown
Agrega Cobranza, Morosidad y Caja a MamyTuyni.

Tablas: `pagos` (credito_id, recuperador_id, registrado_por, fecha_pago, monto, monto_recibido, medio efectivo | voucher, voucher_ruta, banco, numero_operacion único para vouchers, fecha_operacion, estado: aplicado, pendiente_validacion, rechazado, anulado, validado_por, anulado_por, motivo_anulacion, cierre_id), `pago_detalle` (cuota_id, comision, mora, interes, capital), `cierres_caja` y `deudas_recuperador`.

fn_aplicar_pago: aplica desde la cuota más antigua; dentro de cada cuota, en orden: comisión, mora, interés, capital. Lo que no completa una cuota queda como abono parcial; el excedente pasa a la siguiente, que se paga completa sin descuento de intereses. Mora = capital pendiente de la cuota * (tea_moratoria / 360) * días de atraso, con días de atraso = fecha de aplicación - fecha de vencimiento. Un pago no puede superar la deuda total a la fecha.

El pago en efectivo se aplica al registrarlo. El pago con voucher sube la foto y queda pendiente hasta que el prestamista lo valida; se aplica en la fecha de validación. Solo el prestamista anula pagos (fn_anular_pago), con motivo, y la anulación revierte la aplicación.

Job diario con pg_cron: clasificación del cliente según el mayor atraso entre sus créditos: 0–8 días Normal, 9–30 Problema Potencial, más de 30 Pérdida.

Pantallas: Pagos (secciones 5.3 y 8.1 del documento maestro) con tres pestañas: Registrar pago (estado de cuenta, atajos de monto, vista previa del reparto, efectivo con vuelto o voucher con banco y número de operación único; un pago igual a la deuda total cancela el crédito), Historial (anular solo el último pago aplicado de cada crédito; en efectivo, solo si el cierre del día no está confirmado) y Vouchers por validar. Para el recuperador: Mi ruta de hoy (créditos asignados con cuota hoy o vencida) y Cobrar (la misma pantalla Registrar pago, solo con sus créditos). Morosidad, y Mi caja / Cierres de caja: el sistema suma el efectivo del día, el recuperador declara lo entregado, el prestamista confirma; un faltante se guarda como deuda del recuperador.
```

#### Prompt fase 5

```markdown
Agrega las salidas y el portal del cliente a MamyTuyni.

Cuponera en PDF A4 con líneas de corte: cada cupón muestra nombre del negocio, código de cupón, deudor, número de cuota, fecha de vencimiento y monto. Recibo de pago con los mismos datos más fecha de pago, monto pagado y saldo, como imagen PNG y PDF. Botón "Enviar por WhatsApp" que comparte la imagen con la API de compartir del navegador y abre wa.me/51<celular> con un mensaje listo.

Panel de control: cobranza del día frente a lo programado, cartera activa, cuotas vencidas, monto pendiente de cobro, cartera por clasificación, utilidad del mes (interés + mora + comisiones cobrados), pendientes y los Top 10 con más atraso y con saldos más altos. Reportes exportables a PDF y Excel, en un menú desplegable con un submenú por reporte y los filtros de la sección 9.2: padrón de clientes, padrón de créditos, padrón de cobranza (cuotas por cobrar de créditos vigentes), resumen de cobranza (recaudación por recuperador), utilidad mensual y cierre de caja.

Portal del cliente: ingreso con DNI y contraseña temporal (enviada por WhatsApp desde la ficha), cambio obligatorio en el primer ingreso, y vista de solo lectura de sus créditos, cronograma, saldo, próximas cuotas e historial.

OCR del DNI: al subir la foto del anverso, extraer el número, los apellidos y los nombres para prellenar el formulario, siempre con confirmación manual.
```

### 12.3 Prompt inicial para Antigravity

Es lo primero que se envía al abrir el repo en Antigravity. No escribe código: deja un inventario y un plan para que lo apruebes antes de la fase 1.

```markdown
Lee completos docs/MASTER.md y AGENTS.md antes de tocar nada. Son la fuente de verdad del proyecto.

Contexto: este repo es el prototipo aprobado de MamyTuyni (fase 0, hecho en Lovable). Base técnica: TanStack Start + React 19 + Vite 8 + Tailwind 4 + shadcn/ui. Los datos de prueba viven en el navegador (src/lib/store.ts, src/lib/seed.ts). Las reglas de cálculo están en TypeScript con pruebas Vitest (src/lib/finance.ts, pagos.ts, creditos.ts, usuarios.ts, clientes.ts, productos.ts, paginacion.ts). Desde ahora el desarrollo sigue aquí, conectando el prototipo a un proyecto propio de Supabase y desplegando en Vercel (secciones 10, 11 y 13 del documento maestro).

Tarea de esta sesión. Todavía NO cambies código:
1. Ejecuta npm run test y npm run build, e informa el resultado.
2. Haz un inventario: rutas por perfil (src/routes/p.*, r.*, c.*), qué regla del documento maestro implementa cada helper de src/lib y qué pruebas existen.
3. Compara los helpers de src/lib con las secciones 5 y 6 del documento maestro (en especial los 4 casos de la sección 6.5). Lista cada diferencia con archivo y línea, sin corregirla.
4. Propón el plan de la fase 1 adaptado a este repo:
   - qué instalar (@supabase/supabase-js, CLI de Supabase);
   - la carpeta supabase/ (migrations, seed.sql con los usuarios del prototipo, tests);
   - src/lib/supabase.ts y el manejo de la sesión con SSR;
   - en qué orden reemplazar el store de demostración, pantalla por pantalla, sin romper las demás;
   - cómo cambiar el destino de Nitro de Cloudflare a Vercel;
   - qué gestor de paquetes conservar (hay bun.lock y package-lock.json).
5. Lista las dudas que necesites que yo resuelva.

Reglas: trabaja en una rama nueva, nunca en main (main se sincroniza con Lovable). Respeta las reglas de oro de la sección 2. Espera mi aprobación del plan antes de implementar.
```

---

## 13. Flujo de trabajo de vibe coding

1. **Preparar (hecho):**
   - repo en GitHub conectado a Lovable;
   - prototipo terminado y clonado en el equipo;
   - dependencias instaladas;
   - este documento en `docs/MASTER.md` y las reglas en `AGENTS.md`.
2. **Ramas:**
   - `main` es la rama que sincroniza Lovable y, más adelante, producción.
   - Cada fase se trabaja en su propia rama (`fase-1-base`, `fase-2-clientes`, …) y entra a `main` con una revisión (pull request).
   - Si se vuelve a usar Lovable para un ajuste visual, no se trabajan los mismos archivos al mismo tiempo en Antigravity, y se trae `main` actualizado antes de seguir.
3. **Construir por fases (Antigravity):**
   - Primero el prompt inicial (sección 12.3).
   - Después, el prompt de cada fase (sección 12.2), en tareas pequeñas: tablas y RLS → funciones y pruebas → pantallas.
   - Revisar cada migración SQL antes de aplicarla.
4. **Motor:**
   - Las funciones `fn_*` llevan pruebas pgTAP en `supabase/tests/`.
   - Sus resultados se comparan con `tools/motor_referencia.py` y con las pruebas Vitest del prototipo (`src/test/finance.test.ts`, `pagos.test.ts`).
5. **Probar con los 3 perfiles:** usuarios de prueba en `seed.sql`, los mismos del prototipo ("admin" Prestamista y Recuperador, "jperez" Recuperador, "mquispe" Recuperador y Cliente, y dos clientes).
6. **Desplegar:**
   - Vercel conectado al repo desde la fase 1, con las variables de entorno configuradas en Vercel.
   - Cada rama tiene su vista previa, y `main` es producción.
7. **Regla de cambio:** si una regla de negocio cambia, actualizar primero este documento, luego las pruebas y luego el código.

**Checklist antes de cerrar cada fase:**

- [ ] Migraciones versionadas en `supabase/migrations/`.
- [ ] RLS activado y probado con los 3 perfiles y con un usuario que tenga 2 perfiles.
- [ ] Pruebas del motor pasando (desde la fase 3).
- [ ] `npm run test` y `npm run build` sin errores.
- [ ] Vista previa en Vercel funcionando.
- [ ] Probado en celular (ancho 375 px) y en computadora.
- [ ] Sin claves secretas en el repo.
- [ ] Este documento actualizado si algo cambió: sección de la regla, registro de decisiones y convenciones de 10.2, en el mismo commit que el código.

---

## 14. Registro de decisiones

| # | Tema | Decisión |
| --- | --- | --- |
| 1 | Tipo de interés | Compuesto: TEA → TED con base 360, sobre saldo que baja. El Excel es la fuente oficial |
| 2 | Productos | Diario (1), Semanal (7), Quincenal (15) |
| 3 | Rangos del tarifario | Sin superposición (5,000.01, 15,000.01); montos fuera de rango se rechazan |
| 4 | Tasas | Editables por interfaz; la quincenal de 60% en el tramo alto es intencional |
| 5 | Número de cuotas | Lo decide el prestamista dentro de un mínimo y máximo por producto |
| 6 | Modalidad | La elige el prestamista por crédito |
| 7 | Feriados | Pantalla de feriados; en "sin domingos" la fecha avanza hasta día hábil y las siguientes se corren |
| 8 | Comisión | Valor constante configurable; 0 por ahora |
| 9 | Mora | TEA moratoria ÷ 360, interés simple sobre el capital de la cuota; 0% por ahora |
| 10 | Días de atraso | Fecha actual − fecha de vencimiento |
| 11 | Orden de aplicación | Comisión, mora, interés, capital; desde la cuota más antigua |
| 12 | Pagos adelantados | Se aceptan; cuotas futuras se pagan completas, sin condonar intereses |
| 13 | Cancelación anticipada | Capital + interés a la fecha + vencidas + mora |
| 14 | Renovación | Nuevo capital = deuda de cancelación + monto nuevo; el cliente recibe solo el monto nuevo; anterior en Renovado al desembolsar el nuevo (decisión 42) |
| 15 | Varios créditos | Un cliente puede tener varios créditos activos |
| 16 | Clasificación | Automática por peor atraso: 0–8 Normal, 9–30 Problema Potencial, >30 Pérdida |
| 17 | Recuperador | Se asigna por crédito (no por cliente); el prestamista puede reasignar |
| 18 | Créditos del recuperador | Quedan Por aprobar hasta que el dueño apruebe |
| 19 | Clientes del recuperador | Quedan activos de inmediato |
| 20 | Vouchers | Se guarda la foto; el pago se aplica cuando el prestamista lo valida |
| 21 | Efectivo | Se aplica de inmediato; se cuadra en el cierre de caja |
| 22 | Faltante de caja | Se puede cerrar; el faltante queda como deuda del recuperador |
| 23 | Desembolso | Siempre lo entrega el dueño |
| 24 | Acceso del cliente | DNI + contraseña temporal por WhatsApp; cambio obligatorio |
| 25 | WhatsApp | Botón que abre el chat con mensaje listo y comparte la imagen (sin API de pago) |
| 26 | Cuponera | A4 con líneas de corte, nombre del negocio, código CR000000001-001 |
| 27 | Utilidad | Criterio de caja: interés + mora + comisiones cobrados |
| 28 | Datos del cliente | DNI, apellidos, nombres, fecha de nacimiento, dirección, negocio, referencias, foto del DNI, foto del negocio, GPS |
| 29 | Stack | Lovable (prototipo) → Antigravity (desarrollo) sobre el mismo repo, Supabase, Vercel (detalle en las decisiones 46 a 50) |
| 30 | Motor | En la base de datos, con pruebas que reproducen el Excel centavo por centavo |
| 31 | Usuarios y perfiles | Una persona = una cuenta (DNI único); se le asignan uno o varios perfiles: Prestamista, Recuperador, Cliente |
| 32 | Varios prestamistas | Se permite asignar el perfil Prestamista a más de una persona; siempre debe quedar al menos uno activo |
| 33 | Inicio de sesión | Desplegable de perfil + usuario + contraseña; cambio de perfil desde la cabecera sin cerrar sesión |
| 34 | Perfiles de acceso | Pantalla en Configuración con los 3 perfiles del sistema y su matriz de permisos, en modo lectura en el MVP |
| 35 | Mantenimientos | Productos, clientes y usuarios no se eliminan, se desactivan, con las condiciones de la sección 5.12 |
| 36 | Autoasignación | Un recuperador que también es cliente no puede cobrar sus propios créditos |
| 37 | Prototipo | Fase 0 en Lovable solo con interfaz y datos de prueba, sin stack, base de datos ni integraciones en los prompts |
| 38 | Pantalla Usuarios | Mismo diseño que Productos; una sola lista para todos los perfiles (crear, editar, activar/desactivar, restablecer contraseña); combo de selección única para el perfil principal alimentado por Configuración → Perfiles |
| 39 | Perfiles adicionales | Se asignan y quitan solo en Configuración → Perfiles; el perfil principal se cambia en Usuarios; ambos dan el mismo acceso |
| 40 | Listados | 10 registros por página con búsqueda y filtros sobre todo el conjunto; Top 10 solo en el panel; la ruta del día y el cronograma no se paginan |
| 41 | Asistente de crédito | Producto (combo) y monto en un solo paso, con la TEA del tramo visible al escribir el monto |
| 42 | Renovación con mínimo | Monto a desembolsar ≥ 30% de la deuda actual (configurable); capital = deuda + monto; asistente propio solo en el primer paso; el monto queda fijo |
| 43 | Editar y anular créditos | Solo antes del desembolso; anular con motivo y estado Anulado, distinto de Rechazado |
| 44 | Módulo Pagos | Registrar pago con atajos de monto y vista previa del reparto; historial de todos los pagos; solo se anula el último pago de cada crédito |
| 45 | Reglas de interfaz | Todo formulario y asistente tiene Cancelar con aviso de cambios sin guardar; confirmaciones que nombran el registro; Volver en cada pantalla interna |
| 46 | Desarrollo desde la fase 1 | En Antigravity sobre el repo de GitHub, una rama por fase; `main` sigue sincronizada con Lovable, que queda solo para ajustes visuales puntuales |
| 47 | Base de datos | Proyecto propio de Supabase (no Lovable Cloud); migraciones, seed y pruebas en `supabase/`, escritas desde Antigravity con la CLI de Supabase |
| 48 | Base técnica | Se mantiene la que generó Lovable: TanStack Start (React 19, Vite 8, SSR con Nitro), Tailwind 4 y shadcn/ui; no se migra a otro framework |
| 49 | Cálculo del prototipo | Los helpers de `src/lib` (finance, pagos, creditos) y sus pruebas pasan a ser referencia para las pruebas de las `fn_*`; las pantallas no recalculan |
| 50 | Despliegue | Vercel, cambiando el destino de Nitro (Lovable usa Cloudflare por defecto); se prueba con una vista previa desde la fase 1 |
| 51 | Validar voucher | Solo si el crédito sigue vigente y el monto no supera la deuda actual; si no, se rechaza y se coordina la devolución con el cliente. Antes quedaba "aplicado" sin aplicar nada |
| 52 | Cierre de caja | Uno por recuperador y día. Después de cerrar ya no registra efectivo ese día (sí vouchers); el efectivo restante lo cobra el prestamista |
| 53 | Menú del prestamista | "Nuevo crédito" no es opción del menú: se abre desde Créditos, la ficha del cliente o Renovar; en el asistente queda marcado Créditos |
| 54 | Nuevo crédito: elegir cliente | 10 clientes por página en tarjetas simétricas (iniciales, nombre, DNI, celular, negocio, clasificación); el elegido muestra ✓ y "Seleccionado: …" arriba |
| 55 | Créditos: búsqueda | Por DNI o nombre del cliente (también código), sin importar tildes, junto a los filtros de estado y recuperador |
| 56 | Morosidad: filtros | Solo créditos vigentes; búsqueda, días de atraso (1–7, 8–15, 16–30, 31–60, más de 60), clasificación del cliente y rango de fecha de vencimiento. El atraso es el de la cuota; la clasificación, la del cliente |
| 57 | Reportes: filtro Estado | Clientes, Créditos, Cobranzas (abre en Aplicado) y Cierres de caja; Recaudación, Deudores y Utilidad no lo tienen. La exportación respeta el filtro y el PDF lo indica. **Reemplazada por la decisión 60** |
| 58 | Documento maestro como guía | Todo cambio pedido o corrección encontrada se registra aquí (sección que corresponde + esta tabla + convenciones de 10.2) en el mismo commit que el código |
| 59 | Créditos: vista inicial y desembolso | La lista abre con el estado Vigente (para ver otros, se elige el estado o "Todos los estados") y se filtra por rango de fecha de desembolso. Reglas en `filtrarCreditos` de `src/lib/creditos.ts`, con pruebas |
| 60 | Reportes como menú desplegable | Reportes pasa a ser un grupo del menú con 6 submenús, cada uno con su ruta y sus filtros (sección 9.2). Clientes se llama Padrón de clientes y filtra por fecha de desembolso; Créditos filtra por fecha de desembolso (antes, por fecha de creación), estado, recuperador y clasificación; Cobranzas lista cuotas por cobrar de créditos vigentes con filtros de vencimiento, días de atraso y clasificación (antes listaba pagos); Recaudación y Cierre de caja filtran por fecha de pago y de cierre; Utilidad mensual filtra por año. Se quita Deudores, que cubre Cobranzas, y el filtro Estado de Padrón y Cierre de caja |
| 61 | Nombres de los reportes | Créditos se llama Padrón de créditos, Cobranzas se llama Padrón de cobranza y Recaudación por recuperador se llama Resumen de cobranza. Las rutas (`/p/reportes/creditos`, `cobranzas`, `recaudacion`) no cambian; los archivos exportados usan el nombre nuevo |
| 62 | Utilidad mensual en gráfico | Gráfico de barras apiladas por mes (intereses, mora y comisiones) sobre la tabla del reporte, con los 12 meses del año elegido y el detalle de cada mes al pasar el mouse. El PDF y el Excel siguen exportando la tabla |

---

## 15. Pendientes y fuera de alcance

**Fuera del MVP:** comisiones de desembolso (el campo existe en 0), envío automático por la API de WhatsApp Business, funcionamiento sin conexión, varios negocios independientes en una misma instalación, perfiles de acceso personalizados (crear perfiles nuevos o editar permisos).

**Por definir más adelante:**

- Mínimo y máximo de cuotas iniciales de cada producto (el sistema los pide en Configuración).
- Lista inicial de feriados nacionales de 2026 y 2027.
- Cómo se regulariza un faltante de caja (descuento, pago en efectivo, etc.).
- Proveedor del OCR del DNI (fase 5).
- Un solo gestor de paquetes: el repo tiene `bun.lock` (de Lovable) y `package-lock.json` (de npm local). Elegir uno en la fase 1 y borrar el otro.
- Reemplazar `xlsx` 0.18.5 de npm, que tiene fallas de seguridad conocidas y ya no se actualiza en npm, por la versión que publica SheetJS o por otra librería de exportación (fase 5).

---

## Anexo A — Implementación de referencia del motor (Python)

Verificada contra las 4 hojas de `Calculo de interes.xlsx`. Guardar como `tools/motor_referencia.py` y usar como oráculo para las pruebas.

```python
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP

def r2(x):
    return float(Decimal(repr(x)).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

def fechas(desembolso, periodo, n, excluir_domingos, feriados=()):
    out, prev = [], desembolso
    for _ in range(n):
        d = prev + timedelta(days=periodo)
        while excluir_domingos and (d.weekday() == 6 or d in feriados):
            d += timedelta(days=1)
        out.append(d)
        prev = d
    return out

def cronograma(capital, tea, periodo, n, desembolso, excluir_domingos, feriados=()):
    ted = (1 + tea) ** (1 / 360) - 1
    fs = fechas(desembolso, periodo, n, excluir_domingos, feriados)
    acum = [(f - desembolso).days for f in fs]
    cuota = r2(capital / sum((1 + ted) ** (-t) for t in acum))
    saldo, prev, filas = capital, desembolso, []
    for i, f in enumerate(fs, 1):
        dias = (f - prev).days
        interes = r2(saldo * ((1 + ted) ** dias - 1))
        cap = saldo if i == n else min(saldo, max(0, r2(cuota - interes)))
        filas.append({'numero': i, 'fecha': f, 'dias': dias, 'saldo': saldo,
                      'capital': cap, 'interes': interes, 'total': r2(cap + interes)})
        saldo = r2(saldo - cap)
        prev = f
    return cuota, filas

if __name__ == '__main__':
    d0 = date(2026, 11, 28)
    casos = [('todos los dias, periodo 1', 1, False, 252.97),
             ('sin domingos, periodo 1', 1, True, 253.59),
             ('sin domingos, periodo 7', 7, True, 271.30),
             ('sin domingos, periodo 15', 15, True, 297.82)]
    for nombre, per, ex, esperado in casos:
        cuota, filas = cronograma(5000, 0.5, per, 20, d0, ex)
        assert cuota == esperado, (nombre, cuota)
        print(nombre, cuota, filas[-1]['total'], r2(sum(f['interes'] for f in filas)))
```

Salida esperada:

```
todos los dias, periodo 1 252.97 252.95 59.38
sin domingos, periodo 1 253.59 253.67 71.88
sin domingos, periodo 7 271.3 271.21 425.91
sin domingos, periodo 15 297.82 297.81 956.39
```

---

## Anexo B — Función SQL sugerida para el cronograma

Punto de partida para `fn_simular_cronograma` en Postgres. **Debe validarse con los 4 casos de la sección 6.5** antes de usarse.

```sql
create or replace function public.fn_cronograma_calculo(
  p_capital    numeric,
  p_tea        numeric,
  p_periodo    int,
  p_n          int,
  p_modalidad  text,          -- 'todos_los_dias' | 'sin_domingos'
  p_desembolso date,
  p_comision   numeric default 0
)
returns table (
  numero int, fecha_vencimiento date, dias int, saldo_capital numeric,
  capital numeric, interes numeric, comision numeric, total numeric
)
language plpgsql stable
as $$
declare
  v_ted    numeric := power(1 + p_tea, 1.0 / 360) - 1;
  v_fechas date[]  := '{}';
  v_f      date    := p_desembolso;
  v_suma   numeric := 0;
  v_cuota  numeric;
  v_saldo  numeric := p_capital;
  v_prev   date    := p_desembolso;
  i int;
begin
  if p_n < 1 then raise exception 'Número de cuotas inválido'; end if;

  for i in 1..p_n loop
    v_f := v_f + p_periodo;
    if p_modalidad = 'sin_domingos' then
      while extract(isodow from v_f) = 7
            or exists (select 1 from public.feriados fe where fe.fecha = v_f) loop
        v_f := v_f + 1;
      end loop;
    end if;
    v_fechas := v_fechas || v_f;
    v_suma := v_suma + power(1 + v_ted, -(v_f - p_desembolso)::numeric);
  end loop;

  v_cuota := round(p_capital / v_suma, 2);

  for i in 1..p_n loop
    numero            := i;
    fecha_vencimiento := v_fechas[i];
    dias              := v_fechas[i] - v_prev;
    saldo_capital     := v_saldo;
    interes           := round(v_saldo * (power(1 + v_ted, dias::numeric) - 1), 2);
    if i = p_n then
      capital := v_saldo;
    else
      capital := least(v_saldo, greatest(0, round(v_cuota - interes, 2)));
    end if;
    comision := p_comision;
    total    := capital + interes + comision;
    return next;
    v_saldo := round(v_saldo - capital, 2);
    v_prev  := v_fechas[i];
  end loop;
end;
$$;

-- Prueba rápida (debe devolver cuota 252.97 en las filas 1..19 y 252.95 en la 20):
-- select * from public.fn_cronograma_calculo(5000, 0.5, 1, 20, 'todos_los_dias', '2026-11-28');
```

`fn_simular_cronograma(producto_id, monto, n_cuotas, modalidad, fecha)` obtiene la TEA con `fn_obtener_tea`, valida el rango de cuotas del producto y llama a esta función.
