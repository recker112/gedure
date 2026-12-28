/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import AddIcon from "@mui/icons-material/Add";

/**
 * Components
 */
import DateInput from "../../../components/form/inputs/DateInput";

/**
 * Module
 */
import { ESTADO_DEUDA_META, TIPO_CONCEPTO_LABELS } from "../finanzasLabels";

/**
 * Barra de filtros sin caja, selector de vista (Lista / Por estudiante) y chips activos.
 */
export default function DeudasFiltersBar({
  search,
  onSearchChange,
  estado,
  onEstadoChange,
  tipo,
  onTipoChange,
  periodoId,
  periodos,
  onPeriodoChange,
  mes,
  onMesChange,
  soloVencidas,
  onSoloVencidasChange,
  vista,
  onVistaChange,
  estudianteIdParam,
  representanteIdParam,
  loteIdParam,
  loteNombreParam,
  onRemoveFilter,
  canCreate,
  onNuevaDeuda,
}) {
  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "2fr 1.2fr 1fr 1fr 1fr",
          },
          gap: 1.5,
          alignItems: "center",
        }}
      >
        <TextField
          label="Buscar"
          size="small"
          placeholder="Estudiante, cédula, responsable o concepto…"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <FormControl size="small" fullWidth>
          <InputLabel id="deudas-estado-label">Estado</InputLabel>
          <Select
            labelId="deudas-estado-label"
            label="Estado"
            value={estado}
            onChange={(e) => onEstadoChange(e.target.value)}
          >
            <MenuItem value="abiertas">Abiertas (pendiente / parcial)</MenuItem>
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ESTADO_DEUDA_META).map(([value, meta]) => (
              <MenuItem key={value} value={value}>{meta.label}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel id="deudas-tipo-label">Tipo</InputLabel>
          <Select
            labelId="deudas-tipo-label"
            label="Tipo"
            value={tipo}
            onChange={(e) => onTipoChange(e.target.value)}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(TIPO_CONCEPTO_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>{label}</MenuItem>
            ))}
          </Select>
        </FormControl>

        {periodos.length > 0 && (
          <FormControl size="small" fullWidth>
            <InputLabel id="deudas-periodo-label">Periodo escolar</InputLabel>
            <Select
              labelId="deudas-periodo-label"
              label="Periodo escolar"
              value={periodoId}
              onChange={(e) => onPeriodoChange(e.target.value)}
            >
              <MenuItem value="">Todos</MenuItem>
              {periodos.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <DateInput
          label="Mes"
          size="small"
          fullWidth
          month
          value={mes}
          onChange={onMesChange}
        />
      </Box>

      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={soloVencidas}
                onChange={(e) => onSoloVencidasChange(e.target.checked)}
              />
            }
            label="Solo vencidas"
          />
          {loteIdParam && (
            <Chip
              size="small"
              color="primary"
              variant="outlined"
              label={`Lote: ${loteNombreParam || `#${loteIdParam}`}`}
              onDelete={() => onRemoveFilter(["lote_id", "lote_nombre"])}
            />
          )}
          {estudianteIdParam && (
            <Chip
              size="small"
              label={`Estudiante #${estudianteIdParam}`}
              onDelete={() => onRemoveFilter(["estudiante_id"])}
            />
          )}
          {representanteIdParam && (
            <Chip
              size="small"
              label={`Representante #${representanteIdParam}`}
              onDelete={() => onRemoveFilter(["representante_id"])}
            />
          )}
        </Stack>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{ alignItems: { sm: "center" } }}
        >
          <ToggleButtonGroup
            size="small"
            exclusive
            value={vista}
            onChange={(_e, next) => {
              if (next) onVistaChange(next);
            }}
            aria-label="Modo de visualización de deudas"
          >
            <ToggleButton value="lista">Lista</ToggleButton>
            <ToggleButton value="estudiante">Por estudiante</ToggleButton>
          </ToggleButtonGroup>

          {canCreate && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={onNuevaDeuda}
              sx={{ flexShrink: 0 }}
            >
              Nueva deuda
            </Button>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}
