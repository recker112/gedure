# Guía de diseño UI y responsive («Marbete Escolar»)

Referencia práctica para mantener coherencia visual, contraste accesible y soporte móvil (desde **375 px / iPhone SE**) en todas las vistas nuevas y existentes del panel de Gedure.

---

## 1. Superficies del tema (`frontend/src/themes/Candelaria.js`)

Usa siempre tokens de paleta; nunca colores hex ni `rgba` hardcodeados en componentes del panel.

| Token | Uso exclusivo | Ejemplos |
|---|---|---|
| `background.default` | Lienzo principal de cada pantalla, barras de filtros (sin caja), tablas de listado editorial y cuerpo de `ResponsivePanel` | `UsuariosPage`, `BoletasToolbar`, `EstudiantesTable`, `UsuarioPanel` |
| `background.surface` | Tarjetas de contenido, secciones de formulario y matrices densas con borde | `PeriodoCard`, `SeccionesGrid`, `MisEstudiantesPage`, `PlantelForm`, `SabanaTable` |
| `background.paper` | Estructura de navegación, AppBar, Drawer y cabeceras y pies fijos de `ResponsivePanel` | `PanelAppBar`, `PanelDrawer`, `UsuarioPanel`, `NuevoUsuarioPanel` |

> Si una tarjeta contiene un `MarbeteTag`, pasa siempre `holeColor` igual al fondo de la tarjeta (por ejemplo `holeColor="background.surface"`).

---

## 2. Dos categorías de tabla

No todas las tablas llevan el mismo envoltorio. Elige según su densidad y necesidad de scroll horizontal o inputs:

### A. Listado / directorio editorial (sin caja ni `Paper`)
Úsala para listados de **4–6 columnas** de lectura y acciones rápidas:
- Ejemplos vigentes: `UsuariosTable`, `EstudiantesTable`, `ImportacionFilasTable`, `InscripcionesTab`, `BoletasTable`, `DocumentosHistorialTable`.
- Estructura:
  - Contenedor `<Box sx={{ overflowX: "auto" }}>` directo sobre `background.default`.
  - `<Box component="table" aria-label="...">` con `width: "100%"`, `borderCollapse: "collapse"`, `textAlign: "left"`.
  - Cabecera `th`: `11.5px`, `fontWeight: 600`, `letterSpacing: "0.08em"`, `textTransform: "uppercase"`, `color: "text.secondary"`, `borderBottom: 1`, `borderColor: "text.primary"`, `whiteSpace: "nowrap"`.
  - Celdas `td`: `px: 1.5`, `py: 1.4`, `borderBottom: 1`, `borderColor: "divider"`, `verticalAlign: "middle"`.
  - Hover de fila: `bgcolor: "action.hover"`.

### B. Matriz densa / hoja de trabajo (con caja `background.surface` + borde)
Úsala cuando la tabla tiene **inputs editables**, **columnas `sticky`** o muchas columnas numéricas con desplazamiento horizontal:
- Ejemplos vigentes: `PlanillaNumericaTable`, `CuadernoMatrixTable`, `SabanaTable`, tabla de notas de `MiEstudianteNotasSection`.
- Estructura:
  - `<TableContainer sx={{ border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.surface", overflowX: "auto" }}>`.
  - Mantiene contraste sólido para los inputs y columnas fijas.
  - Comparte la misma tipografía de cabecera en versalitas (`11.5px`, `fontWeight: 600`, `letterSpacing: "0.08em"`, `textTransform: "uppercase"`, `color: "text.secondary"`).

---

## 3. Estructura de pantalla y diálogos

- **Cabecera estándar:** `SectionLabel` contextual (`Administración · <Módulo>`, `Docencia · <Módulo>` o `Familia · Representación`), `Typography variant="h4" component="h1"`, subtítulo breve en `textSecondary`, acciones a la derecha y `<Divider sx={{ my: 3, borderColor: "text.primary" }} />`.
- **Barra de filtros:** siempre directa sobre `background.default`, sin tarjeta, borde ni `Paper` envolvente.
- **Diálogos y transiciones:**
  - Separa `open` de los datos (`{ open, item }`) para que el contenido no desaparezca de golpe durante el `Fade` de cierre en escritorio.
  - Si un diálogo o panel se reinicia al abrir con estado interno (sin `useEffect`), usa un `openKey` incremental en el padre. **Nunca coloques `key={openKey}` sobre `<ResponsivePanel>` ni sobre `<ResponsiveDialog>`**: desmontar el `Drawer`/`Dialog` al abrir anula la animación `Slide` de entrada (solo se ve el *fade* del backdrop). Mantén la carcasa siempre montada, pasa `openKey` como prop y pon `key={openKey}` en el subcomponente interno de contenido.

### Superficies superpuestas (`ResponsivePanel` vs `ResponsiveDialog`)

Usa siempre el componente que corresponde a la densidad del contenido para mantener armonía en toda la app:

| Componente | Escritorio | Móvil | Cuándo usarlo |
|---|---|---|---|
| `ResponsivePanel` (`src/components/ui/ResponsivePanel.jsx`) | Panel lateral derecho (`width` típico `480–640 px`) manteniendo el listado visible | Pantalla completa (`fullScreen`) | **Fichas de detalle / inspección** y **formularios medios o largos** (≥ 6 campos, secciones o pasos). Para componentes nuevos, usar sufijo `*Panel.jsx`. |
| `ResponsiveDialog` (`src/components/ui/ResponsiveDialog.jsx`) | Modal centrado compacto (`xs`/`sm`) | Hoja inferior (`variant="sheet"`, su valor por defecto) | **Acciones puntuales no densas** (1–5 campos, motivos breves, generadores simples). |
| `ConfirmDialog` (`src/components/ui/ConfirmDialog.jsx`) | Modal centrado `xs` | Hoja inferior (`sheet`) | **Confirmaciones binarias** (eliminar, anular, cancelar, descartar cambios), con o sin campo breve. |

- **Prohibiciones en módulos:** nunca importar `Dialog` directamente desde `@mui/material` ni usar `<ResponsiveDialog variant="fullScreen">` fuera de `ResponsivePanel.jsx`.
- **Anatomía interna de `ResponsivePanel`:**
  - **Cabecera** (`flexShrink: 0`): `display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, px: 3, py: 2, bgcolor: "background.paper"` (contrastando con el cuerpo sobre `background.default`), con `<Typography id={TITLE_ID} variant="h6" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>` (mismo `id` en `labelledBy={TITLE_ID}` del panel) e `<IconButton aria-label="Cerrar ..."><CloseOutlinedIcon /></IconButton>`, seguido de `<Divider />` (o `borderBottom: 1, borderColor: "divider"`).
  - **Cuerpo** (`flex: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3`): hereda `background.default` del `ResponsivePanel`; si un `<Box component="form">` envuelve cuerpo y pie, debe llevar `sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}` para no romper el scroll interno ni ocultar el pie.
  - **Pie fijo** (si aplica): `<Divider />` (o `borderTop: 1, borderColor: "divider"`) y `<Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>`.

---

## 4. Blindaje responsive móvil (desde 375 px)

- **Grids CSS:** usa siempre **`minmax(0, 1fr)`** (nunca `xs: "1fr"`), porque `1fr` equivale a `minmax(auto, 1fr)` y se expande si un hijo tiene texto largo o un chip ancho.
- **Flexbox:** todo hijo flex que contenga texto truncable, enlaces, tablas o chips debe llevar `minWidth: 0`.
- **Carcasa global (`ContainerGedure`):** el `<Container>` principal aplica `minWidth: 0`, `overflowX: "clip"` y `"& > *": { minWidth: 0 }`.
- **Pestañas (`<Tabs>`):** con 3 o más pestañas usa siempre `variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile`.
- **Textos libres largos** (correos, direcciones, nombres de archivo, marcadores `${...}`, valores `<dd>`): añade `overflowWrap: "anywhere"`.
- **Chips y Alertas:** `useThemeConfig.js` limita globalmente `MuiChip` a `maxWidth: "100%"` (con `ellipsis` en su etiqueta) y `.MuiAlert-message` a `minWidth: 0` + `overflowWrap: "anywhere"`.
- **Selects en barras de filtros:** usa `minWidth: { xs: "100%", sm: <ancho> }` para evitar desbordes en pantallas angostas.
