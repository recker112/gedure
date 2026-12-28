import { useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import DoneAllOutlinedIcon from "@mui/icons-material/DoneAllOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import ResponsiveMenu from "../../components/menu/ResponsiveMenu";
import { formatDateTime } from "../../components/utils/dates";
import { resolveNotificationMeta } from "../../notifications/registry";
import { selectUnreadCount } from "../../store/reducers/realtime/realtimeReducer";
import {
  useGetNotificacionesInfiniteQuery,
  useMarcarNotificacionLeidaMutation,
  useMarcarTodasNotificacionesLeidasMutation,
} from "../../store/services/notificaciones/notificacionesApi";

function NotificationsPanelBody({ open, onClose }) {
  const navigate = useNavigate();
  const unreadCount = useSelector(selectUnreadCount);
  const [soloNoLeidas, setSoloNoLeidas] = useState(false);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useGetNotificacionesInfiniteQuery({ soloNoLeidas }, { skip: !open });

  const [marcarLeida] = useMarcarNotificacionLeidaMutation();
  const [marcarTodas, { isLoading: marcandoTodas }] = useMarcarTodasNotificacionesLeidasMutation();

  const items = (data?.pages ?? []).flatMap((page) => page.items ?? []);

  const handleItemClick = async (item) => {
    if (!item.read_at) {
      await marcarLeida(item.id);
    }
    onClose();
    if (item.url) {
      navigate(item.url);
    }
  };

  return (
    <Box
      role="region"
      aria-label="Panel de notificaciones"
      sx={{ width: { xs: "100%", md: 380 }, maxWidth: "100%", display: "flex", flexDirection: "column" }}
    >
      <Box sx={{ px: 2, py: 1.5, bgcolor: "background.paper" }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", rowGap: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: 15 }}>
            Notificaciones
          </Typography>
          <Button
            size="small"
            startIcon={<DoneAllOutlinedIcon fontSize="small" />}
            disabled={unreadCount === 0 || marcandoTodas}
            onClick={() => marcarTodas()}
          >
            Marcar todas
          </Button>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <Chip
            size="small"
            label="Todas"
            variant={!soloNoLeidas ? "filled" : "outlined"}
            color={!soloNoLeidas ? "primary" : "default"}
            onClick={() => setSoloNoLeidas(false)}
          />
          <Chip
            size="small"
            label={`Solo no leídas (${unreadCount})`}
            variant={soloNoLeidas ? "filled" : "outlined"}
            color={soloNoLeidas ? "primary" : "default"}
            onClick={() => setSoloNoLeidas(true)}
          />
        </Stack>
      </Box>

      <Divider />

      <Box sx={{ maxHeight: { xs: "55vh", md: 420 }, overflowY: "auto" }}>
        {isLoading && (
          <Stack sx={{ py: 4, alignItems: "center" }}>
            <CircularProgress size={24} aria-label="Cargando notificaciones" />
          </Stack>
        )}

        {!isLoading && items.length === 0 && (
          <Stack spacing={1} sx={{ py: 4, px: 2.5, alignItems: "center", textAlign: "center" }}>
            <NotificationsNoneOutlinedIcon color="disabled" sx={{ fontSize: 32 }} />
            <Typography variant="body2" color="textSecondary">
              {soloNoLeidas ? "No tienes notificaciones sin leer." : "Aún no tienes notificaciones."}
            </Typography>
          </Stack>
        )}

        {!isLoading && items.length > 0 && (
          <List disablePadding>
            {items.map((item) => {
              const { icon: Icon, color } = resolveNotificationMeta(item.type, item.data);
              const unread = !item.read_at;
              return (
                <ListItemButton
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  divider
                  sx={{
                    alignItems: "flex-start",
                    gap: 1.5,
                    px: 2,
                    py: 1.5,
                    bgcolor: unread ? "action.hover" : "transparent",
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      mt: 0.25,
                      color: `${color}.main`,
                      display: "flex",
                      flexShrink: 0,
                    }}
                  >
                    <Icon fontSize="small" />
                  </Box>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: unread ? 700 : 500, overflowWrap: "anywhere" }}
                      >
                        {item.title}
                      </Typography>
                      {unread && (
                        <Box
                          component="span"
                          aria-label="Sin leer"
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            bgcolor: "primary.main",
                            flexShrink: 0,
                          }}
                        />
                      )}
                    </Stack>
                    <Typography
                      variant="caption"
                      color="textSecondary"
                      component="p"
                      sx={{ mt: 0.25, lineHeight: 1.45, overflowWrap: "anywhere" }}
                    >
                      {item.body}
                    </Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block", mt: 0.5, fontSize: 11 }}>
                      {formatDateTime(item.created_at)}
                    </Typography>
                  </Box>
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Box>

      {hasNextPage && (
        <>
          <Divider />
          <Box sx={{ p: 1.25, textAlign: "center" }}>
            <Button
              size="small"
              fullWidth
              loading={isFetchingNextPage}
              onClick={() => fetchNextPage()}
            >
              Cargar más
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}

/**
 * Campana de notificaciones en el AppBar del panel (escritorio y móvil) con
 * contador en tiempo real y panel paginado por cursor sobre `ResponsiveMenu`.
 */
export default function NotificationsBell({ anchorEl, open, onOpen, onClose }) {
  const unreadCount = useSelector(selectUnreadCount);
  const panelOpen = Boolean(anchorEl || open);
  const label = unreadCount > 0 ? `Notificaciones (${unreadCount} sin leer)` : "Notificaciones";

  return (
    <>
      <IconButton
        color="inherit"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={panelOpen}
        onClick={onOpen}
        data-tour="notificaciones-campana"
      >
        <Badge badgeContent={unreadCount} max={99} color="error">
          <NotificationsNoneOutlinedIcon />
        </Badge>
      </IconButton>

      <ResponsiveMenu anchorEl={anchorEl} open={open} onClose={onClose}>
        <NotificationsPanelBody open={panelOpen} onClose={onClose} />
      </ResponsiveMenu>
    </>
  );
}
