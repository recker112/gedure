/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

/**
 * Components
 */
import { formatDateTime } from "../../../components/utils/dates";

/**
 * Module
 */
import {
  CATEGORIA_SOPORTE_META,
  ESTADO_SOPORTE_META,
  ORIGEN_SOPORTE_META,
} from "../comunicacionLabels";

/**
 * Listado editorial de reportes de soporte y contacto (sin caja/Paper,
 * cabecera en versalitas).
 */
export default function SoporteTable({ items, onSelect }) {
  return (
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Listado de reportes de soporte"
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
            <th scope="col">Código / Asunto</th>
            <th scope="col">Remitente</th>
            <th scope="col">Origen</th>
            <th scope="col">Categoría</th>
            <th scope="col">Estado</th>
            <th scope="col" style={{ textAlign: "right" }}>Ver</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const oMeta = ORIGEN_SOPORTE_META[item.origen] ?? { label: item.origen, color: "default" };
            const cMeta = CATEGORIA_SOPORTE_META[item.categoria] ?? { label: item.categoria, color: "default" };
            const eMeta = ESTADO_SOPORTE_META[item.estado] ?? { label: item.estado, color: "default" };
            return (
              <tr key={item.id}>
                <td style={{ minWidth: 200 }}>
                  <Typography variant="caption" color="textSecondary" sx={{ display: "block", fontWeight: 600 }}>
                    {item.codigo} · {formatDateTime(item.created_at)}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                    {item.asunto}
                  </Typography>
                </td>
                <td style={{ minWidth: 150 }}>
                  <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                    {item.origen === "panel" ? item.user?.name ?? "—" : item.nombre_contacto}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                    {item.origen === "panel" ? item.user?.username : item.email_contacto}
                  </Typography>
                </td>
                <td>
                  <Chip size="small" label={oMeta.label} color={oMeta.color} variant="outlined" />
                </td>
                <td>
                  <Chip size="small" label={cMeta.label} color={cMeta.color} variant="outlined" />
                </td>
                <td>
                  <Chip size="small" label={eMeta.label} color={eMeta.color} />
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                  <Tooltip title="Ver detalle">
                    <IconButton size="small" aria-label={`Ver ${item.codigo}`} onClick={() => onSelect(item)}>
                      <VisibilityOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
