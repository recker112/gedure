import { notify } from "../../../components/notify/notify";
import { setUnreadCount } from "../../reducers/realtime/realtimeReducer";
import { baseApi } from "../baseApi";
import { handleQueryError } from "../ReduxDefault";

/**
 * Endpoints de notificaciones personales (`/api/v1/notificaciones`),
 * paginadas por cursor (`infiniteQuery` de RTK Query).
 */
export const notificacionesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getNotificaciones: builder.infiniteQuery({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) =>
          lastPage?.meta?.has_more ? lastPage.meta.next_cursor : undefined,
      },
      query: ({ queryArg = {}, pageParam }) => {
        const params = new URLSearchParams();
        if (queryArg.soloNoLeidas) params.set("solo_no_leidas", "1");
        params.set("per_page", String(queryArg.perPage ?? 15));
        if (pageParam) params.set("cursor", pageParam);
        return `/notificaciones?${params.toString()}`;
      },
      transformResponse: (res) => ({
        items: res?.data ?? [],
        meta: res?.meta ?? {},
      }),
      providesTags: [{ type: "Notificacion", id: "LIST" }],
      onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
        try {
          const { data } = await queryFulfilled;
          const pages = data?.pages ?? [];
          const count = pages[0]?.meta?.unread_count;
          if (typeof count === "number") {
            dispatch(setUnreadCount(count));
          }
        } catch {
          // El componente muestra el error si aplica.
        }
      },
    }),

    getNotificacionesNoLeidas: builder.query({
      query: () => "/notificaciones/no-leidas",
      transformResponse: (res) => Number(res?.data?.unread_count ?? 0),
      providesTags: [{ type: "Notificacion", id: "COUNT" }],
      onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUnreadCount(data));
        } catch {
          // Silencioso: no interrumpe la carcasa.
        }
      },
    }),

    marcarNotificacionLeida: builder.mutation({
      query: (id) => ({
        url: `/notificaciones/${id}/leer`,
        method: "POST",
      }),
      invalidatesTags: [
        { type: "Notificacion", id: "LIST" },
        { type: "Notificacion", id: "COUNT" },
      ],
      onQueryStarted: async (_id, { queryFulfilled, dispatch }) => {
        try {
          const { data } = await queryFulfilled;
          if (typeof data?.meta?.unread_count === "number") {
            dispatch(setUnreadCount(data.meta.unread_count));
          }
        } catch (err) {
          handleQueryError(err, dispatch);
        }
      },
    }),

    marcarTodasNotificacionesLeidas: builder.mutation({
      query: () => ({
        url: "/notificaciones/leer-todas",
        method: "POST",
      }),
      invalidatesTags: [
        { type: "Notificacion", id: "LIST" },
        { type: "Notificacion", id: "COUNT" },
      ],
      onQueryStarted: async (_arg, { queryFulfilled, dispatch }) => {
        try {
          const { data } = await queryFulfilled;
          dispatch(setUnreadCount(0));
          if (data?.msg) notify.success(data.msg);
        } catch (err) {
          handleQueryError(err, dispatch);
        }
      },
    }),
  }),
});

export const {
  useGetNotificacionesInfiniteQuery,
  useGetNotificacionesNoLeidasQuery,
  useMarcarNotificacionLeidaMutation,
  useMarcarTodasNotificacionesLeidasMutation,
} = notificacionesApi;
