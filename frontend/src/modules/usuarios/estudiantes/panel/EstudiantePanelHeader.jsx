/**
 * MUI
 */
import { Link as RouterLink } from "react-router-dom";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";

/**
 * Components
 */
import { useCanAccess } from "../../../../hooks/auth/useCanAccess";
import { initialsOf } from "../../../../hooks/auth/useSessionNav";

/**
 * Module
 */
import { formatInscripcionActual } from "../../../academico/academicoLabels";
import { ESTADO_ESTUDIANTE_BY_VALUE, fullNameOf } from "../estudianteLabels";

/**
 * Encabezado de la ficha de estudiante: avatar con iniciales, nombre completo,
 * cédula, chip de estado y botón para cerrar el panel.
 */
export default function EstudiantePanelHeader({ titleId, estudiante, onClose }) {
  const can = useCanAccess();
  const canEmitir = can({ permission: "documentos.oficial.generar" });
  const canDeudas = can({ permission: "finanzas.deuda.show" });
  const nombre = fullNameOf(estudiante);
  const estadoCfg = ESTADO_ESTUDIANTE_BY_VALUE[estudiante.estado] ?? { label: estudiante.estado, color: "default" };
  const seccionActual = formatInscripcionActual(estudiante.inscripcion_actual);

  return (
    <Box sx={{ px: 3, pt: 2.5, pb: 2, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
          <Avatar
            aria-hidden
            sx={{
              width: 44,
              height: 44,
              fontSize: 15,
              fontWeight: 700,
              bgcolor: "primary.main",
              color: "primary.contrastText",
              flexShrink: 0,
            }}
          >
            {initialsOf(nombre)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography id={titleId} variant="h6" noWrap sx={{ fontSize: 19, lineHeight: 1.25 }}>
              {nombre}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap" }}>
              <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                {estudiante.nacionalidad}-{estudiante.cedula}
              </Typography>
              <Chip size="small" label={estadoCfg.label} color={estadoCfg.color} variant="outlined" />
              {seccionActual && (
                <Chip size="small" label={seccionActual} color="primary" variant="outlined" />
              )}
            </Stack>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
          {canDeudas && (
            <Button
              component={RouterLink}
              to={`/gedure/finanzas?estudiante_id=${estudiante.id}`}
              variant="outlined"
              size="small"
              startIcon={<ReceiptLongOutlinedIcon />}
              onClick={onClose}
              sx={{ display: { xs: "none", sm: "inline-flex" } }}
            >
              Deudas
            </Button>
          )}
          {canEmitir && (
            <Button
              component={RouterLink}
              to={`/gedure/documentos/oficiales?estudiante_id=${estudiante.id}`}
              variant="outlined"
              size="small"
              startIcon={<DescriptionOutlinedIcon />}
              onClick={onClose}
              sx={{ display: { xs: "none", sm: "inline-flex" } }}
            >
              Emitir documento
            </Button>
          )}
          <IconButton size="small" aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>
    </Box>
  );
}
