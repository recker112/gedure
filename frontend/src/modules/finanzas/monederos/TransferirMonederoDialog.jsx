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
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

/**
 * Components
 */
import { InputHook } from "../../../components/form/inputs/InputHook";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

const TITLE_ID = "transferir-monedero-dialog-title";

/**
 * Module
 */
import { useGetMonederosQuery, useTransferirMonederoMutation } from "../finanzasApi";
import { formatMonto } from "../finanzasLabels";

const optionLabel = (opt) =>
  opt ? `${opt.name} (${opt.username}) · ${formatMonto(opt.saldo, "USD")}` : "";

function CuentaAutocomplete({ label, value, onChange, disabled = false, open, error = null }) {
  const [search, setSearch] = useState("");
  const [inputValue, setInputValue] = useState(() => optionLabel(value));

  const { data, isFetching } = useGetMonederosQuery(
    { search: search.trim() || undefined, per_page: 10 },
    { skip: !open },
  );

  return (
    <Autocomplete
      size="small"
      options={data?.items ?? []}
      value={value}
      inputValue={inputValue}
      loading={isFetching}
      disabled={disabled}
      filterOptions={(x) => x}
      isOptionEqualToValue={(a, b) => a.user_id === b.user_id}
      getOptionLabel={optionLabel}
      noOptionsText="Sin cuentas encontradas"
      onChange={(_e, next) => onChange(next)}
      onInputChange={(_e, nextInput, reason) => {
        setInputValue(nextInput);
        if (reason === "input" || reason === "clear") setSearch(nextInput);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          required
          label={label}
          placeholder="Buscar por nombre, cédula o correo…"
          error={Boolean(error)}
          helperText={error ?? ""}
        />
      )}
    />
  );
}

/**
 * Diálogo para transferir saldo en USD entre dos monederos desde administración.
 */
function TransferirMonederoFormBody({ open, initialOrigen, onClose, transferir, isSaving }) {
  const methods = useForm({
    defaultValues: {
      origen: initialOrigen,
      destino: null,
      monto: "",
      descripcion: "",
    },
  });

  const origen = useWatch({ control: methods.control, name: "origen" });
  const destino = useWatch({ control: methods.control, name: "destino" });
  const monto = useWatch({ control: methods.control, name: "monto" }) ?? "";

  const mismaCuenta = origen && destino && origen.user_id === destino.user_id;
  const invalido = !origen || !destino || mismaCuenta || !String(monto).trim();

  const mapSetError = (field, err) => {
    const target = field === "origen_user_id" ? "origen" : field === "destino_user_id" ? "destino" : field;
    methods.setError(target, err);
  };

  const onValid = async (values) => {
    if (!values.origen || !values.destino || values.origen.user_id === values.destino.user_id) return;
    methods.clearErrors();

    const res = await transferir({
      body: {
        origen_user_id: values.origen.user_id,
        destino_user_id: values.destino.user_id,
        monto: String(values.monto).trim(),
        descripcion: values.descripcion.trim() || null,
      },
      setError: mapSetError,
    });

    if (!res.error) onClose();
  };

  return (
    <FormProvider {...methods}>
      <Box component="form" onSubmit={methods.handleSubmit(onValid)} noValidate>
        <DialogTitle id={TITLE_ID}>Transferir saldo entre monederos</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <Controller
              name="origen"
              control={methods.control}
              rules={{ required: "Selecciona la cuenta origen." }}
              render={({ field, fieldState }) => (
                <CuentaAutocomplete
                  label="Cuenta origen"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  open={open}
                  error={fieldState.error?.message}
                />
              )}
            />

            <Controller
              name="destino"
              control={methods.control}
              rules={{ required: "Selecciona la cuenta destino." }}
              render={({ field, fieldState }) => (
                <CuentaAutocomplete
                  label="Cuenta destino"
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSaving}
                  open={open}
                  error={fieldState.error?.message}
                />
              )}
            />

            {mismaCuenta && (
              <Alert severity="warning">
                La cuenta origen y la cuenta destino deben ser diferentes.
              </Alert>
            )}

            <InputHook
              name="monto"
              label="Monto a transferir (USD)"
              size="small"
              required
              rules={{ required: "Ingresa el monto a transferir." }}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />

            <InputHook
              name="descripcion"
              label="Descripción / motivo (opcional)"
              size="small"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving || invalido}>
            Confirmar transferencia
          </Button>
        </DialogActions>
      </Box>
    </FormProvider>
  );
}

export default function TransferirMonederoDialog({ open, openKey = 0, initialOrigen = null, onClose }) {
  const [transferir, { isLoading: isSaving }] = useTransferirMonederoMutation();

  return (
    <ResponsiveDialog
      open={open}
      onClose={isSaving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby={TITLE_ID}
    >
      <TransferirMonederoFormBody
        key={openKey}
        open={open}
        initialOrigen={initialOrigen}
        onClose={onClose}
        transferir={transferir}
        isSaving={isSaving}
      />
    </ResponsiveDialog>
  );
}
