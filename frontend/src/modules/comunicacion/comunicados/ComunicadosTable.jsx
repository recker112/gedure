/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

/**
 * Components
 */
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  AUDIENCIA_LABELS,
  ESTADO_COMUNICADO_META,
  PRIORIDAD_COMUNICADO_META,
} from "../comunicacionLabels";

/**
 * Listado editorial de comunicados (sin caja/Paper, cabecera en versalitas).
 */
export default function ComunicadosTable({
  items,
  canUpdate,
  canDestroy,
  onEdit,
  onLecturas,
  onConfirmAction,
}) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de comunicados"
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
            <th scope="col">Título</th>
            <th scope="col">Audiencia</th>
            <th scope="col">Prioridad</th>
            <th scope="col">Estado</th>
            <th scope="col">Lecturas</th>
            <th scope="col" style={{ textAlign: "right" }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const pMeta = PRIORIDAD_COMUNICADO_META[item.prioridad] ?? { label: item.prioridad, color: "default" };
            const eMeta = ESTADO_COMUNICADO_META[item.estado] ?? { label: item.estado, color: "default" };
            return (
              <tr key={item.id}>
                <td style={{ minWidth: 200 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {item.titulo}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {item.publicado_at ? formatDateTime(item.publicado_at) : formatDateTime(item.created_at)}
                  </Typography>
                </td>
                <td>
                  <Typography variant="caption" color="textSecondary">
                    {AUDIENCIA_LABELS[item.audiencia_tipo] ?? item.audiencia_tipo}
                  </Typography>
                </td>
                <td>
                  <Chip size="small" label={pMeta.label} color={pMeta.color} variant="outlined" />
                </td>
                <td>
                  <Chip size="small" label={eMeta.label} color={eMeta.color} />
                </td>
                <td style={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                  <Typography variant="caption">
                    {item.leidos_count} / {item.total_destinatarios}
                  </Typography>
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {item.estado === "borrador" && canUpdate && (
                    <>
                      <Tooltip title="Editar borrador">
                        <IconButton size="small" aria-label={`Editar ${item.titulo}`} onClick={() => onEdit(item)}>
                          <EditOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Publicar y enviar">
                        <IconButton
                          size="small"
                          color="primary"
                          aria-label={`Publicar ${item.titulo}`}
                          onClick={() => onConfirmAction("publicar", item)}
                        >
                          <SendOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </>
                  )}
                  {item.estado !== "borrador" && (
                    <Tooltip title="Ver lecturas">
                      <IconButton size="small" aria-label={`Lecturas de ${item.titulo}`} onClick={() => onLecturas(item)}>
                        <VisibilityOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {item.estado === "publicado" && canUpdate && (
                    <Tooltip title="Archivar">
                      <IconButton
                        size="small"
                        aria-label={`Archivar ${item.titulo}`}
                        onClick={() => onConfirmAction("archivar", item)}
                      >
                        <ArchiveOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {["borrador", "archivado"].includes(item.estado) && canDestroy && (
                    <Tooltip title="Eliminar">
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
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
