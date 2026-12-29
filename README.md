# Gedure

Plataforma web de gestión educativa para **Educación Primaria** y **Educación Media Técnica**, diseñada para el **Complejo Educativo Privado APEP «La Candelaria»** (Turmero, Edo. Aragua).

[Documentación](docs/README.md) · [Hoja de ruta](docs/roadmap.md) · [Frontend](frontend/README.md)

## Qué incluye

| Área | Capacidades principales |
| --- | --- |
| **Acceso y cuentas** | Autenticación con Sanctum + 2FA por correo, recuperación de contraseña, activación por enlace, roles y permisos granulares (`owner`, `admin`, `profesor`, `representante`), auditoría y sección personal **Mi cuenta** (`/gedure/cuenta`: perfil, contraseña, sesiones activas, apariencia y preferencias de notificaciones). |
| **Personas y preselección** | Gestión de usuarios, estudiantes y vínculos N:M con representantes, exportación e importación masiva en cola (`.xlsx`/`.csv`), portal **`mis-estudiantes`**, convocatoria y formulario público de **preselección** (`/preseleccion`, consulta vía `POST`) y aceptación atómica de nuevos ingresos. |
| **Académico y calificaciones** | Periodos escolares y lapsos manuales, planes de estudio (Primaria y menciones dinámicas de Media Técnica), materias/pensum, secciones, inscripciones y transición de periodo; planilla rápida de notas (`1–20` y literal `A–E`), cuaderno de evaluaciones opcional, correcciones auditadas, revisiones, materias pendientes y sábana digital exportable a `.xlsx`. |
| **Boletas y documentos oficiales** | Configuración institucional y escudo del plantel, boletas PDF acumulativas generadas en cola con descarga individual/ZIP y publicación sincronizada con `mis-estudiantes`, más plantillas Word del MPPE editables y emisión de **Resumen Final**, **Notas Certificadas** y **Constancia de Estudios**. |
| **Finanzas y conciliación bancaria** | Aritmética exacta (`Dinero`), tasa oficial del BCV, conceptos, deudas individuales y lotes masivos (mensuales automáticos y manuales), monederos USD con snapshot BCV original, morosidad/exenciones, portal **`mis-finanzas`**, reporte de pagos con comprobante privado, conciliación automática (BDV PDF/hoja de cálculo, Bicentenario y genérico) y revisión manual. |
| **Comunicación, tiempo real y PWA** | Notificaciones persistentes + WebSockets (**Reverb + Echo** sobre canales de presencia, activos también en rutas públicas), comunicados con audiencia dirigida y lecturas, noticias públicas/privadas con galería y Markdown seguro, soporte unificado (`/contactanos` y `/gedure/ayuda`), guías interactivas, **Web Push (VAPID)** y **PWA instalable**. |

## Stack técnico

| Capa | Tecnologías |
| --- | --- |
| **Backend** | Laravel 13, PHP 8.5, FrankenPHP (Caddy), Sanctum, Reverb 1.x, Spatie Permission, MariaDB 11.4 |
| **Frontend** | React 19 (React Compiler vía `oxc`), Vite 8, MUI 9, Redux Toolkit / RTK Query, React Router 7, React Hook Form, Sonner |
| **Documentos y push** | OpenSpout (`.xlsx`/`.csv`), DomPDF (boletas), PhpWord (`.docx` MPPE), `smalot/pdfparser` (estados de cuenta BDV), `laravel-notification-channels/webpush` (VAPID) |
| **Calidad** | Pest, Laravel Pint, Vitest, Testing Library, Oxlint |

## Desarrollo local (Docker)

Requisitos: **Docker con Compose v2** y **Node.js 22** con npm en el host.

> En Windows, clona el repositorio **dentro de WSL2** (`~/`, no `/mnt/c/` ni `C:\`): el datadir de MariaDB, `vendor/` y `node_modules/` no funcionan correctamente sobre el sistema de archivos de Windows.

| Servicio | Descripción | URL |
| --- | --- | --- |
| `app` | Laravel 13 (FrankenPHP); healthcheck en `/up` | http://localhost y https://localhost |
| `reverb` | Laravel Reverb en `:8080` (expuesto vía `/app` en Caddy) | sin puerto publicado |
| `worker` | `queue:listen --queue=high,events,default,emails` (`database`) | — |
| `schedule` | `schedule:work` | — |
| `db` | MariaDB 11.4 (datos en `docker/dbdata`) | sin puerto publicado |
| `adminer` | Cliente web de BD (servidor `db`, usuario `root`) | http://localhost:8080 |

### 1. Backend (Docker)

```bash
cp .env.example .env        # opcional: puertos, UID o contraseña
docker compose up -d        # la primera vez construye la imagen e instala vendor/
```

En el primer arranque, `app` crea `backend/.env` desde `backend/.env.example`, ejecuta `composer install` y genera `APP_KEY`. Luego corre migraciones (y opcionalmente seeders y claves VAPID):

```bash
docker compose exec app php artisan migrate
docker compose exec app php artisan db:seed          # 4 cuentas demo, una por rol (ver frontend/README.md)
docker compose exec app php artisan webpush:vapid    # opcional: habilita Web Push en local (reinicia worker luego)
```

> `RUN_COMMANDS=true` en `.env` ejecuta `migrate` automáticamente en cada arranque.

### 2. Frontend (host)

El SPA (`frontend/`) se ejecuta fuera de Docker contra el backend local:

```bash
cd frontend
cp .env.example .env     # solo la primera vez
npm ci                   # solo la primera vez o al cambiar package-lock.json
npm run dev              # https://localhost:5173 (HTTPS local con mkcert)
```

Otros comandos útiles en `frontend/`:

```bash
npm run lint             # Oxlint
npm test                 # Vitest + Testing Library
npm run build            # compila a backend/public y backend/resources/views/app.blade.php
```

- **HTTPS en dev (`mkcert`):** `npm run dev` genera una CA local en `frontend/certs/` (ignorada por git y Docker) y puede pedir `sudo` la primera vez para instalarla.
- **Variables `VITE_*`:** públicas e incrustadas en tiempo de build (`VITE_REVERB_APP_KEY` debe coincidir con `REVERB_APP_KEY` del backend).
- **Proxy y rutas:** en dev, Vite proxya `/api` y `/app` hacia `app`; en producción, `routes/web.php` sirve la SPA excluyendo `api`, `up`, `app`, `broadcasting`, `assets/`, `gedure-sw.js` y `site.webmanifest`.

### Comandos útiles

```bash
docker compose exec app ./vendor/bin/pest                           # pruebas del backend
docker compose exec app ./vendor/bin/pint --test                    # verificación de estilo PHP
docker compose exec app php artisan notifications:test --list       # pruebas de notificaciones / WebSockets
docker compose down && docker run --rm -v "$PWD/docker:/d" alpine rm -rf /d/dbdata  # borrar BD local
```

Los archivos generados en `backend/` pertenecen a tu usuario (`HOST_UID`/`HOST_GID`, por defecto `1000`).

<details>
<summary><strong>Confiar en la CA local de Caddy (<code>https://localhost</code>)</strong></summary>

Tras el primer arranque, Caddy guarda su CA en `docker/caddy/caddy/pki/authorities/local/root.crt`:

- **Linux:**
  ```bash
  sudo cp docker/caddy/caddy/pki/authorities/local/root.crt /usr/local/share/ca-certificates/caddy-gedure.crt && sudo update-ca-certificates
  certutil -d sql:$HOME/.pki/nssdb -A -t "C,," -n caddy-gedure -i docker/caddy/caddy/pki/authorities/local/root.crt
  ```
  *(Firefox usa su propio almacén: importa el certificado desde Ajustes.)*
- **Windows** (PowerShell como administrador):
  ```powershell
  Import-Certificate -FilePath .\docker\caddy\caddy\pki\authorities\local\root.crt -CertStoreLocation Cert:\LocalMachine\Root
  ```
- **Prueba rápida sin tocar el sistema:**
  ```bash
  curl --cacert docker/caddy/caddy/pki/authorities/local/root.crt https://localhost/up
  ```

</details>

## Producción

La imagen se construye con `Dockerfile.prod` al publicar un tag `vX.Y.Z` (workflow `.github/workflows/built_image.yml`) y se publica en `ghcr.io/recker112/gedure`. Una misma imagen sirve los 4 roles:

| Rol | Proceso | Healthcheck |
| --- | --- | --- |
| `web` *(por defecto)* | FrankenPHP en `:80` (Laravel + SPA + proxy `/app` a Reverb) | `GET /up` |
| `reverb` | `php artisan reverb:start --host=0.0.0.0 --port=8080` | puerto `8080` |
| `worker` | `php artisan queue:work --queue=high,events,default,emails --tries=3 --max-time=3600 --sleep=3` | proceso vivo |
| `schedule` | `php artisan schedule:work` | proceso vivo |

En producción no hay `backend/.env`; todas las variables llegan por entorno del stack:

| Grupo | Variables | `web` | `reverb` | `worker` | `schedule` |
| --- | --- | :---: | :---: | :---: | :---: |
| **App** | `APP_KEY` (estable), `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `FRONTEND_URL` (opcional), `APP_NAME`, `SCHOOL_TIMEZONE=America/Caracas`, `LOG_LEVEL` | sí | sí | sí | sí |
| **Base de datos** | `DB_CONNECTION=mariadb`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | sí | sí | sí | sí |
| **Colas** | `QUEUE_CONNECTION=database` (o `redis`, igual en todos) | sí | — | sí | sí |
| **Sanctum** | `SANCTUM_EXPIRATION`, `SANCTUM_IDLE_REMEMBER`, `SANCTUM_IDLE_SESSION`, `SANCTUM_TOKEN_PREFIX` | sí | — | — | — |
| **Correo (SMTP)** | `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SCHEME`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | sí | — | sí | sí |
| **Broadcasting** | `BROADCAST_CONNECTION=reverb`, `REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET`, `REVERB_HOST`, `REVERB_PORT=8080`, `REVERB_SCHEME=http`, `REVERB_ALLOWED_ORIGINS` | sí | sí | sí | sí |
| **Web Push (VAPID)** | `VAPID_SUBJECT` (`mailto:` o URL), `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` *(opcionales; sin ellas se deshabilita limpiamente)* | sí | — | sí | — |
| **Arranque** | `RUN_COMMANDS=true`, `RUN_SEEDERS` | sí | — | — | — |

Notas importantes:
- En `SANCTUM_*`, usa defaults explícitos en el compose (p. ej. `${SANCTUM_EXPIRATION:-43200}`): un valor vacío `''` se interpreta como `0` y desactiva la expiración.
- En producción usa SMTP real (`MAIL_MAILER=log` no entrega correos). Al publicar un tag `vX.Y.Z` sobre `master`, `built_image.yml` pasa `APP_VERSION` y `VITE_VERSION_APP` desde el tag y toma `VITE_REVERB_APP_KEY` de la variable `REVERB_APP_KEY` del environment `vps` en GitHub Actions (`vars.REVERB_APP_KEY`, que debe coincidir con `REVERB_APP_KEY` del stack del VPS). Si falta esa variable el build aborta, y también puede relanzarse manualmente para recompilar un tag existente (`workflow_dispatch`).
- Al rotar claves VAPID, reinicia `worker` para que tome las nuevas claves.
- Caddy no expone `/apps/*` de Reverb; solo `/app` y `/app/*`.

## Documentación

- [docs/README.md](docs/README.md): índice de arquitectura backend/frontend, API, permisos, colas, notificaciones, diseño UI y tests.
- [docs/roadmap.md](docs/roadmap.md): hoja de ruta completada (Fases 0–9) y decisiones acordadas.
- [frontend/README.md](frontend/README.md): detalles del dev server, cuentas demo y convenciones del SPA.
