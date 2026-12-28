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
import { useGetUsuariosQuery, useVincularRepresentanteMutation } from "../../usuariosApi";
import { PARENTESCO_OPTIONS } from "../estudianteLabels";

/**
 * Formulario de alta de vínculo estudiante ↔ representante con buscador sobre
 * personas con rol `representante`.
 */
export default function VincularRepresentanteForm({ estudianteId, linkedIds, disabled = false }) {
  const [searchQ, setSearchQ] = useState("");
  const [inputValue, setInputValue] = useState("");

  const methods = useForm({
    defaultValues: {
      representante: null,
      parentesco: "madre",
      principal: false,
    },
  });

  const selectedRep = useWatch({ control: methods.control, name: "representante" });

  const { data: candidatesData, isFetching: isSearching } = useGetUsuariosQuery({
    q: searchQ.trim() || undefined,
    rol: "representante",
    estado: "actuales",
    per_page: 10,
  });

  const [vincular, { isLoading: isLinking }] = useVincularRepresentanteMutation();

  const options = (candidatesData?.items ?? []).filter((u) => !linkedIds.has(u.id));
  const busy = disabled || isLinking;

  const mapSetError = (field, err) => {
    methods.setError(field === "user_id" ? "representante" : field, err);
  };

  const onLink = async (values) => {
    if (!values.representante) return;
    methods.clearErrors();
    try {
      await vincular({
        estudianteId,
        body: {
          user_id: values.representante.id,
          parentesco: values.parentesco,
          principal: Boolean(values.principal),
        },
        setError: mapSetError,
      }).unwrap();
      methods.reset({ representante: null, parentesco: values.parentesco, principal: false });
      setInputValue("");
      setSearchQ("");
    } catch {
      // `vincularRepresentante` ya notificó el error.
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
        <SectionLabel>Vincular representante</SectionLabel>
        <Stack spacing={2} sx={{ mt: 1.5 }}>
          <Controller
            name="representante"
            control={methods.control}
            rules={{ required: "Selecciona un representante." }}
            render={({ field, fieldState }) => (
              <Autocomplete
                size="small"
                options={options}
                value={field.value}
                inputValue={inputValue}
                loading={isSearching}
                filterOptions={(x) => x}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                getOptionLabel={(opt) => `${opt.name} (${opt.username})`}
                noOptionsText="Sin representantes disponibles"
                onChange={(_, val) => field.onChange(val)}
                onInputChange={(_, val, reason) => {
                  setInputValue(val);
                  if (reason === "input" || reason === "clear") setSearchQ(val);
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    required
                    label="Buscar representante"
                    placeholder="Nombre, cédula o correo…"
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
              disabled={!selectedRep || busy}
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
