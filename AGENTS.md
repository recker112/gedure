# AGENTS.md — Gedure

Aplicación web de gestión educativa para **Complejo Educativo Privado APEP «La Candelaria»** (Turmero, Edo. Aragua, Venezuela). Monorepo con backend **Laravel 13** (FrankenPHP + PHP 8.5, Sanctum, Reverb, Spatie Permissions, MariaDB 11.4) en `backend/` y SPA **React 19** (JavaScript sin TypeScript, React Compiler vía `oxc`, Vite 8, MUI 9, Redux Toolkit / RTK Query, React Router 7, react-hook-form, Sonner) en `frontend/`.

> **Documentación detallada:** consulta siempre `docs/README.md`, `docs/guias/codigo-commits-prs.md`, `docs/guias/diseno-ui.md` y el documento específico de `docs/` antes de diseñar o modificar una capa.

---

## Contexto y dominio escolar

- **Niveles vigentes (sin Media General):**
  - **Educación Primaria:** `1.º a 6.º grado` (evaluación por literal `A–E` + descripción, nunca números).
  - **Centro Taller Artesanal:** `6.º grado · Escuelas Amigas` (pre-vocacional).
  - **Educación Media Técnica (`1.º a 6.º año`):** todos los estudiantes cursan su mención desde 1.er año; menciones activas: **Telemática**, **Administración** y **Contabilidad** (escala `1–20`; pasantías profesionales en 6.º año).
- **Roles aprobados:** `owner`, `admin`, `profesor`, `representante`.
  - No existe rol de coordinación ni de estudiante.
  - Los **estudiantes son registros** (no inician sesión) vinculados N:M a uno o más representantes.
  - `owner` pasa todo por `Gate::before`. En la UI y backend se autoriza siempre por **permisos** (`modulo.recurso.accion`), nunca por nombre de rol.
- **Método de trabajo por fase (`docs/roadmap.md`):**
  1. Documento corto de diseño en `docs/fases/fase-N-<nombre>.md` aprobado por el usuario antes de programar.
  2. Backend con tests (Pest).
  3. Frontend en `frontend/src/modules/<m>/` con tests (Vitest + Testing Library).
  4. PRs pequeños y revisables contra `next`.

---

## Comandos principales

### Backend (corre dentro de Docker; no hay PHP en el host)
```bash
docker compose up -d                                   # levanta app, db, reverb, worker, schedule, adminer
docker compose exec app php artisan test               # toda la suite Pest
docker compose exec app php artisan test --filter="..."
docker compose exec app ./vendor/bin/pint              # formato PHP (correr antes de PR)
docker compose exec app php artisan migrate --seed     # migraciones + 4 usuarios dev (password: "password")
```
- **Sin Vite en `backend/`:** el frontend vive exclusivamente en `frontend/`. No añadir `package.json`, `vite.config.js` ni variables `VITE_*` en `backend/.env*`.

### Frontend (Node 22 en el host, fuera de Docker)
```bash
cd frontend
npm run dev       # https://localhost:5173 (mkcert; proxy /api -> http://localhost:80)
npm run lint      # oxlint (NO ESLint)
npm test          # vitest run (jsdom + Testing Library + user-event)
npm run build     # compila a backend/public/assets y backend/resources/views/app.blade.php
```
- `build.emptyOutDir` es `false` a propósito: `backend/public` conserva `index.php`, `.htaccess`, `robots.txt`, `favicon.ico` y el symlink `storage`. El plugin `laravel-output` limpia solo `assets/` e `index.html`.

---

## Convenciones del backend (`docs/backend/`)

- **Idioma:** sufijos y verbos de Laravel en inglés (`Controller`, `Service`, `Request`, `Resource`, `Policy`, `store`, `update`, `destroy`); conceptos del dominio en **español ASCII** sin tildes ni `ñ` (`PeriodoEscolar`, `Lapso`, `PlanEstudio`, `Grado`, `Seccion`, `Inscripcion`, `Nota`, `Estudiante`, `Monedero`); comentarios, `msg`, correos, commits (Conventional Commits) y títulos de tests en español.
- **Base de datos:** tablas en plural `snake_case` declaradas con `#[Table]` si difieren de la convención inglesa. Nunca `float` para dinero. Preferir `restrictOnDelete()` en datos académicos (nunca borrar en cascada historial de notas). Nunca editar una migración ya desplegada.
- **Respuestas API:** forma `{ status, msg, data? }` (`docs/backend/api.md`). Rutas por módulo en `routes/api/<modulo>/*.api.php`.
- **Tests Pest (`docs/backend/tests.md`):**
  - Usar **`test()`**, nunca `it()`. Agrupar con `describe()`.
  - Usar tokens Bearer reales con los helpers de `tests/Pest.php` (`tokenTemporal`, `tokenDefinitivo`, `usuarioCon`, `comoUsuario`), no `Sanctum::actingAs`.
  - Toda ruta `auth.full` debe registrarse en `tests/Datasets/RutasPrivadas.php` (lo exige `CoberturaRutasPrivadasTest`).
  - **Trampa de `phpunit.xml`:** toda variable de entorno de test debe ir duplicada en `<env ... force="true"/>` y `<server .../>` para que los tests no toquen MariaDB de desarrollo.

---

## Convenciones del frontend (`docs/frontend/`)

- **JavaScript puro** (`.jsx` solo cuando hay JSX; `.js` para lo demás). Imports sin extensión salvo la cadena `src/themes/*.js` (la importa `vite.config.js` en Node).
- **React Compiler activo:** no añadir `useMemo`/`useCallback`/`memo` por rendimiento; solo por identidad semántica (p. ej. `createAppTheme` o dependencias de efectos). Nada de `setState` síncrono dentro de `useEffect`.
- **Organización (`core/` vs `modules/`):**
  - `src/core/`: **solo lo esencial** (auth, web pública, carcasa del panel, `cartelera/`, `ayuda/` y `cuenta/`).
  - `src/modules/<m>/`: toda funcionalidad de negocio (incluyendo `usuarios/`). Registrados en `src/apps/registry.js` y `src/apps/routes.js` mediante `moduleRoute`/`moduleUrl`.
  - No crear barriles `index.js` (excepto `components/form/inputs`). Agrupar imports con comentarios `/** MUI */`, `/** Components */`, etc.
- **Estado y API (`docs/frontend/estado-y-api.md`):**
  - Una sola API base RTK Query (`baseApi`) con `injectEndpoints` por módulo. La API usa ruta relativa `/api/v1`.
  - `localStorage`/`sessionStorage` solo vía `src/components/utils/storage.js` (prefijo `gd.`).
  - **Notificaciones/Toasts:** solo vía `src/components/notify/notify.jsx` (nadie más importa `sonner`, salvo `<Toaster />` en `App.jsx`).
  - **Formularios y fechas:** todo formulario de envío debe usar **`react-hook-form`** (`FormProvider`) con los campos compartidos de `src/components/form/inputs/` (`InputHook`, `InputPasswordHook`, `{ DateHook }`, `OTPHook`), evitando `useState` por campo y `<Controller><TextField /></Controller>` manuales (reserva `Controller` para controles no-`TextField` como `Switch`, `Checkbox`, `Autocomplete` o `MarkdownEditor`). **Nunca** usar `<TextField type="date" />`, `<TextField type="month" />` ni `<input type="date" />` nativos: usa `{ DateHook }` en formularios con `react-hook-form` o `DateInput` (con prop `month` para `YYYY-MM`) en filtros y estado local; marca `required` en todos los campos obligatorios (muestra `*`).
  - **Utilidades de fecha:** mostrar fechas siempre con `src/components/utils/dates.js` (`formatDate`, `formatDateTime`, `formatDateRange`, `formatDateLong`, `todayIsoDate`); pickers y parseo estricto con `src/components/utils/dayjs.js` (nunca importar `"dayjs"` directo). No crear helpers de fecha locales en los módulos: si falta un formato, se agrega a `dates.js` con su test.
  - **Diseño UI y responsive (`docs/guias/diseno-ui.md`):** filtros siempre directos sobre `background.default` (sin caja) tras `<Divider sx={{ my: 3, borderColor: "text.primary" }} />`. **Listados editoriales** (4–6 columnas) sin caja/Paper y cabecera en versalitas; **matrices densas** (inputs, columnas `sticky` o scroll horizontal) en `background.surface` con borde `divider`; **tarjetas de contenido** en `background.surface` (`background.paper` reservado a navegación/paneles). En móvil (375 px): grids con `minmax(0, 1fr)`, `minWidth: 0` en hijos flex, `overflowWrap: "anywhere"` en textos largos y `<Tabs variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>`.
  - **Paneles y diálogos (`docs/guias/diseno-ui.md`):** nunca importar `@mui/material/Dialog` directo ni usar `ResponsiveDialog` con `variant="fullScreen"` en módulos. Usar `ResponsivePanel` (drawer derecho en escritorio, pantalla completa en móvil) para fichas de detalle y formularios medios/largos (≥ 6 campos o varios bloques); `ResponsiveDialog` (siempre `variant="sheet"`, por defecto) solo para acciones rápidas y no densas (1–5 campos); y `ConfirmDialog` para confirmaciones binarias. En todo `ResponsivePanel`, la cabecera y el pie fijo deben llevar `bgcolor: "background.paper"` (separados por `divider`), mientras que el cuerpo desplazable queda sobre `background.default`.

---

## Identidad visual y sistema de diseño («Marbete Escolar»)

- **Estética:** editorial plana — **Lora** (`400–700`, normal e itálica) en toda la app, `borderRadius: 8`, botones sin sombra ni mayúsculas forzadas, `MuiCard` `outlined`, filetes nítidos `1px` (`divider` y `text.primary`), sin degradados en `MuiPaper`.
- **Colores:** siempre por clave de paleta (`primary.main`, `background.paper`, `background.surface`, `background.appbar`, `hero.*`), nunca hex hardcodeados en componentes.
  - Paletas activas en `frontend/src/themes/` (`Candelaria.js` por defecto y `Rosa.js` alternativa femenina «Rosa Orquídea»; datos puros: los importa `vite.config.js` para pintar el fondo inicial sin destello). Todo tema debe declarar `primary`, `secondary` (`main`/`dark`/`light`/`contrastText`), `background` (`default`/`paper`/`appbar`/`surface`), `text`, `toast` (`background`/`text`/`border?`) y `hero` (`background`/`overlayTop`/`overlayBottom`/`accent`/`cta`/`ctaHover`/`ctaText`).
- **Piezas de marca:**
  - `GedureLogo` (`src/components/brand/GedureLogo.jsx`): SVG vectorial puro con marbete colgante (`iconOnly`, `animated`, `variant="auto"|"en-boton"|"una-tinta"|"sobre-oscuro"`). Reservar `animated` para Login/2FA/Recuperar contraseña (no en el AppBar fijo).
  - `Crest` (`src/components/brand/Crest.jsx`): escudo a color del C.E.P. APEP La Candelaria (con fondo blanco interior; añade sombra sutil en modo oscuro o `inverted`).
  - `MarbeteTag` (`src/components/ui/MarbeteTag.jsx`) y `SectionLabel` (`src/components/ui/SectionLabel.jsx`): etiquetas con punta biselada y ojal perforado (`holeColor` igual al fondo trasero).
  - **Carcasa del panel:** `ContainerGedure` coordina con `useLayoutMenus()` el `PanelAppBar` (escritorio: `☰`, `GedureLogo`, enlaces, `NotificationsBell` y avatar; móvil: logo, `NotificationsBell`), `PanelDrawer` contextual (`SwipeableDrawer` izquierdo en `md+` / hoja inferior en `< md` con selector `ChangeModule` y solo las subrutas del módulo activo), `AccountMenu` sobre `ResponsiveMenu` (solo **Mi cuenta**, `AppearancePanel`, sitio web y cerrar sesión — nunca módulos de negocio) y `PanelBottomNav` móvil (`--gd-bottom-nav-offset` conectado al `<Toaster />`). El puente `RealtimeBridge` y `SessionPushEffects` (`EchoStatus`, `usePushSync`, `usePushClickBridge`) viven en `RootLayout.jsx` para mantenerse activos también en rutas públicas con sesión completa.
  - **Errores de ruta:** `ErrorFallback` + `components/utils/errorReport.js` (y `version.js`) distinguen fallo sin conexión (`OfflineError`), despliegue nuevo (`ChunkLoadError`) y errores genéricos con detalle técnico desplegable (con query saneada) y botón «Copiar para soporte».
  - **Toasts Sonner y `<Alert>`:** estilizados en `useThemeConfig.js` — superficie oscura `palette.toast` con punto de severidad en `variant="filled"`, filete izquierdo `2px` en `variant="standard"`, y `variant="banner"` para avisos bajo el AppBar.
- **Animaciones:** CSS puro en `src/scss/main.scss`, siempre respetando `prefers-reduced-motion` y `html[data-motion="reduce"]`.

---

## Commits, PRs y tamaño de archivos (`docs/guias/codigo-commits-prs.md`)

- **Tamaño orientativo:** componentes React `≤ ~250` líneas (dividir si superan `~300`), Services PHP `≤ ~350` líneas (dividir por subdominio si superan `~400`), carpetas con `> ~12` archivos heterogéneos agrupadas por subdominio.
- **Tipos oficiales (`.github/release.yml`):** `feat`, `fix`, `chore` (incluye refactors y ajustes visuales), `breaking`, `perf`, `security`, `docs`, `test`, `ci`.
- **Commits:** Conventional Commits en español (`type(scope): descripción en imperativo` o `type: descripción`).
- **Títulos de PR (obligatorio):** `[type(scope)]: título` (o `[type]: título` si no necesita scope), ej. `[feat(front-notas)]: cuaderno de evaluaciones opcional`, `[chore(notas)]: dividir servicios extensos`, `[docs]: fase 3 implementada`.
- **Descripción de PR:** sencilla y práctica (`## Resumen`, `### Cambios principales`, `## Verificación`).

---

## Verificación antes de dar una tarea por terminada

1. **Frontend:** `cd frontend && npm run lint && npm test` (0 errores/warnings en `oxlint`, suite Vitest verde).
2. **Backend:** `docker compose exec app php artisan test` y `./vendor/bin/pint --test` si se tocó PHP.
3. No modificar ni eliminar archivos fuera del alcance pedido; mantener los textos de la interfaz en español, con tuteo y frases claras.
