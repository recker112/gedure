import { describe, expect, test } from "vitest";
import {
  RELOAD_QUERY_PARAM,
  cacheBustedPageUrl,
  isNewerDeployed,
  normalizeVersion,
} from "./appVersion";

describe("appVersion", () => {
  test("normalizeVersion recorta espacios y quita el prefijo v", () => {
    expect(normalizeVersion(" v5.1.0 ")).toBe("5.1.0");
    expect(normalizeVersion("V5.1.0-rc.1")).toBe("5.1.0-rc.1");
    expect(normalizeVersion("5.1.0")).toBe("5.1.0");
    expect(normalizeVersion(null)).toBe("");
    expect(normalizeVersion(undefined)).toBe("");
  });

  test("isNewerDeployed detecta cambio de versión e ignora DEV o vacíos", () => {
    expect(isNewerDeployed("v5.2.0", "v5.1.0")).toBe(true);
    expect(isNewerDeployed("5.2.0", "v5.1.0")).toBe(true);
    expect(isNewerDeployed("v5.1.0", "5.1.0")).toBe(false);
    expect(isNewerDeployed("v5.1.0", "DEV")).toBe(false);
    expect(isNewerDeployed("dev", "v5.1.0")).toBe(false);
    expect(isNewerDeployed("", "v5.1.0")).toBe(false);
    expect(isNewerDeployed("v5.1.0", null)).toBe(false);
  });

  test("cacheBustedPageUrl añade el parámetro temporal conservando ruta y query", () => {
    const result = cacheBustedPageUrl(
      { href: "https://gedure.test/gedure/inicio?tab=1#resumen" },
      123456,
    );
    const parsed = new URL(result);
    expect(parsed.pathname).toBe("/gedure/inicio");
    expect(parsed.searchParams.get("tab")).toBe("1");
    expect(parsed.searchParams.get(RELOAD_QUERY_PARAM)).toBe("123456");
    expect(parsed.hash).toBe("#resumen");
  });
});
