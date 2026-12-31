/**
 * React
 */
import { useImperativeHandle, useState } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import { useCanAccess } from "../../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useDeleteEstudianteMutation, useUpdateEstudianteMutation } from "../../usuariosApi";
import SaveBar from "../../../../components/ui/SaveBar";
import { fullNameOf } from "../estudianteLabels";
import EstudianteForm from "./EstudianteForm";
import EstudiantePanelHeader from "./EstudiantePanelHeader";
import RepresentantesTab from "./RepresentantesTab";
import { buildEstudianteDiff, estudianteFormValues } from "./estudianteFormUtils";

/**
 * Cuerpo editable de la ficha de estudiante: encabezado, pestañas Datos y
 * Representantes, guardado parcial (`SaveBar`) y confirmación de borrado/descarte.
 */
export default function EstudiantePanelForm({ ref, titleId, estudiante, onClose }) {
  const [tab, setTab] = useState("datos");
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const can = useCanAccess();
  const canUpdate = can({ permission: "usuarios.estudiante.update" });
  const canDestroy = can({ permission: "usuarios.estudiante.destroy" });

  const [updateEstudiante, { isLoading: isSaving }] = useUpdateEstudianteMutation();
  const [deleteEstudiante, { isLoading: isDeleting }] = useDeleteEstudianteMutation();

  const methods = useForm({
    defaultValues: estudianteFormValues(estudiante),
    mode: "onChange",
  });

  const {
    handleSubmit,
    reset,
    setError,
    formState: { isDirty },
  } = methods;

  const requestClose = () => {
    if (isSaving || isDeleting) return;
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  useImperativeHandle(ref, () => ({ requestClose }));

  const onSave = async (values) => {
    const diff = buildEstudianteDiff(values, estudiante);
    if (Object.keys(diff).length === 0) return;

    try {
      const res = await updateEstudiante({ id: estudiante.id, body: diff, setError }).unwrap();
      reset(estudianteFormValues(res?.data ?? estudiante));
    } catch {
      // `updateEstudiante` ya notificó el error y aplicó los 422 al campo.
    }
  };

  const handleDelete = async () => {
    try {
      await deleteEstudiante({ id: estudiante.id }).unwrap();
      setConfirmDelete(false);
      onClose();
    } catch {
      // Ya notificado.
    }
  };

  const nombre = fullNameOf(estudiante);
  const repsCount = (estudiante.representantes ?? []).length;

  return (
    <FormProvider {...methods}>
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <EstudiantePanelHeader titleId={titleId} estudiante={estudiante} onClose={requestClose} />

        <Tabs
          value={tab}
          onChange={(_, next) => setTab(next)}
          variant="fullWidth"
          aria-label="Secciones de la ficha del estudiante"
          sx={{
            borderBottom: 1,
            borderColor: "divider",
            bgcolor: "background.default",
            minHeight: 44,
            flexShrink: 0,
            "& .MuiTab-root": { minHeight: 44, minWidth: 0, textTransform: "none", fontSize: 13.5 },
          }}
        >
          <Tab label="Datos" value="datos" />
          <Tab label={`Representantes (${repsCount})`} value="representantes" />
        </Tabs>

        <Box sx={{ flexGrow: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3 }}>
          {tab === "datos" && (
            <Box component="form" noValidate onSubmit={handleSubmit(onSave)}>
              <Stack spacing={3}>
                <EstudianteForm disabled={!canUpdate || isSaving} showEstado />
                {canDestroy && (
                  <>
                    <Divider />
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1.5}
                      sx={{ alignItems: { sm: "center" }, justifyContent: "space-between" }}
                    >
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          Eliminar registro
                        </Typography>
                        <Typography variant="caption" color="textSecondary" component="p">
                          Solo para corregir altas erróneas. Si se retira del plantel, cambia su estado a Retirado.
                        </Typography>
                      </Box>
                      <Button
                        type="button"
                        variant="outlined"
                        color="error"
                        size="small"
                        onClick={() => setConfirmDelete(true)}
                        sx={{ alignSelf: { xs: "flex-start", sm: "center" }, flexShrink: 0 }}
                      >
                        Eliminar
                      </Button>
                    </Stack>
                  </>
                )}
              </Stack>
            </Box>
          )}

          {tab === "representantes" && <RepresentantesTab estudiante={estudiante} canUpdate={canUpdate} />}
        </Box>

        <SaveBar
          dirty={isDirty}
          saving={isSaving}
          onDiscard={() => reset(estudianteFormValues(estudiante))}
          onSave={handleSubmit(onSave)}
        />
      </Box>

      <ConfirmDialog
        open={confirmDiscard}
        title="¿Descartar los cambios?"
        text="Hay cambios sin guardar en la ficha del estudiante. Si cierras ahora, se perderán."
        confirmLabel="Descartar"
        color="warning"
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          reset(estudianteFormValues(estudiante));
          onClose();
        }}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="¿Eliminar este estudiante?"
        text={`Se eliminará el registro de ${nombre} y sus vínculos con representantes. Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        color="error"
        loading={isDeleting}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
    </FormProvider>
  );
}
