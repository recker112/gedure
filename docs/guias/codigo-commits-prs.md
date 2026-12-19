# Guía de código, commits y Pull Requests

Referencia práctica para mantener consistencia en código, estructura de carpetas, commits y PRs en todo el repositorio (backend Laravel + frontend React).

---

## 1. Estructura y tamaño del código

### Reglas generales
- **Archivos compactos y con una sola responsabilidad:**
  - **Componentes React (`.jsx`):** objetivo **≤ 250 líneas**. Si un componente supera ~300 líneas, extraer subcomponentes (diálogos, filas, barras de filtros, pestañas) o lógica pura a un `.js` hermano.
  - **Services / Controllers PHP (`.php`):** objetivo **≤ 350 líneas**. Si un Service supera ~400 líneas porque agrupa varios flujos distintos, dividirlo por subdominio o extraer clases colaboradoras.
  - **Carpetas:** cuando una carpeta supera ~12 archivos heterogéneos, agrupar por subdominio (como `Http/Requests/Academico/{Periodos,Planes,Secciones}` o `modules/notas/{carga,cuaderno,sabana}`).
- **Sin abstracciones prematuras:** no crear helpers ni wrappers genéricos para algo que solo se usa una vez; duplicar 5 líneas legibles es mejor que un helper opaco.

### Backend (Laravel 13)
- **Flujo por capas:** `Route (permission:)` → `FormRequest` (validación de campos + `*TargetRequest` con Policy si aplica) → `Controller` (delgado, sin SQL) → `Service` (reglas de dominio y transacciones con `lockForUpdate`) → `Resource` (contrato JSON).
- **Idioma:** sufijos de framework en inglés (`Controller`, `Service`, `Request`, `Resource`, `Policy`); dominio en español ASCII sin tildes ni `ñ` (`PeriodoEscolar`, `NotaLapso`, `MateriaPendiente`); textos `msg`, validaciones y nombres de tests en español.
- **Formato y tests:** siempre pasar `./vendor/bin/pint --test` y `php artisan test` (Pest con `test()`, nunca `it()`, y toda ruta `auth.full` registrada en `tests/Datasets/RutasPrivadas.php`).

### Frontend (React 19 + MUI 9 + RTK Query)
- **Patrón visual del panel («Marbete Escolar»):**
  - **Cabecera de listado:** `SectionLabel` contextual (`Administración · <Módulo>` o `Docencia · <Módulo>`), `Typography variant="h4" component="h1"`, subtítulo en `textSecondary`, acciones a la derecha y `<Divider sx={{ my: 3, borderColor: "text.primary" }} />`.
  - **Barra de filtros:** **sin caja ni `Paper` envolvente** — los `Select` y `TextField` van directos sobre `background.default` (los propios inputs ya llevan superficie clara).
  - **Tarjetas, tablas y responsive ([diseno-ui.md](diseno-ui.md)):** tarjetas de contenido y matrices densas (inputs, `sticky` o scroll horizontal) en `border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.surface"`; listados/directorios editoriales (4–6 columnas) **sin caja** directos sobre `background.default` con cabecera en versalitas. En móvil: grids con `minmax(0, 1fr)`, `minWidth: 0` en hijos flex y `<Tabs>` scrollables.
  - **Colores:** solo tokens del tema (`primary.main`, `error.main`, `alpha(theme.palette.error.main, 0.06)`), nunca hex/rgba hardcodeados.
  - **Fechas y formularios:** **nunca** usar `<TextField type="date" />`, `<TextField type="month" />` ni `<input type="date" />` nativos. Usar siempre el selector MUI X de `src/components/form/inputs/`: `{ DateHook }` (import nombrado) en formularios con `react-hook-form`, o `DateInput` (con prop `month` para `YYYY-MM`) en filtros y estado local; marcar `required` en todos los campos obligatorios (muestra `*`).
  - **Utilidades de fecha:** mostrar fechas siempre con `src/components/utils/dates.js` (`formatDate`, `formatDateTime`, `formatDateRange`, `formatDateLong`, `todayIsoDate`); pickers y parseo estricto con `src/components/utils/dayjs.js` (nunca importar `"dayjs"` directo). No crear helpers de fecha locales en los módulos: si falta un formato, se agrega a `dates.js` con su test.
  - **React Compiler:** evitar `setState` síncrono en `useEffect` (preferir remontaje con `key` e inicialización en `useState(() => ...)`).
- **RTK Query (`baseApi`):**
  - Un archivo por endpoint dentro de `modules/<m>/api/<subdominio>/`.
  - Si una mutación de un módulo cambia datos que consume otro módulo (ej. abrir/cerrar carga de un lapso en `academico` afecta a `notas`), invalidar también los tags correspondientes en `baseApi`.
- **Formato y tests:** siempre pasar `npm run lint` (`oxlint`, 0 warnings / 0 errors) y `npm test` (Vitest).

---

## 2. Commits y tipos oficiales (`.github/release.yml`)

Los tipos permitidos salen directamente de [`.github/release.yml`](../../.github/release.yml) (y sus etiquetas de GitHub en `.github/workflows/labels_creator.yml`), que alimentan el changelog automático al publicar un tag `vX.Y.Z`:

| `type` | Etiqueta GitHub | Categoría en changelog | Cuándo usarlo |
|---|---|---|---|
| `feat` | `type: feat` | ✨ Nuevas Funcionalidades | Nueva funcionalidad, endpoint o pantalla |
| `fix` | `type: fix` | 🐛 Correcciones de Bugs | Corrección de bug o regla de negocio |
| `chore` | `type: chore` | 🔧 Cambios y Mejoras | Refactors, ajustes visuales/UI, mantenimiento y dependencias |
| `breaking` | `type: breaking` | 💥 Cambios Incompatibles | Cambios que rompen compatibilidad de API, BD o contratos |
| `perf` | `type: perf` | ⚡ Rendimiento | Optimizaciones de consultas, renderizado o build |
| `security` | `type: security` | 🔒 Seguridad | Endurecimiento de auth, permisos, políticas o dependencias |
| `docs` | `type: docs` | 📝 Documentación | Cambios solo en documentación (`docs/`, `README.md`, `AGENTS.md`) |
| `test` | `type: test` | 🧪 Tests & CI | Añadir o ajustar pruebas sin cambiar producción |
| `ci` | `type: ci` | 🧪 Tests & CI | Workflows de GitHub Actions y automatización |

*(Añadir la etiqueta `skip-changelog` en el PR cuando no deba aparecer en las notas de versión.)*

### Formato de commits
Conventional Commits en español, en imperativo, usando los tipos de la tabla anterior:

```text
<type>(<scope>): <descripción corta en imperativo>
<type>: <descripción corta en imperativo>
```

**Ejemplos:**
- `feat(notas): agregar cuaderno de evaluaciones opcional`
- `fix(academico): exigir 3 lapsos cerrados antes de transicionar`
- `chore(notas): dividir CierreAcademicoService por subdominio`
- `docs: marcar fase 3 como implementada`

**Buenas prácticas:**
- Un cambio lógico coherente por commit; evitar mezclar refactors grandes con features nuevas.
- Scopes recomendados: nombre del módulo o capa (`auth`, `usuarios`, `academico`, `notas`, `front-notas`, `front-academico`, `mis-estudiantes`, `ci`).

---

## 3. Pull Requests

### Formato del título (obligatorio)
Siempre entre corchetes el tipo de `.github/release.yml` (y el scope solo cuando aporte contexto), seguido de dos puntos y un título claro en español:

```text
[type(scope)]: título breve en minúscula
[type]: título breve en minúscula
```

**Ejemplos:**
- `[feat(front-notas)]: cuaderno de evaluaciones opcional`
- `[fix(academico)]: exigir 3 lapsos cerrados en transición y colapsar historial`
- `[chore(notas)]: dividir servicios extensos de cierre y sábana`
- `[docs]: fase 3 implementada`

### Plantilla de descripción
Sencilla, directa y práctica — sin relleno:

```markdown
## Resumen

Breve párrafo (1–2 líneas) explicando qué resuelve el PR y a qué fase/hito pertenece.

### Cambios principales

- **Backend / API:** endpoints, servicios, migraciones o reglas añadidas.
- **Frontend:** pantallas, componentes o integraciones añadidas.
- **Pruebas:** archivos de test creados o actualizados.

## Verificación

- Backend: `pint --test` (N archivos PASS) y `php artisan test` (N passed).
- Frontend: `npm run lint` (0 warnings, 0 errors) y `npm test` (N/N archivos, N/N tests en verde).
```

### Reglas del PR
- PRs pequeños y revisables contra `next` (un recurso o un flujo completo por PR).
- No incluir archivos temporales ni artefactos de compilación en `backend/public/` si se corrió `npm run build` para verificar.
- Toda la verificación (Pint + Pest y/o Oxlint + Vitest) debe correr en verde antes de abrir o mergear el PR.
