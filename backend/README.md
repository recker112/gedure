# Backend de Gedure

API REST y servicios en segundo plano de **Gedure** (U.E.P. A.P.E.P. «La Candelaria»).

- **Stack:** Laravel 13, PHP 8.5, FrankenPHP (Caddy), Sanctum, Reverb 1.x, Spatie Permission y MariaDB 11.4.
- **Colas y tareas:** `high`, `events`, `default`, `emails` sobre la conexión `database` (`worker` y `schedule`).
- **Documentos y notificaciones:** OpenSpout (`.xlsx`/`.csv`), DomPDF (boletas), PhpWord (`.docx` del MPPE), `smalot/pdfparser` (BDV) y `laravel-notification-channels/webpush` (VAPID).

Puesta en marcha completa y variables de entorno en el [README raíz](../README.md). Convenciones de capas, API, permisos, colas, notificaciones y tests en [docs/backend/](../docs/README.md#backend).

## Comandos frecuentes (Docker)

```bash
docker compose exec app php artisan migrate --seed            # migraciones + 4 cuentas demo
docker compose exec app php artisan permissions:sync          # sincroniza el catálogo (73 permisos)
docker compose exec app php artisan webpush:vapid             # genera claves VAPID (reinicia worker)
docker compose exec app php artisan notifications:test --list # prueba notificaciones/WebSockets/Push
docker compose exec app ./vendor/bin/pint --test              # verificación de estilo PHP
docker compose exec app ./vendor/bin/pest                     # suite completa de tests (SQLite :memory:)
```
