/**
 * React
 */
import { useEffect, useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import TextField from "@mui/material/TextField";
import CloseIcon from "@mui/icons-material/Close";
import FilterAltOffOutlinedIcon from "@mui/icons-material/FilterAltOffOutlined";
import SearchIcon from "@mui/icons-material/Search";

/**
 * Module
 */
import { ESTUDIANTE_ESTADO_FILTER_OPTIONS, hasActiveEstudiantesFilters } from "../estudiantesFilters";

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Barra de búsqueda y filtros de `/gedure/usuarios/estudiantes`: búsqueda con
 * debounce (`q`), estado (`activo` por defecto) y filtro «Sin representante».
 */
export default function EstudiantesToolbar({ filters, onChange, onReset }) {
  const [searchText, setSearchText] = useState(filters.q);
  const [prevUrlQ, setPrevUrlQ] = useState(filters.q);

  if (filters.q !== prevUrlQ) {
    setPrevUrlQ(filters.q);
    setSearchText(filters.q);
  }

  useEffect(() => {
    const trimmed = searchText.trim();
    if (trimmed === filters.q.trim()) return undefined;
    const timer = setTimeout(() => {
      onChange({ q: trimmed, page: 1 });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchText, filters.q, onChange]);

  const active = hasActiveEstudiantesFilters(filters);

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(2, minmax(0, 1fr))",
          lg: "minmax(260px, 1.5fr) minmax(160px, 0.7fr) auto auto",
        },
        gap: 1.5,
        alignItems: "center",
        mb: 2.5,
      }}
    >
      <TextField
        size="small"
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
        placeholder="Buscar por nombres, apellidos o cédula…"
        slotProps={{
          input: {
            "aria-label": "Buscar estudiantes",
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" color="action" />
              </InputAdornment>
            ),
            endAdornment: searchText ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="Limpiar búsqueda"
                  onClick={() => {
                    setSearchText("");
                    onChange({ q: "", page: 1 });
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : null,
          },
        }}
        sx={{ gridColumn: { xs: "1 / -1", lg: "auto" } }}
      />

      <FormControl size="small" fullWidth>
        <InputLabel id="estudiantes-filtro-estado-label">Estado</InputLabel>
        <Select
          labelId="estudiantes-filtro-estado-label"
          label="Estado"
          value={filters.estado}
          onChange={(event) => onChange({ estado: event.target.value, page: 1 })}
        >
          {ESTUDIANTE_ESTADO_FILTER_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControlLabel
        control={
          <Checkbox
            size="small"
            checked={filters.sinRepresentante}
            onChange={(event) => onChange({ sinRepresentante: event.target.checked, page: 1 })}
          />
        }
        label="Sin representante"
        sx={{ m: 0, whiteSpace: "nowrap" }}
      />

      {active && (
        <Button
          size="small"
          variant="text"
          startIcon={<FilterAltOffOutlinedIcon fontSize="small" />}
          onClick={onReset}
          sx={{ justifySelf: { xs: "start", lg: "end" }, whiteSpace: "nowrap" }}
        >
          Limpiar filtros
        </Button>
      )}
    </Box>
  );
}
