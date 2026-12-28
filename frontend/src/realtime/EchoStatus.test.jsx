import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { Provider } from "react-redux";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import store from "../store";
import { setRealtimeStatus } from "../store/reducers/realtime/realtimeReducer";
import { resetAuth } from "../test/authBackend";
import EchoStatus from "./EchoStatus";

const theme = createTheme();

function renderEchoStatus() {
  return render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <EchoStatus />
      </ThemeProvider>
    </Provider>,
  );
}

describe("EchoStatus", () => {
  afterEach(() => {
    vi.useRealTimers();
    resetAuth();
  });

  test("no muestra aviso en arranque normal ni ante microcortes menores a 5 s", () => {
    vi.useFakeTimers();
    renderEchoStatus();

    act(() => {
      store.dispatch(setRealtimeStatus("connecting"));
    });
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => {
      store.dispatch(setRealtimeStatus("connected"));
    });
    act(() => {
      store.dispatch(setRealtimeStatus("disconnected"));
    });
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    act(() => {
      store.dispatch(setRealtimeStatus("connected"));
    });
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("muestra caída tras 5 s de gracia y confirma reconexión durante 3 s", () => {
    vi.useFakeTimers();
    renderEchoStatus();

    act(() => {
      store.dispatch(setRealtimeStatus("connected"));
    });
    act(() => {
      store.dispatch(setRealtimeStatus("unavailable"));
    });
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(screen.getByRole("status")).toHaveTextContent("Sin conexión en tiempo real. Reintentando...");

    act(() => {
      store.dispatch(setRealtimeStatus("connected"));
    });
    expect(screen.getByRole("status")).toHaveTextContent("Conexión restablecida");

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
