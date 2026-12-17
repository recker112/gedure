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
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import { initialsOf } from "../../../hooks/auth/useSessionNav";

/**
 * Module
 */
import { useDeleteEstudianteMutation, useGetEstudianteQuery, useUpdateEstudianteMutation } from "../usuariosApi";
import { ESTADO_ESTUDIANTE_BY_VALUE, fullNameOf } from "./estudianteLabels";
import SaveBar from "../components/SaveBar";
import EstudianteForm from "./EstudianteForm";
import RepresentantesTab from "./RepresentantesTab";
import { buildEstudianteDiff, estudianteFormValues } from "./estudianteFormUtils";

const TITLE_ID = "estudiante-ficha-titulo";

function PanelForm({ ref, estudiante, onClose }) {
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
  const estadoCfg = ESTADO_ESTUDIANTE_BY_VALUE[estudiante.estado] ?? { label: estudiante.estado, color: "default" };
  const repsCount = (estudiante.representantes ?? []).length;

  return (
    <FormProvider {...methods}>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit(onSave)}
        sx={{ display: "flex", flexDirection: "column", height: "100%" }}
      >
        <Box sx={{ px: 3, pt: 2.5, pb: 2, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
              <Avatar
                aria-hidden
                sx={{
                  width: 44,
                  height: 44,
                  fontSize: 15,
                  fontWeight: 700,
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  flexShrink: 0,
                }}
              >
                {initialsOf(nombre)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography id={TITLE_ID} variant="h6" noWrap sx={{ fontSize: 19, lineHeight: 1.25 }}>
                  {nombre}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap" }}>
                  <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                    {estudiante.nacionalidad}-{estudiante.cedula}
                  </Typography>
                  <Chip size="small" label={estadoCfg.label} color={estadoCfg.color} variant="outlined" />
                </Stack>
              </Box>
            </Stack>

            <IconButton size="small" aria-label="Cerrar ficha" onClick={requestClose}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>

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

function PanelLoader({ bodyRef, estudianteId, initialEstudiante, onClose }) {
  const { data, isLoading, isError, error, refetch } = useGetEstudianteQuery(estudianteId);
  const estudiante = data ?? initialEstudiante ?? null;
  const notFound = isError && error?.status === 404;

  if (!estudiante && isLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 3 }}>
          <Skeleton width={180} height={28} />
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Skeleton height={44} sx={{ mb: 2 }} />
        <Skeleton height={220} />
      </Box>
    );
  }

  if (notFound) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography id={TITLE_ID} variant="h6">
            Estudiante no encontrado
          </Typography>
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <EmptyState
          dense
          icon={SchoolOutlinedIcon}
          title="No se encontró este estudiante"
          text="El registro solicitado no existe o ya fue eliminado."
        />
      </Box>
    );
  }

  if (!estudiante && isError) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography id={TITLE_ID} variant="h6">
            Ficha de estudiante
          </Typography>
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <LoadError
          dense
          title="No se pudo cargar la ficha"
          text="Revisa tu conexión e inténtalo de nuevo."
          onRetry={refetch}
        />
      </Box>
    );
  }

  if (!estudiante) return null;

  return <PanelForm key={estudiante.id} ref={bodyRef} estudiante={estudiante} onClose={onClose} />;
}

/**
 * Ficha lateral (escritorio) o pantalla completa (móvil) de un estudiante.
 */
export default function EstudiantePanel({ selectedId, initialEstudiante, onClose }) {
  const bodyRef = useRef(null);
  const requestClose = () => (bodyRef.current ? bodyRef.current.requestClose() : onClose());

  return (
    <ResponsivePanel open={Boolean(selectedId)} onClose={requestClose} labelledBy={TITLE_ID} width={600}>
      {selectedId && (
        <PanelLoader
          key={selectedId}
          bodyRef={bodyRef}
          estudianteId={selectedId}
          initialEstudiante={initialEstudiante}
          onClose={onClose}
        />
      )}
    </ResponsivePanel>
  );
}
