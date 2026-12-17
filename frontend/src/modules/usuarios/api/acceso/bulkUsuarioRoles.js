import { notify } from "../../../../components/notify/notify";
import { handleQueryError } from "../../../../store/services/ReduxDefault";

/**
 * `POST /usuarios/roles/bloque` — añade o quita roles a varias personas (máx. 200).
 * No es todo o nada: el servidor responde 200 con `{ updated, failed }` y el
 * mensaje resumido; avisamos con `success`, `warning` (parcial) o `error` (ninguna).
 */
export const bulkUsuarioRoles = (builder) =>
  builder.mutation({
    query: ({ userIds, add, remove }) => {
      const body = { user_ids: userIds };
      if (add?.length) body.add = add;
      if (remove?.length) body.remove = remove;
      return {
        url: "/usuarios/roles/bloque",
        method: "POST",
        body,
      };
    },
    invalidatesTags: (result, error) => {
      if (error) return [];
      const updated = result?.data?.updated ?? [];
      if (updated.length === 0) return [];
      return [
        { type: "Usuario", id: "LIST" },
        ...updated.flatMap(({ id }) => [
          { type: "Usuario", id: Number(id) },
          { type: "Actividad", id: Number(id) },
        ]),
      ];
    },
    onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
      try {
        const { data } = await queryFulfilled;
        const updatedCount = data?.data?.updated?.length ?? 0;
        const failedCount = data?.data?.failed?.length ?? 0;
        const msg = data?.msg || "Roles actualizados";

        if (failedCount === 0) notify.success(msg);
        else if (updatedCount > 0) notify.warning(msg);
        else notify.error(msg);
      } catch (err) {
        handleQueryError(err, dispatch);
      }
    },
  });
