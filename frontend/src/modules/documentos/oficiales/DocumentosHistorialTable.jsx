import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import EmptyState from "../../../components/ui/EmptyState";
import PaginationBar from "../../../components/ui/PaginationBar";
import { formatDateTime } from "../../../components/utils/dates";
import { ESTADO_LOTE_META, TIPO_DOCUMENTO_LABELS } from "../documentosLabels";

function alcanceDe(doc) {
  const parts = [];
  if (doc.seccion) {
    parts.push([doc.seccion.grado, doc.seccion.letra].filter(Boolean).join(" "));
  }
  if (doc.estudiante) {
    parts.push(`${doc.estudiante.nombre_completo} (${doc.estudiante.nacionalidad}-${doc.estudiante.cedula})`);
  }
  if (doc.periodo?.nombre) {
    parts.push(doc.periodo.nombre);
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

export default function DocumentosHistorialTable({
  items,
  meta,
  periodos,
  filters,
  downloadingId,
  onFilterChange,
  onResetFilters,
  onPageChange,
  onPerPageChange,
  onDownload,
}) {
  const hasFilters = Boolean(filters.tipo || filters.periodo_escolar_id || filters.estado);

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ alignItems: { sm: "center" }, flexWrap: "wrap" }}
      >
        <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 220 } }}>
          <InputLabel id="ofi-filtro-tipo-label">Tipo de documento</InputLabel>
          <Select
            labelId="ofi-filtro-tipo-label"
            label="Tipo de documento"
            value={filters.tipo}
            onChange={(e) => onFilterChange({ tipo: e.target.value })}
          >
            <MenuItem value="">Todos los tipos</MenuItem>
            {Object.entries(TIPO_DOCUMENTO_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {periodos.length > 0 && (
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 190 } }}>
            <InputLabel id="ofi-filtro-periodo-label">Periodo escolar</InputLabel>
            <Select
              labelId="ofi-filtro-periodo-label"
              label="Periodo escolar"
              value={filters.periodo_escolar_id}
              onChange={(e) => onFilterChange({ periodo_escolar_id: e.target.value })}
            >
              <MenuItem value="">Todos los periodos</MenuItem>
              {periodos.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>
                  {p.nombre}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 170 } }}>
          <InputLabel id="ofi-filtro-estado-label">Estado</InputLabel>
          <Select
            labelId="ofi-filtro-estado-label"
            label="Estado"
            value={filters.estado}
            onChange={(e) => onFilterChange({ estado: e.target.value })}
          >
            <MenuItem value="">Todos los estados</MenuItem>
            {Object.entries(ESTADO_LOTE_META).map(([value, cfg]) => (
              <MenuItem key={value} value={value}>
                {cfg.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {hasFilters && (
          <Button size="small" color="inherit" onClick={onResetFilters}>
            Limpiar filtros
          </Button>
        )}
      </Stack>

      {items.length === 0 ? (
        <EmptyState
          icon={DescriptionOutlinedIcon}
          title={hasFilters ? "Sin documentos para estos filtros" : "Aún no se han emitido documentos oficiales"}
          text={
            hasFilters
              ? "Prueba cambiando o limpiando los filtros del historial."
              : "Cuando emitas un Resumen Final, Notas Certificadas o una Constancia de Estudios aparecerá aquí."
          }
        />
      ) : (
        <Box>
          <Box sx={{ overflowX: "auto" }}>
            <Box
              component="table"
              aria-label="Historial de documentos oficiales"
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
                  <th scope="col">Documento</th>
                  <th scope="col">Destinatario / Alcance</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Emitido</th>
                  <th scope="col" style={{ textAlign: "right" }}>Acción</th>
                </tr>
              </thead>
              <tbody>
                {items.map((doc) => {
                  const estadoMeta = ESTADO_LOTE_META[doc.estado] ?? { label: doc.estado, color: "default" };
                  return (
                    <tr key={doc.id}>
                      <td>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {doc.tipo_label ?? TIPO_DOCUMENTO_LABELS[doc.tipo] ?? doc.tipo}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="textSecondary"
                          sx={{ fontFamily: "monospace", overflowWrap: "anywhere" }}
                        >
                          {doc.nombre_descarga}
                        </Typography>
                      </td>
                      <td>
                        <Typography variant="body2">{alcanceDe(doc)}</Typography>
                      </td>
                      <td>
                        <Chip
                          size="small"
                          label={estadoMeta.label}
                          color={estadoMeta.color}
                          variant={doc.estado === "pendiente" ? "outlined" : "filled"}
                        />
                        {doc.error && (
                          <Typography variant="caption" color="error" sx={{ display: "block", mt: 0.5 }}>
                            {doc.error}
                          </Typography>
                        )}
                      </td>
                      <td>
                        <Typography variant="caption" color="textSecondary" sx={{ display: "block", whiteSpace: "nowrap" }}>
                          {formatDateTime(doc.emitido_at ?? doc.created_at)}
                        </Typography>
                        {doc.emitido_por?.name && (
                          <Typography variant="caption" color="textSecondary">
                            {doc.emitido_por.name}
                          </Typography>
                        )}
                      </td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<FileDownloadOutlinedIcon />}
                          disabled={!doc.descargable}
                          loading={downloadingId === doc.id}
                          onClick={() => onDownload(doc)}
                        >
                          Descargar .docx
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Box>
          </Box>

          <PaginationBar
            meta={meta}
            page={filters.page}
            perPage={filters.per_page}
            perPageOptions={[20, 50, 100]}
            noun="documentos"
            selectId="oficiales-per-page"
            onPageChange={onPageChange}
            onPerPageChange={onPerPageChange}
          />
        </Box>
      )}
    </Stack>
  );
}
