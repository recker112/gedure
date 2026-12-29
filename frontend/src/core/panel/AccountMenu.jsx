/**
 * React
 */
import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";

/**
 * Redux
 */
import { useSelector } from "react-redux";

/**
 * MUI
 */
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Collapse from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import HelpOutlineIcon from "@mui/icons-material/HelpOutlined";
import LanguageIcon from "@mui/icons-material/Language";
import LogoutIcon from "@mui/icons-material/Logout";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutlined";

/**
 * Components
 */
import ResponsiveMenu from "../../components/menu/ResponsiveMenu";
import { LOGOUT_PATH } from "../../components/routers/Routers";
import { useSessionUser } from "../../hooks/auth/useSessionUser";
import { initialsOf } from "../../hooks/auth/useSessionNav";
import { useThemeSelection } from "../../hooks/theme/useThemeSelection";
import themes from "../../themes";
import AppearancePanel from "./AppearancePanel";

const ROLE_LABELS = {
  owner: "Owner",
  admin: "Administrador",
  profesor: "Profesor",
  representante: "Representante",
};

function AccountMenuContent({ onClose }) {
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const { name, username, email } = useSessionUser();
  const isOwner = useSelector((state) => state.auth.isOwner);
  const roles = useSelector((state) => state.auth.roles);
  const { mode, variant } = useThemeSelection();

  const displayName = name || username;
  const initials = initialsOf(displayName);
  const roleLabel = isOwner ? ROLE_LABELS.owner : ROLE_LABELS[roles?.[0]] ?? null;

  return (
    <Box role="menu" aria-label="Cuenta de usuario" sx={{ width: { xs: "100%", md: 276 } }}>
      <Box sx={{ px: 2, py: 1.75, bgcolor: "background.paper" }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Avatar
            aria-hidden
            sx={{
              width: 42,
              height: 42,
              fontSize: 15,
              fontWeight: 700,
              bgcolor: "primary.main",
              color: "primary.contrastText",
            }}
          >
            {initials || <PersonOutlineIcon fontSize="small" />}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 15, lineHeight: 1.25 }} noWrap>
              {displayName}
            </Typography>
            {name && (
              <Typography variant="caption" color="textSecondary" component="p" noWrap>
                {username}
                {roleLabel ? ` · ${roleLabel}` : ""}
              </Typography>
            )}
            {email && (
              <Typography variant="caption" color="textSecondary" component="p" noWrap>
                {email}
              </Typography>
            )}
          </Box>
        </Stack>
      </Box>

      <Divider sx={{ borderColor: "text.primary" }} />

      <List disablePadding sx={{ py: 0.5 }}>
        <ListItemButton
          component={RouterLink}
          to="/gedure/cuenta"
          role="menuitem"
          onClick={onClose}
          divider
          sx={{ px: 2, py: 1.15 }}
        >
          <ListItemIcon sx={{ minWidth: 34 }}>
            <ManageAccountsOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Mi cuenta" slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 500 } } }} />
        </ListItemButton>

        <ListItemButton
          onClick={() => setAppearanceOpen((prev) => !prev)}
          aria-expanded={appearanceOpen}
          divider
          sx={{ px: 2, py: 1.15 }}
        >
          <ListItemIcon sx={{ minWidth: 34 }}>
            <PaletteOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Apariencia"
            secondary={`${themes[variant].label} · ${mode === "dark" ? "Oscuro" : "Claro"}`}
            slotProps={{
              primary: { sx: { fontSize: 14, fontWeight: 500 } },
              secondary: { sx: { fontSize: 12 } },
            }}
          />
          {appearanceOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
        </ListItemButton>

        <Collapse in={appearanceOpen} timeout="auto" unmountOnExit>
          <AppearancePanel />
          <Divider />
        </Collapse>

        <ListItemButton
          component={RouterLink}
          to="/gedure/cartelera"
          role="menuitem"
          onClick={onClose}
          divider
          sx={{ px: 2, py: 1.15 }}
        >
          <ListItemIcon sx={{ minWidth: 34 }}>
            <CampaignOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Cartelera" slotProps={{ primary: { sx: { fontSize: 14 } } }} />
        </ListItemButton>

        <ListItemButton
          component={RouterLink}
          to="/gedure/ayuda"
          role="menuitem"
          onClick={onClose}
          divider
          sx={{ px: 2, py: 1.15 }}
        >
          <ListItemIcon sx={{ minWidth: 34 }}>
            <HelpOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Ayuda y soporte" slotProps={{ primary: { sx: { fontSize: 14 } } }} />
        </ListItemButton>

        <ListItemButton
          component={RouterLink}
          to="/?sitio=1"
          role="menuitem"
          onClick={onClose}
          divider
          sx={{ px: 2, py: 1.15 }}
        >
          <ListItemIcon sx={{ minWidth: 34 }}>
            <LanguageIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Ver sitio web" slotProps={{ primary: { sx: { fontSize: 14 } } }} />
        </ListItemButton>

        <ListItemButton
          component={RouterLink}
          to={LOGOUT_PATH}
          role="menuitem"
          onClick={onClose}
          sx={{ px: 2, py: 1.15, color: "error.main" }}
        >
          <ListItemIcon sx={{ minWidth: 34, color: "inherit" }}>
            <LogoutIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Cerrar sesión" slotProps={{ primary: { sx: { fontSize: 14, fontWeight: 600 } } }} />
        </ListItemButton>
      </List>
    </Box>
  );
}

/**
 * Menú de cuenta del panel (Popover en escritorio, hoja inferior en móvil
 * sobre `ResponsiveMenu`), controlado por `useLayoutMenus()`.
 */
export default function AccountMenu({ anchorEl, open, onClose }) {
  return (
    <ResponsiveMenu anchorEl={anchorEl} open={open} onClose={onClose}>
      <AccountMenuContent onClose={onClose} />
    </ResponsiveMenu>
  );
}
