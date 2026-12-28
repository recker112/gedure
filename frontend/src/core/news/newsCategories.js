/**
 * Catálogo de categorías de noticias alineado con `App\Enums\Comunicacion\CategoriaNoticia`.
 */
export const NEWS_CATEGORIES = [
  { value: "institucional", label: "Institucional", color: "primary" },
  { value: "media_tecnica", label: "Media Técnica", color: "secondary" },
  { value: "pastoral", label: "Pastoral", color: "warning" },
  { value: "academico", label: "Académico", color: "info" },
  { value: "centro_taller", label: "Centro Taller", color: "success" },
  { value: "aviso", label: "Aviso", color: "error" },
];

const CATEGORY_MAP = Object.fromEntries(NEWS_CATEGORIES.map((item) => [item.value, item]));

export function categoryLabel(categoria) {
  return CATEGORY_MAP[categoria]?.label ?? categoria ?? "Noticia";
}

export function categoryColor(categoria) {
  return CATEGORY_MAP[categoria]?.color ?? "primary";
}
