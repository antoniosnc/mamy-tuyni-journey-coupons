# Avance de MamyTuyni

Bitácora para trabajar el proyecto desde dos laptops (casa y trabajo). Dice dónde quedó el trabajo y qué sigue. Las reglas y decisiones van en [MASTER.md](MASTER.md).

## Estado actual

- **Actualizado:** 18/12/2026
- **Rama de trabajo:** `fase-0-ui-ajustes`
- **Fase:** 0 (prototipo) terminada. La fase 1 no ha empezado.
- **En curso:** nada a medias.
- **Siguiente paso:** inventario y plan de la fase 1, sin tocar código (sección 12.3 de `MASTER.md`).
- **Bloqueos o dudas:** ninguno.

## Al empezar en una laptop

1. `git status`: no debe haber cambios sin guardar.
2. `git fetch` y luego `git switch` a la rama de trabajo indicada arriba.
3. `git pull --ff-only`. Si falla, hay commits distintos en cada laptop: revisar antes de seguir.
4. `npm ci`, solo si es la primera vez o si cambió `package-lock.json`.
5. Leer "Estado actual" y la última sesión.

## Al terminar

1. Actualizar "Estado actual" y agregar la sesión al inicio de la bitácora.
2. Hacer commit de todo, incluido este archivo.
3. `git push`. Sin este paso, la otra laptop no ve nada.

Si algo queda a medias, también se sube a la rama de trabajo (nunca a `main`) y se anota en "En curso" qué falta.

## Lo que git no lleva de una laptop a otra

- Las conversaciones con la IA: lo importante se anota aquí.
- `.env.local` (desde la fase 1): se crea a mano en cada laptop. Nunca escribir claves en este archivo.
- Los datos de prueba modificados en el navegador.

## Bitácora

La sesión más reciente va primero.

### 18/12/2026 — casa

- **Hecho:** proyecto preparado en esta laptop (rama de trabajo y dependencias). Se creó esta bitácora y su regla en `AGENTS.md`.
- **Verificado:** 161 pruebas, tipos y build sin errores. No se abrió la app en el navegador.
- **Pendiente:** `npm ci` avisa de 1 vulnerabilidad alta, sin revisar.

### 18/12/2026 — trabajo (resumen tomado de los commits)

- **Hecho:** Reportes como menú desplegable con 6 submenús y filtros propios, nombres nuevos y gráfico de barras en Utilidad mensual (decisiones 60 a 62).
