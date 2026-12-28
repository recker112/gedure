/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  ESTADO_IMPORTACION_META,
  TIPO_BY_VALUE,
  formatHistorialResumen,
} from "./importarMeta";

/**
 * Tabla de escritorio para el historial de importaciones masivas.
 */
export default function ImportacionesTable({ items, onOpen }) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Historial de importaciones"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left",
          "& th": {
            px: 1.5,
            py: 1.25,
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "text.secondary",
            borderBottom: 1,
            borderColor: "text.primary",
            whiteSpace: "nowrap",
          },
          "& td": {
            px: 1.5,
            py: 1.5,
            borderBottom: 1,
            borderColor: "divider",
            verticalAlign: "middle",
          },
        }}
      >
        <thead>
          <tr>
            <th scope="col">Archivo</th>
            <th scope="col">Tipo</th>
            <th scope="col">Fecha</th>
            <th scope="col">Subido por</th>
            <th scope="col">Resumen</th>
            <th scope="col" style={{ textAlign: "right" }}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const estadoMeta = ESTADO_IMPORTACION_META[item.estado] ?? {
              label: item.estado,
              color: "default",
            };
            const tipoLabel = TIPO_BY_VALUE[item.tipo]?.label ?? item.tipo;

            return (
              <Box
                key={item.id}
                component="tr"
                onClick={() => onOpen(item)}
                sx={{
                  cursor: "pointer",
                  transition: "background-color 0.15s ease",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <td>
                  <ButtonBase
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(item);
                    }}
                    sx={{
                      textAlign: "left",
                      display: "block",
                      fontWeight: 600,
                      fontSize: 14,
                      color: "text.primary",
                    }}
                  >
                    {item.nombre_original}
                  </ButtonBase>
                </td>
                <td>
                  <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                    {tipoLabel}
                  </Typography>
                </td>
                <td>
                  <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                    {formatDateTime(item.created_at)}
                  </Typography>
                </td>
                <td>
                  <Typography variant="body2" color="textSecondary" sx={{ whiteSpace: "nowrap" }}>
                    {item.user?.name ?? "Sistema"}
                  </Typography>
                </td>
                <td>
                  <Typography
                    variant="body2"
                    color={item.estado === "fallida" ? "error" : "textSecondary"}
                    sx={{ maxWidth: 260 }}
                    noWrap
                  >
                    {formatHistorialResumen(item)}
                  </Typography>
                </td>
                <td style={{ textAlign: "right" }}>
                  <Chip
                    size="small"
                    label={estadoMeta.label}
                    color={estadoMeta.color}
                    variant="outlined"
                  />
                </td>
              </Box>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
