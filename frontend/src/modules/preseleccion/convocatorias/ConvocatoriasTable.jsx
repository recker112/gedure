/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";

/**
 * Components
 */
import { formatDateRange } from "../../../components/utils/dates";

/**
 * Module
 */
import { ESTADO_CONVOCATORIA_META } from "../preseleccionLabels";

/**
 * Tabla editorial de convocatorias de preselección (sin caja/Paper).
 */
export default function ConvocatoriasTable({ items, canUpdate, onEdit, onConfirmAction }) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de convocatorias"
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
            <th scope="col">Convocatoria</th>
            <th scope="col">Vigencia</th>
            <th scope="col">Grados</th>
            <th scope="col">Solicitudes</th>
            <th scope="col">Estado</th>
            {canUpdate && (
              <th scope="col" style={{ textAlign: "right" }}>Acciones</th>
            )}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const meta = ESTADO_CONVOCATORIA_META[item.estado] ?? {
              label: item.estado_label || item.estado,
              color: "default",
            };
            const vigencia =
              item.fecha_inicio || item.fecha_fin
                ? formatDateRange(item.fecha_inicio, item.fecha_fin)
                : "Sin fecha límite";

            return (
              <tr key={item.id}>
                <td style={{ minWidth: 200 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {item.titulo}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {item.periodo_escolar?.nombre ? `Periodo ${item.periodo_escolar.nombre}` : "—"}
                  </Typography>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <Typography variant="caption" color="textSecondary">
                    {vigencia}
                  </Typography>
                </td>
                <td style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  <Typography variant="body2">{item.grados_activos_count}</Typography>
                </td>
                <td style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  <Typography variant="body2">
                    {item.total_solicitudes}
                    <Typography component="span" variant="caption" color="textSecondary">
                      {` · ${item.aceptadas_count} acept.`}
                    </Typography>
                  </Typography>
                </td>
                <td>
                  <Chip size="small" label={meta.label} color={meta.color} />
                </td>
                {canUpdate && (
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <Tooltip title="Editar convocatoria">
                      <IconButton
                        size="small"
                        aria-label={`Editar ${item.titulo}`}
                        onClick={() => onEdit(item)}
                      >
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {item.estado !== "abierta" ? (
                      <Tooltip title="Abrir convocatoria">
                        <IconButton
                          size="small"
                          color="success"
                          aria-label={`Abrir ${item.titulo}`}
                          onClick={() => onConfirmAction("abrir", item)}
                        >
                          <LockOpenOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    ) : (
                      <Tooltip title="Cerrar convocatoria">
                        <IconButton
                          size="small"
                          color="warning"
                          aria-label={`Cerrar ${item.titulo}`}
                          onClick={() => onConfirmAction("cerrar", item)}
                        >
                          <LockOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    {item.estado !== "abierta" && item.total_solicitudes === 0 && (
                      <Tooltip title="Eliminar convocatoria">
                        <IconButton
                          size="small"
                          color="error"
                          aria-label={`Eliminar ${item.titulo}`}
                          onClick={() => onConfirmAction("eliminar", item)}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
