/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

export default function ConvocatoriaCuposEditor({ planGroups, cuposMap, onToggleGrado, onChangeCupo }) {
  return (
    <Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
        Grados habilitados y cupos
      </Typography>
      <Typography variant="caption" color="textSecondary" sx={{ display: "block", mb: 1.5 }}>
        Deja el campo de cupos vacío para permitir postulaciones sin límite.
      </Typography>

      {planGroups.length === 0 ? (
        <Alert severity="info">
          No hay planes de estudio con grados disponibles para habilitar.
        </Alert>
      ) : (
        <Stack spacing={2}>
          {planGroups.map((group) => (
            <Box
              key={group.id}
              sx={{
                p: 2,
                bgcolor: "background.surface",
                border: 1,
                borderColor: "divider",
                borderRadius: 1,
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                {group.nombre}
              </Typography>
              <Stack divider={<Divider />} spacing={0}>
                {group.grados.map((grado) => {
                  const entry = cuposMap[grado.id] ?? { activo: false, cupos: "" };
                  return (
                    <Stack
                      key={grado.id}
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1.5}
                      sx={{ py: 1.25, alignItems: { sm: "center" }, justifyContent: "space-between" }}
                    >
                      <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                        <Switch
                          size="small"
                          checked={Boolean(entry.activo)}
                          slotProps={{ input: { "aria-label": `Habilitar ${grado.nombre} de ${group.nombre}` } }}
                          onChange={(e) => onToggleGrado(grado.id, e.target.checked)}
                        />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {grado.nombre}
                        </Typography>
                      </Stack>
                      <TextField
                        size="small"
                        type="number"
                        label="Cupos"
                        placeholder="Sin límite"
                        value={entry.cupos}
                        disabled={!entry.activo}
                        onChange={(e) => onChangeCupo(grado.id, e.target.value)}
                        slotProps={{ htmlInput: { min: 1, max: 1000 } }}
                        sx={{ width: { xs: "100%", sm: 130 } }}
                      />
                    </Stack>
                  );
                })}
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </Box>
  );
}
