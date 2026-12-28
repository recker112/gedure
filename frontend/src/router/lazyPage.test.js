import { describe, expect, test } from "vitest";
import { ChunkLoadError } from "../components/utils/networkError";
import lazyPage from "./lazyPage";

describe("lazyPage", () => {
  test("devuelve { Component } cuando la carga tiene éxito", async () => {
    const Dummy = () => null;
    const result = await lazyPage(() => Promise.resolve({ default: Dummy }))();
    expect(result).toEqual({ Component: Dummy });
  });

  test("relanza como ChunkLoadError conservando la causa ante fallo de chunk", async () => {
    const cause = new TypeError("Failed to fetch dynamically imported module: /assets/Page.js");
    const loader = lazyPage(() => Promise.reject(cause));

    let caught;
    try {
      await loader();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ChunkLoadError);
    expect(caught.cause).toBe(cause);
  });

  test("deja pasar otros errores sin envolver", async () => {
    const other = new Error("boom");
    await expect(lazyPage(() => Promise.reject(other))()).rejects.toBe(other);
  });
});
