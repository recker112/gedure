import { afterEach, describe, expect, test, vi } from "vitest";

import { formatDate, formatDateLong, formatDateRange, formatDateTime, todayIsoDate } from "./dates";

describe("dates util (es-VE, sin desfase UTC)", () => {
  test("formatea YYYY-MM-DD conservando el día exacto de calendario", () => {
    const formatted = formatDate("2026-09-15");
    expect(formatted).toContain("15");
    expect(formatted).toContain("2026");

    const inicioAnio = formatDate("2026-01-01");
    expect(inicioAnio).toContain("01");
    expect(inicioAnio).toContain("2026");
  });

  test("formatea timestamps ISO con fecha y hora", () => {
    const formatted = formatDateTime("2026-12-17T18:30:00Z");
    expect(formatted).toContain("2026");
    expect(formatted).not.toBe("—");
  });

  test("formatea rangos y devuelve fallback ante valores vacíos o inválidos", () => {
    const rango = formatDateRange("2026-09-15", "2027-07-15");
    expect(rango).toContain("15");
    expect(rango).toContain("2026");
    expect(rango).toContain("2027");
    expect(rango).toContain("–");

    expect(formatDate(null)).toBe("—");
    expect(formatDate("no-es-fecha", "N/A")).toBe("N/A");
    expect(formatDateTime("")).toBe("—");
    expect(formatDateRange(null, null)).toBe("—");
  });

  test("formatDateLong usa el mes completo y respeta el fallback", () => {
    expect(formatDateLong("2026-02-02")).toMatch(/2 de febrero de 2026/);
    expect(formatDateLong(null)).toBe("—");
    expect(formatDateLong("no-es-fecha", "N/A")).toBe("N/A");
  });

  describe("todayIsoDate", () => {
    afterEach(() => vi.useRealTimers());

    test("devuelve el día local en YYYY-MM-DD", () => {
      expect(todayIsoDate()).toMatch(/^\d{4}-\d{2}-\d{2}$/);

      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 0, 5, 10, 0));
      expect(todayIsoDate()).toBe("2026-01-05");
    });
  });
});
