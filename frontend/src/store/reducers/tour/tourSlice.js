import { createSlice } from "@reduxjs/toolkit";
import { logoutApp, updateUserData } from "../auth/authReducer";

/**
 * Estado de guías interactivas (tours):
 * - `seen`: `{ [key]: { version, status: "completed" | "dismissed" } }`
 *   sincronizado con el backend al iniciar/revalidar sesión (`tours`).
 * - `active`: `{ key, index, since }` o `null`.
 */
const initialState = { seen: {}, active: null };

export const tourSlice = createSlice({
  name: "tour",
  initialState,
  reducers: {
    setSeenTours: (state, action) => {
      state.seen = action.payload ?? {};
    },
    markTours: (state, action) => {
      for (const { key, version, status } of action.payload ?? []) {
        state.seen[key] = { version, status };
      }
    },
    resetSeenTours: (state) => {
      state.seen = {};
    },
    startTour: {
      reducer: (state, action) => {
        state.active = { ...action.payload, index: 0 };
      },
      prepare: (key, since = null) => ({ payload: { key, since } }),
    },
    goToStep: (state, action) => {
      if (state.active) state.active.index = action.payload;
    },
    endTour: (state) => {
      state.active = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(logoutApp, () => initialState)
      .addCase(updateUserData, (state, action) => {
        const tours = action.payload?.tours;
        if (tours && typeof tours === "object") {
          state.seen = tours;
        }
      });
  },
});

export const { setSeenTours, markTours, resetSeenTours, startTour, goToStep, endTour } = tourSlice.actions;

export const selectSeenTours = (state) => state.tour.seen;
export const selectTourActive = (state) => state.tour.active;

export default tourSlice.reducer;
