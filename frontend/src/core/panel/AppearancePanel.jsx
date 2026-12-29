/**
 * Redux
 */
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import CheckIcon from "@mui/icons-material/Check";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";

/**
 * Components
 */
import themes from "../../themes";
import { useThemeSelection } from "../../hooks/theme/useThemeSelection";
import { updateUserConfig } from "../../store/reducers/user/configReducer";

const THEME_ENTRIES = Object.entries(themes);

/**
 * Selector de apariencia dentro del menú de cuenta: modo
 * Claro/Oscuro y, cuando haya más de una paleta en `themes/index.js`, rejilla
 * de muestras de color.
 */
export default function AppearancePanel() {
  const dispatch = useDispatch();
  const { mode, variant } = useThemeSelection();

  return (
    <Box sx={{ px: 2, py: 1.5 }}>
      <Typography variant="caption" color="textSecondary" component="p" sx={{ mb: 0.75 }}>
        Modo de color
      </Typography>
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        color="primary"
        value={mode}
        aria-label="Modo de color"
        onChange={(_, value) => value && dispatch(updateUserConfig({ key: "theme", value }))}
      >
        <ToggleButton value="light" sx={{ gap: 0.5, textTransform: "none" }}>
          <LightModeOutlinedIcon fontSize="small" /> Claro
        </ToggleButton>
        <ToggleButton value="dark" sx={{ gap: 0.5, textTransform: "none" }}>
          <DarkModeOutlinedIcon fontSize="small" /> Oscuro
        </ToggleButton>
      </ToggleButtonGroup>

      {THEME_ENTRIES.length > 1 && (
        <Box sx={{ mt: 1.5 }}>
          <Typography variant="caption" color="textSecondary" component="p" sx={{ mb: 0.75 }}>
            Tema
          </Typography>
          <Box
            role="group"
            aria-label="Temas disponibles"
            sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}
          >
            {THEME_ENTRIES.map(([key, theme]) => {
              const palette = theme[mode];
              const selected = key === variant;
              return (
                <ButtonBase
                  key={key}
                  aria-label={theme.label}
                  aria-pressed={selected}
                  onClick={() => dispatch(updateUserConfig({ key: "themeVariant", value: key }))}
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 1,
                    pl: 0.75,
                    pr: 1.5,
                    py: 0.625,
                    borderRadius: 999,
                    border: "1px solid",
                    borderColor: selected ? "primary.main" : "divider",
                    bgcolor: selected ? "primary.light" : "background.surface",
                    color: "text.primary",
                    fontSize: 13,
                    fontWeight: selected ? 600 : 500,
                    lineHeight: 1.2,
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      bgcolor: palette.primary.main,
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                    }}
                  >
                    {selected && <CheckIcon sx={{ fontSize: 13, color: palette.primary.contrastText }} />}
                  </Box>
                  <span>{theme.label}</span>
                </ButtonBase>
              );
            })}
          </Box>
        </Box>
      )}
    </Box>
  );
}
