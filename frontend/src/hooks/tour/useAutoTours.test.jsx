import { afterEach, describe, expect, test, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

import store from "../../store";
import { resetAuth, signIn } from "../../test/authBackend";
import { AUTO_TOUR_DELAY_MS, resetAutoTours, setAutoToursInTest, useAutoTours } from "./useAutoTours";

function TestHost() {
  useAutoTours();
  return null;
}

function mountAt(path) {
  const router = createMemoryRouter([{ path: "*", element: <TestHost /> }], { initialEntries: [path] });
  const utils = renderHook(() => null, {
    wrapper: () => (
      <Provider store={store}>
        <RouterProvider router={router} />
      </Provider>
    ),
  });
  return { router, ...utils };
}

describe("useAutoTours", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetAutoTours();
    resetAuth();
    document.querySelectorAll(".MuiModal-root").forEach((el) => el.remove());
  });

  test("arranca la guía automática tras 600 ms cuando no hay modal abierto", () => {
    vi.useFakeTimers();
    signIn({ permissions: {}, is_owner: false });
    setAutoToursInTest(true);

    mountAt("/gedure");
    expect(store.getState().tour.active).toBeNull();

    act(() => {
      vi.advanceTimersByTime(AUTO_TOUR_DELAY_MS);
    });
    expect(store.getState().tour.active).toEqual({
      key: "bienvenida.panel",
      index: 0,
      since: null,
    });
  });

  test("aplaza el arranque mientras exista un modal abierto", () => {
    vi.useFakeTimers();
    signIn({ permissions: {}, is_owner: false });
    setAutoToursInTest(true);

    const modal = document.createElement("div");
    modal.className = "MuiModal-root";
    document.body.appendChild(modal);

    mountAt("/gedure");
    act(() => {
      vi.advanceTimersByTime(AUTO_TOUR_DELAY_MS);
    });
    expect(store.getState().tour.active).toBeNull();

    modal.remove();
    act(() => {
      vi.advanceTimersByTime(AUTO_TOUR_DELAY_MS);
    });
    expect(store.getState().tour.active?.key).toBe("bienvenida.panel");
  });

  test("?tour=<key> lanza la guía al instante y limpia el parámetro de la URL", async () => {
    signIn({ permissions: {}, is_owner: false });

    const { router } = mountAt("/gedure?tour=bienvenida.panel&extra=1");
    await act(async () => {
      await Promise.resolve();
    });

    expect(store.getState().tour.active?.key).toBe("bienvenida.panel");
    expect(router.state.location.search).toBe("?extra=1");
  });
});
