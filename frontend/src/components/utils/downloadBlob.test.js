import { afterEach, describe, expect, test, vi } from "vitest";
import { openBlobInNewTab } from "./downloadBlob";

describe("openBlobInNewTab", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("abre la pestaña, limpia opener y no dispara descarga cuando window.open tiene éxito", () => {
    const createObjectURL = vi.fn(() => "blob:mock-pdf");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true, writable: true });

    const popup = { opener: window };
    const openSpy = vi.spyOn(window, "open").mockReturnValue(popup);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const ok = openBlobInNewTab(new Blob(["pdf"], { type: "application/pdf" }), "boleta.pdf");

    expect(ok).toBe(true);
    expect(openSpy).toHaveBeenCalledWith("blob:mock-pdf", "_blank");
    expect(popup.opener).toBeNull();
    expect(clickSpy).not.toHaveBeenCalled();
  });

  test("recurre a descargar el Blob cuando window.open devuelve null (popup bloqueado)", () => {
    const createObjectURL = vi.fn(() => "blob:mock-blocked");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true, writable: true });

    vi.spyOn(window, "open").mockReturnValue(null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    const ok = openBlobInNewTab(new Blob(["pdf"], { type: "application/pdf" }), "boleta.pdf");

    expect(ok).toBe(true);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-blocked");
  });

  test("abre una URL de objeto serializable sin crear otra URL", () => {
    const createObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });

    const popup = { opener: window };
    const openSpy = vi.spyOn(window, "open").mockReturnValue(popup);

    expect(openBlobInNewTab("blob:stored-pdf", "boleta.pdf")).toBe(true);
    expect(openSpy).toHaveBeenCalledWith("blob:stored-pdf", "_blank");
    expect(popup.opener).toBeNull();
    expect(createObjectURL).not.toHaveBeenCalled();
  });
});
