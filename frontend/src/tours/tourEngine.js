import { matchPath } from "react-router-dom";

const KIND_PRIORITY = { welcome: 0, screen: 1 };

const hasParams = (route) => typeof route === "string" && route.split("?")[0].includes(":");

/**
 * `true` si `(pathname, search)` coincide con `route`.
 */
export function matchesRoute(pathname, search, route) {
  if (!route) return false;

  const [routePath, routeQuery = ""] = route.split("?");
  const trim = (path) => (path.length > 1 ? path.replace(/\/+$/, "") : path);
  if (hasParams(routePath)) {
    if (!matchPath({ path: routePath, end: true }, pathname ?? "")) return false;
  } else if (trim(pathname ?? "") !== trim(routePath)) return false;

  const actual = new URLSearchParams(search ?? "");
  for (const [name, value] of new URLSearchParams(routeQuery)) {
    if (actual.get(name) !== value) return false;
  }

  return true;
}

function matchesAutoStart(autoStart, pathname, search) {
  if (!matchesRoute(pathname, search, autoStart.route)) return false;
  if (!autoStart.numericParams?.length) return true;

  const match = matchPath({ path: autoStart.route.split("?")[0], end: true }, pathname ?? "");
  return autoStart.numericParams.every((name) => /^\d+$/.test(match?.params[name] ?? ""));
}

/**
 * Pasos visibles para el usuario actual (permisos, dispositivo y versión
 * incremental `since`). Preserva la herencia de `route` antes de filtrar.
 */
export function resolveSteps(tour, { can, isDesktop, sinceVersion = null }) {
  let route = tour.autoStart?.route;

  return tour.steps
    .map((step) => {
      route = step.route ?? route;
      return { step, route };
    })
    .filter(({ step }) => can(step) && (sinceVersion === null || (step.since ?? 1) > sinceVersion))
    .map(({ step, route: effective }) => {
      const { target } = step;
      const resolved =
        target && typeof target === "object"
          ? isDesktop
            ? target.desktop
            : target.mobile
          : (target ?? null);
      return { ...step, target: resolved, ...(effective && { route: effective }) };
    })
    .filter((step) => step.target !== undefined);
}

export const hasVisibleSteps = (tour, ctx) => resolveSteps(tour, ctx).length > 0;

export function seenOlderVersion(tour, seen) {
  const version = seen?.[tour.key]?.version;
  return version !== undefined && version < tour.version ? version : null;
}

export function isTourDue(tour, seen, { can, isDesktop, user } = {}) {
  const version = seen?.[tour.key]?.version;
  if (version !== undefined && version >= tour.version) return false;
  if (!can(tour)) return false;
  if (typeof tour.visible === "function" && !tour.visible(user)) return false;

  return hasVisibleSteps(tour, { can, isDesktop, sinceVersion: seenOlderVersion(tour, seen) });
}

/**
 * Elige a lo sumo una guía automática para la URL actual:
 * bienvenida > screen; ruta exacta > patrón con parámetros; luego orden de registro.
 */
export function pickAutoTour(tours, { seen, can, isDesktop, user, pathname, search }) {
  const ctx = { can, isDesktop, user };

  const candidates = tours.filter(
    (tour) => tour.autoStart && matchesAutoStart(tour.autoStart, pathname, search) && isTourDue(tour, seen, ctx),
  );
  if (candidates.length === 0) return null;

  const rank = (tour) => KIND_PRIORITY[tour.kind] * 2 + (hasParams(tour.autoStart.route) ? 1 : 0);
  return candidates.reduce((best, tour) => (rank(tour) < rank(best) ? tour : best));
}
