import { useDispatch } from "react-redux";
import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";
import { normalizeDireccion } from "../../../../components/form/rules";
import { normalizeCedula, normalizeTelefono } from "../../rules";
import {
  useSetUsuarioPermisosMutation,
  useSetUsuarioRolesMutation,
  useUpdateUsuarioMutation,
} from "../../usuariosApi";

const DATA_FIELDS = ["name", "username", "email", "telefono", "sexo", "direccion"];

const sorted = (list = []) => [...new Set(list)].sort();
const sameList = (a = [], b = []) => {
  const sa = sorted(a);
  const sb = sorted(b);
  return sa.length === sb.length && sa.every((item, idx) => item === sb[idx]);
};

/** Valores iniciales del formulario compartido (Datos + Acceso) de la ficha. */
export function usuarioFormValues(usuario) {
  return {
    name: usuario?.name ?? "",
    username: usuario?.username ?? "",
    email: usuario?.email ?? "",
    telefono: usuario?.telefono ?? "",
    sexo: usuario?.sexo ?? "",
    direccion: usuario?.direccion ?? "",
    roles: [...(usuario?.roles ?? [])],
    direct_permissions: [...(usuario?.direct_permissions ?? [])],
  };
}

/** Calcula solo los campos de datos que cambiaron respecto al usuario original. */
export function buildDatosDiff(values, original, { includeEmail = true } = {}) {
  const diff = {};
  const initial = usuarioFormValues(original);

  for (const field of DATA_FIELDS) {
    if (field === "email" && !includeEmail) continue;

    let next = typeof values[field] === "string" ? values[field].trim() : values[field] ?? "";
    const prev = typeof initial[field] === "string" ? initial[field].trim() : initial[field] ?? "";

    if (field === "username") next = normalizeCedula(next);
    if (field === "telefono" && next) next = normalizeTelefono(next);
    if (field === "direccion" && next) next = normalizeDireccion(next);

    if (next !== prev) {
      diff[field] = next === "" && (field === "telefono" || field === "sexo" || field === "direccion") ? null : next;
    }
  }

  return diff;
}

/**
 * Guarda en paralelo SOLO los bloques modificados de la ficha (`PATCH datos`,
 * `PUT roles`, `PUT permisos`), muestra un único aviso al terminar y, si algún
 * bloque falla, conserva el borrador fallido y aplica los 422 al campo.
 */
export function useSaveUsuario({ usuario, canEditEmail, reset, setError }) {
  const dispatch = useDispatch();
  const [updateUsuario, updateState] = useUpdateUsuarioMutation();
  const [setRoles, rolesState] = useSetUsuarioRolesMutation();
  const [setPermisos, permsState] = useSetUsuarioPermisosMutation();

  const isSaving = updateState.isLoading || rolesState.isLoading || permsState.isLoading;

  const save = async (values) => {
    const datosDiff = buildDatosDiff(values, usuario, { includeEmail: canEditEmail });
    const hasDatos = Object.keys(datosDiff).length > 0;
    const hasRoles = !sameList(values.roles, usuario.roles);
    const hasPerms = !sameList(values.direct_permissions, usuario.direct_permissions);

    if (!hasDatos && !hasRoles && !hasPerms) return { ok: true };

    const tasks = [];
    if (hasDatos) {
      tasks.push({
        key: "datos",
        run: () => updateUsuario({ id: usuario.id, body: datosDiff, silent: true }).unwrap(),
      });
    }
    if (hasRoles) {
      tasks.push({
        key: "roles",
        run: () => setRoles({ id: usuario.id, roles: values.roles, silent: true }).unwrap(),
      });
    }
    if (hasPerms) {
      tasks.push({
        key: "permisos",
        run: () => setPermisos({ id: usuario.id, permissions: values.direct_permissions, silent: true }).unwrap(),
      });
    }

    const settled = await Promise.allSettled(tasks.map((t) => t.run()));

    const failures = [];
    let latestUsuario = usuario;
    const succeededKeys = new Set();

    settled.forEach((outcome, idx) => {
      const task = tasks[idx];
      if (outcome.status === "fulfilled") {
        succeededKeys.add(task.key);
        if (outcome.value?.data) latestUsuario = outcome.value.data;
      } else {
        failures.push({ key: task.key, reason: outcome.reason });
      }
    });

    if (failures.length === 0) {
      reset(usuarioFormValues(latestUsuario));
      notify.success("Cambios guardados");
      return { ok: true };
    }

    // Rebase parcial: si algún bloque sí guardó, sincronizamos solo ese bloque y
    // conservamos los valores sucios del bloque fallido.
    if (succeededKeys.size > 0) {
      const merged = {
        ...values,
        ...(succeededKeys.has("datos")
          ? {
              name: latestUsuario.name ?? "",
              username: latestUsuario.username ?? "",
              email: latestUsuario.email ?? "",
              telefono: latestUsuario.telefono ?? "",
              sexo: latestUsuario.sexo ?? "",
              direccion: latestUsuario.direccion ?? "",
            }
          : {}),
        ...(succeededKeys.has("roles") ? { roles: [...(latestUsuario.roles ?? [])] } : {}),
        ...(succeededKeys.has("permisos") ? { direct_permissions: [...(latestUsuario.direct_permissions ?? [])] } : {}),
      };
      reset(usuarioFormValues(latestUsuario), { keepErrors: true });
      reset(merged, { keepDefaultValues: true, keepErrors: true });
    }

    for (const failure of failures) {
      handleQueryError({ error: failure.reason }, dispatch, setError);
    }

    return { ok: false, failures };
  };

  return { save, isSaving };
}
