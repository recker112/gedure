# Gedure
Gedure es una App web de gestión educativa enfocada en primaria y educación media técnica, diseñada para la U.E.P. A.P.E.P. «La Candelaria».

## Estado de la reescritura
Plan completo en [docs/roadmap.md](docs/roadmap.md).

- **Fase 0 · Base (hecha):** autenticación con Sanctum + 2FA por correo, recuperación de contraseña, roles y permisos (`spatie/laravel-permission`, `Gate::before` para `owner`, `permissions:sync`, `GrantGuard`), registro modular del frontend (`baseApi`, `AuthProtect`, `ContainerGedure` con navegación por módulos) y CI de pruebas (Pest, Vitest, build).
- **Fase 1 · Usuarios (hecha):** administración de personas (`/gedure/usuarios`) con alta y activación por enlace (`/auth/activar/:token`), edición con borrador, roles y permisos directos (editor aditivo y asignación en bloque), suspensión/baja/restauración, cierre de sesiones y bitácora por usuario; registro de estudiantes y vínculos N:M con representantes (`/gedure/usuarios/estudiantes`) con exportación a Excel; vista del representante (`/gedure/mis-estudiantes`); plantillas descargables (`.xlsx`/`.csv`) y asistente de importación masiva en cola (`/gedure/usuarios/importar`).
- **Fase 2 · Estructura académica (hecha):** periodos escolares con ciclo de vida manual y sus 3 lapsos (`/gedure/academico`), transición de periodo con promoción/egreso/menciones/materias pendientes (`/gedure/academico/periodos/:id/transicion`, exigiendo los 3 lapsos cerrados), copia idempotente de secciones entre periodos, planes de estudio con código del ministerio (Primaria y menciones dinámicas de Media Técnica), grados con plantilla rápida 1.º–6.º, catálogo único de materias y pensum (`/gedure/academico/planes`), secciones, asignaciones profesor–materia, inscripciones en bloque y vista acotada para profesores (`/gedure/academico/secciones`), más columna `seccion`/`curso` en importación y sección actual en ficha de estudiante y `mis-estudiantes`.
- **Fase 3 · Carga de notas (hecha):** Hub de notas (`/gedure/notas`) acotado por profesor (`NotaPolicy`), planilla rápida de nota definitiva por lapso (`/gedure/notas/secciones/:id/materias/:id`, Media Técnica 1–20 con redondeo oficial MPPE y Primaria literal `A–E` + descripción cualitativa), cuaderno de evaluaciones parciales opcional (enfoque híbrido ponderado al 100% con volcado en un clic), corrección post-cierre con motivo obligatorio y bitácora inmutable (`notas_historial`), sábana digital consolidada con exportación `.xlsx` en streaming (`/gedure/notas/secciones/:id/sabana`), revisiones (1.ª/2.ª forma), momentos `1..4` de materias pendientes, calificación final anual de Primaria y pestaña **Calificaciones** para representantes en `/gedure/mis-estudiantes/:id`.
- **Fase 4 · Boletas y documentos oficiales (hecha):** módulo **Documentos** (`/gedure/documentos`) con gestión de **boletas PDF acumulativas** pre-generadas en cola `default` por sección o periodo completo (publicación/despublicación, detección de `desactualizada`, PDF inline/descarga y ZIP desde disco), **documentos oficiales `.docx` del MPPE** (`/gedure/documentos/oficiales`: Resumen Final en cola, Notas Certificadas y Constancia de Estudios con historial paginado), gestión de **plantillas Word** (`/gedure/documentos/plantillas`, 4 base incluidas + reemplazo validado y marcadores `${...}` copiables), **datos del plantel y escudo** (`/gedure/documentos/plantel`), y pestaña **Boletas** en `/gedure/mis-estudiantes/:id` con **Calificaciones** sincronizada con la boleta publicada.
- **Fase 5 · Finanzas (hecha):** módulo **Finanzas** (`/gedure/finanzas`, 5 entradas: **Deudas y lotes**, **Pagos y conciliación**, **Monederos**, **Morosidad** y **Configuración y BCV**) con aritmética entera exacta (`App\Support\Dinero`), tasa oficial del BCV sincronizada, conceptos/tarifas, deudas individuales (periodo activo por defecto) y lotes masivos en cola (`default`, automáticos mensuales e inscripción/otros manuales con previsualización y avance `pagadas / total`), vista agrupada **Por estudiante**, monederos en USD referencial con snapshot BCV original por recarga, retención por morosidad con exenciones auditadas y portal de autoservicio **`mis-finanzas`** (`/gedure/mis-finanzas`) integrado con avisos en `mis-estudiantes`.
- **Fase 6 · Pagos (hecha):** gestión de **cuentas bancarias receptoras** (`/gedure/finanzas/configuracion?tab=cuentas`, BDV `0102` por defecto), **reporte de pagos** en `/gedure/mis-finanzas?tab=pagos` (datos bancarios con copia rápida, banco origen obligatorio, referencia ≥ 6 caracteres, comprobante privado opcional ≤ 5 MB e interruptor `auto_aplicar_deudas`), **conciliación automática en cola `default`** (`BdvParser` en PDF digital de BDVenlínea + `.xlsx`/`.xls`/`.csv`, `BicentenarioParser` y plantilla genérica, con previsualización síncrona y deduplicación), revisión manual en `/gedure/finanzas/pagos` (aprobar con vínculo sugerido, rechazar con motivo, re-conciliar e ignorar/restaurar movimientos) y acreditación al monedero con snapshot BCV.
- **Fase 7 · Comunicación (hecha):** notificaciones persistentes (`cursorPaginate()`) y tiempo real con **Reverb + Echo** sobre canales de presencia (`presence-*`, `SessionRevoked` + `TerminateUserConnections`, `RealtimeBridge`, `EchoStatus`, `NotificationsBell`), cierre de brechas de caché RTK Query y reemplazo de sondeos de 2 s (respaldo 4 s), módulo **`comunicacion`** (`/gedure/comunicacion`: **Comunicados** con audiencia y correo opcional, **Noticias** públicas/privadas con galería y `MarkdownView` seguro conectado a la web pública, **Soporte** unificado con `/contactanos`), cartelera (`/gedure/cartelera` y `PanelHome`), ayuda con **motor de guías interactivas** (`/gedure/ayuda`) y **Mi cuenta** (`/gedure/cuenta`: perfil, contraseña, sesiones activas y preferencias).
- **Siguiente:** Fase 8 · Preselección (pre-inscripción de nuevos ingresos) y Fase 9 · Web Push y PWA.

## Funcionalidades de referencia (v5.3.0)
- Modo oscuro
- Página principal del instituto.
- Gestión y visualización de boletas.
- Alertas de errores en el sistema.
- Notificaciones en tiempo real.
- Creación, edición y borrado de administradores, estudiantes.
- Descarga de excel con todos los estudiantes activos.
- Permisos para los usuarios.
- Noticias públicas y privadas.
- Recuperación de contraseña (solo si el correo se encuentra registrado).
- Sistema de verificación de pagos (solo banco bicentenario).
- Mensualidades e inscripciones generadas automáticamente.
- Transferencia de saldo entre cuentas del sistema.
- Sincronización con el dolar del Banco Central de Venezuela.

## Desarrollo local (Docker)

El backend es **Laravel 13** (esqueleto base) con **Sanctum** (API por tokens, `routes/api.php`) y **Reverb** (WebSockets, protocolo Pusher). El entorno de desarrollo usa el mismo runtime que producción (FrankenPHP + PHP 8.5, MariaDB). Requisitos: Docker con Compose v2 y, para el frontend, Node.js 22 con npm en el host. En Windows, clona el repositorio **dentro de WSL2** (`~/`, no `/mnt/c/` ni `C:\`): el datadir de la base de datos, `vendor/` y `node_modules/` no funcionan bien sobre el sistema de archivos de Windows.

| Servicio | Qué es | URL |
|---|---|---|
| `app` | Laravel 13 (FrankenPHP); healthcheck en `/up` | http://localhost y https://localhost |
| `reverb` | Laravel Reverb en :8080 (el navegador entra por `/app` de la app) | sin puerto publicado |
| `worker` | `queue:listen --queue=high,events,default,emails` (conexión `database`) | - |
| `schedule` | `schedule:work` | - |
| `db` | MariaDB 11.4 (datos en `docker/dbdata`) | sin puerto publicado |
| `adminer` | cliente web de la base de datos (servidor `db`, usuario `root`) | http://localhost:8080 |

### Primer arranque

```bash
cp .env.example .env        # opcional: solo para cambiar puertos/UID/contraseña
docker compose up -d        # construye la imagen; tarda varios minutos la primera vez
```

En el primer arranque el contenedor `app` crea `backend/.env` desde `backend/.env.example`, ejecuta `composer install` y genera `APP_KEY`. Sigue el progreso con `docker compose logs -f app`. Lo que queda a mano:

```bash
docker compose exec app php artisan migrate      # incluye personal_access_tokens (Sanctum) y jobs (colas)
docker compose exec app php artisan db:seed      # opcional: datos de prueba (4 usuarios, uno por rol; ver frontend/README.md)
```

(`RUN_COMMANDS=true` en `.env` ejecuta `migrate` en cada arranque.)

### Frontend (Vite + React, fuera de Docker)

El SPA (`frontend/`: Vite 8, React 19 y React Compiler, JavaScript, linter Oxlint) no forma parte del compose: se corre con npm en el host (Node.js 22), contra la app de Docker.

```bash
cd frontend
cp .env.example .env     # solo la primera vez
npm ci                   # solo la primera vez o al cambiar package-lock.json
npm run dev              # https://localhost:5173 (HTTPS con mkcert; --host: accesible desde la red local)
npm run lint
npm test                 # vitest (una pasada) + Testing Library; `npm run test:watch` para modo watch
npm run build            # compila a backend/public y backend/resources/views/app.blade.php
```

- **HTTPS en dev (mkcert):** `npm run dev` usa `vite-plugin-mkcert`. La primera vez descarga el binario de mkcert, crea una CA local e intenta instalarla en el almacén de confianza del sistema (y de los navegadores), por lo que puede pedir tu contraseña (`sudo`) o una confirmación; después el navegador acepta `https://localhost:5173` sin avisos (reinicia el navegador si no lo reconoce). Todo se guarda en `frontend/certs/` (ignorado por git y Docker; contiene la clave de la CA, no la compartas). Solo afecta a `npm run dev`: `npm run build` y `npm test` no generan certificados. Es una CA distinta de la de Caddy de `https://localhost` (ver más abajo).
- Variables `VITE_*` (`frontend/.env.example`): son públicas, Vite las incrusta en el JS al compilar. `VITE_REVERB_APP_KEY` debe coincidir con `REVERB_APP_KEY` del backend (`LAC4ANDE47` por defecto); `VITE_REVERB_HOST`/`PORT`/`SCHEME` apuntan a Caddy (`/app` en `localhost:80`). Para el build de producción la key se pasa como `--build-arg VITE_REVERB_APP_KEY=...`.
- La API de autenticación y de las Fases 1 a 7 se consume vía RTK Query (`baseApi`); el cliente de WebSockets (Echo sobre Reverb) se carga dinámicamente con `import()` y usa el proxy `/app` de Vite en desarrollo.
- `npm run build` escribe los assets en `backend/public/assets` y mueve `index.html` a `backend/resources/views/app.blade.php` (ambos ignorados por git). No vacía `backend/public`: `index.php`, `.htaccess`, `robots.txt` y `favicon.ico` son del esqueleto de Laravel y siguen versionados ahí. En dev no hace falta compilar: el contenedor crea una vista `app` de marcador.
- `routes/web.php` tiene un catch-all hacia la vista `app` (excluye `api`, `up`, `app`, `broadcasting` y `assets/`), así que cualquier ruta del SPA responde 200 en el backend una vez compilado.

### Notas

- Los archivos que genera el contenedor en `backend/` pertenecen a tu usuario (`HOST_UID`/`HOST_GID`, por defecto 1000).
- Comandos: `docker compose exec app php artisan ...`, `docker compose exec app composer ...`, `docker compose exec app php artisan test`.
- `docker/dbdata` lo crea MariaDB como root: para borrar la base de datos usa `docker compose down && docker run --rm -v "$PWD/docker:/d" alpine rm -rf /d/dbdata`.
- Si `composer install` se interrumpe, basta con volver a levantar: el arranque se repara solo (comprueba `vendor/autoload.php`).

### HTTPS con la CA de Caddy

`https://localhost` usa un certificado de la CA local de Caddy, guardada en `docker/caddy/caddy/pki/authorities/local/root.crt` (aparece tras el primer arranque). Para que el navegador confíe en ella:

- **Linux:** `sudo cp docker/caddy/caddy/pki/authorities/local/root.crt /usr/local/share/ca-certificates/caddy-gedure.crt && sudo update-ca-certificates`. Chrome/Chromium además: `certutil -d sql:$HOME/.pki/nssdb -A -t "C,," -n caddy-gedure -i docker/caddy/caddy/pki/authorities/local/root.crt`. Firefox usa su propio almacén (importar el certificado en Ajustes).
- **Windows** (el navegador corre en Windows aunque el repo esté en WSL2), PowerShell como administrador: `Import-Certificate -FilePath .\docker\caddy\caddy\pki\authorities\local\root.crt -CertStoreLocation Cert:\LocalMachine\Root`.
- Comprobación sin tocar el sistema: `curl --cacert docker/caddy/caddy/pki/authorities/local/root.crt https://localhost/up`.

## Producción

La imagen se construye con `Dockerfile.prod` al subir un tag `vX.Y.Z` (workflow `.github/workflows/built_image.yml`) y se publica en `ghcr.io/recker112/gedure`. Una misma imagen sirve todos los procesos; el rol se elige con el comando:

| Rol | Proceso | Healthcheck |
|---|---|---|
| `web` (por defecto) | FrankenPHP en :80: Laravel + build de React; proxy de `/app` y `/app/*` a Reverb (`REVERB_UPSTREAM`, por defecto `reverb:8080`) | `GET /up` |
| `reverb` | `php artisan reverb:start --host=0.0.0.0 --port=8080` | puerto 8080 |
| `worker` | `php artisan queue:work --queue=high,events,default,emails --tries=3 --max-time=3600 --sleep=3` | proceso vivo |
| `schedule` | `php artisan schedule:work` | proceso vivo |

Variables por rol (en prod no hay `backend/.env`: todas llegan como variables de entorno del stack; define las **mismas** en web, worker y schedule, y en reverb al menos las de Reverb y BD):

| Grupo | Variables | web | reverb | worker | schedule |
|---|---|---|---|---|---|
| App | `APP_KEY` (obligatoria, estable), `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `FRONTEND_URL` (opcional: origen de la SPA en los enlaces de los correos; por defecto `APP_URL`), `APP_NAME`, `SCHOOL_TIMEZONE` (`America/Caracas`), `LOG_LEVEL` | sí | sí | sí | sí |
| Base de datos | `DB_CONNECTION=mariadb`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | sí | sí | sí | sí |
| Colas | `QUEUE_CONNECTION=database` (o `redis`; el mismo valor en todos los roles) | sí | - | sí | sí |
| Sanctum | `SANCTUM_EXPIRATION`, `SANCTUM_IDLE_REMEMBER`, `SANCTUM_IDLE_SESSION`, `SANCTUM_TOKEN_PREFIX` | sí | - | - | - |
| Correo (SMTP) | `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SCHEME` (`smtps` para 465; vacío/`null` para 587 con STARTTLS), `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | sí | - | sí (envía los correos) | sí |
| Broadcasting | `BROADCAST_CONNECTION=reverb`, `REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET` (idénticas en todos), `REVERB_HOST=<servicio reverb>`, `REVERB_PORT=8080`, `REVERB_SCHEME=http` | sí | sí | sí | sí |
| Arranque | `RUN_COMMANDS=true`, `RUN_SEEDERS` (solo `web`) | sí | - | - | - |

Notas: si defines las `SANCTUM_*` en el compose, ponles valor por defecto (`${SANCTUM_EXPIRATION:-43200}`): una variable vacía llega como `''`, `env()` no aplica su default y `SANCTUM_EXPIRATION=''` equivale a 0, que desactiva la caducidad de los tokens. Valores por defecto: 43200 / 10080 / 1440 minutos y prefijo `gedure_`. En prod `MAIL_MAILER=log` no entrega nada: hace falta SMTP real y el worker corriendo (los correos van por la cola `emails`). `MAIL_FROM_ADDRESS` debe ser una dirección real autorizada en el proveedor. `RUN_COMMANDS=true` en el rol `web` ejecuta migraciones y cachés al arrancar; `RUN_SEEDERS=true` además los seeders. La API REST de Reverb (`/apps/*`) no se expone por Caddy.

