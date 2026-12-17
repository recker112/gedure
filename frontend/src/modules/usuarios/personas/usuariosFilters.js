/**
 * Filtros y paginación de `GET /usuarios` sincronizados con la URL
 * (`?q=&rol=&estado=&orden=&page=&per_page=&id=`).
 *
 * Un valor desconocido en la URL cae al valor por defecto (docs/frontend/rutas.md).
 */
export const DEFAULT_PER_PAGE = 25;
export const PER_PAGE_OPTIONS = [25, 50, 100];

export const ESTADO_OPTIONS = [
  { value: "actuales", label: "Actuales (sin bajas)" },
  { value: "activos", label: "Activos" },
  { value: "pendientes", label: "Pendientes" },
  { value: "suspendidos", label: "Suspendidos" },
  { value: "bajas", label: "Dados de baja" },
  { value: "todos", label: "Todos" },
];

export const ORDEN_OPTIONS = [
  { value: "nombre", label: "Nombre (A–Z)" },
  { value: "-last_login_at", label: "Último acceso" },
];

const VALID_ESTADOS = new Set(ESTADO_OPTIONS.map((o) => o.value));
const VALID_ORDENES = new Set(ORDEN_OPTIONS.map((o) => o.value));
const VALID_PER_PAGE = new Set(PER_PAGE_OPTIONS);

export const DEFAULT_FILTERS = {
  q: "",
  rol: "",
  estado: "actuales",
  orden: "nombre",
  page: 1,
  perPage: DEFAULT_PER_PAGE,
};

/** Lee y sanea los filtros desde `URLSearchParams`. */
export function readUsuariosFilters(searchParams) {
  const rawQ = searchParams.get("q") ?? "";
  const rawRol = (searchParams.get("rol") ?? "").trim();
  const rawEstado = searchParams.get("estado") ?? DEFAULT_FILTERS.estado;
  const rawOrden = searchParams.get("orden") ?? DEFAULT_FILTERS.orden;
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const rawPerPage = Number.parseInt(searchParams.get("per_page") ?? String(DEFAULT_PER_PAGE), 10);

  return {
    q: rawQ.slice(0, 100),
    rol: rawRol.slice(0, 50),
    estado: VALID_ESTADOS.has(rawEstado) ? rawEstado : DEFAULT_FILTERS.estado,
    orden: VALID_ORDENES.has(rawOrden) ? rawOrden : DEFAULT_FILTERS.orden,
    page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
    perPage: VALID_PER_PAGE.has(rawPerPage) ? rawPerPage : DEFAULT_PER_PAGE,
  };
}

/** Lee el id de la ficha seleccionada (`?id=`) o devuelve `null` si no es válido. */
export function readSelectedUsuarioId(searchParams) {
  const raw = searchParams.get("id");
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number.parseInt(raw, 10);
  return parsed > 0 ? parsed : null;
}

/**
 * Construye `URLSearchParams` omitiendo los valores por defecto para mantener
 * URLs limpias. Conserva `id` (y cualquier parámetro externo como `tab`) si se pasa.
 */
export function toUsuariosSearchParams(filters, currentParams) {
  const next = new URLSearchParams();
  const trimmedQ = (filters.q ?? "").trim();

  if (trimmedQ) next.set("q", trimmedQ);
  if (filters.rol) next.set("rol", filters.rol);
  if (filters.estado && filters.estado !== DEFAULT_FILTERS.estado) next.set("estado", filters.estado);
  if (filters.orden && filters.orden !== DEFAULT_FILTERS.orden) next.set("orden", filters.orden);
  if (filters.page > 1) next.set("page", String(filters.page));
  if (filters.perPage && filters.perPage !== DEFAULT_PER_PAGE) next.set("per_page", String(filters.perPage));

  if (currentParams) {
    const id = readSelectedUsuarioId(currentParams);
    if (id) next.set("id", String(id));
  }

  return next;
}

/** Convierte los filtros saneados en el objeto de argumentos para `useGetUsuariosQuery`. */
export function toUsuariosQueryArgs(filters) {
  const args = {
    estado: filters.estado,
    orden: filters.orden,
    page: filters.page,
    per_page: filters.perPage,
  };
  const trimmedQ = (filters.q ?? "").trim();
  if (trimmedQ) args.q = trimmedQ;
  if (filters.rol) args.rol = filters.rol;
  return args;
}

/** ¿Hay algún filtro distinto de los valores por defecto? */
export function hasActiveFilters(filters) {
  return Boolean(
    (filters.q ?? "").trim() ||
      filters.rol ||
      filters.estado !== DEFAULT_FILTERS.estado ||
      filters.orden !== DEFAULT_FILTERS.orden,
  );
}
