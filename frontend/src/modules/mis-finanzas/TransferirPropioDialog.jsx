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
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ResponsiveDialog from "../../components/ui/ResponsiveDialog";

/**
 * Module
 */
import { formatMonto } from "../finanzas/finanzasLabels";
import {
  useLazyBuscarDestinatarioTransferenciaQuery,
  useTransferirMiSaldoMutation,
} from "./misFinanzasApi";

/**
 * Diálogo de transferencia de saldo propio exigiendo cédula/usuario exacto.
 */
function TransferirPropioFormBody({ saldoMonedero, onClose, transferir, isSaving }) {
  const [buscar, { isFetching: isSearching }] = useLazyBuscarDestinatarioTransferenciaQuery();

  const [identificador, setIdentificador] = useState("");
  const [destinatario, setDestinatario] = useState(null);
  const [errorBusqueda, setErrorBusqueda] = useState("");
  const [monto, setMonto] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const handleBuscar = async () => {
    const clave = identificador.trim();
    if (!clave) return;
    setErrorBusqueda("");
    setDestinatario(null);
    const res = await buscar(clave);
    if (res.data) {
      setDestinatario(res.data);
    } else {
      setErrorBusqueda("No se encontró ninguna cuenta activa con esa cédula o usuario exacto.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!destinatario || !monto.trim()) return;

    const res = await transferir({
      body: {
        destino_user_id: destinatario.id,
        monto: monto.trim(),
        descripcion: descripcion.trim() || null,
      },
    });

    if (!res.error) onClose();
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Transferir saldo</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <Alert severity="info">
              Saldo disponible: <strong>{formatMonto(saldoMonedero, "USD")}</strong>.
              Por seguridad, debes ingresar la cédula o usuario exacto del destinatario.
            </Alert>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "flex-start" } }}>
              <TextField
                label="Cédula o usuario exacto"
                size="small"
                fullWidth
                required
                value={identificador}
                onChange={(e) => {
                  setIdentificador(e.target.value);
                  setDestinatario(null);
                  setErrorBusqueda("");
                }}
              />
              <Button
                variant="outlined"
                disabled={isSearching || isSaving || !identificador.trim()}
                onClick={handleBuscar}
                sx={{ flexShrink: 0, height: 40 }}
              >
                {isSearching ? "Buscando…" : "Buscar"}
              </Button>
            </Stack>

            {errorBusqueda && <Alert severity="warning">{errorBusqueda}</Alert>}

            {destinatario && (
              <Box
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: "success.main",
                  borderRadius: 1.25,
                  bgcolor: "background.surface",
                }}
              >
                <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                  Destinatario verificado
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                  {destinatario.name}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {destinatario.username}
                </Typography>
              </Box>
            )}

            <TextField
              label="Monto a transferir (USD)"
              size="small"
              required
              disabled={!destinatario || isSaving}
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              slotProps={{ htmlInput: { inputMode: "decimal" } }}
            />

            <TextField
              label="Descripción (opcional)"
              size="small"
              disabled={!destinatario || isSaving}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSaving || !destinatario || !monto.trim()}
          >
            Confirmar transferencia
          </Button>
        </DialogActions>
      </Box>
  );
}

export default function TransferirPropioDialog({ open, openKey = 0, saldoMonedero, onClose }) {
  const [transferir, { isLoading: isSaving }] = useTransferirMiSaldoMutation();

  return (
    <ResponsiveDialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="sm">
      <TransferirPropioFormBody
        key={openKey}
        saldoMonedero={saldoMonedero}
        onClose={onClose}
        transferir={transferir}
        isSaving={isSaving}
      />
    </ResponsiveDialog>
  );
}
