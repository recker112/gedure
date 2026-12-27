/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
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
import DateInput from "../../../components/form/inputs/DateInput";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { todayIsoDate } from "../../../components/utils/dates";
import { INVALID_DATE } from "../../../components/utils/dayjs";

/**
 * Module
 */
import { useStoreExencionMutation } from "../finanzasApi";

/**
 * Diálogo para otorgar una exención temporal de retención por morosidad.
 */
function ExencionFormBody({ estudiante, onClose, storeExencion, isSaving }) {
  const [hastaFecha, setHastaFecha] = useState("");
  const [motivo, setMotivo] = useState("");

  const fechaInvalida = hastaFecha === INVALID_DATE;
  const invalido = !estudiante || motivo.trim().length < 3 || fechaInvalida;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!estudiante || invalido) return;

    const res = await storeExencion({
      body: {
        estudiante_id: estudiante.estudiante_id,
        hasta_fecha: hastaFecha || null,
        motivo: motivo.trim(),
      },
    });

    if (!res.error) onClose();
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Otorgar exención de morosidad</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            {estudiante && (
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {estudiante.nombre}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {estudiante.cedula}
                  {estudiante.seccion ? ` · ${estudiante.seccion}` : ""}
                </Typography>
              </Box>
            )}

            <DateInput
              label="Vigente hasta (opcional)"
              size="small"
              fullWidth
              minDate={todayIsoDate()}
              value={hastaFecha}
              onChange={setHastaFecha}
              helperText="Déjalo vacío para una exención sin fecha límite."
            />

            <TextField
              label="Motivo o convenio de pago"
              size="small"
              required
              multiline
              minRows={2}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              helperText="Mínimo 3 caracteres."
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving || invalido}>
            Guardar exención
          </Button>
        </DialogActions>
      </Box>
  );
}

export default function ExencionDialog({ open, openKey = 0, estudiante, onClose }) {
  const [storeExencion, { isLoading: isSaving }] = useStoreExencionMutation();

  return (
    <ResponsiveDialog open={open} onClose={isSaving ? undefined : onClose} fullWidth maxWidth="sm">
      <ExencionFormBody
        key={openKey}
        estudiante={estudiante}
        onClose={onClose}
        storeExencion={storeExencion}
        isSaving={isSaving}
      />
    </ResponsiveDialog>
  );
}
