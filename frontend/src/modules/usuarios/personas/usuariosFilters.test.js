import { describe, expect, test } from "vitest";

import {
  DEFAULT_FILTERS,
  hasActiveFilters,
  readSelectedUsuarioId,
  readUsuariosFilters,
  toUsuariosQueryArgs,
  toUsuariosSearchParams,
} from "./usuariosFilters";

describe("usuariosFilters", () => {
  test("lee valores por defecto cuando la URL está vacía o trae valores inválidos", () => {
    expect(readUsuariosFilters(new URLSearchParams())).toEqual(DEFAULT_FILTERS);

    const invalid = new URLSearchParams("estado=raro&orden=otro&page=-3&per_page=999");
    expect(readUsuariosFilters(invalid)).toEqual(DEFAULT_FILTERS);
  });

  test("lee filtros válidos y el id seleccionado", () => {
    const params = new URLSearchParams("q=maria&rol=admin&estado=suspendidos&orden=-last_login_at&page=2&per_page=50&id=42");
    expect(readUsuariosFilters(params)).toEqual({
      q: "maria",
      rol: "admin",
      estado: "suspendidos",
      orden: "-last_login_at",
      page: 2,
      perPage: 50,
    });
    expect(readSelectedUsuarioId(params)).toBe(42);
    expect(readSelectedUsuarioId(new URLSearchParams("id=abc"))).toBeNull();
  });

  test("serializa solo los valores no por defecto y conserva ?id=", () => {
    const current = new URLSearchParams("id=7");
    const params = toUsuariosSearchParams({ ...DEFAULT_FILTERS, q: "  Ana  ", rol: "none", page: 3 }, current);
    expect(params.toString()).toBe("q=Ana&rol=none&page=3&id=7");

    const clean = toUsuariosSearchParams(DEFAULT_FILTERS);
    expect(clean.toString()).toBe("");
  });

  test("genera argumentos para RTK Query y detecta filtros activos", () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULT_FILTERS, estado: "bajas" })).toBe(true);
    expect(toUsuariosQueryArgs({ ...DEFAULT_FILTERS, q: " 123 ", rol: "profesor" })).toEqual({
      estado: "actuales",
      orden: "nombre",
      page: 1,
      per_page: 25,
      q: "123",
      rol: "profesor",
    });
  });
});
