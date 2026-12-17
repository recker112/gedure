/**
 * React
 */
import { useState } from "react";
import { NavLink } from "react-router-dom";

/**
 * MUI
 */
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Toolbar from "@mui/material/Toolbar";
import MenuIcon from "@mui/icons-material/Menu";

/**
 * Components
 */
import BrandLink from "./BrandLink";
import MobileMenu from "./MobileMenu";
import ThemeToggle from "./ThemeToggle";
import SessionButton from "./SessionButton";
import { navItems } from "./navItems";

/**
 * Barra superior pública plana (sin blur ni sombras, estética BluLabel).
 * Enlaces subrayados con filete de 2px en el activo; desde <md abre MobileMenu.
 */
export default function PublicAppBar() {
  const [open, setOpen] = useState(false);

  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{
        bgcolor: "background.appbar",
        borderBottom: 1,
        borderColor: "divider",
        pt: "env(safe-area-inset-top)",
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 2, minHeight: { xs: 62, md: 68 } }}>
          <BrandLink />

          <Box
            component="nav"
            aria-label="Principal"
            sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.75, mx: "auto" }}
          >
            {navItems.map(({ label, to, end }) => (
              <Box
                key={to}
                component={NavLink}
                to={to}
                end={end}
                sx={{
                  px: 1.5,
                  py: 1,
                  fontSize: 14.5,
                  fontWeight: 500,
                  color: "text.secondary",
                  textDecoration: "none",
                  borderBottom: 2,
                  borderColor: "transparent",
                  transition: "color 0.18s ease, border-color 0.18s ease",
                  "&:hover": { color: "text.primary" },
                  "&.active": {
                    color: "text.primary",
                    fontWeight: 600,
                    borderBottomColor: "primary.main",
                  },
                }}
              >
                {label}
              </Box>
            ))}
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, ml: { xs: "auto", md: 0 } }}>
            <ThemeToggle sx={{ display: { xs: "none", sm: "inline-flex" }, color: "text.secondary" }} />
            <SessionButton sx={{ display: { xs: "none", sm: "inline-flex" } }} />
            <IconButton
              aria-label="Abrir menú"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              sx={{ display: { md: "none" } }}
            >
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </Container>
      <MobileMenu open={open} onClose={() => setOpen(false)} />
    </AppBar>
  );
}
