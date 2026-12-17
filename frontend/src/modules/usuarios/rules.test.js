import { describe, expect, test } from "vitest";

import {
  emailRules,
  normalizeCedula,
  normalizeTelefono,
  requiresCedula,
  telefonoRules,
  usernameRules,
} from "./rules";

describe("rules (validación de personas)", () => {
  test("normaliza cédulas venezolanas y extranjeras sin tocar usuarios alfanuméricos", () => {
    expect(normalizeCedula("V-12.345.678")).toBe("12345678");
    expect(normalizeCedula("e-84.123.456")).toBe("E84123456");
    expect(normalizeCedula("director.general")).toBe("director.general");
  });

  test("normaliza teléfonos de 11 dígitos", () => {
    expect(normalizeTelefono("04121234567")).toBe("0412-1234567");
    expect(normalizeTelefono("0414-5556677")).toBe("0414-5556677");
    expect(telefonoRules.validate("")).toBe(true);
    expect(telefonoRules.validate("04121234567")).toBe(true);
    expect(telefonoRules.validate("1234")).toMatch(/teléfono venezolano/);
  });

  test("exige cédula a profesor/representante y permite usuario flexible a admin/owner", () => {
    expect(requiresCedula(["profesor"])).toBe(true);
    expect(requiresCedula(["representante"])).toBe(true);
    expect(requiresCedula(["admin"])).toBe(false);

    const profRule = usernameRules(["profesor"]);
    expect(profRule.validate("V-18.234.567")).toBe(true);
    expect(profRule.validate("profe.juan")).toMatch(/cédula válida/);

    const adminRule = usernameRules(["admin"]);
    expect(adminRule.validate("admin.colegio")).toBe(true);
    expect(adminRule.validate("admin@malo")).toMatch(/3 y 50 caracteres/);
  });

  test("valida correos electrónicos", () => {
    expect(emailRules.validate("persona@colegio.edu.ve")).toBe(true);
    expect(emailRules.validate("no-es-correo")).toMatch(/correo válido/);
  });
});
