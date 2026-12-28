/**
 * React
 */
import { useState } from "react";

/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { formatDate } from "../../../components/utils/dates";

const TITLE_ID = "conciliacion-panel-title";

/**
 * Module
 */
import {
  usePrevisualizarConciliacionMutation,
  useStoreConciliacionMutation,
} from "../finanzasApi";
import { FORMATO_ESTADO_CUENTA_LABELS, formatMonto } from "../finanzasLabels";

function ConciliacionBody({ cuentas, onClose, onEnqueued, encolar, isSaving }) {
  const [preview, setPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const methods = useForm({
    defaultValues: {
      cuenta_bancaria_id: cuentas[0] ? String(cuentas[0].id) : "",
      formato: "",
      archivo: null,
    },
  });

  const cuentaId = useWatch({ control: methods.control, name: "cuenta_bancaria_id" });
  const archivo = useWatch({ control: methods.control, name: "archivo" });

  const [previsualizar, { isLoading: isPreviewing }] = usePrevisualizarConciliacionMutation();

  const handlePrevisualizar = async () => {
    const values = methods.getValues();
    if (!values.cuenta_bancaria_id || !values.archivo) return;
    setErrorMsg("");
    methods.clearErrors();
    const res = await previsualizar({
      cuenta_bancaria_id: Number(values.cuenta_bancaria_id),
      formato: values.formato || undefined,
      archivo: values.archivo,
      setError: methods.setError,
    });
    if (res.data) setPreview(res.data);
    else setErrorMsg(res.error?.data?.msg || "No se pudo interpretar el archivo seleccionado.");
  };

  const handleConfirmar = async () => {
    const values = methods.getValues();
    if (!values.cuenta_bancaria_id || !values.archivo || !preview) return;
    methods.clearErrors();
    const res = await encolar({
      cuenta_bancaria_id: Number(values.cuenta_bancaria_id),
      formato: values.formato || undefined,
      archivo: values.archivo,
      setError: methods.setError,
    });
    if (res.data?.data) {
      onEnqueued?.(res.data.data);
      onClose();
    }
  };

  return (
    <FormProvider {...methods}>
      <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        <Stack spacing={2.5}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
            <InputHook
              name="cuenta_bancaria_id"
              select
              label="Cuenta bancaria"
              size="small"
              fullWidth
              onChange={() => setPreview(null)}
            >
              {cuentas.map((c) => (
                <MenuItem key={c.id} value={String(c.id)}>
                  {c.banco_codigo} · {c.banco_nombre}
                </MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="formato"
              select
              label="Formato del archivo"
              size="small"
              fullWidth
              onChange={() => setPreview(null)}
            >
              <MenuItem value="">Según configuración de la cuenta</MenuItem>
              {Object.entries(FORMATO_ESTADO_CUENTA_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </InputHook>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
            <Controller
              name="archivo"
              control={methods.control}
              render={({ field, fieldState }) => (
                <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                  <Button component="label" variant="outlined" startIcon={<UploadFileOutlinedIcon />}>
                    {field.value ? field.value.name : "Seleccionar archivo (.pdf, .xlsx, .xls, .csv)"}
                    <input
                      hidden
                      type="file"
                      accept=".pdf,.xlsx,.xls,.csv,.txt"
                      aria-label="Archivo de estado de cuenta"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        field.onChange(file);
                        methods.clearErrors("archivo");
                        setPreview(null);
                        setErrorMsg("");
                      }}
                    />
                  </Button>
                  {fieldState.error?.message && (
                    <Typography variant="caption" color="error">
                      {fieldState.error.message}
                    </Typography>
                  )}
                </Stack>
              )}
            />
            <Button variant="contained" disabled={!cuentaId || !archivo || isPreviewing} onClick={handlePrevisualizar}>
              {isPreviewing ? "Analizando..." : "Previsualizar"}
            </Button>
          </Stack>

          {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

          {preview && (
            <Stack spacing={2}>
              {preview.archivo_ya_cargado && (
                <Alert severity="warning">
                  Este mismo archivo ya fue cargado antes en esta cuenta. Los movimientos existentes se omitirán automáticamente.
                </Alert>
              )}

              <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", rowGap: 0.75 }}>
                <Chip size="small" variant="outlined" label={`Créditos válidos: ${preview.creditos_validos}`} />
                <Chip size="small" color="success" variant="outlined" label={`Nuevos estimados: ${preview.nuevos_estimados}`} />
                <Chip size="small" variant="outlined" label={`Duplicados: ${preview.duplicados_estimados}`} />
                {preview.filas_invalidas > 0 && (
                  <Chip size="small" color="warning" variant="outlined" label={`Filas con error: ${preview.filas_invalidas}`} />
                )}
              </Stack>

              {preview.muestra?.length > 0 && (
                <Box sx={{ overflowX: "auto", border: 1, borderColor: "divider", borderRadius: 1 }}>
                  <Box component="table" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                    <Box component="thead">
                      <Box component="tr" sx={{ borderBottom: 1, borderColor: "divider" }}>
                        <Box component="th" sx={{ p: 1 }}>Fecha</Box>
                        <Box component="th" sx={{ p: 1 }}>Referencia</Box>
                        <Box component="th" sx={{ p: 1 }}>Monto</Box>
                        <Box component="th" sx={{ p: 1 }}>Descripción</Box>
                      </Box>
                    </Box>
                    <Box component="tbody">
                      {preview.muestra.map((m, idx) => (
                        <Box component="tr" key={`${m.fila}-${idx}`} sx={{ borderBottom: 1, borderColor: "divider" }}>
                          <Box component="td" sx={{ p: 1, whiteSpace: "nowrap" }}>{formatDate(m.fecha_movimiento)}</Box>
                          <Box component="td" sx={{ p: 1, fontFamily: "monospace" }}>
                            {m.referencia}
                            {m.referencia_secundaria ? ` / ${m.referencia_secundaria}` : ""}
                          </Box>
                          <Box component="td" sx={{ p: 1, fontFamily: "monospace", whiteSpace: "nowrap" }}>{formatMonto(m.monto_ves, "VES")}</Box>
                          <Box component="td" sx={{ p: 1, color: "text.secondary" }}>
                            {m.descripcion ?? "—"}
                            {m.duplicado && <Chip size="small" label="Duplicado" sx={{ ml: 1 }} />}
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </Box>
              )}

              {preview.incidencias?.length > 0 && (
                <Alert severity="info">
                  <Typography variant="caption" sx={{ fontWeight: 600, display: "block" }}>Incidencias detectadas:</Typography>
                  {preview.incidencias.slice(0, 5).map((inc, idx) => (
                    <Typography key={idx} variant="caption" sx={{ display: "block" }}>
                      Fila {inc.fila}: {inc.motivo}
                    </Typography>
                  ))}
                </Alert>
              )}
            </Stack>
          )}
        </Stack>
      </Box>
      <Divider />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
      >
        <Button onClick={onClose} disabled={isSaving}>Cancelar</Button>
        <Button variant="contained" disabled={!preview || isSaving} onClick={handleConfirmar}>
          {isSaving ? "Encolando..." : "Confirmar conciliación"}
        </Button>
      </Stack>
    </FormProvider>
  );
}

export default function ConciliacionDialog({ open, openKey = 0, cuentas, onClose, onEnqueued }) {
  const [encolar, { isLoading: isSaving }] = useStoreConciliacionMutation();

  return (
    <ResponsivePanel open={open} onClose={isSaving ? undefined : onClose} labelledBy={TITLE_ID} width={640}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          px: 3,
          py: 2,
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Typography id={TITLE_ID} variant="h6" sx={{ fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" }}>
          Cargar estado de cuenta bancario
        </Typography>
        <IconButton onClick={onClose} disabled={isSaving} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <ConciliacionBody
        key={openKey}
        cuentas={cuentas}
        onClose={onClose}
        onEnqueued={onEnqueued}
        encolar={encolar}
        isSaving={isSaving}
      />
    </ResponsivePanel>
  );
}
