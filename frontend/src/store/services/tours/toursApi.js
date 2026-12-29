import { markTours, resetSeenTours } from "../../reducers/tour/tourSlice";
import { baseApi } from "../baseApi";

/**
 * Endpoints compartidos para persistir y reiniciar el progreso de guías
 * interactivas (`/cuenta/tours`).
 */
export const toursApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    saveTours: builder.mutation({
      query: (tours) => ({
        url: "/cuenta/tours",
        method: "PUT",
        body: { tours },
      }),
      async onQueryStarted(tours, { dispatch, queryFulfilled }) {
        dispatch(markTours(tours));
        try {
          await queryFulfilled;
        } catch {
          // No bloqueamos el cierre local de la guía si falla la red.
        }
      },
    }),
    resetTours: builder.mutation({
      query: () => ({
        url: "/cuenta/tours",
        method: "DELETE",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(resetSeenTours());
        } catch {
          // El llamador notifica el error.
        }
      },
    }),
  }),
});

export const { useSaveToursMutation, useResetToursMutation } = toursApi;
