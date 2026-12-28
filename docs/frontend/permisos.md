# Permisos en el frontend y administración de roles

**Convención de Gedure** para autorización en el cliente (`useCanAccess`, `PermissionEditor`, `RealtimeBridge`). Aquí se describen **el comportamiento y la estructura**; el aspecto visual es propio de Gedure (tema La Candelaria, ver [ui.md](ui.md)). Contrato del backend en [../backend/permisos.md](../backend/permisos.md). La autorización en el cliente y los 9 módulos (`usuarios`, `mis-estudiantes`, `academico`, `notas`, `documentos`, `finanzas`, `mis-finanzas`, `comunicacion` y `preseleccion`) están **implementados**.

## Autorización en el cliente

- **Solo por permisos** (`modulo.recurso.accion`), nunca por roles: `auth.roles` es informativo (etiquetas).
- El owner (`auth.isOwner`) pasa siempre.
- `hooks/auth/useCanAccess.js`:

  ```js
  const can = useCanAccess();
  can({ permission: "notas.nota.update" });                 // string o array: basta uno
  can({ allPermissions: ["usuarios.rol.update", "usuarios.permiso.update"] });
  ```

- `hasPermission`, `hasAllPermissions` y `canAccess` son funciones puras exportadas por el mismo archivo; `auth` (Redux) guarda `permissions`, `roles` e `isOwner`.
- `AuthProtect permission=… allPermissions=…` en rutas (vía `moduleRoute`, [modulos.md](modulos.md)); sin permiso → `/gedure/no-perm`.
- El menú filtra cada entrada con la misma regla (`config.js` del módulo) y admite además un predicado opcional `visible(user)` (usado por `mis-estudiantes` con `user.tiene_estudiantes` y por `mis-finanzas` con `user.tiene_finanzas`).
- **Cada componente pregunta sus propios permisos** (`useCanAccess` o un hook del módulo, p. ej. `useUserPermissions(user)`); la página no pasa `perms` por props. Lo que no se puede hacer se oculta o se deshabilita con una explicación ("No tienes permiso para cerrar el lapso").
- Esto es comodidad, no seguridad: el backend vuelve a comprobarlo todo.
- **En caliente:** `RealtimeBridge` (montado en `RootLayout`, cargando `laravel-echo` y `pusher-js` vía `import()` dinámico) se suscribe con `echo.join(...)` al canal de presencia `presence-App.Models.User.{id}`, escucha `.permissions.updated` para reemplazar `permissions`/`roles`/`isOwner` en el slice `auth` y `.session.revoked` para expulsar sesiones revocadas al instante.

## Pantalla de administración de usuarios (`modules/usuarios/`)

Rutas protegidas desde `modules/usuarios/config.js` y `routes.js` (`usuariosApi`):
- `/gedure/usuarios` (`usuarios.usuario.show`): **Personas** (`personas/`).
- `/gedure/usuarios/estudiantes` (`usuarios.estudiante.show`): **Estudiantes** y exportación a Excel (`estudiantes/`).
- `/gedure/usuarios/importar` y `/gedure/usuarios/importar/:id` (`usuarios.usuario.importar`): **Importar** (`importar/`).
- Módulo propio `/gedure/mis-estudiantes` y `/gedure/mis-estudiantes/:id` (`mis-estudiantes.estudiante.show`, `modules/mis-estudiantes/`): vista de solo lectura del representante con pestañas *Ficha*, *Calificaciones* (sincronizada con la boleta publicada) y *Boletas*.
- Módulo **`academico`** (`modules/academico/`, fase 2): `/gedure/academico` (`academico.periodo.show`), `/gedure/academico/periodos/:id/transicion` (`academico.periodo.update`), `/gedure/academico/planes` (`academico.plan.show`) y `/gedure/academico/secciones` + `:id` (`academico.seccion.show`, vista acotada para profesores).
- Módulo **`notas`** (`modules/notas/`, fase 3): `/gedure/notas`, `/gedure/notas/secciones/:seccionId/materias/:materiaId` y `/gedure/notas/secciones/:seccionId/sabana` (`notas.nota.show`, `notas.nota.update` o `notas.nota.corregir`). El profesor con solo `notas.nota.update` ve únicamente sus materias asignadas o su sección guiada; la corrección post-cierre requiere `notas.nota.corregir`, las revisiones/pendientes `notas.revision.update` y la exportación `.xlsx` `notas.sabana.exportar`.
- Módulo **`documentos`** (`modules/documentos/`, fase 4): `/gedure/documentos` (`documentos.boleta.show`, `documentos.boleta.generar` o `documentos.boleta.publicar`), `/gedure/documentos/oficiales` (`documentos.oficial.show` o `documentos.oficial.generar`), `/gedure/documentos/plantillas` (`documentos.plantilla.update`) y `/gedure/documentos/plantel` (`documentos.plantel.update`), más enlaces contextuales en `SeccionPage`, `NotasSeccionCard` y `EstudiantePanelHeader`.
- Módulo **`finanzas`** (`modules/finanzas/`, fases 5 y 6): `/gedure/finanzas` (**Deudas y lotes**, `finanzas.deuda.{show,create,update}`), `/gedure/finanzas/pagos` (**Pagos y conciliación**, `finanzas.pago.{show,verificar}` o `finanzas.conciliacion.create`), `/gedure/finanzas/monederos` (`finanzas.monedero.show`, ajustes con `.update` y transferencias con `.transferir`), `/gedure/finanzas/morosidad` (`finanzas.deuda.show`, exenciones con `.update`) y `/gedure/finanzas/configuracion` (`finanzas.{tasa,configuracion,concepto}.update`, incluye pestaña *Cuentas bancarias*). Integraciones: chip *Retenida por mora* en `BoletasTable`, enlace *Deudas* en `EstudiantePanelHeader` y enlace *Monedero* en `UsuarioPanel`.
- Módulo **`mis-finanzas`** (`modules/mis-finanzas/`, fases 5 y 6): `/gedure/mis-finanzas` (`mis-finanzas.cuenta.show`, visible con `user.tiene_finanzas`; pestaña *Pagos* con reporte y cancelación protegidos por `mis-finanzas.pago.create`; transferencias con `mis-finanzas.monedero.transferir` solo si `permitir_transferencia_monedero` está activo), más `MorosidadAvisoCard` en las pestañas *Calificaciones* y *Boletas* de `mis-estudiantes`.
- Módulo **`comunicacion`** (`modules/comunicacion/`, fase 7): `/gedure/comunicacion` (**Comunicados**, `comunicacion.comunicado.{show,create,update}`), `/gedure/comunicacion/noticias` (**Noticias**, `comunicacion.noticia.{show,create,update}`) y `/gedure/comunicacion/soporte` (**Soporte**, `comunicacion.soporte.{show,update}`), más las vistas de `core/` disponibles para cualquier sesión completa: `/gedure/cartelera`, `/gedure/ayuda` y `/gedure/cuenta`.
- Módulo **`preseleccion`** (`modules/preseleccion/`, fase 8): `/gedure/preseleccion` (**Solicitudes**, `preseleccion.solicitud.show`, edición/citas/rechazo/estado con `.revisar` y aceptación atómica con `.aceptar`) y `/gedure/preseleccion/convocatorias` (**Convocatorias**, `preseleccion.convocatoria.{show,update}`), más las rutas públicas `/preseleccion` y `/preseleccion/consultar`.

### Flujo

1. **Listado de personas** con búsqueda (nombre, cédula, correo) y filtros por rol y estado sincronizados en URL (`?q=&rol=&estado=`); tabla en escritorio, tarjetas en móvil, paginado en servidor (25 por página). Cada fila muestra sus roles (el primero y "+N").
2. **Ficha** al elegir una persona: panel lateral (`ResponsivePanel`) en escritorio, pantalla completa en móvil (la URL lleva `?id=` y `?tab=` para poder enlazarla). Pestañas:
   - **Datos**: los de la persona (edición con `usuarios.usuario.update`).
   - **Acceso**: selección de roles (`RolesChecklist`) y editor de permisos directos (`PermissionEditor`, abajo).
   - **Estudiantes** (solo si tiene el rol `representante` o estudiantes vinculados): sus estudiantes vinculados, vincular o desvincular al instante.
   - **Seguridad**: estado de la cuenta, reenviar activación (pendiente), suspender (con motivo) / reactivar, cerrar todas sus sesiones (`DELETE /usuarios/{id}/sesiones`) y dar de baja / restaurar, cada una con `ConfirmDialog`.
   - **Historial**: bitácora por cursor (`infiniteQuery`), filtrable por tipo.
   Los cambios de Datos y Acceso se acumulan en un **borrador** y se guardan con una barra "Guardar / Descartar" (`SaveBar`); al salir con cambios sin guardar se pide confirmación.
3. **Asignación en bloque**: casillas en el listado + barra de acciones "Asignar rol / Quitar rol" (`BulkRolesBar` / `BulkRolesDialog`) → `POST /usuarios/roles/bloque`. El resultado parcial se respeta: se avisa "Asignado a 18; 2 no se pudieron actualizar" y solo se deshacen las fallidas (cada una con su motivo).
4. **Mi cuenta** (`core/cuenta/`): perfil propio, cambio de contraseña, sesiones activas, preferencias (apariencia, guías interactivas, preferencias de notificaciones, Web Push e instalación PWA).

### Editor de permisos: modelo aditivo

Refleja el modelo de spatie (efectivos = permisos de los roles ∪ directos):

| Estado de un permiso | Cómo se comporta |
|---|---|
| Lo da un rol | Marcado y **bloqueado** con "Por <rol>": se quita quitando el rol. |
| Directo | Conmutable. |
| Directo y además por rol | "Directo (redundante)", se puede limpiar. |
| No concedido | Conmutable (si la delegación lo permite). |

- Agrupado por **módulo** (nombre e icono del `config.js` del módulo; `apps/registry.js` es la única fuente) con bloques colapsables y por **recurso**, con búsqueda y filtro "Solo concedidos". Textos de recurso y acción en `modules/usuarios/permisos/permissionLabels.js`; un permiso sin traducción muestra su nombre técnico.
- Owner: sin editor, aviso de acceso total.
- Componente **puro** respecto a las mutations: recibe `readOnly`, `grantLock`, `onToggleDirect`; lee el catálogo con `useAccessCatalog()`.

### Reglas que la UI bloquea antes (las mismas que el backend)

En `modules/usuarios/userRules.js` (funciones puras, con tests):

- **Uno mismo**: no cambia sus roles ni permisos (controles deshabilitados con motivo).
- **Owner**: solo otro owner lo gestiona; el rol `owner` solo lo da o quita un owner; nunca en bloque.
- **Delegación** (`permisos/useGrantLock.js`): solo se concede lo que uno tiene (roles cuyos permisos actuales tiene, permisos directos que tiene). Quitar no se restringe.
- **Representante con estudiantes vinculados:** no se puede quitar el rol `representante` mientras `estudiantes_count > 0`.
- **Dada de baja**: ficha de solo lectura.
- Tope del bloque (`BULK_MAX` = 200, igual que el backend).

Si aun así llega un 403 o 422 de dominio: aviso con el `msg` y se deshace el cambio optimista. Los 422 de campo van al campo con `setError`.

### Endpoints y hooks (`usuariosApi`)

| Método y ruta | Hook | Notas |
|---|---|---|
| `GET /roles` | `useAccessCatalog()` / `useGetRolesQuery` | Solo administradores; en `permisos/useAccessCatalog.js`. |
| `GET /permisos` | `useAccessCatalog()` / `useGetPermisosQuery` | Índice por módulo calculado en `transformResponse`, no en render. |
| `GET /usuarios?q=&rol=&estado=&page=&per_page=` | `useGetUsuariosQuery` | Listado paginado en servidor (25 por página) con filtros en URL. |
| `PUT /usuarios/{id}/roles` | `useSetUsuarioRolesMutation` | Optimista sobre la fila; invalida la lista y la bitácora. |
| `PUT /usuarios/{id}/permisos` | `useSetUsuarioPermisosMutation` | Solo directos. |
| `POST /usuarios/roles/bloque` | `useBulkUsuarioRolesMutation` | Deshace solo `failed`. |

Lógica pura compartida en `modules/usuarios/permisos/permissions.js`: `effectivePermissions`, `inheritedPermissions`, `permissionStates`, `groupByModule`.

### Tests

- `modules/usuarios/userRules.test.js`, `rules.test.js`, `permisos/permissions.test.js` y `personas/usuariosFilters.test.js`: reglas puras.
- `modules/usuarios/permisos/PermissionEditor.test.jsx`: estados (por rol, directo, redundante), bloqueo por delegación, `readOnly`, owner.
- `modules/usuarios/personas/UsuariosPage.test.jsx`, `NuevoUsuarioPanel.test.jsx`, `panel/UsuarioPanel.test.jsx`, `panel/Seguridad.test.jsx` y `bulk/BulkRolesBar.test.jsx`: listado, alta, borrador, seguridad, historial y asignación en bloque.
- `modules/usuarios/estudiantes/EstudiantesPage.test.jsx` y `EstudiantePanel.test.jsx`: CRUD de estudiantes y vínculos con representantes.
- `modules/usuarios/importar/ImportacionPage.test.jsx`: descarga de plantillas, subida, sondeo, previsualización, confirmación, CSV de errores y descarte.
- `modules/documentos/{plantel/PlantelPage,plantillas/PlantillasPage,boletas/BoletasPage,oficiales/DocumentosOficialesPage}.test.jsx`.
- `modules/finanzas/{configuracion/FinanzasConfigPage,deudas/DeudasYLotesPage,monederos/MonederosPage,morosidad/MorosidadPage,pagos/PagosYConciliacionPage}.test.jsx` y `modules/mis-finanzas/MisFinanzasPage.test.jsx`.
- `modules/mis-estudiantes/test/MisEstudiantesPage.test.jsx` y `core/activar/ActivarPage.test.jsx`.
- `modules/comunicacion/ComunicacionModule.test.jsx`, `core/cartelera/CarteleraYAyuda.test.jsx`, `core/cuenta/CuentaPage.test.jsx`, `tours/tourEngine.test.js` y `hooks/tour/useAutoTours.test.jsx`.
- `modules/preseleccion/publico/PreseleccionPublica.test.jsx` y `modules/preseleccion/PreseleccionAdmin.test.jsx`.
- `sw/gedureSw.test.js`, `sw/pushClient.test.js`, `hooks/push/usePush.test.jsx` y `hooks/pwa/PwaInstall.test.jsx`.
- `hooks/auth/useCanAccess.test.jsx` y `components/routers/Routers.test.jsx` (`AuthProtect` con permisos: owner pasa, sin permiso → `/gedure/no-perm`).
