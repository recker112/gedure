/**
 * React
 */
import { useState } from "react";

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
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { useGetMonederosQuery, useTransferirMonederoMutation } from "../finanzasApi";
import { formatMonto } from "../finanzasLabels";

const optionLabel = (opt) =>
  opt ? `${opt.name} (${opt.username}) · ${formatMonto(opt.saldo, "USD")}` : "";

function CuentaAutocomplete({ label, value, onChange, disabled = false, open }) {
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
        />
      )}
    />
  );
}

/**
 * Diálogo para transferir saldo en USD entre dos monederos desde administración.
 */
export default function TransferirMonederoDialog({ open, initialOrigen = null, onClose }) {
  const [transferir, { isLoading: isSaving }] = useTransferirMonederoMutation();

  const [origen, setOrigen] = useState(initialOrigen);
  const [destino, setDestino] = useState(null);
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const mismaCuenta = origen && destino && origen.user_id === destino.user_id;
  const invalido = !origen || !destino || mismaCuenta || !monto.trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (invalido) return;

    const res = await transferir({
      body: {
        origen_user_id: origen.user_id,
        destino_user_id: destino.user_id,
        monto: monto.trim(),
        descripcion: descripcion.trim() || null,
      },
    });

    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={isSaving ? undefined : onClose}
      variant="fullScreen"
      fullWidth
      maxWidth="sm"
    >
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Transferir saldo entre monederos</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <CuentaAutocomplete
              label="Cuenta origen"
              value={origen}
              onChange={setOrigen}
              disabled={isSaving}
              open={open}
            />

            <CuentaAutocomplete
              label="Cuenta destino"
              value={destino}
              onChange={setDestino}
              disabled={isSaving}
              open={open}
            />

            {mismaCuenta && (
              <Alert severity="warning">
                La cuenta origen y la cuenta destino deben ser diferentes.
              </Alert>
            )}

            <TextField
              label="Monto a transferir (USD)"
              size="small"
              required
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />

            <TextField
              label="Descripción / motivo (opcional)"
              size="small"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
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
    </ResponsiveDialog>
  );
}
