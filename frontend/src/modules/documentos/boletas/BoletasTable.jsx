import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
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
    <Box sx={{ overflowX: "auto" }}>
      <Box
        component="table"
        aria-label="Boletas de la sección"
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
            <th scope="col" style={{ width: 56 }}>N.º</th>
            <th scope="col">Estudiante</th>
            <th scope="col">Consolidado hasta</th>
            <th scope="col">Estado</th>
            <th scope="col">Última generación</th>
            <th scope="col" style={{ textAlign: "right" }}>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => {
            const { inscripcion_id: inscId, numero_lista: num, estudiante, boleta } = fila;
            const estadoKey = boleta?.estado ?? "sin_generar";
            const meta = ESTADO_BOLETA_META[estadoKey] ?? ESTADO_BOLETA_META.sin_generar;
            const publicada = estadoKey === "publicada";
            const isBusy = busyId === inscId || (boleta && busyId === boleta.id);

            return (
              <tr key={inscId}>
                <td style={{ fontVariantNumeric: "tabular-nums" }}>
                  <Typography variant="body2" color="textSecondary" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
                    {num ?? "—"}
                  </Typography>
                </td>
                <td>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {estudiante.nombre_completo}
                  </Typography>
                  <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                    {estudiante.nacionalidad}-{estudiante.cedula}
                  </Typography>
                </td>
                <td>
                  {boleta ? (
                    <Typography variant="body2">
                      {LAPSO_HASTA_LABELS[boleta.lapso_hasta] ?? `${boleta.lapso_hasta}.º lapso`}
                    </Typography>
                  ) : (
                    <Typography variant="body2" color="textSecondary">
                      —
                    </Typography>
                  )}
                </td>
                <td>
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
                    {fila.retenida_morosidad && (
                      <Chip size="small" label="Retenida por mora" color="error" variant="outlined" />
                    )}
                  </Stack>
                </td>
                <td>
                  <Typography variant="caption" color="textSecondary">
                    {boleta?.generada_at ? formatDateTime(boleta.generada_at) : "—"}
                  </Typography>
                </td>
                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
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
                </td>
              </tr>
            );
          })}
        </tbody>
      </Box>
    </Box>
  );
}
