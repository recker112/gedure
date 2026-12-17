/**
 * React
 */
import { useEffect, useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControl from "@mui/material/FormControl";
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
import { ESTADO_OPTIONS, ORDEN_OPTIONS, hasActiveFilters } from "../usuariosFilters";

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Barra de búsqueda y filtros de `/gedure/usuarios`.
 * Sincroniza `q` con un debounce suave hacia los parámetros de URL y ofrece
 * selectores para rol, estado y orden.
 */
export default function UsuariosToolbar({ filters, roles = [], onChange, onReset }) {
  const [searchText, setSearchText] = useState(filters.q);
  const [prevUrlQ, setPrevUrlQ] = useState(filters.q);

  // Si la URL cambia desde fuera (ej. «Limpiar filtros» o botón atrás), reflejarlo sin efecto.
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

  const active = hasActiveFilters(filters);

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          lg: "minmax(240px, 1.4fr) repeat(3, minmax(150px, 1fr)) auto",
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
        placeholder="Buscar por nombre, cédula o correo…"
        slotProps={{
          input: {
            "aria-label": "Buscar personas",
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
        <InputLabel id="usuarios-filtro-rol-label">Rol</InputLabel>
        <Select
          labelId="usuarios-filtro-rol-label"
          label="Rol"
          value={filters.rol}
          onChange={(event) => onChange({ rol: event.target.value, page: 1 })}
        >
          <MenuItem value="">Todos los roles</MenuItem>
          {roles.map((role) => (
            <MenuItem key={role.name} value={role.name}>
              {role.label}
            </MenuItem>
          ))}
          <MenuItem value="none">Sin rol</MenuItem>
        </Select>
      </FormControl>

      <FormControl size="small" fullWidth>
        <InputLabel id="usuarios-filtro-estado-label">Estado</InputLabel>
        <Select
          labelId="usuarios-filtro-estado-label"
          label="Estado"
          value={filters.estado}
          onChange={(event) => onChange({ estado: event.target.value, page: 1 })}
        >
          {ESTADO_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FormControl size="small" fullWidth>
        <InputLabel id="usuarios-filtro-orden-label">Orden</InputLabel>
        <Select
          labelId="usuarios-filtro-orden-label"
          label="Orden"
          value={filters.orden}
          onChange={(event) => onChange({ orden: event.target.value, page: 1 })}
        >
          {ORDEN_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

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
