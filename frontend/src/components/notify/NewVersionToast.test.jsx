import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { RELOAD_QUERY_PARAM } from "../utils/appVersion";
import NewVersionToast from "./NewVersionToast";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("NewVersionToast", () => {
  test("muestra el aviso sin botón de cerrar y Recargar reemplaza la URL con cache-buster", () => {
    const replace = vi.fn();
    vi.stubGlobal("location", {
      href: "https://gedure.test/gedure",
      replace,
    });

    render(<NewVersionToast />);

    expect(screen.getByText("Hay una nueva versión de Gedure")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cerrar/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Recargar" }));
    expect(replace).toHaveBeenCalledTimes(1);
    const nextUrl = new URL(replace.mock.calls[0][0]);
    expect(nextUrl.pathname).toBe("/gedure");
    expect(nextUrl.searchParams.get(RELOAD_QUERY_PARAM)).toMatch(/^\d+$/);
  });
});
