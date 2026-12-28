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
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";

/**
 * Components
 */
import { formatDate } from "../../../components/utils/dates";
import { categoryLabel } from "../../../core/news/newsCategories";

/**
 * Module
 */
import { ESTADO_NOTICIA_META, VISIBILIDAD_NOTICIA_META } from "../comunicacionLabels";

/**
 * Listado editorial de noticias (sin caja/Paper, cabecera en versalitas).
 */
export default function NoticiasTable({
  items,
  canUpdate,
  canDestroy,
  onEdit,
  onConfirmAction,
}) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de noticias"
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
            <th scope="col">Categoría</th>
            <th scope="col">Visibilidad</th>
            <th scope="col">Estado</th>
            <th scope="col">Fecha</th>
            <th scope="col" style={{ textAlign: "right" }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const vMeta = VISIBILIDAD_NOTICIA_META[item.visibilidad] ?? { label: item.visibilidad, color: "default" };
            const eMeta = ESTADO_NOTICIA_META[item.estado] ?? { label: item.estado, color: "default" };
            return (
              <tr key={item.id}>
                <td style={{ minWidth: 200 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {item.titulo}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                    /{item.slug}
                  </Typography>
                </td>
                <td>{categoryLabel(item.categoria)}</td>
                <td>
                  <Chip size="small" label={vMeta.label} color={vMeta.color} variant="outlined" />
                </td>
                <td>
                  <Chip size="small" label={eMeta.label} color={eMeta.color} />
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <Typography variant="caption" color="textSecondary">
                    {formatDate(item.publicada_at ?? item.created_at)}
                  </Typography>
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  {canUpdate && (
                    <Tooltip title="Editar">
                      <IconButton size="small" aria-label={`Editar ${item.titulo}`} onClick={() => onEdit(item)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {item.estado !== "publicada" && canUpdate && (
                    <Tooltip title="Publicar">
                      <IconButton
                        size="small"
                        color="primary"
                        aria-label={`Publicar ${item.titulo}`}
                        onClick={() => onConfirmAction("publicar", item)}
                      >
                        <PublishOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                  {item.estado === "publicada" && canUpdate && (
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
                  {canDestroy && (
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
