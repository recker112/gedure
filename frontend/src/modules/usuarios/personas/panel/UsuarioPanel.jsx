/**
 * React
 */
import { useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * RHF
 */
import { FormProvider, useForm } from "react-hook-form";

/**
 * MUI
 */
import { Link as RouterLink } from "react-router-dom";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import CloseIcon from "@mui/icons-material/Close";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";

/**
 * Components
 */
import ConfirmDialog from "../../../../components/ui/ConfirmDialog";
import EmptyState from "../../../../components/ui/EmptyState";
import LoadError from "../../../../components/ui/LoadError";
import ResponsivePanel from "../../../../components/ui/ResponsivePanel";
import { useCanAccess } from "../../../../hooks/auth/useCanAccess";
import { initialsOf } from "../../../../hooks/auth/useSessionNav";

/**
 * Module
 */
import { useGetUsuarioQuery } from "../../usuariosApi";
import { useSaveUsuario, usuarioFormValues } from "../hooks/useSaveUsuario";
import { useUserPermissions } from "../../permisos/useUserPermissions";
import EstadoChip from "../EstadoChip";
import SaveBar from "../../../../components/ui/SaveBar";
import UsuarioDatosTab from "./UsuarioDatosTab";
import UsuarioAccesoTab from "./UsuarioAccesoTab";
import UsuarioEstudiantesTab from "./UsuarioEstudiantesTab";
import UsuarioSeguridadTab from "./UsuarioSeguridadTab";
import UsuarioHistorialTab from "./UsuarioHistorialTab";

const TITLE_ID = "usuario-ficha-titulo";

function PanelForm({ ref, usuario, catalog, onClose }) {
  const [tab, setTab] = useState("datos");
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const perms = useUserPermissions(usuario);
  const can = useCanAccess();
  const canMonedero = can({ permission: "finanzas.monedero.show" });
  const methods = useForm({
    defaultValues: usuarioFormValues(usuario),
    mode: "onChange",
  });

  const {
    handleSubmit,
    reset,
    setError,
    formState: { isDirty },
  } = methods;

  useEffect(() => {
    if (!isDirty) {
      reset(usuarioFormValues(usuario));
    }
  }, [usuario, isDirty, reset]);

  const { save, isSaving } = useSaveUsuario({
    usuario,
    canEditEmail: perms.canEditEmail,
    reset,
    setError,
  });

  const requestClose = () => {
    if (isDirty) setConfirmDiscard(true);
    else onClose();
  };

  useImperativeHandle(ref, () => ({ requestClose }));

  const showEstudiantesTab =
    (usuario.roles ?? []).includes("representante") || Number(usuario.estudiantes_count ?? 0) > 0;
  const activeTab = tab === "estudiantes" && !showEstudiantesTab ? "datos" : tab;

  return (
    <FormProvider {...methods}>
      <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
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
                {initialsOf(usuario.name || usuario.username)}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography id={TITLE_ID} variant="h6" noWrap sx={{ fontSize: 19, lineHeight: 1.25 }}>
                  {usuario.name}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 0.5, flexWrap: "wrap" }}>
                  <Typography variant="caption" color="textSecondary" sx={{ fontFamily: "monospace" }}>
                    {usuario.username}
                  </Typography>
                  <EstadoChip estado={usuario.estado} />
                </Stack>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
              {canMonedero && (
                <Button
                  component={RouterLink}
                  to={`/gedure/finanzas/monederos?search=${encodeURIComponent(usuario.username)}`}
                  variant="outlined"
                  size="small"
                  startIcon={<AccountBalanceWalletOutlinedIcon />}
                  onClick={requestClose}
                  sx={{ display: { xs: "none", sm: "inline-flex" } }}
                >
                  Monedero
                </Button>
              )}
              <IconButton size="small" aria-label="Cerrar ficha" onClick={requestClose}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
        </Box>

        <Tabs
          value={activeTab}
          onChange={(_, next) => setTab(next)}
          variant="fullWidth"
          aria-label="Secciones de la ficha"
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
          <Tab label="Acceso" value="acceso" />
          {showEstudiantesTab && <Tab label="Estudiantes" value="estudiantes" />}
          <Tab label="Seguridad" value="seguridad" />
          <Tab label="Historial" value="historial" />
        </Tabs>

        <Box sx={{ flexGrow: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3 }}>
          {(activeTab === "datos" || activeTab === "acceso") && (
            <Box component="form" noValidate onSubmit={handleSubmit(save)}>
              {activeTab === "datos" && (
                <UsuarioDatosTab
                  usuario={usuario}
                  canEditData={perms.canEditData}
                  canEditEmail={perms.canEditEmail}
                  manageLock={perms.manageLock}
                />
              )}
              {activeTab === "acceso" && <UsuarioAccesoTab usuario={usuario} catalog={catalog} perms={perms} />}
            </Box>
          )}
          {activeTab === "estudiantes" && <UsuarioEstudiantesTab usuario={usuario} />}
          {activeTab === "seguridad" && <UsuarioSeguridadTab usuario={usuario} perms={perms} />}
          {activeTab === "historial" && <UsuarioHistorialTab usuarioId={usuario.id} />}
        </Box>

        <SaveBar
          dirty={isDirty}
          saving={isSaving}
          onDiscard={() => reset(usuarioFormValues(usuario))}
          onSave={handleSubmit(save)}
        />
      </Box>

      <ConfirmDialog
        open={confirmDiscard}
        title="¿Descartar los cambios?"
        text="Hay cambios sin guardar en la ficha. Si cierras ahora, se perderán."
        confirmLabel="Descartar"
        color="warning"
        onClose={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false);
          reset(usuarioFormValues(usuario));
          onClose();
        }}
      />
    </FormProvider>
  );
}

function PanelLoader({ bodyRef, usuarioId, initialUser, catalog, onClose }) {
  const { data, isLoading, isError, error, refetch } = useGetUsuarioQuery(usuarioId);
  const usuario = data ?? initialUser ?? null;
  const notFound = isError && error?.status === 404;

  if (!usuario && isLoading) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 3 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
            <Skeleton variant="circular" width={44} height={44} />
            <Box>
              <Skeleton width={160} height={24} />
              <Skeleton width={110} height={18} />
            </Box>
          </Stack>
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Skeleton height={40} sx={{ mb: 2 }} />
        <Skeleton height={180} />
      </Box>
    );
  }

  if (notFound) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography id={TITLE_ID} variant="h6">
            Persona no encontrada
          </Typography>
          <IconButton aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <EmptyState
          dense
          icon={PersonOffOutlinedIcon}
          title="No se encontró esta persona"
          text="El registro solicitado no existe o la dirección no es válida."
        />
      </Box>
    );
  }

  if (!usuario && isError) {
    return (
      <Box sx={{ p: 3 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
          <Typography id={TITLE_ID} variant="h6">
            Ficha de persona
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

  if (!usuario) return null;

  return <PanelForm key={usuario.id} ref={bodyRef} usuario={usuario} catalog={catalog} onClose={onClose} />;
}

/**
 * Ficha lateral (escritorio) o pantalla completa (móvil) de una persona.
 * Mantiene `ResponsivePanel` siempre montado; `key={selectedId}` reinicia el
 * borrador y la pestaña al cambiar de persona.
 */
export default function UsuarioPanel({ selectedId, initialUser, catalog, onClose }) {
  const bodyRef = useRef(null);
  const requestClose = () => (bodyRef.current ? bodyRef.current.requestClose() : onClose());

  return (
    <ResponsivePanel open={Boolean(selectedId)} onClose={requestClose} labelledBy={TITLE_ID} width={580}>
      {selectedId && (
        <PanelLoader
          key={selectedId}
          bodyRef={bodyRef}
          usuarioId={selectedId}
          initialUser={initialUser}
          catalog={catalog}
          onClose={onClose}
        />
      )}
    </ResponsivePanel>
  );
}
