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
  }),
});

export const {
  useGetPerfilCuentaQuery,
  useUpdatePerfilCuentaMutation,
  useUpdatePasswordCuentaMutation,
  useGetSesionesCuentaQuery,
  useCerrarSesionCuentaMutation,
  useCerrarOtrasSesionesCuentaMutation,
} = cuentaApi;
