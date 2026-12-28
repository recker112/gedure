/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CloseOutlinedIcon from "@mui/icons-material/CloseOutlined";

/**
 * Components
 */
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

  const [bancoCodigo, setBancoCodigo] = useState(cuenta?.banco_codigo ?? "0102");
  const [bancoNombre, setBancoNombre] = useState(cuenta?.banco_nombre ?? "Banco de Venezuela");
  const [titular, setTitular] = useState(cuenta?.titular ?? "");
  const [rifTitular, setRifTitular] = useState(cuenta?.rif_titular ?? "");
  const [aceptaTransf, setAceptaTransf] = useState(cuenta ? Boolean(cuenta.acepta_transferencia) : true);
  const [numeroCuenta, setNumeroCuenta] = useState(cuenta?.numero_cuenta ?? "");
  const [tipoCuenta, setTipoCuenta] = useState(cuenta?.tipo_cuenta ?? "corriente");
  const [aceptaPagoMovil, setAceptaPagoMovil] = useState(Boolean(cuenta?.acepta_pago_movil));
  const [pmTelefono, setPmTelefono] = useState(cuenta?.pago_movil_telefono ?? "");
  const [pmDocumento, setPmDocumento] = useState(cuenta?.pago_movil_documento ?? "");
  const [parserFormato, setParserFormato] = useState(cuenta?.parser_formato ?? "bdv");
  const [instrucciones, setInstrucciones] = useState(cuenta?.instrucciones ?? "");
  const [activa, setActiva] = useState(cuenta ? Boolean(cuenta.activa) : true);
  const [delimitador, setDelimitador] = useState(cuenta?.parser_config?.delimitador ?? "");
  const [filaEncabezado, setFilaEncabezado] = useState(cuenta?.parser_config?.fila_encabezado ? String(cuenta.parser_config.fila_encabezado) : "");
  const [codigosCredito, setCodigosCredito] = useState(
    Array.isArray(cuenta?.parser_config?.codigos_credito) ? cuenta.parser_config.codigos_credito.join(", ") : "",
  );
  const [errors, setErrors] = useState({});

  const handleSelectBanco = (codigo) => {
    const found = BANCOS_VE_OPTIONS.find((b) => b.codigo === codigo);
    setBancoCodigo(codigo);
    if (found) setBancoNombre(found.nombre);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    const parserConfig = {};
    if (delimitador) parserConfig.delimitador = delimitador;
    if (filaEncabezado) parserConfig.fila_encabezado = Number(filaEncabezado);
    const codigos = codigosCredito
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (codigos.length > 0) parserConfig.codigos_credito = codigos;

    const body = {
      banco_codigo: bancoCodigo.trim(),
      banco_nombre: bancoNombre.trim(),
      titular: titular.trim(),
      rif_titular: rifTitular.trim(),
      acepta_transferencia: aceptaTransf,
      numero_cuenta: aceptaTransf ? numeroCuenta.trim() : null,
      tipo_cuenta: aceptaTransf ? tipoCuenta : null,
      acepta_pago_movil: aceptaPagoMovil,
      pago_movil_telefono: aceptaPagoMovil ? pmTelefono.trim() : null,
      pago_movil_documento: aceptaPagoMovil ? pmDocumento.trim() : null,
      parser_formato: parserFormato,
      parser_config: Object.keys(parserConfig).length > 0 ? parserConfig : null,
      instrucciones: instrucciones.trim() || null,
      activa,
    };

    const setError = (field, { message }) => setErrors((prev) => ({ ...prev, [field]: message }));
    const res = isEdit
      ? await updateCuenta({ id: cuenta.id, body, setError })
      : await storeCuenta({ body, setError });
    if (!res.error) onClose();
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}
    >
        <Stack spacing={2.25} sx={{ p: 3, flex: 1, overflowY: "auto" }}>
          <FormControl size="small" fullWidth>
            <InputLabel id="cuenta-banco-select">Banco (catálogo Sudeban)</InputLabel>
            <Select
              labelId="cuenta-banco-select"
              label="Banco (catálogo Sudeban)"
              value={BANCOS_VE_OPTIONS.some((b) => b.codigo === bancoCodigo) ? bancoCodigo : ""}
              onChange={(e) => handleSelectBanco(e.target.value)}
            >
              {BANCOS_VE_OPTIONS.map((b) => (
                <MenuItem key={b.codigo} value={b.codigo}>
                  {b.codigo} · {b.nombre}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Box sx={GRID_SX}>
            <TextField
              label="Código de banco"
              size="small"
              required
              value={bancoCodigo}
              onChange={(e) => setBancoCodigo(e.target.value)}
              error={Boolean(errors.banco_codigo)}
              helperText={errors.banco_codigo}
            />
            <TextField
              label="Nombre del banco"
              size="small"
              required
              value={bancoNombre}
              onChange={(e) => setBancoNombre(e.target.value)}
              error={Boolean(errors.banco_nombre)}
              helperText={errors.banco_nombre}
            />
            <TextField
              label="Titular de la cuenta"
              size="small"
              required
              value={titular}
              onChange={(e) => setTitular(e.target.value)}
              error={Boolean(errors.titular)}
              helperText={errors.titular}
            />
            <TextField
              label="RIF / Documento del titular"
              size="small"
              required
              value={rifTitular}
              onChange={(e) => setRifTitular(e.target.value)}
              error={Boolean(errors.rif_titular)}
              helperText={errors.rif_titular}
            />
          </Box>

          <Divider />

          <Stack spacing={1.5}>
            <FormControlLabel
              control={<Switch checked={aceptaTransf} onChange={(e) => setAceptaTransf(e.target.checked)} />}
              label="Acepta transferencias bancarias"
            />
            {errors.acepta_transferencia && (
              <Typography variant="caption" color="error">{errors.acepta_transferencia}</Typography>
            )}
            {aceptaTransf && (
              <Box sx={GRID_SX}>
                <TextField
                  label="Número de cuenta (20 dígitos)"
                  size="small"
                  required
                  value={numeroCuenta}
                  onChange={(e) => setNumeroCuenta(e.target.value)}
                  error={Boolean(errors.numero_cuenta)}
                  helperText={errors.numero_cuenta}
                />
                <FormControl size="small" fullWidth>
                  <InputLabel id="cuenta-tipo-label">Tipo de cuenta</InputLabel>
                  <Select labelId="cuenta-tipo-label" label="Tipo de cuenta" value={tipoCuenta} onChange={(e) => setTipoCuenta(e.target.value)}>
                    {Object.entries(TIPO_CUENTA_LABELS).map(([k, label]) => (
                      <MenuItem key={k} value={k}>{label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            )}

            <FormControlLabel
              control={<Switch checked={aceptaPagoMovil} onChange={(e) => setAceptaPagoMovil(e.target.checked)} />}
              label="Acepta Pago Móvil"
            />
            {aceptaPagoMovil && (
              <Box sx={GRID_SX}>
                <TextField
                  label="Teléfono Pago Móvil"
                  size="small"
                  required
                  value={pmTelefono}
                  onChange={(e) => setPmTelefono(e.target.value)}
                  error={Boolean(errors.pago_movil_telefono)}
                  helperText={errors.pago_movil_telefono}
                />
                <TextField
                  label="RIF / Cédula Pago Móvil"
                  size="small"
                  required
                  value={pmDocumento}
                  onChange={(e) => setPmDocumento(e.target.value)}
                  error={Boolean(errors.pago_movil_documento)}
                  helperText={errors.pago_movil_documento}
                />
              </Box>
            )}
          </Stack>

          <Divider />

          <FormControl size="small" fullWidth>
            <InputLabel id="cuenta-parser-label">Formato del estado de cuenta</InputLabel>
            <Select
              labelId="cuenta-parser-label"
              label="Formato del estado de cuenta"
              value={parserFormato}
              onChange={(e) => setParserFormato(e.target.value)}
            >
              {Object.entries(FORMATO_ESTADO_CUENTA_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <Typography variant="caption" color="textSecondary">
            Ajustes avanzados del lector (opcionales; déjalos vacíos para detección automática).
          </Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
            <FormControl size="small" fullWidth>
              <InputLabel id="cuenta-delim-label">Delimitador CSV</InputLabel>
              <Select labelId="cuenta-delim-label" label="Delimitador CSV" value={delimitador} onChange={(e) => setDelimitador(e.target.value)}>
                <MenuItem value="">Automático</MenuItem>
                <MenuItem value=";">Punto y coma (;)</MenuItem>
                <MenuItem value=",">Coma (,)</MenuItem>
                <MenuItem value="|">Barra (|)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label="Fila encabezado"
              type="number"
              size="small"
              value={filaEncabezado}
              onChange={(e) => setFilaEncabezado(e.target.value)}
              slotProps={{ htmlInput: { min: 1, max: 50 } }}
            />
            <TextField
              label="Códigos crédito"
              size="small"
              placeholder="NC, DEP"
              value={codigosCredito}
              onChange={(e) => setCodigosCredito(e.target.value)}
            />
          </Box>

          <TextField
            label="Instrucciones para el representante (opcional)"
            size="small"
            multiline
            minRows={2}
            value={instrucciones}
            onChange={(e) => setInstrucciones(e.target.value)}
          />

          {isEdit && (
            <FormControlLabel
              control={<Switch checked={activa} onChange={(e) => setActiva(e.target.checked)} />}
              label="Cuenta activa (visible para reportar pagos)"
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
