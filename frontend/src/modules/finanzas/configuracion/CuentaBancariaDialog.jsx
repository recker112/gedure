/**
 * React Hook Form
 */
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";

/**
 * Module
 */
import { useStoreCuentaBancariaMutation, useUpdateCuentaBancariaMutation } from "../finanzasApi";
import { BANCOS_VE_OPTIONS, FORMATO_ESTADO_CUENTA_LABELS, TIPO_CUENTA_LABELS } from "../finanzasLabels";

const TITLE_ID = "cuenta-bancaria-panel-title";

const GRID_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

function CuentaBancariaFormBody({ cuenta, onClose, storeCuenta, updateCuenta, isSaving }) {
  const isEdit = Boolean(cuenta);

  const methods = useForm({
    defaultValues: {
      banco_codigo: cuenta?.banco_codigo ?? "0102",
      banco_nombre: cuenta?.banco_nombre ?? "Banco de Venezuela",
      titular: cuenta?.titular ?? "",
      rif_titular: cuenta?.rif_titular ?? "",
      acepta_transferencia: cuenta ? Boolean(cuenta.acepta_transferencia) : true,
      numero_cuenta: cuenta?.numero_cuenta ?? "",
      tipo_cuenta: cuenta?.tipo_cuenta ?? "corriente",
      acepta_pago_movil: Boolean(cuenta?.acepta_pago_movil),
      pago_movil_telefono: cuenta?.pago_movil_telefono ?? "",
      pago_movil_documento: cuenta?.pago_movil_documento ?? "",
      parser_formato: cuenta?.parser_formato ?? "bdv",
      delimitador: cuenta?.parser_config?.delimitador ?? "",
      fila_encabezado: cuenta?.parser_config?.fila_encabezado ? String(cuenta.parser_config.fila_encabezado) : "",
      codigos_credito: Array.isArray(cuenta?.parser_config?.codigos_credito)
        ? cuenta.parser_config.codigos_credito.join(", ")
        : "",
      instrucciones: cuenta?.instrucciones ?? "",
      activa: cuenta ? Boolean(cuenta.activa) : true,
    },
  });

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = methods;

  const bancoCodigo = useWatch({ control, name: "banco_codigo" });
  const aceptaTransf = useWatch({ control, name: "acepta_transferencia" });
  const aceptaPagoMovil = useWatch({ control, name: "acepta_pago_movil" });

  const handleSelectBanco = (codigo) => {
    const found = BANCOS_VE_OPTIONS.find((b) => b.codigo === codigo);
    setValue("banco_codigo", codigo);
    if (found) setValue("banco_nombre", found.nombre);
  };

  const onValid = async (values) => {
    clearErrors();

    const parserConfig = {};
    if (values.delimitador) parserConfig.delimitador = values.delimitador;
    if (values.fila_encabezado) parserConfig.fila_encabezado = Number(values.fila_encabezado);
    const codigos = values.codigos_credito
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (codigos.length > 0) parserConfig.codigos_credito = codigos;

    const body = {
      banco_codigo: values.banco_codigo.trim(),
      banco_nombre: values.banco_nombre.trim(),
      titular: values.titular.trim(),
      rif_titular: values.rif_titular.trim(),
      acepta_transferencia: Boolean(values.acepta_transferencia),
      numero_cuenta: values.acepta_transferencia ? values.numero_cuenta.trim() : null,
      tipo_cuenta: values.acepta_transferencia ? values.tipo_cuenta : null,
      acepta_pago_movil: Boolean(values.acepta_pago_movil),
      pago_movil_telefono: values.acepta_pago_movil ? values.pago_movil_telefono.trim() : null,
      pago_movil_documento: values.acepta_pago_movil ? values.pago_movil_documento.trim() : null,
      parser_formato: values.parser_formato,
      parser_config: Object.keys(parserConfig).length > 0 ? parserConfig : null,
      instrucciones: values.instrucciones.trim() || null,
      activa: Boolean(values.activa),
    };

    const res = isEdit
      ? await updateCuenta({ id: cuenta.id, body, setError })
      : await storeCuenta({ body, setError });
    if (!res.error) onClose();
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={handleSubmit(onValid)}
        noValidate
        sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
      >
        <Stack spacing={2.25} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          <TextField
            select
            size="small"
            fullWidth
            label="Banco (catálogo Sudeban)"
            value={BANCOS_VE_OPTIONS.some((b) => b.codigo === bancoCodigo) ? bancoCodigo : ""}
            onChange={(e) => handleSelectBanco(e.target.value)}
          >
            {BANCOS_VE_OPTIONS.map((b) => (
              <MenuItem key={b.codigo} value={b.codigo}>
                {b.codigo} · {b.nombre}
              </MenuItem>
            ))}
          </TextField>

          <Box sx={GRID_SX}>
            <InputHook
              name="banco_codigo"
              label="Código de banco"
              size="small"
              required
              rules={{ required: "Ingresa el código de banco." }}
            />
            <InputHook
              name="banco_nombre"
              label="Nombre del banco"
              size="small"
              required
              rules={{ required: "Ingresa el nombre del banco." }}
            />
            <InputHook
              name="titular"
              label="Titular de la cuenta"
              size="small"
              required
              rules={{ required: "Ingresa el titular." }}
            />
            <InputHook
              name="rif_titular"
              label="RIF / Documento del titular"
              size="small"
              required
              rules={{ required: "Ingresa el RIF o documento." }}
            />
          </Box>

          <Divider />

          <Stack spacing={1.5}>
            <Controller
              name="acepta_transferencia"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Acepta transferencias bancarias"
                />
              )}
            />
            {errors.acepta_transferencia && (
              <Typography variant="caption" color="error">{errors.acepta_transferencia.message}</Typography>
            )}
            {aceptaTransf && (
              <Box sx={GRID_SX}>
                <InputHook
                  name="numero_cuenta"
                  label="Número de cuenta (20 dígitos)"
                  size="small"
                  required
                  rules={{ required: "Ingresa el número de cuenta." }}
                />
                <InputHook name="tipo_cuenta" select label="Tipo de cuenta" size="small" fullWidth>
                  {Object.entries(TIPO_CUENTA_LABELS).map(([k, label]) => (
                    <MenuItem key={k} value={k}>{label}</MenuItem>
                  ))}
                </InputHook>
              </Box>
            )}

            <Controller
              name="acepta_pago_movil"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Acepta Pago Móvil"
                />
              )}
            />
            {aceptaPagoMovil && (
              <Box sx={GRID_SX}>
                <InputHook
                  name="pago_movil_telefono"
                  label="Teléfono Pago Móvil"
                  size="small"
                  required
                  rules={{ required: "Ingresa el teléfono." }}
                />
                <InputHook
                  name="pago_movil_documento"
                  label="RIF / Cédula Pago Móvil"
                  size="small"
                  required
                  rules={{ required: "Ingresa el documento." }}
                />
              </Box>
            )}
          </Stack>

          <Divider />

          <InputHook name="parser_formato" select label="Formato del estado de cuenta" size="small" fullWidth>
            {Object.entries(FORMATO_ESTADO_CUENTA_LABELS).map(([k, label]) => (
              <MenuItem key={k} value={k}>{label}</MenuItem>
            ))}
          </InputHook>

          <Typography variant="caption" color="textSecondary">
            Ajustes avanzados del lector (opcionales; déjalos vacíos para detección automática).
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
            <InputHook name="delimitador" select label="Delimitador CSV" size="small" fullWidth>
              <MenuItem value="">Automático</MenuItem>
              <MenuItem value=";">Punto y coma (;)</MenuItem>
              <MenuItem value=",">Coma (,)</MenuItem>
              <MenuItem value="|">Barra (|)</MenuItem>
            </InputHook>
            <InputHook
              name="fila_encabezado"
              label="Fila encabezado"
              type="number"
              size="small"
              slotProps={{ htmlInput: { min: 1, max: 50 } }}
            />
            <InputHook
              name="codigos_credito"
              label="Códigos crédito"
              size="small"
              placeholder="NC, DEP"
            />
          </Box>

          <InputHook
            name="instrucciones"
            label="Instrucciones para el representante (opcional)"
            size="small"
            multiline
            minRows={2}
          />

          {isEdit && (
            <Controller
              name="activa"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label="Cuenta activa (visible para reportar pagos)"
                />
              )}
            />
          )}
        </Stack>

        <Divider />
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
        >
          <Button onClick={onClose} disabled={isSaving}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={isSaving}>
            {isSaving ? "Guardando..." : isEdit ? "Guardar cambios" : "Crear cuenta"}
          </Button>
        </Stack>
      </Box>
    </FormProvider>
  );
}

export default function CuentaBancariaDialog({ open, openKey = 0, cuenta, onClose }) {
  const isEdit = Boolean(cuenta);
  const [storeCuenta, { isLoading: isCreating }] = useStoreCuentaBancariaMutation();
  const [updateCuenta, { isLoading: isUpdating }] = useUpdateCuentaBancariaMutation();
  const isSaving = isCreating || isUpdating;

  return (
    <ResponsivePanel open={open} onClose={isSaving ? undefined : onClose} labelledBy={TITLE_ID} width={600}>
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
          {isEdit ? "Editar cuenta bancaria" : "Nueva cuenta bancaria"}
        </Typography>
        <IconButton onClick={onClose} disabled={isSaving} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <CuentaBancariaFormBody
        key={openKey}
        cuenta={cuenta}
        onClose={onClose}
        storeCuenta={storeCuenta}
        updateCuenta={updateCuenta}
        isSaving={isSaving}
      />
    </ResponsivePanel>
  );
}
