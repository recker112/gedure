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
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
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

const TITLE_ID = "nueva-deuda-panel-title";

/**
 * Module
 */
import EstudianteSearchField from "../../documentos/oficiales/EstudianteSearchField";
import {
  useGetConceptosQuery,
  useGetRepresentantesDeudaQuery,
  useStoreDeudaMutation,
} from "../finanzasApi";
import { MONEDA_LABELS, TIPO_CONCEPTO_LABELS } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

/**
 * Diálogo para registrar una deuda individual (asociada a estudiante o representante).
 */
function NuevaDeudaFormBody({ open, onClose, storeDeuda, isSaving }) {
  const can = useCanAccess();
  const canEstudiantes = can({ permission: "usuarios.estudiante.show" });
  const canBuscarRepresentantes = can({ permission: "finanzas.deuda.create" });

  const { data: conceptos = [] } = useGetConceptosQuery({ activo: "true" }, { skip: !open });

  const [representanteInput, setRepresentanteInput] = useState("");
  const [representanteSearch, setRepresentanteSearch] = useState("");

  const hoy = todayIsoDate();
  const methods = useForm({
    defaultValues: {
      estudiante: null,
      representante: null,
      concepto_id: "",
      tipo: "mensualidad",
      mes_correspondiente: hoy.slice(0, 7),
      descripcion: "",
      moneda: "USD",
      monto: "",
      descuento: "",
      motivo_ajuste: "",
      fecha_emision: hoy,
      fecha_vencimiento: hoy,
      auto_cobrar_monedero: false,
    },
  });

  const { control, handleSubmit, setValue } = methods;
  const estudiante = useWatch({ control, name: "estudiante" });
  const representante = useWatch({ control, name: "representante" });
  const tipo = useWatch({ control, name: "tipo" });
  const mesCorrespondiente = useWatch({ control, name: "mes_correspondiente" });
  const descripcion = useWatch({ control, name: "descripcion" }) ?? "";
  const monto = useWatch({ control, name: "monto" }) ?? "";
  const descuento = useWatch({ control, name: "descuento" }) ?? "";
  const motivoAjuste = useWatch({ control, name: "motivo_ajuste" }) ?? "";
  const fechaEmision = useWatch({ control, name: "fecha_emision" });
  const fechaVencimiento = useWatch({ control, name: "fecha_vencimiento" });

  const queryRepresentantes = representanteSearch.trim();
  const { data: representantes = [], isFetching: isBuscandoRepresentantes } = useGetRepresentantesDeudaQuery(
    { q: queryRepresentantes },
    {
      skip: !open || !canBuscarRepresentantes || Boolean(estudiante) || queryRepresentantes.length < 2,
    },
  );

  const handleConceptoChange = (event) => {
    const nextId = event.target.value;
    const encontrado = conceptos.find((c) => String(c.id) === String(nextId));
    if (encontrado) {
      setValue("tipo", encontrado.tipo);
      setValue("descripcion", encontrado.nombre);
      setValue("moneda", encontrado.moneda);
      setValue("monto", encontrado.monto);
    }
  };

  const hasDescuento = String(descuento).trim() !== "" && Number(String(descuento).replace(",", ".")) > 0;
  const sinDestinatario = !estudiante && !representante;
  const fechaInvalida = !fechaEmision || fechaEmision === INVALID_DATE || !fechaVencimiento || fechaVencimiento === INVALID_DATE;
  const mesInvalido = tipo === "mensualidad" && mesCorrespondiente === INVALID_DATE;

  const mapSetError = (field, err) => {
    const target = field === "estudiante_id" ? "estudiante" : field === "representante_id" ? "representante" : field;
    methods.setError(target, err);
  };

  const onValid = async (values) => {
    if (fechaInvalida || mesInvalido || sinDestinatario) return;
    methods.clearErrors();
    const body = {
      concepto_id: values.concepto_id ? Number(values.concepto_id) : null,
      estudiante_id: values.estudiante?.id ?? null,
      representante_id: !values.estudiante ? values.representante?.id ?? null : null,
      tipo: values.tipo,
      descripcion: values.descripcion.trim(),
      mes_correspondiente: values.tipo === "mensualidad" && values.mes_correspondiente ? values.mes_correspondiente : null,
      moneda: values.moneda,
      monto: String(values.monto).trim(),
      descuento: String(values.descuento).trim() || null,
      motivo_ajuste: values.motivo_ajuste.trim() || null,
      fecha_emision: values.fecha_emision,
      fecha_vencimiento: values.fecha_vencimiento,
      auto_cobrar_monedero: Boolean(values.auto_cobrar_monedero),
    };

    const res = await storeDeuda({ body, setError: mapSetError });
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
          {canEstudiantes ? (
            <Controller
              name="estudiante"
              control={control}
              render={({ field, fieldState }) => (
                <EstudianteSearchField
                  value={field.value}
                  error={fieldState.error?.message}
                  onChange={(next) => {
                    field.onChange(next);
                    if (next) {
                      setValue("representante", null);
                      setRepresentanteInput("");
                      setRepresentanteSearch("");
                    }
                  }}
                  required={false}
                  label="Estudiante (opcional si indicas representante)"
                />
              )}
            />
          ) : (
            <Alert severity="info">
              No tienes permiso para buscar estudiantes. Busca al representante responsable por nombre o cédula.
            </Alert>
          )}

          {estudiante ? (
            <Alert severity="info">
              El cargo se asignará automáticamente al representante principal de este estudiante.
            </Alert>
          ) : (
            <Controller
              name="representante"
              control={control}
              render={({ field, fieldState }) => (
                <Autocomplete
                  size="small"
                  options={representantes}
                  value={field.value}
                  inputValue={representanteInput}
                  loading={isBuscandoRepresentantes}
                  disabled={!canBuscarRepresentantes || isSaving}
                  filterOptions={(options) => options}
                  isOptionEqualToValue={(option, value) => option.id === value.id}
                  getOptionLabel={(option) => `${option.name} · ${option.username}`}
                  noOptionsText={
                    queryRepresentantes.length < 2
                      ? "Escribe al menos 2 caracteres"
                      : "No se encontraron representantes"
                  }
                  onChange={(_event, next) => field.onChange(next)}
                  onInputChange={(_event, nextInput, reason) => {
                    setRepresentanteInput(nextInput);
                    if (reason === "input" || reason === "clear") {
                      setRepresentanteSearch(nextInput);
                      if (reason === "input") field.onChange(null);
                    }
                  }}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Representante responsable"
                      placeholder="Busca por nombre o cédula…"
                      required={sinDestinatario}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />
              )}
            />
          )}

          <InputHook
            name="concepto_id"
            select
            label="Concepto (opcional)"
            size="small"
            fullWidth
            onChange={handleConceptoChange}
          >
            <MenuItem value="">Cargo libre</MenuItem>
            {conceptos.map((c) => (
              <MenuItem key={c.id} value={String(c.id)}>
                {c.nombre}
              </MenuItem>
            ))}
          </InputHook>

          <Box sx={GRID_2_SX}>
            <InputHook name="tipo" select label="Tipo" size="small" fullWidth>
              {Object.entries(TIPO_CONCEPTO_LABELS).map(([value, label]) => (
                <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </InputHook>

            {tipo === "mensualidad" && (
              <DateHook
                name="mes_correspondiente"
                label="Mes correspondiente"
                size="small"
                fullWidth
                month
              />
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
              {Object.entries(MONEDA_LABELS).map(([value, label]) => (
                <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </InputHook>

            <InputHook
              name="monto"
              label="Monto"
              size="small"
              required
              rules={{ required: "Ingresa el monto." }}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />
          </Box>

          <Box sx={GRID_2_SX}>
            <InputHook
              name="descuento"
              label="Descuento (opcional)"
              size="small"
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />
            <InputHook
              name="motivo_ajuste"
              label="Motivo del descuento"
              size="small"
              required={hasDescuento}
              disabled={!hasDescuento && !motivoAjuste}
              rules={hasDescuento ? { required: "Indica el motivo del descuento." } : undefined}
            />
          </Box>

          <Box sx={GRID_2_SX}>
            <DateHook
              name="fecha_emision"
              label="Fecha de emisión"
              size="small"
              fullWidth
              required
            />
            <DateHook
              name="fecha_vencimiento"
              label="Fecha de vencimiento"
              size="small"
              fullWidth
              required
              minDate={fechaEmision}
            />
          </Box>

          <Controller
            name="auto_cobrar_monedero"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={Boolean(field.value)}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                }
                label="Aplicar saldo disponible del monedero automáticamente"
              />
            )}
          />
        </Stack>
        <Divider />
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ justifyContent: "flex-end", flexWrap: "wrap", rowGap: 1, px: 3, py: 2, bgcolor: "background.paper", flexShrink: 0 }}
        >
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSaving || sinDestinatario || !String(descripcion).trim() || !String(monto).trim() || fechaInvalida || mesInvalido}
          >
            Crear deuda
          </Button>
        </Stack>
      </Box>
    </FormProvider>
  );
}

export default function NuevaDeudaDialog({ open, openKey = 0, onClose }) {
  const [storeDeuda, { isLoading: isSaving }] = useStoreDeudaMutation();

  return (
    <ResponsivePanel
      open={open}
      onClose={isSaving ? undefined : onClose}
      labelledBy={TITLE_ID}
      width={580}
    >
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
          Nueva deuda individual
        </Typography>
        <IconButton onClick={onClose} disabled={isSaving} aria-label="Cerrar panel" size="small">
          <CloseOutlinedIcon />
        </IconButton>
      </Box>
      <Divider />

      <NuevaDeudaFormBody
        key={openKey}
        open={open}
        onClose={onClose}
        storeDeuda={storeDeuda}
        isSaving={isSaving}
      />
    </ResponsivePanel>
  );
}
