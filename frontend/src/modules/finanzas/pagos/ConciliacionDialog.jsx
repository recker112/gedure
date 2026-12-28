/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

/**
 * Components
 */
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
  const [cuentaId, setCuentaId] = useState(cuentas[0] ? String(cuentas[0].id) : "");
  const [formato, setFormato] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [preview, setPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const [previsualizar, { isLoading: isPreviewing }] = usePrevisualizarConciliacionMutation();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] ?? null;
    setArchivo(file);
    setPreview(null);
    setErrorMsg("");
  };

  const handlePrevisualizar = async () => {
    if (!cuentaId || !archivo) return;
    setErrorMsg("");
    const res = await previsualizar({
      cuenta_bancaria_id: Number(cuentaId),
      formato: formato || undefined,
      archivo,
    });
    if (res.data) setPreview(res.data);
    else setErrorMsg(res.error?.data?.msg || "No se pudo interpretar el archivo seleccionado.");
  };

  const handleConfirmar = async () => {
    if (!cuentaId || !archivo || !preview) return;
    const res = await encolar({
      cuenta_bancaria_id: Number(cuentaId),
      formato: formato || undefined,
      archivo,
    });
    if (res.data?.data) {
      onEnqueued?.(res.data.data);
      onClose();
    }
  };

  return (
    <>
      <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        <Stack spacing={2.5}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
            <FormControl size="small" fullWidth>
              <InputLabel id="conc-cuenta-label">Cuenta bancaria</InputLabel>
              <Select
                labelId="conc-cuenta-label"
                label="Cuenta bancaria"
                value={cuentaId}
                onChange={(e) => {
                  setCuentaId(e.target.value);
                  setPreview(null);
                }}
              >
                {cuentas.map((c) => (
                  <MenuItem key={c.id} value={String(c.id)}>
                    {c.banco_codigo} · {c.banco_nombre}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" fullWidth>
              <InputLabel id="conc-formato-label">Formato del archivo</InputLabel>
              <Select
                labelId="conc-formato-label"
                label="Formato del archivo"
                value={formato}
                onChange={(e) => {
                  setFormato(e.target.value);
                  setPreview(null);
                }}
              >
                <MenuItem value="">Según configuración de la cuenta</MenuItem>
                {Object.entries(FORMATO_ESTADO_CUENTA_LABELS).map(([k, label]) => (
                  <MenuItem key={k} value={k}>{label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
            <Button component="label" variant="outlined" startIcon={<UploadFileOutlinedIcon />}>
              {archivo ? archivo.name : "Seleccionar archivo (.pdf, .xlsx, .xls, .csv)"}
              <input
                hidden
                type="file"
                accept=".pdf,.xlsx,.xls,.csv,.txt"
                aria-label="Archivo de estado de cuenta"
                onChange={handleFileChange}
              />
            </Button>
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
    </>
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
