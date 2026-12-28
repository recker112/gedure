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
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

/**
 * Components
 */
import { InputHook } from "../../../../components/form/inputs/InputHook";
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useGetEstudiantesQuery, useVincularRepresentanteMutation } from "../../usuariosApi";
import { PARENTESCO_OPTIONS, fullNameOf } from "../../estudiantes/estudianteLabels";

/**
 * Formulario de alta de vínculo representante ↔ estudiante dentro de la ficha
 * de una persona (`UsuarioEstudiantesTab`).
 */
export default function VincularEstudianteForm({ usuarioId, linkedIds, disabled = false }) {
  const [searchQ, setSearchQ] = useState("");
  const [inputValue, setInputValue] = useState("");

  const methods = useForm({
    defaultValues: {
      estudiante: null,
      parentesco: "madre",
      principal: false,
    },
  });

  const selectedEst = useWatch({ control: methods.control, name: "estudiante" });

  const { data: searchData, isFetching: isSearching } = useGetEstudiantesQuery({
    q: searchQ.trim() || undefined,
    estado: "activo",
    per_page: 10,
  });

  const [vincular, { isLoading: isLinking }] = useVincularRepresentanteMutation();

  const options = (searchData?.items ?? []).filter((e) => !linkedIds.has(e.id));
  const busy = disabled || isLinking;

  const mapSetError = (field, err) => {
    methods.setError(field === "user_id" ? "estudiante" : field, err);
  };

  const onLink = async (values) => {
    if (!values.estudiante) return;
    methods.clearErrors();
    try {
      await vincular({
        estudianteId: values.estudiante.id,
        body: {
          user_id: usuarioId,
          parentesco: values.parentesco,
          principal: Boolean(values.principal),
        },
        setError: mapSetError,
      }).unwrap();
      methods.reset({ estudiante: null, parentesco: values.parentesco, principal: false });
      setInputValue("");
      setSearchQ("");
    } catch {
      // Ya notificado.
    }
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        onSubmit={methods.handleSubmit(onLink)}
        noValidate
        sx={{ borderTop: 1, borderColor: "divider", pt: 2.5 }}
      >
        <SectionLabel>Vincular estudiante</SectionLabel>
        <Stack spacing={2} sx={{ mt: 1.5 }}>
          <Controller
            name="estudiante"
            control={methods.control}
            rules={{ required: "Selecciona un estudiante." }}
            render={({ field, fieldState }) => (
              <Autocomplete
                size="small"
                options={options}
                value={field.value}
                inputValue={inputValue}
                loading={isSearching}
                filterOptions={(x) => x}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                getOptionLabel={(opt) => `${fullNameOf(opt)} (${opt.nacionalidad}-${opt.cedula})`}
                noOptionsText="Sin estudiantes disponibles"
                onChange={(_, val) => field.onChange(val)}
                onInputChange={(_, val, reason) => {
                  setInputValue(val);
                  if (reason === "input" || reason === "clear") setSearchQ(val);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    label="Buscar estudiante"
                    placeholder="Nombre, apellido o cédula…"
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  />
                )}
              />
            )}
          />

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
            <InputHook
              name="parentesco"
              select
              label="Parentesco"
              size="small"
              required
              disabled={busy}
              sx={{ minWidth: 160 }}
            >
              {PARENTESCO_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </InputHook>

            <Controller
              name="principal"
              control={methods.control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={Boolean(field.value)}
                      disabled={busy}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label="Principal"
                  sx={{ m: 0 }}
                />
              )}
            />

            <Button
              type="submit"
              variant="contained"
              size="small"
              disabled={!selectedEst || busy}
              loading={isLinking}
              sx={{ ml: { sm: "auto" } }}
            >
              Vincular
            </Button>
          </Stack>
        </Stack>
      </Box>
    </FormProvider>
  );
}
