import { createSlice } from "@reduxjs/toolkit";
import { logoutApp, updateUserData } from "../auth/authReducer";

/**
 * Estado ligero de conexión en tiempo real (Reverb + Echo).
 */
const initialState = {
  status: "disconnected",
  unreadCount: 0,
  lastAcademicEvent: null,
};

export const realtimeSlice = createSlice({
  name: "realtime",
  initialState,
  reducers: {
    setRealtimeStatus: (state, action) => {
      state.status = action.payload ?? "disconnected";
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = Math.max(0, Number(action.payload) || 0);
    },
    incrementUnreadCount: (state) => {
      state.unreadCount += 1;
    },
    decrementUnreadCount: (state) => {
      state.unreadCount = Math.max(0, state.unreadCount - 1);
    },
    setLastAcademicEvent: (state, action) => {
      state.lastAcademicEvent = action.payload ?? null;
    },
    clearLastAcademicEvent: (state) => {
      state.lastAcademicEvent = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(updateUserData, (state, action) => {
        const count = action.payload?.user?.unread_notifications_count;
        if (typeof count === "number") {
          state.unreadCount = Math.max(0, count);
        }
      })
      .addCase(logoutApp, () => initialState);
  },
});

export const {
  setRealtimeStatus,
  setUnreadCount,
  incrementUnreadCount,
  decrementUnreadCount,
  setLastAcademicEvent,
  clearLastAcademicEvent,
} = realtimeSlice.actions;

export const selectRealtimeStatus = (state) => state.realtime?.status ?? "disconnected";
export const selectRealtimeConnected = (state) => (state.realtime?.status ?? "disconnected") === "connected";
export const selectUnreadCount = (state) => state.realtime?.unreadCount ?? 0;
export const selectLastAcademicEvent = (state) => state.realtime?.lastAcademicEvent ?? null;

export default realtimeSlice.reducer;
