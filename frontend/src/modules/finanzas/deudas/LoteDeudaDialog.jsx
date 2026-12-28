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
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import DateInput from "../../../components/form/inputs/DateInput";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { todayIsoDate } from "../../../components/utils/dates";
import { INVALID_DATE } from "../../../components/utils/dayjs";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

const TITLE_ID = "lote-deuda-panel-title";

/**
 * Module
 */
import { useGetPlanesQuery, useGetSeccionesQuery } from "../../academico/academicoApi";
import {
  useGetConceptosQuery,
  usePrevisualizarLoteDeudaMutation,
  useStoreLoteDeudaMutation,
} from "../finanzasApi";
import {
  ALCANCE_LOTE_LABELS,
  MONEDA_LABELS,
  NIVEL_EDUCATIVO_LABELS,
  TIPO_CONCEPTO_LABELS,
  formatMonto,
} from "../finanzasLabels";

const GRID_2_SX = { display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 };
const STAT_GRID_SX = { display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 };
const STAT_SX = { p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.25, bgcolor: "background.surface", minWidth: 0 };

/**
 * Asistente de lote manual en 2 pasos: formulario y previsualización obligatoria.
 */
function LoteDeudaBody({ open, periodos, defaultPeriodoId, onClose, onEnqueued, previsualizar, storeLote, isBusy }) {
  const can = useCanAccess();
  const canPlanes = can({ permission: "academico.plan.show" });
  const canSecciones = can({ permission: "academico.seccion.show" });

  const [periodoId, setPeriodoId] = useState(
    () => defaultPeriodoId || String(periodos.find((p) => p.estado === "activo")?.id ?? periodos[0]?.id ?? ""),
  );
  const [conceptoId, setConceptoId] = useState("");
  const [tipo, setTipo] = useState("mensualidad");
  const [mes, setMes] = useState(() => todayIsoDate().slice(0, 7));
  const [descripcion, setDescripcion] = useState("");
  const [moneda, setMoneda] = useState("USD");
  const [monto, setMonto] = useState("");
  const [fechaEmision, setFechaEmision] = useState(todayIsoDate);
  const [fechaVencimiento, setFechaVencimiento] = useState(todayIsoDate);
  const [alcanceTipo, setAlcanceTipo] = useState("periodo");
  const [alcanceId, setAlcanceId] = useState("");
  const [nivel, setNivel] = useState("");
  const [omitirBecados, setOmitirBecados] = useState(true);
  const [autoCobrar, setAutoCobrar] = useState(true);
  const [preview, setPreview] = useState(null);

  const { data: conceptos = [] } = useGetConceptosQuery({ activo: "true" }, { skip: !open });
  const { data: planes = [] } = useGetPlanesQuery(undefined, { skip: !open || !canPlanes });
  const { data: secciones = [] } = useGetSeccionesQuery(
    { periodo_escolar_id: periodoId },
    { skip: !open || !canSecciones || !periodoId },
  );

  const grados = planes.flatMap((plan) => (plan.grados ?? []).map((g) => ({ ...g, planNombre: plan.nombre })));
  const requiereAlcanceId = alcanceTipo !== "periodo";

  const handleConceptoChange = (nextId) => {
    setConceptoId(nextId);
    const c = conceptos.find((item) => String(item.id) === String(nextId));
    if (c) {
      setTipo(c.tipo);
      setDescripcion(c.nombre);
      setMoneda(c.moneda);
      setMonto(c.monto);
      setOmitirBecados(!c.aplica_becados);
    }
  };

  const buildPayload = () => ({
    periodo_escolar_id: Number(periodoId),
    concepto_id: conceptoId ? Number(conceptoId) : null,
    tipo,
    descripcion: descripcion.trim(),
    mes_correspondiente: tipo === "mensualidad" ? mes : null,
    moneda,
    monto: monto.trim(),
    fecha_emision: fechaEmision,
    fecha_vencimiento: fechaVencimiento,
    alcance: {
      tipo: alcanceTipo,
      id: requiereAlcanceId && alcanceId ? Number(alcanceId) : null,
      nivel: alcanceTipo === "periodo" && nivel ? nivel : null,
      omitir_becados: omitirBecados,
      auto_cobrar_monedero: autoCobrar,
    },
  });

  const handlePreview = async (e) => {
    e.preventDefault();
    const res = await previsualizar({ body: buildPayload() });
    if (!res.error && res.data?.data) setPreview(res.data.data);
  };

  const handleConfirm = async () => {
    const res = await storeLote({ body: buildPayload() });
    if (!res.error) {
      onEnqueued?.(res.data?.data ?? null);
      onClose();
    }
  };

  const sinDatosAlcance = requiereAlcanceId && !alcanceId;
  const fechaInvalida = !fechaEmision || fechaEmision === INVALID_DATE || !fechaVencimiento || fechaVencimiento === INVALID_DATE;
  const mesInvalido = tipo === "mensualidad" && (!mes || mes === INVALID_DATE);

  return (
    <>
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
          {preview ? "Previsualización del lote" : "Generar lote manual de deudas"}
        </Typography>
        <IconButton onClick={onClose} disabled={isBusy} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <Box sx={{ p: 3, flex: 1, overflowY: "auto" }}>
        {!preview ? (
          <Box component="form" id="lote-deuda-form" onSubmit={handlePreview}>
            <Stack spacing={2.25} sx={{ pt: 0.5 }}>
              <Box sx={GRID_2_SX}>
                <FormControl size="small" fullWidth required>
                  <InputLabel id="lote-periodo-label">Periodo escolar</InputLabel>
                  <Select
                    labelId="lote-periodo-label"
                    label="Periodo escolar"
                    value={periodoId}
                    onChange={(e) => { setPeriodoId(e.target.value); if (alcanceTipo === "seccion") setAlcanceId(""); }}
                  >
                    {periodos.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>)}
                  </Select>
                </FormControl>

                <FormControl size="small" fullWidth>
                  <InputLabel id="lote-concepto-label">Concepto (opcional)</InputLabel>
                  <Select labelId="lote-concepto-label" label="Concepto (opcional)" value={conceptoId} onChange={(e) => handleConceptoChange(e.target.value)}>
                    <MenuItem value="">Personalizado</MenuItem>
                    {conceptos.map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nombre}</MenuItem>)}
                  </Select>
                </FormControl>
              </Box>

              <Box sx={GRID_2_SX}>
                <FormControl size="small" fullWidth>
                  <InputLabel id="lote-tipo-label">Tipo</InputLabel>
                  <Select labelId="lote-tipo-label" label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                    {Object.entries(TIPO_CONCEPTO_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </Select>
                </FormControl>
                {tipo === "mensualidad" && (
                  <DateInput label="Mes correspondiente" size="small" fullWidth required month value={mes} onChange={setMes} />
                )}
              </Box>

              <TextField label="Descripción" size="small" required value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />

              <Box sx={GRID_2_SX}>
                <FormControl size="small" fullWidth>
                  <InputLabel id="lote-moneda-label">Moneda</InputLabel>
                  <Select labelId="lote-moneda-label" label="Moneda" value={moneda} onChange={(e) => setMoneda(e.target.value)}>
                    {Object.entries(MONEDA_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </Select>
                </FormControl>
                <TextField label="Monto unitario" size="small" required value={monto} onChange={(e) => setMonto(e.target.value)} slotProps={{ htmlInput: { inputMode: "decimal" } }} />
              </Box>

              <Box sx={GRID_2_SX}>
                <DateInput label="Fecha de emisión" size="small" fullWidth required value={fechaEmision} onChange={setFechaEmision} />
                <DateInput label="Fecha de vencimiento" size="small" fullWidth required minDate={fechaEmision} value={fechaVencimiento} onChange={setFechaVencimiento} />
              </Box>

              <Box sx={GRID_2_SX}>
                <FormControl size="small" fullWidth>
                  <InputLabel id="lote-alcance-label">Alcance</InputLabel>
                  <Select labelId="lote-alcance-label" label="Alcance" value={alcanceTipo} onChange={(e) => { setAlcanceTipo(e.target.value); setAlcanceId(""); }}>
                    {Object.entries(ALCANCE_LOTE_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </Select>
                </FormControl>

                {alcanceTipo === "periodo" && (
                  <FormControl size="small" fullWidth>
                    <InputLabel id="lote-nivel-label">Nivel (opcional)</InputLabel>
                    <Select labelId="lote-nivel-label" label="Nivel (opcional)" value={nivel} onChange={(e) => setNivel(e.target.value)}>
                      <MenuItem value="">Todos los niveles</MenuItem>
                      {Object.entries(NIVEL_EDUCATIVO_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                    </Select>
                  </FormControl>
                )}

                {alcanceTipo === "plan" && (
                  <FormControl size="small" fullWidth required>
                    <InputLabel id="lote-plan-label">Plan de estudio</InputLabel>
                    <Select labelId="lote-plan-label" label="Plan de estudio" value={alcanceId} onChange={(e) => setAlcanceId(e.target.value)}>
                      {planes.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>)}
                    </Select>
                  </FormControl>
                )}

                {alcanceTipo === "grado" && (
                  <FormControl size="small" fullWidth required>
                    <InputLabel id="lote-grado-label">Grado</InputLabel>
                    <Select labelId="lote-grado-label" label="Grado" value={alcanceId} onChange={(e) => setAlcanceId(e.target.value)}>
                      {grados.map((g) => <MenuItem key={g.id} value={String(g.id)}>{g.nombre} · {g.planNombre}</MenuItem>)}
                    </Select>
                  </FormControl>
                )}

                {alcanceTipo === "seccion" && (
                  <FormControl size="small" fullWidth required>
                    <InputLabel id="lote-seccion-label">Sección</InputLabel>
                    <Select labelId="lote-seccion-label" label="Sección" value={alcanceId} onChange={(e) => setAlcanceId(e.target.value)}>
                      {secciones.map((s) => <MenuItem key={s.id} value={String(s.id)}>{s.grado?.nombre ? `${s.grado.nombre} ` : ""}«{s.letra}»</MenuItem>)}
                    </Select>
                  </FormControl>
                )}
              </Box>

              <Stack spacing={0.5}>
                <FormControlLabel control={<Checkbox checked={omitirBecados} onChange={(e) => setOmitirBecados(e.target.checked)} />} label="Omitir estudiantes becados" />
                <FormControlLabel control={<Checkbox checked={autoCobrar} onChange={(e) => setAutoCobrar(e.target.checked)} />} label="Auto-cobrar desde el saldo disponible del monedero" />
              </Stack>
            </Stack>
          </Box>
        ) : (
          <Stack spacing={2}>
            <Typography variant="body2" color="textSecondary">
              Revisa el impacto calculado antes de encolar la emisión masiva para <strong>{descripcion}</strong>.
            </Typography>
            <Box sx={STAT_GRID_SX}>
              <Box sx={STAT_SX}><Typography variant="caption" color="textSecondary">Objetivo</Typography><Typography variant="h6" sx={{ fontWeight: 700 }}>{preview.total_objetivo}</Typography></Box>
              <Box sx={STAT_SX}><Typography variant="caption" color="textSecondary">A crear</Typography><Typography variant="h6" sx={{ fontWeight: 700, color: "success.main" }}>{preview.a_crear}</Typography></Box>
              <Box sx={STAT_SX}><Typography variant="caption" color="textSecondary">Ya facturadas</Typography><Typography variant="h6" sx={{ fontWeight: 700 }}>{preview.ya_facturadas}</Typography></Box>
              <Box sx={STAT_SX}><Typography variant="caption" color="textSecondary">Becados omitidos</Typography><Typography variant="h6" sx={{ fontWeight: 700 }}>{preview.becados_omitidos}</Typography></Box>
              <Box sx={STAT_SX}><Typography variant="caption" color="textSecondary">Sin representante</Typography><Typography variant="h6" sx={{ fontWeight: 700, color: preview.sin_representante_principal_count > 0 ? "warning.main" : "text.primary" }}>{preview.sin_representante_principal_count}</Typography></Box>
              <Box sx={STAT_SX}><Typography variant="caption" color="textSecondary">Total estimado</Typography><Typography variant="h6" sx={{ fontWeight: 700 }}>{formatMonto(preview.monto_total_estimado, preview.moneda)}</Typography></Box>
            </Box>

            {preview.sin_representante_principal?.length > 0 && (
              <Alert severity="warning">
                Estudiantes sin representante principal (serán omitidos):{" "}
                {preview.sin_representante_principal.map((e) => e.estudiante).join(", ")}.
              </Alert>
            )}

            {preview.a_crear === 0 && (
              <Alert severity="info">No hay deudas nuevas por emitir con los criterios seleccionados.</Alert>
            )}
          </Stack>
        )}
      </Box>
      <Divider />
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
      >
        {!preview ? (
          <>
            <Button onClick={onClose} disabled={isBusy}>Cancelar</Button>
            <Button type="submit" form="lote-deuda-form" variant="contained" disabled={isBusy || !periodoId || !descripcion.trim() || !monto.trim() || sinDatosAlcance || fechaInvalida || mesInvalido}>
              Previsualizar lote
            </Button>
          </>
        ) : (
          <>
            <Button onClick={() => setPreview(null)} disabled={isBusy}>Volver a editar</Button>
            <Button variant="contained" onClick={handleConfirm} disabled={isBusy || preview.a_crear === 0}>
              Confirmar y encolar lote
            </Button>
          </>
        )}
      </Stack>
    </>
  );
}

export default function LoteDeudaDialog({ open, openKey = 0, periodos, defaultPeriodoId, onClose, onEnqueued }) {
  const [previsualizar, { isLoading: isPreviewing }] = usePrevisualizarLoteDeudaMutation();
  const [storeLote, { isLoading: isEnqueuing }] = useStoreLoteDeudaMutation();
  const isBusy = isPreviewing || isEnqueuing;

  return (
    <ResponsivePanel open={open} onClose={isBusy ? undefined : onClose} labelledBy={TITLE_ID} width={640}>
      <LoteDeudaBody
        key={openKey}
        open={open}
        periodos={periodos}
        defaultPeriodoId={defaultPeriodoId}
        onClose={onClose}
        onEnqueued={onEnqueued}
        previsualizar={previsualizar}
        storeLote={storeLote}
        isBusy={isBusy}
      />
    </ResponsivePanel>
  );
}
