import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";

/**
 * User Slices
 */
import userConfigReducer from "./store/reducers/user/configReducer";

/**
 * Reducers
 */
import authReducer, { logoutApp } from "./store/reducers/auth/authReducer";
import realtimeReducer from "./store/reducers/realtime/realtimeReducer";
import tourReducer from "./store/reducers/tour/tourSlice";

/**
 * API
 */
import { baseApi } from "./store/services/baseApi";
import { unsubscribeBrowser } from "./sw/pushClient";

/**
 * Al cerrar la sesión (logout, 401, cambio de contraseña...) se descarta TODA
 * la caché de la API base para que el siguiente usuario no vea datos del
 * anterior. También se anula la suscripción Web Push del navegador (se conserva
 * `gd.push.user` para re-suscribir en silencio si vuelve a entrar la misma
 * persona; si entra otra, `usePushSync` la limpia).
 */
const listener = createListenerMiddleware();
listener.startListening({
  actionCreator: logoutApp,
  effect: (_, { dispatch }) => {
    dispatch(baseApi.util.resetApiState());
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      unsubscribeBrowser().catch(() => {});
    }
  },
});

const store = configureStore({
  reducer: {
    /**
     * User Slices
     */
    userConfig: userConfigReducer,

    /**
     * Reducers
     */
    auth: authReducer,

    realtime: realtimeReducer,

    tour: tourReducer,

    /**
     * Services
     */
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware()
      .prepend(listener.middleware)
      .concat(baseApi.middleware),
});

export default store;
