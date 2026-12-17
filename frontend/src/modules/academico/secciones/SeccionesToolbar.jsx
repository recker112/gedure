/**
 * MUI
 */
import FormControl from "@mui/material/FormControl";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";

/**
 * Module
 */
import { ESTADO_PERIODO_META } from "../academicoLabels";

/**
 * Barra de filtros de Secciones: periodo escolar (si tiene permiso de periodos),
 * plan y grado (si tiene permiso de planes) y búsqueda por código, letra o profesor.
 */
export default function SeccionesToolbar({
  periodos,
  planes,
  grados,
  canPeriodos,
  canPlanes,
  periodoId,
  planId,
  gradoId,
  search,
  onPeriodoChange,
  onPlanChange,
  onGradoChange,
  onSearchChange,
}) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" } }}>
      {canPeriodos && periodos.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 190 } }}>
          <InputLabel id="secciones-filtro-periodo">Periodo escolar</InputLabel>
          <Select
            labelId="secciones-filtro-periodo"
            label="Periodo escolar"
            value={periodoId ? String(periodoId) : ""}
            onChange={(e) => onPeriodoChange(e.target.value ? Number(e.target.value) : null)}
          >
            {periodos.map((p) => (
              <MenuItem key={p.id} value={String(p.id)}>
                {p.nombre} ({ESTADO_PERIODO_META[p.estado]?.label ?? p.estado})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      {canPlanes && planes.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 200 } }}>
          <InputLabel id="secciones-filtro-plan">Plan de estudio</InputLabel>
          <Select
            labelId="secciones-filtro-plan"
            label="Plan de estudio"
            value={planId ? String(planId) : ""}
            onChange={(e) => onPlanChange(e.target.value ? Number(e.target.value) : null)}
          >
            <MenuItem value="">Todos los planes</MenuItem>
            {planes.map((plan) => (
              <MenuItem key={plan.id} value={String(plan.id)}>
                {plan.nombre}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      {canPlanes && planId && grados.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 165 } }}>
          <InputLabel id="secciones-filtro-grado">Grado / año</InputLabel>
          <Select
            labelId="secciones-filtro-grado"
            label="Grado / año"
            value={gradoId ? String(gradoId) : ""}
            onChange={(e) => onGradoChange(e.target.value ? Number(e.target.value) : null)}
          >
            <MenuItem value="">Todos</MenuItem>
            {grados.map((grado) => (
              <MenuItem key={grado.id} value={String(grado.id)}>
                {grado.nombre}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      <TextField
        size="small"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar por código, letra o grado…"
        aria-label="Buscar secciones"
        sx={{ flex: 1, minWidth: { xs: "100%", md: 220 } }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchOutlinedIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
          },
        }}
      />
    </Stack>
  );
}
