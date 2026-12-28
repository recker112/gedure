import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("../../version", () => ({ gedureV: "v9.9.9-test" }));

import {
  MAX_BODY_LENGTH,
  buildReport,
  describeError,
  describeLocation,
  truncate,
} from "./errorReport";

const setUrl = (url) => window.history.pushState({}, "", url);

const routeResponse = (data, status = 500, statusText = "Server Error") => ({
  status,
  statusText,
  internal: true,
  data,
});

afterEach(() => setUrl("/"));

describe("truncate", () => {
  test("devuelve cadena vacía con valores vacíos", () => {
    expect(truncate(undefined)).toBe("");
    expect(truncate("")).toBe("");
  });

  test("no toca un texto dentro del tope", () => {
    const text = "a".repeat(MAX_BODY_LENGTH);
    expect(truncate(text)).toBe(text);
  });

  test("recorta al tope e indica los caracteres omitidos", () => {
    const out = truncate("a".repeat(MAX_BODY_LENGTH + 15));
    expect(out.startsWith("a".repeat(MAX_BODY_LENGTH))).toBe(true);
    expect(out).toContain("(15 caracteres omitidos)");
  });
});

describe("describeLocation", () => {
  test("sin query devuelve solo la ruta", () => {
    setUrl("/auth/2fa");
    expect(describeLocation()).toBe("/auth/2fa");
  });

  test("conserva las claves y oculta los valores de la query", () => {
    setUrl("/auth/reset?token=abc&email=x@y.z");
    const out = describeLocation();
    expect(out).toBe("/auth/reset?[token, email]");
    expect(out).not.toContain("abc");
    expect(out).not.toContain("x@y.z");
  });
});

describe("describeError", () => {
  test("Response del router: status, statusText y data string", () => {
    expect(describeError(routeResponse("boom", 404, "Not Found"))).toEqual({
      title: "404 Not Found",
      body: "boom",
    });
  });

  test("Response del router: data objeto se serializa y se trunca", () => {
    const { title, body } = describeError(
      routeResponse({ big: "x".repeat(MAX_BODY_LENGTH * 2) }),
    );
    expect(title).toBe("500 Server Error");
    expect(body).toContain("caracteres omitidos");
    expect(body.length).toBeLessThan(MAX_BODY_LENGTH + 100);
  });

  test("Error: nombre, mensaje y stack", () => {
    const err = new TypeError("falló");
    const { title, body } = describeError(err);
    expect(title).toBe("TypeError: falló");
    expect(body).toBe(truncate(err.stack));
  });

  test("string suelto", () => {
    expect(describeError("algo")).toEqual({ title: "algo", body: "" });
  });

  test("otros valores se serializan como Error desconocido", () => {
    expect(describeError({ a: 1 })).toEqual({
      title: "Error desconocido",
      body: JSON.stringify({ a: 1 }, null, 2),
    });
  });

  test("valor no serializable cae a String()", () => {
    const circular = {};
    circular.self = circular;
    const { title, body } = describeError(circular);
    expect(title).toBe("Error desconocido");
    expect(body).toBe("[object Object]");
  });
});

describe("buildReport", () => {
  test("incluye versión, fecha, ruta saneada, navegador y error", () => {
    setUrl("/x?token=secreto");
    const report = buildReport(
      { title: "Boom", body: "detalle" },
      "2026-01-01T00:00:00.000Z",
    );

    expect(report).toContain("Gedure v9.9.9-test");
    expect(report).toContain("Fecha: 2026-01-01T00:00:00.000Z");
    expect(report).toContain("Ruta: /x?[token]");
    expect(report).toContain(`Navegador: ${navigator.userAgent}`);
    expect(report).toContain("Error: Boom");
    expect(report.endsWith("detalle")).toBe(true);
    expect(report).not.toContain("secreto");
  });
});
