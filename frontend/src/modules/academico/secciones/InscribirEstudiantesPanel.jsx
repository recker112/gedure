/**
 * React
 */
import { useState } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";

/**
 * Modules
 */
import { useGetEstudiantesQuery } from "../../usuarios/usuariosApi";
import { useCreateInscripcionesMutation } from "../academicoApi";
import { formatInscripcionActual } from "../academicoLabels";

const PANEL_TITLE_ID = "inscribir-estudiantes-panel-title";

function InscribirForm({ seccion, inscritosIds, onClose }) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [resultSummary, setResultSummary] = useState(null);

  const methods = useForm({ defaultValues: { fecha_inscripcion: "" } });
  const { handleSubmit } = methods;

  const { data, isLoading, isFetching } = useGetEstudiantesQuery({
    estado: "activo",
    ...(search.trim() ? { q: search.trim() } : {}),
    per_page: 50,
  });

  const [createInscripciones, { isLoading: saving }] = useCreateInscripcionesMutation();

  const estudiantes = data?.items ?? [];

  const toggleId = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const onSubmit = async (values) => {
    if (selectedIds.length === 0) return;
    const res = await createInscripciones({
      seccionId: seccion.id,
      estudiante_ids: selectedIds,
      fecha_inscripcion: values.fecha_inscripcion || undefined,
    });
    if (res.error) return;

    const failed = res.data?.data?.failed ?? [];
    const created = res.data?.data?.created ?? [];
    if (failed.length === 0) {
      onClose();
      return;
    }

    setResultSummary({ createdCount: created.length, failed });
    setSelectedIds([]);
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
      >
        <Stack spacing={2} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          <DateHook
            name="fecha_inscripcion"
            label="Fecha de inscripción (opcional)"
            helperText="Si se deja vacía, se usará la fecha actual del colegio."
            size="small"
            fullWidth
            disabled={saving}
          />

          <TextField
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar estudiante por nombre o cédula…"
            aria-label="Buscar estudiantes activos"
            fullWidth
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
          />

          {resultSummary && (
            <Alert severity={resultSummary.createdCount > 0 ? "warning" : "error"}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Inscritos: {resultSummary.createdCount} · Omitidos: {resultSummary.failed.length}
              </Typography>
              <Stack spacing={0.25} sx={{ mt: 0.75 }}>
                {resultSummary.failed.map((f) => (
                  <Typography key={f.estudiante_id} variant="caption">
                    Estudiante #{f.estudiante_id}: {f.reason}
                  </Typography>
                ))}
              </Stack>
            </Alert>
          )}

          {isLoading ? (
            <Stack spacing={1}>
              <Skeleton variant="rounded" height={48} />
              <Skeleton variant="rounded" height={48} />
              <Skeleton variant="rounded" height={48} />
            </Stack>
          ) : estudiantes.length === 0 ? (
            <Typography variant="body2" color="textSecondary" sx={{ py: 3, textAlign: "center" }}>
              No se encontraron estudiantes activos con esa búsqueda.
            </Typography>
          ) : (
            <Stack spacing={0.75} sx={{ opacity: isFetching ? 0.7 : 1 }}>
              {estudiantes.map((est) => {
                const yaEnSeccion = inscritosIds.has(est.id);
                const yaEnPeriodo = est.inscripcion_actual?.periodo_escolar_id === seccion.periodo_escolar_id;
                const bloqueado = yaEnSeccion || yaEnPeriodo;
                const checked = selectedIds.includes(est.id);
                const nombre = `${est.apellidos}, ${est.nombres}`;

                return (
                  <Box
                    key={est.id}
                    onClick={() => !bloqueado && !saving && toggleId(est.id)}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1,
                      px: 1.25,
                      py: 1,
                      border: 1,
                      borderColor: checked ? "primary.main" : "divider",
                      borderRadius: 1,
                      bgcolor: checked ? "action.selected" : "background.surface",
                      cursor: bloqueado ? "default" : "pointer",
                      opacity: bloqueado ? 0.6 : 1,
                    }}
                  >
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                      <Checkbox
                        size="small"
                        checked={checked}
                        disabled={bloqueado || saving}
                        onChange={() => toggleId(est.id)}
                        onClick={(e) => e.stopPropagation()}
                        slotProps={{ input: { "aria-label": `Seleccionar a ${nombre}` } }}
                      />
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                          {nombre}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                          {est.nacionalidad}-{est.cedula}
                        </Typography>
                      </Box>
                    </Stack>

                    {yaEnSeccion ? (
                      <Chip label="Ya en esta sección" size="small" variant="outlined" />
                    ) : yaEnPeriodo ? (
                      <Chip
                        label={formatInscripcionActual(est.inscripcion_actual)}
                        size="small"
                        color="info"
                        variant="outlined"
                      />
                    ) : null}
                  </Box>
                );
              })}
            </Stack>
          )}
        </Stack>

        <Divider />
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
          <Typography variant="caption" color="textSecondary">
            {selectedIds.length === 1 ? "1 seleccionado" : `${selectedIds.length} seleccionados`}
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button color="inherit" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" variant="contained" loading={saving} disabled={selectedIds.length === 0}>
              Inscribir
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}

/**
 * Panel lateral para inscribir uno o varios estudiantes activos en la sección.
 */
export default function InscribirEstudiantesPanel({ open, seccion, inscritosIds, onClose }) {
  return (
    <ResponsivePanel open={open} onClose={onClose} labelledBy={PANEL_TITLE_ID} width={520}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}>
        <Typography id={PANEL_TITLE_ID} variant="h6" sx={{ fontWeight: 700 }}>
          Inscribir estudiantes
        </Typography>
        <IconButton onClick={onClose} aria-label="Cerrar panel">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />
      {open && seccion && (
        <InscribirForm key={seccion.id} seccion={seccion} inscritosIds={inscritosIds} onClose={onClose} />
      )}
    </ResponsivePanel>
  );
}
