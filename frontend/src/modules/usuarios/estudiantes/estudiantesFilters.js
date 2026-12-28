/**
 * Filtros de URL para el listado de estudiantes (`/gedure/usuarios/estudiantes`).
 * Por defecto muestra `estado = "activo"`, espejo de `GET /estudiantes` (§4.5).
 */

import { PER_PAGE_OPTIONS } from "../personas/usuariosFilters";

export const ESTUDIANTE_ESTADO_FILTER_OPTIONS = [
  { value: "activo", label: "Activos" },
  { value: "retirado", label: "Retirados" },
  { value: "egresado", label: "Egresados" },
  { value: "todos", label: "Todos" },
];

const VALID_ESTADOS = new Set(ESTUDIANTE_ESTADO_FILTER_OPTIONS.map((o) => o.value));

export const DEFAULT_ESTUDIANTE_FILTERS = {
  q: "",
  estado: "activo",
  sinRepresentante: false,
  page: 1,
  perPage: 25,
};

export function readEstudiantesFilters(searchParams) {
  const q = (searchParams.get("q") ?? "").slice(0, 100);
  const rawEstado = searchParams.get("estado") ?? DEFAULT_ESTUDIANTE_FILTERS.estado;
  const estado = VALID_ESTADOS.has(rawEstado) ? rawEstado : DEFAULT_ESTUDIANTE_FILTERS.estado;
  const sinRepresentante = searchParams.get("sin_representante") === "1";

  const rawPage = Number.parseInt(searchParams.get("page") ?? "", 10);
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : DEFAULT_ESTUDIANTE_FILTERS.page;

  const rawPerPage = Number.parseInt(searchParams.get("per_page") ?? "", 10);
  const perPage = PER_PAGE_OPTIONS.includes(rawPerPage) ? rawPerPage : DEFAULT_ESTUDIANTE_FILTERS.perPage;

  return { q, estado, sinRepresentante, page, perPage };
}

export function readSelectedEstudianteId(searchParams) {
  const raw = Number.parseInt(searchParams.get("id") ?? "", 10);
  return Number.isInteger(raw) && raw > 0 ? raw : null;
}

export function toEstudiantesQueryArgs(filters) {
  const params = {
    estado: filters.estado,
    page: filters.page,
    per_page: filters.perPage,
  };
  const q = filters.q.trim();
  if (q) params.q = q;
  if (filters.sinRepresentante) params.sin_representante = 1;
  return params;
}

export function toExportEstudiantesArgs(filters) {
  const params = { estado: filters.estado };
  const q = filters.q.trim();
  if (q) params.q = q;
  if (filters.sinRepresentante) params.sin_representante = 1;
  return params;
}

export function toEstudiantesSearchParams(filters, currentParams) {
  const next = new URLSearchParams();
  const q = filters.q.trim();

  if (q) next.set("q", q);
  if (filters.estado && filters.estado !== DEFAULT_ESTUDIANTE_FILTERS.estado) {
    next.set("estado", filters.estado);
  }
  if (filters.sinRepresentante) next.set("sin_representante", "1");
  if (filters.page > 1) next.set("page", String(filters.page));
  if (filters.perPage !== DEFAULT_ESTUDIANTE_FILTERS.perPage) {
    next.set("per_page", String(filters.perPage));
  }

  const selectedId = currentParams?.get("id");
  if (selectedId) next.set("id", selectedId);

  return next;
}

export function hasActiveEstudiantesFilters(filters) {
  return Boolean(
    filters.q.trim() ||
      filters.estado !== DEFAULT_ESTUDIANTE_FILTERS.estado ||
      filters.sinRepresentante,
  );
}
