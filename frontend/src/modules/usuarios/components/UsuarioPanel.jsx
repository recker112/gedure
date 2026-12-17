/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import ResponsivePanel from "../../../components/ui/ResponsivePanel";
import { initialsOf } from "../../../hooks/auth/useSessionNav";

/**
 * Module
 */
import { useGetUsuarioQuery } from "../usuariosApi";
import { formatDateTime } from "../permissionLabels";
import EstadoChip from "./EstadoChip";
import UserStatusNotice from "./UserStatusNotice";
import UsuarioDatosTab from "./UsuarioDatosTab";
import UsuarioAccesoTab from "./UsuarioAccesoTab";
import UsuarioHistorialTab from "./UsuarioHistorialTab";

const TITLE_ID = "usuario-ficha-titulo";

function SeguridadTab({ usuario }) {
  const details = [
    { label: "Cuenta creada", value: formatDateTime(usuario.created_at) },
    { label: "Activada", value: formatDateTime(usuario.activated_at, "Pendiente") },
    { label: "Último acceso", value: formatDateTime(usuario.last_login_at, "Sin accesos") },
  ];

  return (
    <Stack spacing={2.5}>
      <UserStatusNotice usuario={usuario} />

      <Box component="dl" sx={{ m: 0, borderTop: 1, borderColor: "divider" }}>
        {details.map((row) => (
          <Box key={row.label} sx={{ borderBottom: 1, borderColor: "divider" }}>
            <Stack direction="row" sx={{ py: 1.5, justifyContent: "space-between", gap: 2 }}>
              <Typography variant="body2" color="textSecondary" component="dt">
                {row.label}
              </Typography>
              <Typography variant="body2" component="dd" sx={{ m: 0, fontWeight: 500, textAlign: "right" }}>
                {row.value}
              </Typography>
            </Stack>
          </Box>
        ))}
      </Box>
    </Stack>
  );
}

function PanelContent({ usuarioId, initialUser, catalog, onClose }) {
  const [tab, setTab] = useState("datos");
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

  return (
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

          <IconButton size="small" aria-label="Cerrar ficha" onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      <Tabs
        value={tab}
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
        <Tab label="Seguridad" value="seguridad" />
        <Tab label="Historial" value="historial" />
      </Tabs>

      <Box sx={{ flexGrow: 1, overflowY: "auto", scrollbarGutter: "stable", p: 3 }}>
        {tab === "datos" && <UsuarioDatosTab usuario={usuario} />}
        {tab === "acceso" && <UsuarioAccesoTab usuario={usuario} catalog={catalog} />}
        {tab === "seguridad" && <SeguridadTab usuario={usuario} />}
        {tab === "historial" && <UsuarioHistorialTab usuarioId={usuario.id} />}
      </Box>
    </Box>
  );
}

/**
 * Ficha lateral (escritorio) o pantalla completa (móvil) de una persona.
 * Se mantiene siempre montada; el contenido usa `key={selectedId}` para
 * reiniciar la pestaña activa al cambiar de usuario.
 */
export default function UsuarioPanel({ selectedId, initialUser, catalog, onClose }) {
  return (
    <ResponsivePanel open={Boolean(selectedId)} onClose={onClose} labelledBy={TITLE_ID} width={580}>
      {selectedId && (
        <PanelContent
          key={selectedId}
          usuarioId={selectedId}
          initialUser={initialUser}
          catalog={catalog}
          onClose={onClose}
        />
      )}
    </ResponsivePanel>
  );
}
