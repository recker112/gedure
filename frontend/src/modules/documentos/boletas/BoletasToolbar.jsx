import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import { ESTADO_PERIODO_META } from "../../academico/academicoLabels";

/** Filtros de periodo escolar y sección directos sobre el fondo del panel. */
export default function BoletasToolbar({
  periodos,
  periodoId,
  secciones,
  seccionId,
  onPeriodoChange,
  onSeccionChange,
}) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{ alignItems: { sm: "center" }, flexWrap: "wrap" }}
    >
      {periodos.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 220 } }}>
          <InputLabel id="boletas-periodo-label">Periodo escolar</InputLabel>
          <Select
            labelId="boletas-periodo-label"
            label="Periodo escolar"
            value={periodoId ?? ""}
            onChange={(e) => onPeriodoChange(Number(e.target.value))}
          >
            {periodos.map((p) => {
              const estado = ESTADO_PERIODO_META[p.estado]?.label ?? p.estado;
              return (
                <MenuItem key={p.id} value={p.id}>
                  {p.nombre} ({estado})
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      )}

      {secciones.length > 0 && (
        <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 280 } }}>
          <InputLabel id="boletas-seccion-label">Sección</InputLabel>
          <Select
            labelId="boletas-seccion-label"
            label="Sección"
            value={seccionId ?? ""}
            onChange={(e) => onSeccionChange(Number(e.target.value))}
          >
            {secciones.map((s) => {
              const grado = s.grado?.nombre ?? "";
              const plan = s.plan?.nombre ? ` · ${s.plan.nombre}` : "";
              return (
                <MenuItem key={s.id} value={s.id}>
                  {`${grado} ${s.letra}${plan}`.trim()}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
      )}
    </Stack>
  );
}
