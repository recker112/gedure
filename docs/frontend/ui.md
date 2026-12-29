# UI: tema, carcasa del panel y formularios

La identidad visual de Gedure («Marbete Escolar») sigue una estética editorial plana con marca y dominio propios de Gedure / La Candelaria.

## Tema MUI

- Estado en Redux: `userConfig.theme` (`light`/`dark`) y `userConfig.themeVariant` (`default`/`rosa`); se leen con `useThemeSelection()`.
- `hooks/theme/useThemeConfig.js` → `createAppTheme(variant, mode)`: paleta del tema + tipografía (**Lora** en toda la web, cargada en `index.html` con pesos 400–700 normal e itálica), `shape.borderRadius: 8`, botones planos sin mayúsculas, `MuiCard` `outlined` y overrides de `MuiAlert` / `MuiSnackbarContent` (toasts de Sonner sobre `palette.toast` con punto de severidad). Memoizado a propósito (identidad estable del tema). Sincroniza el modo (`theme`) y la variante (`themeVariant`) entre pestañas con el evento `storage`.
- Paletas en `themes/` como **datos puros** (sin imports de MUI ni del navegador, imports con `.js`), porque las importa `vite.config.js` para el fondo inicial de `index.html` (sin destello en modo oscuro). Hoy existen dos temas: `Candelaria` (`default`, cobalto académico `#1E44B8` + ámbar cálido `#A66308`) y `Rosa` (`rosa`, «Rosa Orquídea» frambuesa/ciruela), ambos con `light` y `dark` completos incluyendo `toast` y `hero`; `themes.test.js` exige `main`, `dark`, `light`, `contrastText` en `primary`/`secondary`, `toast.{background,text}` y `hero.{background,accent,cta,ctaHover,ctaText}`.
- Colores siempre por **clave de paleta** (`"primary.main"`, `"background.appbar"`, `"background.surface"`, `"hero.background"`), nunca hex en componentes.
- Cambiar de modo o tema: `ThemeToggle` (`components/menu/`, web pública/acceso) y `AppearancePanel` (píldoras etiquetadas con muestra de color + nombre del tema) dentro de `AccountMenu` y **Mi cuenta → Preferencias**.

## Carcasa del panel (`ContainerGedure`)

`components/ui/ContainerGedure.jsx`, ruta layout bajo `AuthLayout`, coordinada por `hooks/layout/useLayoutMenus.js` (estado exclusivo entre menú y cuenta; cierra todo al cruzar `md`):

- **AppBar** (`PanelAppBar`): en escritorio (`md+`) muestra botón del menú, `GedureLogo` (+ módulo activo), enlaces globales (`panelNav.js`), `NotificationsBell` y botón de avatar circular; en móvil (`< md`) muestra `GedureLogo` (+ módulo activo) y `NotificationsBell`.
- **Barra inferior móvil** (`PanelBottomNav`, solo `< md`): `sticky` al fondo sobre `background.appbar`, con **Inicio**, **Menú** y **Cuenta**. Publica `--gd-bottom-nav-offset` para que el `<Toaster />` de Sonner (`App.jsx`) nunca la tape.
- **Menú contextual** (`PanelDrawer` + `ChangeModule`): `SwipeableDrawer` izquierdo (`264px`) en `md+` y hoja inferior deslizable con asa en `< md`. Incluye arriba el selector **«Cambiar módulo»** (Popover con *Volver al inicio* + módulos filtrados por permisos) y debajo **solo las subrutas del módulo activo** (incluyendo grupos colapsables).
- **Menú de cuenta** (`AccountMenu` sobre `ResponsiveMenu`): `Popover` con `Fade` en escritorio y hoja inferior en móvil. Contiene solo acciones personales/de sesión: cabecera del usuario, **Mi cuenta** (`/gedure/cuenta`), **Apariencia** (`AppearancePanel` en `Collapse`), **Ver sitio web** (`/?sitio=1`) y **Cerrar sesión** (`/auth/logout`). Los módulos de gestión (como Usuarios o Comunicación) viven en `modules/` y en «Cambiar módulo», nunca aquí.
- **`<Container component="main">`** con el `<Outlet />`: las pantallas de los módulos no abren otro `<main>`.
- `PageHeader` y `SectionLabel` (`components/ui/`) para cabeceras y micro-etiquetas editoriales.

## Estados de una pantalla

Toda pantalla con datos contempla: **cargando** (esqueleto con la forma final, no un spinner a pantalla completa), **error** (mensaje y "Reintentar" → `refetch`), **vacío** (texto que explica qué hacer) y **sin permiso** (oculto o deshabilitado con motivo).

## Componentes genéricos (`components/ui/`)

Sin estilos propios: usan el tema MUI. Dependen de `hooks/theme/useIsDesktop` (desde `md`), `hooks/theme/usePrefersReducedMotion` (preferencia del sistema; Slide de MUI no la respeta) y `components/menu/bottomSheet`.

- **`ResponsiveDialog`**: `Dialog` que en móvil sube desde abajo y en escritorio es el normal. Props: las de `Dialog` más `variant` (`"sheet"` por defecto: hoja inferior, máx. 90dvh, para diálogos cortos; `"fullScreen"`: pantalla completa, para formularios) e `isDesktop` (opcional, fuerza el modo). Con movimiento reducido la transición dura 0.
- **`ResponsivePanel`**: ficha o editor con formulario. Panel lateral derecho en escritorio (el listado sigue a la vista) y diálogo a pantalla completa en móvil. Props: `open`, `onClose`, `labelledBy` (id del título, nombre accesible), `width` (560). Usa `ResponsiveDialog` para elegir entre diálogo corto y panel: confirmaciones y avisos, diálogo; fichas y formularios largos, panel.
- **`ConfirmDialog`**: confirmar una acción difícil de deshacer (eliminar, cerrar lapso, descartar cambios). Props: `open`, `title`, `text`, `confirmLabel` ("Confirmar"), `color` ("primary"; `"error"` si destruye), `onConfirm`, `onClose`, `children`.
- **`EmptyState`**: lista o sección sin datos. Props: `icon`, `title`, `text`, `action`, `role` ("status"), `dense` (paneles estrechos).
- **`LoadError`**: una query falló sin datos que mostrar. Props: `title`, `text`, `onRetry` (normalmente `refetch`; sin él no hay botón), `dense`. Es un `role="alert"` sobre `EmptyState`.

## Formularios (`components/form/`)

- Envoltorios de react-hook-form con `useFormContext`, dentro de un `FormProvider`: `InputHook`, `InputPasswordHook`, `{ DateHook }`, `OTPHook` y checkbox (`DateInput` para filtros/estado local; nunca `type="date"` ni `type="month"` nativos).
- Reglas en `components/form/rules.js` (genéricas) o en el módulo (`modules/<m>/rules.js`), **iguales a las del backend** (p. ej. nota 1–20, literal A–E, cédula).
- Los 422 del backend se pegan al campo con `setError` vía `handleQueryError(err, dispatch, setError)`.
- Solo filtros, búsquedas y toggles de vista llevan estado a mano.
- Componentes compartidos adicionales: `MarkdownEditor` / `MarkdownView` (Markdown seguro sin `dangerouslySetInnerHTML`) y `PaginationBar`.

## Avisos

`notify.success/error/warning/info` (`components/notify/notify.jsx`), llamable fuera de React. El texto es el `msg` del backend.

## Accesibilidad y textos

- Textos en español, tuteo, frases cortas ("Lapso cerrado", "No tienes permiso para…").
- `SkipLink` y landmarks (`nav`, `main`, `contentinfo`) ya existen en la web pública; el panel los mantiene.
- Iconos con `aria-label` cuando no hay texto; tablas con encabezados reales.
- Animaciones en CSS (`scss/main.scss`) y desactivadas con `prefers-reduced-motion`.
