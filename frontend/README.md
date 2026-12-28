# Frontend de Gedure

SPA de React 19 + Vite 8 (React Compiler vía `oxc`, MUI 9, React Router 7, Redux Toolkit 2 / RTK Query, React Hook Form, Sonner). Contiene la web pública de La Candelaria, la preselección pública, el acceso a Gedure (login, 2FA, activación, recuperación) y el panel privado con tiempo real, Web Push y soporte PWA.

## Desarrollo

```bash
npm ci
npm run dev        # https://localhost:5173 (certificado local de mkcert en ./certs)
```

El backend corre con el stack de Docker de la raíz (`docker compose up -d`): la app queda en `http://localhost` (80) y `https://localhost` (443, CA local de Caddy).

### API y proxy del dev server

La SPA llama siempre a la ruta **relativa** `/api/v1` (`src/store/services/ReduxDefault.js`):

- **Producción**: Laravel sirve la SPA y la API en el mismo origen, así que no hace falta CORS.
- **Desarrollo**: `vite.config.js` define `server.proxy` para reenviar `/api` y `/app` (WebSocket de Laravel Reverb) al backend desde el propio `https://localhost:5173`. Para el navegador es el mismo origen.

El destino por defecto es `http://localhost:80` (el puerto HTTP del contenedor `app`). Para cambiarlo, define `API_PROXY_TARGET` en `frontend/.env` o en el entorno (no lleva el prefijo `VITE_` porque no llega al cliente):

```bash
API_PROXY_TARGET=http://localhost:8081 npm run dev
```

Si apunta a `https://` con la CA de Caddy, el proxy no verifica el certificado (`secure: false`).

### Probar el login

Con el backend migrado y sembrado (`php artisan migrate --seed` en el contenedor `app`), la contraseña es `password` para las cuatro cuentas demo (usuario/cédula o correo):

| Usuario | Correo | Rol |
| --- | --- | --- |
| `12345678` | `owner@example.com` | owner |
| `11111111` | `admin@example.com` | admin |
| `22222222` | `profesor@example.com` | profesor |
| `33333333` | `representante@example.com` | representante |

Con `MAIL_MAILER=log`, los códigos del 2FA y de recuperación aparecen en `backend/storage/logs/laravel.log` (los procesa el `worker`).

## Rutas

| Ruta | Pantalla | Guard |
| --- | --- | --- |
| `/`, `/nosotros`, `/noticias`, `/noticias/:slug`, `/contactanos`, `/preseleccion`, `/preseleccion/consultar` | Web pública y preselección | — |
| `/auth`, `/auth/forgot-password`, `/auth/activar/:token` | Login, recuperación y activación de cuenta | `NoSeeAuth` |
| `/auth/2fa` | Código del 2FA (`core/2fa`) | `AuthProtect` |
| `/auth/logout` | Cierre de sesión (`logoutLoader`) | `AuthProtect` |
| `/gedure` | Panel privado (`core/panel/PanelHome`) | `AuthProtect` + `AuthLayout` |
| `/gedure/cartelera`, `/gedure/ayuda`, `/gedure/cuenta`, `/gedure/no-perm` | Cartelera, soporte/guías, cuenta propia y sin permiso | `AuthProtect` |
| `/gedure/<modulo>/...` | Módulos registrados (`apps/routes.js`) | `AuthProtect` con permisos |
| `/login`, `/entrar` | Redirigen a `/auth` | — |

Ninguna ruta puede empezar por `api`, `up`, `app`, `broadcasting`, `assets/`, `gedure-sw.js` ni `site.webmanifest`: son las exclusiones del catch-all de `backend/routes/web.php`. `src/router/routes.test.jsx` lo comprueba.

## Sesión, tiempo real, Web Push y PWA

- **Flujo.** `POST /auth/login` devuelve un token **temporal** (`token_can: ["2fa_required"]`). `POST /auth/2fa` lo canjea por el definitivo. Las pantallas no navegan: actualizan el slice `auth`, y los guards (`components/routers/Routers.jsx`) redirigen.
- **Dónde se guarda el token.** `auth.apiKey` (con el prefijo `gd.`) va siempre en `sessionStorage`. Con «Mantener sesión iniciada» (`remember_me`) también va en `localStorage` (`components/utils/storage.js`).
- **Recarga de la página.** `router/sessionLoaders.js` (`ensureSession`) revalida el token guardado con `POST /auth/relogin` antes de pintar. Sin conexión lanza `OfflineError` y muestra «Reintentar» sin cerrar la sesión.
- **Errores** (`store/services/ReduxDefault.js` + `components/notify/` con Sonner): `422` mapea cada error al campo de `react-hook-form`; `401` avisa y ejecuta `logoutApp`; `429` y el resto muestran el `msg` del backend.
- **Cierre de sesión.** `logoutApp` limpia el storage, vacía las cachés de RTK Query y anula la suscripción Web Push del navegador desde el `listenerMiddleware` de `store.js`.
- **Tiempo real y Web Push.** `RealtimeBridge` vive en `RootLayout.jsx` (se mantiene conectado también al visitar rutas públicas con sesión completa). `EchoStatus`, `usePushSync` y `usePushClickBridge` se montan en `SessionPushEffects` solo con sesión completa. El service worker está en `public/gedure-sw.js`.
- **PWA instalable.** `PwaInstallProvider` (`App.jsx`) captura `beforeinstallprompt`, detecta `standalone`/iOS y alimenta `PwaInstallBanner` (`PanelHome.jsx`) y la tarjeta **Aplicación (PWA)** en `/gedure/cuenta?tab=preferencias`.

## Tests

```bash
npm test           # vitest run + Testing Library (jsdom)
```

La red se simula con `src/test/mockFetch.js` (`mockRoutes`) y `src/test/authBackend.js` (`serveAuth`, `signIn`, `resetAuth`). La guardia `src/test/fetchGuard.js` hace fallar cualquier test que haga un `fetch` sin simular.

## React Compiler

El React Compiler está activado con la integración nativa en Rust de `@vitejs/plugin-react` (`react({ compiler: true })` en `vite.config.js`, sobre `oxc-transform-react`), sin Babel.

## Lint

`npm run lint` ejecuta Oxlint con `.oxlintrc.json`. Además, `vite-plugin-oxlint` lo integra en Vite:

- `npm run dev`: informa al arrancar y en cada HMR, sin bloquear.
- `npm run build`: falla si hay errores de lint (los warnings no).
- `npm test`: no lo ejecuta.

## Build

`npm run build` escribe en `../backend/public` (`assets/`, `gedure-sw.js`, `site.webmanifest`, iconos) y mueve `index.html` a `backend/resources/views/app.blade.php`. Laravel sirve esa vista para cualquier ruta del cliente.
