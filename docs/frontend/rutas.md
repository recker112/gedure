# Rutas y loaders

`router/routes.jsx` con `createBrowserRouter` (`Router.jsx`). Todas las pantallas se cargan con `lazy: lazyPage(() => import(...))` (relanza un fallo de chunk como `ChunkLoadError`). El catch-all de Laravel (`routes/web.php`) no sirve la SPA para `api`, `up`, `app`, `broadcasting`, `assets/`, `gedure-sw.js` ni `site.webmanifest`: ninguna ruta puede empezar por esos segmentos.

## Árbol actual

| URL | Guard / loader | Layout | Pantalla |
|---|---|---|---|
| `/`, `/nosotros`, `/noticias`, `/noticias/:slug`, `/contactanos`, `/preseleccion`, `/preseleccion/consultar`, `*` | `publicLoader` (relogin silencioso en segundo plano); `/` además `homeLoader` | `PublicLayout` | `core/home`, `about`, `news`, `contact`, `notfound` + `publicRoutes` de `modules/preseleccion` |
| `/auth`, `/auth/forgot-password`, `/auth/activar/:token` | `NoSeeAuth` + `guestLoader` | `LoginLayout` | `core/login`, `core/forgot`, `core/activar` |
| `/auth/2fa` | `AuthProtect` + `protectLoader` | `LoginLayout` | `core/2fa` |
| `/auth/logout` | `AuthProtect` + `logoutLoader` | `LoginLayout` | `core/logout` |
| `/gedure` | `AuthProtect` + `protectLoader` | `AuthLayout` > `ContainerGedure` | `core/panel/PanelHome` |
| `/gedure/cartelera`, `/gedure/ayuda`, `/gedure/cuenta`, `/gedure/no-perm` | (heredan el `AuthProtect` de `/gedure`, sin permisos extra) | `ContainerGedure` | `core/cartelera`, `core/ayuda`, `core/cuenta`, `core/panel/NoPermPage` |
| `/gedure/<key>/...` | `AuthProtect` con permisos (`moduleRoute`) | `ContainerGedure` | pantallas de los 9 módulos registrados |
| `/gedure/*` | — | `ContainerGedure` | `core/panel/PanelNotFoundPage` (404 con AppBar y menú) |
| `/login`, `/entrar` | — | — | `Navigate` a `/auth` |

## Loaders y guards (dos capas, a propósito)

- **Loaders** (`router/sessionLoaders.js`) redirigen **antes de pintar** (sin parpadeo): `ensureSession()` hace un único relogin compartido entre loaders paralelos; `guestLoader` saca de `/auth` a quien ya tiene sesión; `protectLoader` exige sesión y gestiona el token temporal del 2FA; `homeLoader` manda `/` al panel si hay sesión guardada (salvo `?sitio=1`).
- **Guards** (`components/routers/Routers.jsx`: `NoSeeAuth`, `AuthProtect`) son rutas layout que reaccionan a **cambios de Redux sin navegación** (login, 2FA, logout no llaman a `navigate`: el endpoint actualiza `auth` y el guard redirige con `replace`).
- Sin conexión (`FETCH_ERROR`, 502-504): el loader lanza `OfflineError` y `ErrorFallback` muestra «sin conexión» con Reintentar; la sesión **no** se cierra. Ante un despliegue nuevo (`ChunkLoadError`) ofrece Recargar (si hay red), y ante cualquier otro error muestra el detalle técnico desplegable y «Copiar para soporte» (`components/utils/errorReport.js`, con query saneada).

## Rama privada

```
RootLayout                    RealtimeBridge + SessionPushEffects (EchoStatus, usePushSync, usePushClickBridge solo con sesión completa)
└── /gedure                   AuthProtect + protectLoader
    └── AuthLayout
        └── ContainerGedure (lazy)    AppBar + Drawer (desde apps/registry.js) + <main>
            ├── index                 core/panel/PanelHome
            ├── cartelera             core/cartelera/CarteleraPage
            ├── ayuda                 core/ayuda/AyudaPage
            ├── cuenta                core/cuenta/CuentaPage
            ├── no-perm               core/panel/NoPermPage   (AuthProtect SIN permisos)
            ├── ...moduleRoutes       cada módulo: AuthProtect permission=… (HERMANOS de no-perm)
            └── *                     core/panel/PanelNotFoundPage (404 del panel)
```

- `no-perm`, `cartelera`, `ayuda` y `cuenta` son rutas propias del panel (`RESERVED_KEYS` impide que un módulo pise `no-perm` o `cuenta`).
- **Socket persistente en `RootLayout`:** `RealtimeBridge` vive en la raíz del router para mantener el WebSocket abierto también cuando un usuario autenticado visita la web pública (`/` o `/preseleccion`). No abre conexión ni carga `laravel-echo`/`pusher-js` sin sesión completa.
- Los `AuthProtect` con `permission` deben ser **hermanos** de `/gedure/no-perm`, nunca ancestros (bucle de redirección).
- `AuthProtect` acepta las props `permission` (string o array, basta uno) y `allPermissions`; sin cumplirlos redirige a `NO_PERM_PATH` (`/gedure/no-perm`, en `Routers.jsx`) con `replace`. El owner pasa siempre.
- El menú y la ruta usan **la misma** definición (`config.js` del módulo), así nunca se ve un enlace que lleva a `/no-perm`.

## Loaders de datos en módulos

Por defecto **no**: las pantallas piden sus datos con hooks de RTK Query (con esqueleto y error propios). Un loader de módulo solo se justifica para redirigir antes de pintar (p. ej. `/gedure/notas` → la carga del lapso activo). Si lo hay, despacha contra el `store` importado (`store.dispatch(api.endpoints.x.initiate())`), espera con `unwrap()` y llama a `reset()` / `unsubscribe()` al terminar, como `ensureSession`.

## Parámetros de URL

Estado navegable en la URL (`?tab=`, `?lapso=`, filtros) con `useSearchParams` y `replace`; un valor desconocido o sin permiso cae al valor por defecto.
