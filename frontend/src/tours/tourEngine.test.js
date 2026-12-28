import { describe, expect, test } from "vitest";
import { createTourRegistry, tourList } from "./registry";
import { isTourDue, matchesRoute, pickAutoTour, resolveSteps, seenOlderVersion } from "./tourEngine";

const allowAll = () => true;

describe("tourEngine", () => {
  test("matchesRoute valida rutas exactas, parámetros y query", () => {
    expect(matchesRoute("/gedure", "", "/gedure")).toBe(true);
    expect(matchesRoute("/gedure/", "", "/gedure")).toBe(true);
    expect(matchesRoute("/gedure/comunicacion", "?tab=1", "/gedure/comunicacion")).toBe(true);
    expect(matchesRoute("/gedure/mis-estudiantes/42", "?tab=boletas", "/gedure/mis-estudiantes/:id?tab=boletas")).toBe(true);
    expect(matchesRoute("/gedure/mis-estudiantes/42", "?tab=notas", "/gedure/mis-estudiantes/:id?tab=boletas")).toBe(false);
    expect(matchesRoute("/gedure/otro", "", "/gedure")).toBe(false);
  });

  test("resolveSteps filtra permisos, resuelve { desktop, mobile }, since y hereda route", () => {
    const tour = {
      key: "demo",
      version: 2,
      autoStart: { route: "/gedure" },
      steps: [
        { title: "Intro", target: null },
        { title: "Solo admin", target: "admin", permission: "admin.only" },
        { title: "Menu", target: { desktop: "menu-d", mobile: "menu-m" }, route: "/gedure/comunicacion" },
        { title: "Solo desktop", target: { desktop: "desk" } },
        { title: "Nuevo en v2", target: "nuevo", since: 2 },
      ],
    };

    const desktopAll = resolveSteps(tour, { can: allowAll, isDesktop: true });
    expect(desktopAll.map((s) => [s.title, s.target, s.route])).toEqual([
      ["Intro", null, "/gedure"],
      ["Solo admin", "admin", "/gedure"],
      ["Menu", "menu-d", "/gedure/comunicacion"],
      ["Solo desktop", "desk", "/gedure/comunicacion"],
      ["Nuevo en v2", "nuevo", "/gedure/comunicacion"],
    ]);

    const mobileRestricted = resolveSteps(tour, {
      can: (rule) => !rule.permission,
      isDesktop: false,
      sinceVersion: 1,
    });
    expect(mobileRestricted.map((s) => [s.title, s.target, s.route])).toEqual([
      ["Nuevo en v2", "nuevo", "/gedure/comunicacion"],
    ]);
  });

  test("seenOlderVersion e isTourDue detectan guías pendientes y ampliadas", () => {
    const tour = {
      key: "bienvenida",
      version: 2,
      steps: [
        { title: "V1", target: null },
        { title: "V2", target: null, since: 2 },
      ],
    };

    expect(seenOlderVersion(tour, {})).toBeNull();
    expect(seenOlderVersion(tour, { bienvenida: { version: 1, status: "completed" } })).toBe(1);
    expect(seenOlderVersion(tour, { bienvenida: { version: 2, status: "completed" } })).toBeNull();

    expect(isTourDue(tour, {}, { can: allowAll, isDesktop: true })).toBe(true);
    expect(isTourDue(tour, { bienvenida: { version: 1, status: "completed" } }, { can: allowAll, isDesktop: true })).toBe(true);
    expect(isTourDue(tour, { bienvenida: { version: 2, status: "completed" } }, { can: allowAll, isDesktop: true })).toBe(false);
  });

  test("pickAutoTour prioriza welcome > screen y ruta exacta > patrón", () => {
    const tours = [
      { key: "detail", kind: "screen", version: 1, autoStart: { route: "/gedure/items/:id", numericParams: ["id"] }, steps: [{ title: "D", target: null }] },
      { key: "screen", kind: "screen", version: 1, autoStart: { route: "/gedure/items/nuevo" }, steps: [{ title: "N", target: null }] },
      { key: "welcome", kind: "welcome", version: 1, autoStart: { route: "/gedure/items/nuevo" }, steps: [{ title: "W", target: null }] },
    ];

    expect(pickAutoTour(tours, { seen: {}, can: allowAll, isDesktop: true, pathname: "/gedure/items/nuevo", search: "" })?.key).toBe("welcome");
    expect(pickAutoTour(tours, { seen: { welcome: { version: 1 } }, can: allowAll, isDesktop: true, pathname: "/gedure/items/nuevo", search: "" })?.key).toBe("screen");
    expect(pickAutoTour(tours, { seen: {}, can: allowAll, isDesktop: true, pathname: "/gedure/items/12", search: "" })?.key).toBe("detail");
    expect(pickAutoTour(tours, { seen: {}, can: allowAll, isDesktop: true, pathname: "/gedure/items/abc", search: "" })).toBeNull();
  });

  test("isTourDue y pickAutoTour respetan visible(user)", () => {
    const tour = {
      key: "portal",
      kind: "screen",
      version: 1,
      visible: (user) => Boolean(user?.tiene_finanzas),
      autoStart: { route: "/gedure/mis-finanzas" },
      steps: [{ title: "Intro", target: null }],
    };

    expect(isTourDue(tour, {}, { can: allowAll, isDesktop: true, user: { tiene_finanzas: false } })).toBe(false);
    expect(isTourDue(tour, {}, { can: allowAll, isDesktop: true, user: { tiene_finanzas: true } })).toBe(true);
    expect(pickAutoTour([tour], { seen: {}, can: allowAll, isDesktop: true, user: { tiene_finanzas: false }, pathname: "/gedure/mis-finanzas", search: "" })).toBeNull();
    expect(pickAutoTour([tour], { seen: {}, can: allowAll, isDesktop: true, user: { tiene_finanzas: true }, pathname: "/gedure/mis-finanzas", search: "" })?.key).toBe("portal");
  });

  test("catálogo modular reúne los 9 módulos sin claves duplicadas ni guías vacías", () => {
    expect(tourList.length).toBeGreaterThanOrEqual(9);
    const keys = tourList.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const tour of tourList) {
      expect(tour.steps.length).toBeGreaterThan(0);
    }

    expect(() =>
      createTourRegistry([
        { key: "dup", steps: [{ title: "A" }] },
        { key: "dup", steps: [{ title: "B" }] },
      ]),
    ).toThrow(/más de una vez/);
    expect(() => createTourRegistry([{ key: "vacia", steps: [] }])).toThrow(/al menos un paso/);
  });
});
