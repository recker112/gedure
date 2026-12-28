/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

/**
 * Components
 */
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import { ESTADO_SOLICITUD_META } from "../preseleccionLabels";

/**
 * Tabla editorial de solicitudes de preselección (sin caja/Paper).
 */
export default function SolicitudesTable({ items, canRevisar, onOpenDetail, onDelete }) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de solicitudes de preselección"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          textAlign: "left",
          "& th": {
            px: 1.5,
            py: 1.25,
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "text.secondary",
            borderBottom: 1,
            borderColor: "text.primary",
            whiteSpace: "nowrap",
          },
          "& td": {
            px: 1.5,
            py: 1.4,
            borderBottom: 1,
            borderColor: "divider",
            verticalAlign: "middle",
          },
          "& tbody tr:hover": {
            bgcolor: "action.hover",
          },
        }}
      >
        <thead>
          <tr>
            <th scope="col">Código</th>
            <th scope="col">Aspirante</th>
            <th scope="col">Grado / mención</th>
            <th scope="col">Representante</th>
            <th scope="col">Estado</th>
            <th scope="col" style={{ textAlign: "right" }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const meta = ESTADO_SOLICITUD_META[item.estado] ?? {
              label: item.estado_label || item.estado,
              color: "default",
            };
            const gradoLabel = item.grado?.plan_estudio?.nombre
              ? `${item.grado.nombre} · ${item.grado.plan_estudio.nombre}`
              : item.grado?.nombre || "—";

            return (
              <tr key={item.id}>
                <td style={{ whiteSpace: "nowrap" }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {item.codigo}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {formatDateTime(item.created_at)}
                  </Typography>
                </td>
                <td style={{ minWidth: 180 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {item.aspirante_nombre_completo}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {item.aspirante_cedula ? `${item.aspirante_nacionalidad}-${item.aspirante_cedula}` : "Sin cédula"}
                  </Typography>
                </td>
                <td style={{ minWidth: 160 }}>
                  <Typography variant="caption" color="textSecondary">
                    {gradoLabel}
                  </Typography>
                </td>
                <td style={{ minWidth: 170 }}>
                  <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                    {item.representante_nombre}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {item.representante_telefono}
                  </Typography>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <Chip size="small" label={item.estado_label || meta.label} color={meta.color} />
                  {item.estado === "citado" && item.cita_at && (
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.25 }}>
                      {formatDateTime(item.cita_at)}
                    </Typography>
                  )}
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <Tooltip title="Ver expediente">
                    <IconButton
                      size="small"
                      aria-label={`Ver ${item.codigo}`}
                      onClick={() => onOpenDetail(item)}
                    >
                      <VisibilityOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  {canRevisar && item.estado !== "aceptada" && (
                    <Tooltip title="Eliminar solicitud">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Eliminar ${item.codigo}`}
                        onClick={() => onDelete(item)}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
