import {
  Box,
  Chip,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import AutorenewOutlinedIcon from "@mui/icons-material/AutorenewOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import PublishOutlinedIcon from "@mui/icons-material/PublishOutlined";
import UnpublishedOutlinedIcon from "@mui/icons-material/UnpublishedOutlined";
import { formatDateTime } from "../../../components/utils/dates";
import { ESTADO_BOLETA_META, LAPSO_HASTA_LABELS } from "../documentosLabels";

export default function BoletasTable({
  filas,
  canGenerar,
  canPublicar,
  busyId,
  onGenerar,
  onPublicar,
  onDespublicar,
  onVerPdf,
  onDescargarPdf,
}) {
  return (
    <TableContainer
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        overflowX: "auto",
      }}
    >
      <Table size="small" aria-label="Boletas de la sección">
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 56 }}>N.º</TableCell>
            <TableCell>Estudiante</TableCell>
            <TableCell>Consolidado hasta</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell>Última generación</TableCell>
            <TableCell align="right">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {filas.map((fila) => {
            const { inscripcion_id: inscId, numero_lista: num, estudiante, boleta } = fila;
            const estadoKey = boleta?.estado ?? "sin_generar";
            const meta = ESTADO_BOLETA_META[estadoKey] ?? ESTADO_BOLETA_META.sin_generar;
            const publicada = estadoKey === "publicada";
            const isBusy = busyId === inscId || (boleta && busyId === boleta.id);

            return (
              <TableRow key={inscId} hover>
                <TableCell sx={{ fontVariantNumeric: "tabular-nums", color: "text.secondary" }}>
                  {num ?? "—"}
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {estudiante.nombre_completo}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                      {estudiante.nacionalidad}-{estudiante.cedula}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  {boleta ? (
                    <Typography variant="body2">
                      {LAPSO_HASTA_LABELS[boleta.lapso_hasta] ?? `${boleta.lapso_hasta}.º lapso`}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="textSecondary">
                      —
                    </Typography>
                  )}
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                    <Chip
                      size="small"
                      label={meta.label}
                      color={meta.color}
                      variant={estadoKey === "sin_generar" ? "outlined" : "filled"}
                    />
                    {boleta?.desactualizada && (
                      <Chip size="small" label="Desactualizada" color="warning" variant="outlined" />
                    )}
                  </Stack>
                </TableCell>
                <TableCell>
                  <Typography variant="caption" color="textSecondary">
                    {boleta?.generada_at ? formatDateTime(boleta.generada_at) : "—"}
                  </Typography>
                </TableCell>
                <TableCell align="right">
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end" }}>
                    {canGenerar && (
                      <Tooltip title={boleta ? "Actualizar boleta" : "Generar boleta"}>
                        <span>
                          <IconButton
                            size="small"
                            disabled={isBusy}
                            aria-label={`${boleta ? "Actualizar" : "Generar"} boleta de ${estudiante.nombre_completo}`}
                            onClick={() => onGenerar(fila)}
                          >
                            <AutorenewOutlinedIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    )}

                    {canPublicar && boleta && (
                      <Tooltip title={publicada ? "Despublicar" : "Publicar"}>
                        <span>
                          <IconButton
                            size="small"
                            color={publicada ? "warning" : "primary"}
                            disabled={isBusy}
                            aria-label={`${publicada ? "Despublicar" : "Publicar"} boleta de ${estudiante.nombre_completo}`}
                            onClick={() => (publicada ? onDespublicar(boleta) : onPublicar(boleta))}
                          >
                            {publicada ? (
                              <UnpublishedOutlinedIcon fontSize="small" />
                            ) : (
                              <PublishOutlinedIcon fontSize="small" />
                            )}
                          </IconButton>
                        </span>
                      </Tooltip>
                    )}

                    {boleta && (
                      <>
                        <Tooltip title="Ver PDF">
                          <span>
                            <IconButton
                              size="small"
                              disabled={isBusy}
                              aria-label={`Ver PDF de ${estudiante.nombre_completo}`}
                              onClick={() => onVerPdf(boleta, estudiante)}
                            >
                              <OpenInNewOutlinedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Descargar PDF">
                          <span>
                            <IconButton
                              size="small"
                              disabled={isBusy}
                              aria-label={`Descargar PDF de ${estudiante.nombre_completo}`}
                              onClick={() => onDescargarPdf(boleta, estudiante)}
                            >
                              <FileDownloadOutlinedIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                      </>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
