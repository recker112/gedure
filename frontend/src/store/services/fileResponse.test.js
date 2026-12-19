import { afterEach, describe, expect, test, vi } from "vitest";
import { createObjectUrlResponseHandler } from "./fileResponse";

describe("createObjectUrlResponseHandler", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("devuelve una URL serializable para la respuesta binaria", async () => {
    const blob = new Blob(["pdf"], { type: "application/pdf" });
    const createObjectURL = vi.fn(() => "blob:mock-pdf");
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true, writable: true });

    const result = await createObjectUrlResponseHandler("Error")({
      ok: true,
      blob: vi.fn().mockResolvedValue(blob),
    });

    expect(result).toBe("blob:mock-pdf");
    expect(createObjectURL).toHaveBeenCalledWith(blob);
  });

  test("conserva el mensaje de error del servidor", async () => {
    const result = await createObjectUrlResponseHandler("No se pudo descargar")({
      ok: false,
      text: vi.fn().mockResolvedValue('{"msg":"Sin acceso"}'),
    });

    expect(result).toEqual({ msg: "Sin acceso" });
  });
});
