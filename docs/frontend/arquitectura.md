# Arquitectura del frontend

SPA en JavaScript (sin TypeScript): React 19 + React Compiler (oxc), Vite 8, MUI 9, Redux Toolkit 2 / RTK Query, React Router 7 (data router), react-hook-form, sonner. Lint con oxlint (no ESLint). Tests con Vitest + Testing Library + user-event. Regla principal de organización: **`core/` solo para lo esencial, todo lo demás en `modules/`**.

Documentos hermanos: [modulos.md](modulos.md), [rutas.md](rutas.md), [estado-y-api.md](estado-y-api.md), [permisos.md](permisos.md), [ui.md](ui.md), [tests.md](tests.md).

## Estructura de `src/`

```
frontend/src/
├── main.jsx, App.jsx, Router.jsx, store.js, setupTests.js, school.js
├── router/                 # routes.jsx (árbol), sessionLoaders.js, logoutLoader.js, lazyPage.js
├── core/                   # SOLO lo esencial
│   ├── login/ 2fa/ forgot/ activar/ logout/      # acceso
│   ├── home/ about/ news/ contact/ notfound/     # web pública
│   ├── panel/                                    # carcasa del panel: layout, drawer, AppBar, campana, cuenta, inicio, /no-perm, 404, PwaInstallBanner
│   ├── cartelera/                                # cartelera interna (/gedure/cartelera)
│   ├── ayuda/                                    # soporte interno y guías (/gedure/ayuda)
│   └── cuenta/                                   # Mi cuenta (/gedure/cuenta): perfil, seguridad, preferencias, notificaciones, push y PWA
├── apps/                   # infraestructura de módulos (ver modulos.md)
│   ├── registry.js         # configs de todos los módulos (menú)
│   ├── routes.js           # rutas privadas y públicas de todos los módulos
│   ├── moduleRoute.js      # moduleRoute(key, hijas): path + AuthProtect desde el config
│   ├── moduleUrl.js        # moduleUrl(key, entrada, padres), moduleKeyOf(pathname)
│   └── *.test.js           # registry, moduleRoute, moduleUrl, plantilla
├── modules/                # SOLO módulos, una carpeta por funcionalidad (ver modulos.md)
│   ├── _plantilla/         # plantilla comentada, no registrada
│   ├── usuarios/  mis-estudiantes/  academico/  notas/  documentos/
│   └── finanzas/  mis-finanzas/  comunicacion/  preseleccion/
├── components/             # piezas reutilizables sin dominio: brand, form, menu, notify, routers, tour, ui, utils
├── hooks/                  # por dominio transversal: auth/, layout/, push/, pwa/, realtime/, theme/, tour/, utils/
├── notifications/          # registry.js de iconos/colores por tipo de notificación
├── realtime/               # RealtimeBridge.js, EchoStatus.jsx, realtimeHandlers.js
├── sw/                     # pushClient.js (cliente puro Web Push + tests node:vm del SW)
├── tours/                  # registro central y motor de guías interactivas
├── store/
│   ├── reducers/           # slices globales: auth, user (userConfig), realtime, tour
│   └── services/           # baseApi.js, ReduxDefault.js (baseQuery, handleQueryError), auth/, notificaciones/ y tours/
├── test/                   # mockFetch, fetchGuard, renderRoute, authBackend, mockPush
├── themes/                 # Candelaria.js, Rosa.js, index.js (datos puros, los importa vite.config.js)
├── assets/  scss/
```

### Qué es `core/`

Solo: autenticación (login, 2FA, activación, recuperar contraseña, logout), web pública (landing, nosotros, noticias públicas, contacto, 404), la **carcasa** del panel (layout, menú, inicio, sin permiso, 404), cartelera, ayuda interna y **Mi cuenta** (`cuenta/`). Toda área de negocio va en `modules/`, **incluida la administración de usuarios y permisos** (`modules/usuarios/`).

### Dirección de las dependencias

```
modules/<m>  →  components/, hooks/, store/services/ReduxDefault, core/panel (solo exports públicos)
core/        →  components/, hooks/, store/, apps/registry.js y apps/routes.js (nunca un módulo concreto)
modules/<a>  ✗→ modules/<b>   (salvo su API pública: modules/<b>/api/*, para invalidar o leer un catálogo)
```

Lo que dos módulos necesitan sube a `components/` o `hooks/`.

## Arranque

`main.jsx` → `App.jsx` (`AppProviders`: `Provider` de Redux → `PwaInstallProvider` → `ThemeProvider` → `Toaster`) → `Router.jsx` (`createBrowserRouter(routes)`). Cualquier proveedor que use el tema va dentro del `Provider`.

## Convenciones

- **React Compiler activo:** no añadas `useMemo`/`useCallback`/`memo` por rendimiento; solo por identidad semántica (dependencia de un efecto, tema de MUI). Excepción: `memo` en filas de listas largas, con comentario y test. Nada de `setState` síncrono en efectos (`react/set-state-in-effect` es error).
- **`.jsx` solo con JSX**; slices, servicios, hooks sin JSX y utilidades en `.js`. Imports sin extensión (salvo la cadena `themes/*.js`, que importa `vite.config.js`).
- **Imports agrupados** con comentarios de sección (`/** MUI */`, `/** Components */`, `/** Redux */`).
- **Sin barriles** (`index.js`), salvo `components/form/inputs`.
- **Subcarpetas por tema** solo con más de ~8 archivos no-test y 2+ temas de 3+ archivos; los tests junto a su archivo.
- **Storage** solo vía `components/utils/storage.js` (prefijo `gd.`); nunca `localStorage` directo.
- **Toasts** solo vía `components/notify/notify.jsx` (nadie más importa `sonner`, salvo el `Toaster` de `App.jsx`).
- **Autorización solo por permisos** (`useCanAccess`), nunca por roles ([permisos.md](permisos.md)).

## Decisiones clave del frontend

- La API va por ruta **relativa** `/api/v1` con `server.proxy` de Vite en desarrollo.
- El panel vive en **`/gedure`** porque `/` es la web pública del colegio.
- `build.emptyOutDir` es `false` (el plugin `laravel-output` limpia solo `assets/` e `index.html` dentro de `backend/public`).
- Los tests de interacción usan `@testing-library/user-event`.
- La infraestructura de módulos vive en `src/apps/` con helpers propios (`moduleRoute` y `moduleUrl`).
- **Una sola API de RTK Query** (`baseApi` con `injectEndpoints` por módulo y tags compartidos).
