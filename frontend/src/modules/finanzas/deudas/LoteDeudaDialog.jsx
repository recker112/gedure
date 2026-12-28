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
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import { DateHook } from "../../../components/form/inputs/DateHook";
import { InputHook } from "../../../components/form/inputs/InputHook";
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

  const [preview, setPreview] = useState(null);

  const hoy = todayIsoDate();
  const methods = useForm({
    defaultValues: {
      periodo_escolar_id: defaultPeriodoId || String(periodos.find((p) => p.estado === "activo")?.id ?? periodos[0]?.id ?? ""),
      concepto_id: "",
      tipo: "mensualidad",
      mes_correspondiente: hoy.slice(0, 7),
      descripcion: "",
      moneda: "USD",
      monto: "",
      fecha_emision: hoy,
      fecha_vencimiento: hoy,
      alcance_tipo: "periodo",
      alcance_id: "",
      nivel: "",
      omitir_becados: true,
      auto_cobrar_monedero: true,
    },
  });

  const { control, handleSubmit, setValue, getValues } = methods;
  const periodoId = useWatch({ control, name: "periodo_escolar_id" });
  const tipo = useWatch({ control, name: "tipo" });
  const mes = useWatch({ control, name: "mes_correspondiente" });
  const descripcion = useWatch({ control, name: "descripcion" }) ?? "";
  const monto = useWatch({ control, name: "monto" }) ?? "";
  const fechaEmision = useWatch({ control, name: "fecha_emision" });
  const fechaVencimiento = useWatch({ control, name: "fecha_vencimiento" });
  const alcanceTipo = useWatch({ control, name: "alcance_tipo" });
  const alcanceId = useWatch({ control, name: "alcance_id" });

  const { data: conceptos = [] } = useGetConceptosQuery({ activo: "true" }, { skip: !open });
  const { data: planes = [] } = useGetPlanesQuery(undefined, { skip: !open || !canPlanes });
  const { data: secciones = [] } = useGetSeccionesQuery(
    { periodo_escolar_id: periodoId },
    { skip: !open || !canSecciones || !periodoId },
  );

  const grados = planes.flatMap((plan) => (plan.grados ?? []).map((g) => ({ ...g, planNombre: plan.nombre })));
  const requiereAlcanceId = alcanceTipo !== "periodo";

  const handleConceptoChange = (event) => {
    const nextId = event.target.value;
    const c = conceptos.find((item) => String(item.id) === String(nextId));
    if (c) {
      setValue("tipo", c.tipo);
      setValue("descripcion", c.nombre);
      setValue("moneda", c.moneda);
      setValue("monto", c.monto);
      setValue("omitir_becados", !c.aplica_becados);
    }
  };

  const buildPayload = (values) => ({
    periodo_escolar_id: Number(values.periodo_escolar_id),
    concepto_id: values.concepto_id ? Number(values.concepto_id) : null,
    tipo: values.tipo,
    descripcion: values.descripcion.trim(),
    mes_correspondiente: values.tipo === "mensualidad" ? values.mes_correspondiente : null,
    moneda: values.moneda,
    monto: String(values.monto).trim(),
    fecha_emision: values.fecha_emision,
    fecha_vencimiento: values.fecha_vencimiento,
    alcance: {
      tipo: values.alcance_tipo,
      id: values.alcance_tipo !== "periodo" && values.alcance_id ? Number(values.alcance_id) : null,
      nivel: values.alcance_tipo === "periodo" && values.nivel ? values.nivel : null,
      omitir_becados: Boolean(values.omitir_becados),
      auto_cobrar_monedero: Boolean(values.auto_cobrar_monedero),
    },
  });

  const LOTE_ERROR_FIELDS = {
    "alcance.tipo": "alcance_tipo",
    "alcance.id": "alcance_id",
    "alcance.nivel": "nivel",
    "alcance.omitir_becados": "omitir_becados",
    "alcance.auto_cobrar_monedero": "auto_cobrar_monedero",
  };
  const mapSetError = (field, err) => methods.setError(LOTE_ERROR_FIELDS[field] ?? field, err);

  const onPreview = async (values) => {
    methods.clearErrors();
    const res = await previsualizar({ body: buildPayload(values), setError: mapSetError });
    if (!res.error && res.data?.data) setPreview(res.data.data);
  };

  const handleConfirm = async () => {
    methods.clearErrors();
    const res = await storeLote({ body: buildPayload(getValues()), setError: mapSetError });
    if (!res.error) {
      onEnqueued?.(res.data?.data ?? null);
      onClose();
    } else if (res.error?.status === 422) {
      setPreview(null);
    }
  };

  const sinDatosAlcance = requiereAlcanceId && !alcanceId;
  const fechaInvalida = !fechaEmision || fechaEmision === INVALID_DATE || !fechaVencimiento || fechaVencimiento === INVALID_DATE;
  const mesInvalido = tipo === "mensualidad" && (!mes || mes === INVALID_DATE);

  return (
    <FormProvider {...methods}>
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
          <Box component="form" id="lote-deuda-form" onSubmit={handleSubmit(onPreview)} noValidate>
            <Stack spacing={2.25} sx={{ pt: 0.5 }}>
              <Box sx={GRID_2_SX}>
                <InputHook
                  name="periodo_escolar_id"
                  select
                  label="Periodo escolar"
                  size="small"
                  fullWidth
                  required
                  onChange={() => {
                    if (alcanceTipo === "seccion") setValue("alcance_id", "");
                  }}
                >
                  {periodos.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>)}
                </InputHook>

                <InputHook
                  name="concepto_id"
                  select
                  label="Concepto (opcional)"
                  size="small"
                  fullWidth
                  onChange={handleConceptoChange}
                >
                  <MenuItem value="">Personalizado</MenuItem>
                  {conceptos.map((c) => <MenuItem key={c.id} value={String(c.id)}>{c.nombre}</MenuItem>)}
                </InputHook>
              </Box>

              <Box sx={GRID_2_SX}>
                <InputHook name="tipo" select label="Tipo" size="small" fullWidth>
                  {Object.entries(TIPO_CONCEPTO_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                </InputHook>
                {tipo === "mensualidad" && (
                  <DateHook name="mes_correspondiente" label="Mes correspondiente" size="small" fullWidth required month />
                )}
              </Box>

              <InputHook
                name="descripcion"
                label="Descripción"
                size="small"
                required
                rules={{ required: "Ingresa la descripción." }}
              />

              <Box sx={GRID_2_SX}>
                <InputHook name="moneda" select label="Moneda" size="small" fullWidth>
                  {Object.entries(MONEDA_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                </InputHook>
                <InputHook
                  name="monto"
                  label="Monto unitario"
                  size="small"
                  required
                  rules={{ required: "Ingresa el monto unitario." }}
                  slotProps={{ htmlInput: { inputMode: "decimal" } }}
                />
              </Box>

              <Box sx={GRID_2_SX}>
                <DateHook name="fecha_emision" label="Fecha de emisión" size="small" fullWidth required />
                <DateHook name="fecha_vencimiento" label="Fecha de vencimiento" size="small" fullWidth required minDate={fechaEmision} />
              </Box>

              <Box sx={GRID_2_SX}>
                <InputHook
                  name="alcance_tipo"
                  select
                  label="Alcance"
                  size="small"
                  fullWidth
                  onChange={() => setValue("alcance_id", "")}
                >
                  {Object.entries(ALCANCE_LOTE_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                </InputHook>

                {alcanceTipo === "periodo" && (
                  <InputHook name="nivel" select label="Nivel (opcional)" size="small" fullWidth>
                    <MenuItem value="">Todos los niveles</MenuItem>
                    {Object.entries(NIVEL_EDUCATIVO_LABELS).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}
                  </InputHook>
                )}

                {alcanceTipo === "plan" && (
                  <InputHook name="alcance_id" select label="Plan de estudio" size="small" fullWidth required>
                    {planes.map((p) => <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>)}
                  </InputHook>
                )}

                {alcanceTipo === "grado" && (
                  <InputHook name="alcance_id" select label="Grado" size="small" fullWidth required>
                    {grados.map((g) => <MenuItem key={g.id} value={String(g.id)}>{g.nombre} · {g.planNombre}</MenuItem>)}
                  </InputHook>
                )}

                {alcanceTipo === "seccion" && (
                  <InputHook name="alcance_id" select label="Sección" size="small" fullWidth required>
                    {secciones.map((s) => <MenuItem key={s.id} value={String(s.id)}>{s.grado?.nombre ? `${s.grado.nombre} ` : ""}«{s.letra}»</MenuItem>)}
                  </InputHook>
                )}
              </Box>

              <Stack spacing={0.5}>
                <Controller
                  name="omitir_becados"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={<Checkbox checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                      label="Omitir estudiantes becados"
                    />
                  )}
                />
                <Controller
                  name="auto_cobrar_monedero"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={<Checkbox checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                      label="Auto-cobrar desde el saldo disponible del monedero"
                    />
                  )}
                />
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
            <Button type="submit" form="lote-deuda-form" variant="contained" disabled={isBusy || !periodoId || !String(descripcion).trim() || !String(monto).trim() || sinDatosAlcance || fechaInvalida || mesInvalido}>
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
    </FormProvider>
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
