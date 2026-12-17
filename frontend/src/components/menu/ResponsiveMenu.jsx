/**
 * MUI
 */
import Drawer from "@mui/material/Drawer";
import Fade from "@mui/material/Fade";
import Popover from "@mui/material/Popover";
import { useTheme } from "@mui/material/styles";

/**
 * Components
 */
import { bottomSheetPaperSx } from "./bottomSheet";
import { useIsDesktop } from "../../hooks/theme/useIsDesktop";

/**
 * Menú que cambia de superficie según el ancho: `Popover` anclado con `Fade`
 * en escritorio (desde `md`) y hoja inferior (`Drawer` sin gestos para no
 * chocar con el SwipeableDrawer de navegación) en móvil.
 */
export default function ResponsiveMenu({ anchorEl, open, onClose, children }) {
  const theme = useTheme();
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={onClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slots={{ transition: Fade }}
        transitionDuration={{
          enter: theme.transitions.duration.enteringScreen,
          exit: theme.transitions.duration.leavingScreen,
        }}
        slotProps={{
          paper: {
            sx: {
              mt: 0.75,
              border: 1,
              borderColor: "divider",
              boxShadow: "0 18px 40px -16px rgba(0, 0, 0, 0.25)",
            },
          },
        }}
      >
        {children}
      </Popover>
    );
  }

  return (
    <Drawer
      anchor="bottom"
      open={Boolean(open)}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            ...bottomSheetPaperSx,
            maxHeight: "80vh",
            pb: "env(safe-area-inset-bottom)",
            pl: "env(safe-area-inset-left)",
            pr: "env(safe-area-inset-right)",
          },
        },
      }}
    >
      {children}
    </Drawer>
  );
}
