/**
 * React
 */
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import SecurityOutlinedIcon from "@mui/icons-material/SecurityOutlined";
import TuneOutlinedIcon from "@mui/icons-material/TuneOutlined";

/**
 * Components
 */
import SectionLabel from "../../components/ui/SectionLabel";
import useTitleHook from "../../hooks/utils/useTitleHook";

/**
 * Module
 */
import PerfilTab from "./PerfilTab";
import PreferenciasTab from "./PreferenciasTab";
import SeguridadTab from "./SeguridadTab";

const TABS = [
  { key: "perfil", label: "Perfil", Icon: PersonOutlinedIcon },
  { key: "seguridad", label: "Seguridad", Icon: SecurityOutlinedIcon },
  { key: "preferencias", label: "Preferencias", Icon: TuneOutlinedIcon },
];

const VALID_TABS = new Set(TABS.map((t) => t.key));

/**
 * Sección personal Mi cuenta (`/gedure/cuenta`): perfil, seguridad (contraseña
 * y sesiones activas) y preferencias (apariencia, guías y reserva de Web Push).
 */
export default function CuentaPage() {
  useTitleHook("Mi cuenta");
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get("tab") ?? "perfil";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "perfil";

  const selectTab = (nextKey) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", nextKey);
    setSearchParams(next, { replace: true });
  };

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Panel · Cuenta</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Mi cuenta
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Administra tu perfil, la seguridad de tu acceso y tus preferencias.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Tabs
        value={activeTab}
        onChange={(_e, next) => selectTab(next)}
        variant="scrollable"
        scrollButtons="auto"
        allowScrollButtonsMobile
        aria-label="Secciones de mi cuenta"
        sx={{
          display: { xs: "block", md: "none" },
          borderBottom: 1,
          borderColor: "divider",
          mb: 2.5,
        }}
      >
        {TABS.map(({ key, label }) => (
          <Tab key={key} value={key} label={label} />
        ))}
      </Tabs>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "220px minmax(0, 1fr)" },
          gap: { xs: 0, md: 3 },
          alignItems: "start",
        }}
      >
        <List
          component="nav"
          aria-label="Secciones de mi cuenta"
          disablePadding
          sx={{ display: { xs: "none", md: "block" } }}
        >
          {TABS.map(({ key, label, Icon }) => {
            const selected = activeTab === key;
            return (
              <ListItemButton
                key={key}
                selected={selected}
                aria-current={selected ? "page" : undefined}
                onClick={() => selectTab(key)}
                sx={{ borderRadius: 1, mb: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Icon fontSize="small" color={selected ? "primary" : "inherit"} />
                </ListItemIcon>
                <ListItemText
                  primary={label}
                  slotProps={{ primary: { sx: { fontSize: 14, fontWeight: selected ? 600 : 400 } } }}
                />
              </ListItemButton>
            );
          })}
        </List>

        <Box sx={{ minWidth: 0 }}>
          {activeTab === "perfil" && <PerfilTab />}
          {activeTab === "seguridad" && <SeguridadTab />}
          {activeTab === "preferencias" && <PreferenciasTab />}
        </Box>
      </Box>
    </Box>
  );
}
