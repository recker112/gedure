/**
 * MUI
 */
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import CloseIcon from "@mui/icons-material/Close";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";

/**
 * Modules
 */
import { ESTADO_LAPSO_META, ESTADO_PERIODO_META } from "../../academico/academicoLabels";

/**
 * Barra de filtros del Hub de Notas (`/gedure/notas`): periodo escolar, lapso,
 * filtro opcional de plan y búsqueda por sección, materia o profesor.
 */
export default function NotasToolbar({
  periodos,
  periodo,
  lapsos,
  lapsoSeleccionado,
  planesDisponibles,
  planFilter,
  search,
  showSearch,
  onPeriodoChange,
  onLapsoChange,
  onPlanChange,
  onSearchChange,
  onResetFilters,
}) {
  const hasLocalFilters = Boolean(planFilter || search.trim());

  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ alignItems: { md: "center" } }}>
      <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 205 } }}>
        <InputLabel id="notas-periodo-label">Periodo escolar</InputLabel>
        <Select
          labelId="notas-periodo-label"
          label="Periodo escolar"
          value={periodo.id}
          onChange={onPeriodoChange}
        >
          {periodos.map((p) => {
            const meta = ESTADO_PERIODO_META[p.estado] ?? { label: p.estado };
            return (
              <MenuItem key={p.id} value={p.id}>
                {p.nombre} ({meta.label})
              </MenuItem>
            );
          })}
        </Select>
      </FormControl>

      {lapsos.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 205 } }}>
          <InputLabel id="notas-lapso-label">Lapso</InputLabel>
          <Select
            labelId="notas-lapso-label"
            label="Lapso"
            value={lapsoSeleccionado?.id ?? ""}
            onChange={onLapsoChange}
          >
            {lapsos.map((l) => {
              const meta = ESTADO_LAPSO_META[l.estado] ?? { label: l.estado };
              return (
                <MenuItem key={l.id} value={l.id}>
                  {l.nombre} ({meta.label})
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      )}

      {planesDisponibles.length > 1 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", md: 190 } }}>
          <InputLabel id="notas-plan-label">Plan de estudio</InputLabel>
          <Select
            labelId="notas-plan-label"
            label="Plan de estudio"
            value={planFilter}
            onChange={(e) => onPlanChange(e.target.value)}
          >
            <MenuItem value="">Todos los planes</MenuItem>
            {planesDisponibles.map((plan) => (
              <MenuItem key={plan} value={plan}>
                {plan}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      {showSearch && (
        <TextField
          size="small"
          placeholder="Buscar sección, materia o profesor…"
          aria-label="Buscar sección o materia"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          sx={{ flex: 1, minWidth: { xs: "100%", md: 220 } }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlinedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="Limpiar búsqueda" onClick={() => onSearchChange("")}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />
      )}

      {hasLocalFilters && (
        <Button
          size="small"
          variant="text"
          startIcon={<FilterAltOffOutlinedIcon fontSize="small" />}
          onClick={onResetFilters}
          sx={{ alignSelf: { xs: "flex-start", md: "center" }, whiteSpace: "nowrap" }}
        >
          Limpiar filtros
        </Button>
      )}
    </Stack>
  );
}
