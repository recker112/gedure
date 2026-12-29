/**
 * Components
 */
import { notify } from "../../components/notify/notify";
import { updateUserData } from "../../store/reducers/auth/authReducer";
import { baseApi } from "../../store/services/baseApi";
import { handleQueryError } from "../../store/services/ReduxDefault";

/**
 * Endpoints de gestión de la cuenta propia (`/cuenta/*`).
 */
export const cuentaApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPerfilCuenta: builder.query({
      query: () => "/cuenta/perfil",
      providesTags: ["Cuenta"],
      transformResponse: (res) => res?.data ?? null,
    }),

    updatePerfilCuenta: builder.mutation({
      query: ({ body }) => ({
        url: "/cuenta/perfil",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Cuenta"],
      async onQueryStarted({ setError }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.user) {
            dispatch(updateUserData({ user: data.user }));
          }
          notify.success(data?.msg || "Perfil actualizado.");
        } catch (err) {
          handleQueryError(err, dispatch, setError);
        }
      },
    }),

    updatePasswordCuenta: builder.mutation({
      query: ({ body }) => ({
        url: "/cuenta/password",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Cuenta", "Sesion"],
      async onQueryStarted({ setError }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          notify.success(data?.msg || "Contraseña actualizada.");
        } catch (err) {
          handleQueryError(err, dispatch, setError);
        }
      },
    }),

    solicitarCambioEmailCuenta: builder.mutation({
      query: ({ body }) => ({
        url: "/cuenta/email/solicitar",
        method: "POST",
        body,
      }),
      async onQueryStarted({ setError }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          notify.info(data?.msg || "Código de verificación enviado.");
        } catch (err) {
          handleQueryError(err, dispatch, setError);
        }
      },
    }),

    confirmarCambioEmailCuenta: builder.mutation({
      query: ({ body }) => ({
        url: "/cuenta/email/confirmar",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Cuenta", "Sesion"],
      async onQueryStarted({ setError }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.user) {
            dispatch(updateUserData({ user: data.user }));
          }
          notify.success(data?.msg || "Correo electrónico actualizado.");
        } catch (err) {
          handleQueryError(err, dispatch, setError);
        }
      },
    }),

    getSesionesCuenta: builder.query({
      query: () => "/cuenta/sesiones",
      providesTags: ["Sesion"],
      transformResponse: (res) => res?.data ?? [],
    }),

    cerrarSesionCuenta: builder.mutation({
      query: (tokenId) => ({
        url: `/cuenta/sesiones/${tokenId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Sesion"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          notify.success(data?.msg || "Sesión cerrada.");
        } catch (err) {
          handleQueryError(err, dispatch);
        }
      },
    }),

    cerrarOtrasSesionesCuenta: builder.mutation({
      query: () => ({
        url: "/cuenta/sesiones",
        method: "DELETE",
      }),
      invalidatesTags: ["Sesion"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          notify.success(data?.msg || "Se cerraron las demás sesiones.");
        } catch (err) {
          handleQueryError(err, dispatch);
        }
      },
    }),

    getNotificacionesPreferencias: builder.query({
      query: () => "/cuenta/notificaciones",
      providesTags: ["Cuenta"],
      transformResponse: (res) => res?.data ?? [],
    }),

    updateNotificacionesPreferencias: builder.mutation({
      query: (preferences) => ({
        url: "/cuenta/notificaciones",
        method: "PUT",
        body: { preferences },
      }),
      async onQueryStarted(preferences, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          cuentaApi.util.updateQueryData("getNotificacionesPreferencias", undefined, (draft) => {
            for (const item of draft) {
              if (Object.prototype.hasOwnProperty.call(preferences, item.type)) {
                item.enabled = Boolean(preferences[item.type]);
              }
            }
          }),
        );

        try {
          const { data } = await queryFulfilled;
          if (Array.isArray(data?.data)) {
            dispatch(
              cuentaApi.util.updateQueryData("getNotificacionesPreferencias", undefined, () => data.data),
            );
          }
          notify.success(data?.msg || "Preferencias de notificaciones actualizadas.");
        } catch (err) {
          patchResult.undo();
          handleQueryError(err, dispatch);
        }
      },
    }),

    subscribePush: builder.mutation({
      query: (body) => ({
        url: "/webpush/subscribe",
        method: "POST",
        body,
      }),
    }),

    unsubscribePush: builder.mutation({
      query: (body) => ({
        url: "/webpush/unsubscribe",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useGetPerfilCuentaQuery,
  useUpdatePerfilCuentaMutation,
  useUpdatePasswordCuentaMutation,
  useSolicitarCambioEmailCuentaMutation,
  useConfirmarCambioEmailCuentaMutation,
  useGetSesionesCuentaQuery,
  useCerrarSesionCuentaMutation,
  useCerrarOtrasSesionesCuentaMutation,
  useGetNotificacionesPreferenciasQuery,
  useUpdateNotificacionesPreferenciasMutation,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
} = cuentaApi;
