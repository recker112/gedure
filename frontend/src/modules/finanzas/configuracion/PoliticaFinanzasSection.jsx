/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import LoadError from "../../../components/ui/LoadError";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import {
  useGetConfiguracionQuery,
  useUpdateConfiguracionMutation,
} from "../finanzasApi";
import {
  ALCANCE_BLOQUEO_LABELS,
  MESES_OPTIONS,
  MONEDA_LABELS,
} from "../finanzasLabels";

const CARD_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
  p: { xs: 2.5, sm: 3 },
  minWidth: 0,
};

const FIELD_GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function PoliticaForm({ config }) {
  const [updateConfig, { isLoading: isSaving }] = useUpdateConfiguracionMutation();
  const methods = useForm({
    defaultValues: {
      moneda_defecto: config.moneda_defecto ?? "USD",
      dia_vencimiento_mensualidad: String(config.dia_vencimiento_mensualidad ?? 5),
      generacion_mensual_activa: Boolean(config.generacion_mensual_activa),
      dia_generacion_mensual: String(config.dia_generacion_mensual ?? 1),
      meses_generacion: Array.isArray(config.meses_generacion) ? config.meses_generacion : [],
      auto_cobrar_mensualidad: Boolean(config.auto_cobrar_mensualidad),
      bloquear_boletas_por_mora: Boolean(config.bloquear_boletas_por_mora),
      dias_gracia_mora: String(config.dias_gracia_mora ?? 5),
      umbral_deudas_vencidas_bloqueo: String(config.umbral_deudas_vencidas_bloqueo ?? 1),
      bloquear_alcance: config.bloquear_alcance ?? "estudiante",
      mensaje_bloqueo_boleta: config.mensaje_bloqueo_boleta ?? "",
      permitir_transferencia_monedero: Boolean(config.permitir_transferencia_monedero),
      auto_aplicar_pagos_verificados: Boolean(config.auto_aplicar_pagos_verificados),
      conciliacion_ventana_dias: String(config.conciliacion_ventana_dias ?? 1),
      conciliacion_digitos_referencia: String(config.conciliacion_digitos_referencia ?? 6),
    },
  });

  const onValid = async (values) => {
    methods.clearErrors();
    await updateConfig({
      body: {
        moneda_defecto: values.moneda_defecto,
        dia_vencimiento_mensualidad: Number(values.dia_vencimiento_mensualidad),
        generacion_mensual_activa: Boolean(values.generacion_mensual_activa),
        dia_generacion_mensual: Number(values.dia_generacion_mensual),
        meses_generacion: values.meses_generacion.length > 0 ? values.meses_generacion : null,
        auto_cobrar_mensualidad: Boolean(values.auto_cobrar_mensualidad),
        dias_gracia_mora: Number(values.dias_gracia_mora),
        bloquear_boletas_por_mora: Boolean(values.bloquear_boletas_por_mora),
        umbral_deudas_vencidas_bloqueo: Number(values.umbral_deudas_vencidas_bloqueo),
        bloquear_alcance: values.bloquear_alcance,
        mensaje_bloqueo_boleta: values.mensaje_bloqueo_boleta.trim() || null,
        permitir_transferencia_monedero: Boolean(values.permitir_transferencia_monedero),
        auto_aplicar_pagos_verificados: Boolean(values.auto_aplicar_pagos_verificados),
        conciliacion_ventana_dias: Number(values.conciliacion_ventana_dias),
        conciliacion_digitos_referencia: Number(values.conciliacion_digitos_referencia),
      },
      setError: methods.setError,
    });
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onValid)} noValidate>
        <Stack spacing={3}>
          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 1.5 }}>Cobros y generación automática mensual</SectionLabel>
            <Stack spacing={2.5}>
              <Box sx={FIELD_GRID_SX}>
                <InputHook name="moneda_defecto" select label="Moneda por defecto" size="small" fullWidth>
                  {Object.entries(MONEDA_LABELS).map(([k, label]) => (
                    <MenuItem key={k} value={k}>{label}</MenuItem>
                  ))}
                </InputHook>
                <InputHook
                  name="dia_vencimiento_mensualidad"
                  label="Día de vencimiento mensual (1–28)"
                  type="number"
                  size="small"
                  required
                  rules={{ required: "Ingresa el día de vencimiento." }}
                  slotProps={{ htmlInput: { min: 1, max: 28 } }}
                />
              </Box>

              <Controller
                name="generacion_mensual_activa"
                control={methods.control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                    label="Activar generación automática mensual de deudas"
                  />
                )}
              />

              <Box sx={FIELD_GRID_SX}>
                <InputHook
                  name="dia_generacion_mensual"
                  label="Día de emisión automática (1–28)"
                  type="number"
                  size="small"
                  required
                  rules={{ required: "Ingresa el día de emisión." }}
                  slotProps={{ htmlInput: { min: 1, max: 28 } }}
                />
                <Controller
                  name="auto_cobrar_mensualidad"
                  control={methods.control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                      label="Auto-cobrar del monedero al emitir mensualidad"
                    />
                  )}
                />
              </Box>

              <Controller
                name="meses_generacion"
                control={methods.control}
                render={({ field }) => {
                  const selectedMeses = Array.isArray(field.value) ? field.value : [];
                  const toggleMes = (value) => {
                    const next = selectedMeses.includes(value)
                      ? selectedMeses.filter((m) => m !== value)
                      : [...selectedMeses, value].sort((a, b) => a - b);
                    field.onChange(next);
                  };
                  return (
                    <Box>
                      <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                        Meses habilitados (sin selección = todos los meses del año)
                      </Typography>
                      <Stack direction="row" spacing={0.75} sx={{ flexWrap: "wrap", rowGap: 0.75 }}>
                        {MESES_OPTIONS.map((m) => {
                          const selected = selectedMeses.includes(m.value);
                          return (
                            <Chip
                              key={m.value}
                              label={m.label}
                              aria-label={m.full}
                              clickable
                              size="small"
                              color={selected ? "primary" : "default"}
                              variant={selected ? "filled" : "outlined"}
                              onClick={() => toggleMes(m.value)}
                            />
                          );
                        })}
                      </Stack>
                    </Box>
                  );
                }}
              />
            </Stack>
          </Box>

          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 1.5 }}>Morosidad y retención de boletas</SectionLabel>
            <Stack spacing={2.5}>
              <Controller
                name="bloquear_boletas_por_mora"
                control={methods.control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                    label="Retener boletas y calificaciones cuando haya deudas vencidas"
                  />
                )}
              />

              <Box sx={FIELD_GRID_SX}>
                <InputHook
                  name="dias_gracia_mora"
                  label="Días de gracia antes de mora"
                  type="number"
                  size="small"
                  required
                  rules={{ required: "Ingresa los días de gracia." }}
                  helperText="Usa 0 para bloquear al día siguiente del vencimiento."
                  slotProps={{ htmlInput: { min: 0, max: 60 } }}
                />
                <InputHook
                  name="umbral_deudas_vencidas_bloqueo"
                  label="Umbral de deudas vencidas"
                  type="number"
                  size="small"
                  required
                  rules={{ required: "Ingresa el umbral." }}
                  helperText="1 = bloquea a partir de cualquier deuda vencida."
                  slotProps={{ htmlInput: { min: 1, max: 24 } }}
                />
              </Box>

              <InputHook name="bloquear_alcance" select label="Alcance del bloqueo" size="small" fullWidth>
                {Object.entries(ALCANCE_BLOQUEO_LABELS).map(([k, label]) => (
                  <MenuItem key={k} value={k}>{label}</MenuItem>
                ))}
              </InputHook>

              <InputHook
                name="mensaje_bloqueo_boleta"
                label="Mensaje personalizado al representante (opcional)"
                size="small"
                multiline
                minRows={2}
              />
            </Stack>
          </Box>

          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 1.5 }}>Conciliación y acreditación de pagos</SectionLabel>
            <Stack spacing={2.5}>
              <Controller
                name="auto_aplicar_pagos_verificados"
                control={methods.control}
                render={({ field }) => (
                  <FormControlLabel
                    control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                    label="Aplicar automáticamente pagos verificados a deudas abiertas por defecto"
                  />
                )}
              />
              <Typography variant="caption" color="textSecondary" sx={{ mt: -1.5 }}>
                Cada representante puede cambiar esta preferencia al reportar un pago para dejar el saldo libre en su monedero.
              </Typography>
              <Box sx={FIELD_GRID_SX}>
                <InputHook
                  name="conciliacion_ventana_dias"
                  label="Ventana de días en conciliación (± días)"
                  type="number"
                  size="small"
                  required
                  rules={{ required: "Ingresa la ventana de días." }}
                  helperText="Tolerancia entre fecha del pago y fecha bancaria (0–5)."
                  slotProps={{ htmlInput: { min: 0, max: 5 } }}
                />
                <InputHook
                  name="conciliacion_digitos_referencia"
                  select
                  label="Comparación de referencia"
                  size="small"
                  fullWidth
                >
                  <MenuItem value="0">Exacta completa</MenuItem>
                  {[4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                    <MenuItem key={n} value={String(n)}>Últimos {n} dígitos</MenuItem>
                  ))}
                </InputHook>
              </Box>
            </Stack>
          </Box>

          <Box sx={CARD_SX}>
            <SectionLabel sx={{ mb: 1.5 }}>Autoservicio de monedero</SectionLabel>
            <Controller
              name="permitir_transferencia_monedero"
              control={methods.control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Permitir transferencias de saldo entre representantes (por cédula exacta)"
                />
              )}
            />
            <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.5 }}>
              Desactivado por defecto. Al habilitarlo, el representante podrá transferir saldo a otra cuenta activa desde Mis finanzas.
            </Typography>
          </Box>

          <Box>
            <Button type="submit" variant="contained" disabled={isSaving}>
              {isSaving ? "Guardando..." : "Guardar configuración"}
            </Button>
          </Box>
        </Stack>
      </Box>
    </FormProvider>
  );
}

export default function PoliticaFinanzasSection() {
  const { data: config, isLoading, isError, refetch } = useGetConfiguracionQuery();

  if (isLoading) {
    return (
      <Stack spacing={3}>
        <Skeleton variant="rounded" height={240} />
        <Skeleton variant="rounded" height={220} />
      </Stack>
    );
  }

  if (isError || !config) {
    return <LoadError title="No se pudo cargar la configuración financiera" onRetry={refetch} />;
  }

  return <PoliticaForm key={config.updated_at ?? "init"} config={config} />;
}
