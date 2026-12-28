/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/**
 * Module
 */
import {
  ESTADO_FILA_META,
  flattenRowErrors,
  formatResultado,
  formatRowSummary,
} from "./importarMeta";

/**
 * Vista móvil en tarjetas para las filas de una importación masiva.
 */
export default function ImportacionFilasMobileList({ items, tipo }) {
  return (
    <Stack spacing={1.25}>
      {items.map((fila) => {
        const estadoMeta = ESTADO_FILA_META[fila.estado] ?? {
          label: fila.estado,
          color: "default",
        };
        const errors = flattenRowErrors(fila.errores);
        const resultadoText = formatResultado(fila.resultado);

        return (
          <Box
            key={fila.id}
            sx={{
              p: 2,
              border: 1,
              borderColor: "divider",
              borderRadius: 1.5,
              bgcolor: "background.paper",
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
                #{fila.numero}
              </Typography>
              <Chip
                size="small"
                label={estadoMeta.label}
                color={estadoMeta.color}
                variant="outlined"
              />
            </Stack>

            <Typography variant="body2" sx={{ mt: 0.75, wordBreak: "break-word" }}>
              {formatRowSummary(tipo, fila.datos)}
            </Typography>

            <Box sx={{ mt: 0.75 }}>
              {errors.length > 0 ? (
                <Stack component="ul" spacing={0.25} sx={{ m: 0, pl: 2 }}>
                  {errors.map((err, idx) => (
                    <Typography
                      key={`${err.campo}-${idx}`}
                      component="li"
                      variant="caption"
                      color="error"
                    >
                      {err.campo === "general" ? err.msg : `${err.campo}: ${err.msg}`}
                    </Typography>
                  ))}
                </Stack>
              ) : resultadoText ? (
                <Typography variant="caption" color="textSecondary">
                  {resultadoText}
                </Typography>
              ) : (
                <Typography variant="caption" color="textSecondary">
                  Sin observaciones
                </Typography>
              )}
            </Box>
          </Box>
        );
      })}
    </Stack>
  );
}
