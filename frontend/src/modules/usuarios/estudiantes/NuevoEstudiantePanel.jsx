/**
 * React
 */
import { useImperativeHandle, useRef, useState } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";

/**
 * Module
 */
import { useCreateEstudianteMutation } from "../usuariosApi";
import EstudianteForm from "./panel/EstudianteForm";
import { buildEstudiantePayload, estudianteFormValues } from "./panel/estudianteFormUtils";

const TITLE_ID = "nuevo-estudiante-titulo";

function NuevoEstudianteForm({ ref, onClose, onCreated }) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [createEstudiante, { isLoading }] = useCreateEstudianteMutation();

  const methods = useForm({
    defaultValues: estudianteFormValues(),
    mode: "onChange",
  });

  const {
    handleSubmit,
    setError,
    formState: { isDirty },
  } = methods;

  const requestClose = () => {
    if (isLoading) return;
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  useImperativeHandle(ref, () => ({ requestClose }));

  const onSubmit = async (values) => {
    try {
      const res = await createEstudiante({ body: buildEstudiantePayload(values), setError }).unwrap();
      onCreated(res?.data ?? null);
    } catch {
      // `createEstudiante` ya mostró el aviso y mapeó los 422 al campo.
    }
  };

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        sx={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
        <Box sx={{ px: 3, pt: 2.5, pb: 2, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography id={TITLE_ID} variant="h6" sx={{ fontSize: 19, lineHeight: 1.25 }}>
                Nuevo estudiante
              </Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>
                Registra los datos del estudiante. Luego podrás vincular sus representantes desde su ficha.
              </Typography>
            </Box>
            <IconButton size="small" aria-label="Cerrar panel" onClick={requestClose} disabled={isLoading}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>

        <Box sx={{ flexGrow: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3 }}>
          <EstudianteForm disabled={isLoading} />
        </Box>

        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            px: 3,
            py: 1.75,
            borderTop: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            justifyContent: "flex-end",
            flexShrink: 0,
          }}
        >
          <Button type="button" color="inherit" onClick={requestClose} disabled={isLoading}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={isLoading}>
            Registrar estudiante
          </Button>
        </Stack>
      </Box>

      <ConfirmDialog
        open={confirmDiscard}
        title="¿Descartar el registro?"
        text="Hay datos escritos para este estudiante. Si cierras ahora, se perderán."
        confirmLabel="Descartar"
        color="warning"
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          onClose();
        }}
      />
    </FormProvider>
  );
}

/**
 * Panel de alta de un estudiante (`POST /estudiantes`).
 */
export default function NuevoEstudiantePanel({ open, onClose, onCreated }) {
  const formRef = useRef(null);
  const requestClose = () => (formRef.current ? formRef.current.requestClose() : onClose());

  return (
    <ResponsivePanel open={open} onClose={requestClose} labelledBy={TITLE_ID} width={600}>
      {open && <NuevoEstudianteForm ref={formRef} onClose={onClose} onCreated={onCreated} />}
    </ResponsivePanel>
  );
}
