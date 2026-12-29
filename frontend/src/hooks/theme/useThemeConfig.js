/**
 * React
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useDispatch } from "react-redux";

/**
 * MUI
 */
import { createTheme, responsiveFontSizes } from "@mui/material/styles";

/**
 * Tema
 */
import themes from "../../themes";
import { useThemeSelection } from "./useThemeSelection";
import { readLocal, STORAGE_PREFIX } from "../../components/utils/storage";
import { updateUserConfig } from "../../store/reducers/user/configReducer";

/**
 * Lora en toda la web (pública, acceso y Gedure); se carga en index.html
 * (Google Fonts, rango variable 400–700 normal e itálica), siguiendo la
 * disciplina tipográfica editorial del tema.
 */
const FONT = ['"Lora"', "Georgia", "serif"].join(",");

/**
 * Superficie de los toasts (Sonner via NotifyAlert) y SnackbarContent, desde
 * el bloque `toast` de la paleta del tema activo (`border` solo en oscuro).
 */
const toastSurface = (toast) => ({
  backgroundColor: toast.background,
  color: toast.text,
  border: toast.border ? `1px solid ${toast.border}` : "none",
  borderRadius: 6,
  boxShadow: "0 26px 50px -22px rgba(0,0,0,.55)",
});

/**
 * Tema de MUI de una variante y un modo (ya saneados).
 */
export const createAppTheme = (variant, mode) =>
  responsiveFontSizes(
    createTheme({
      palette: {
        mode,
        ...themes[variant][mode],
      },
      shape: { borderRadius: 8 },
      typography: {
        fontFamily: FONT,
        fontWeightMedium: 500,
        h1: { fontWeight: 600, letterSpacing: "-0.015em" },
        h2: { fontWeight: 600, letterSpacing: "-0.015em" },
        h3: { fontWeight: 600, letterSpacing: "-0.01em" },
        h4: { fontWeight: 600 },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 600 },
        overline: { fontWeight: 500, fontSize: "0.75rem", letterSpacing: "0.24em", lineHeight: 1.4 },
      },
      components: {
        MuiAlert: {
          defaultProps: { icon: false, variant: "standard" },
          styleOverrides: {
            root: ({ ownerState, theme }) => {
              const sev = ownerState.severity ?? "info";
              const c = theme.palette[sev];

              // Toasts de Sonner (NotifyAlert): <Alert variant="filled">.
              // Superficie oscura del tema (`palette.toast`) en ambos modos,
              // con punto de severidad de la paleta oscura para garantizar >= 4.5:1.
              if (ownerState.variant === "filled") {
                const isDark = theme.palette.mode === "dark";
                const bright = themes[variant].dark[sev];
                return {
                  ...toastSurface(theme.palette.toast),
                  padding: "4px 14px",
                  minWidth: 280,
                  alignItems: "center",
                  fontWeight: 400,
                  "&::before": {
                    content: '""',
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    backgroundColor: isDark ? bright.dark : bright.main,
                    marginRight: 10,
                    flex: "none",
                  },
                  "& .MuiAlert-message": {
                    padding: "6px 0",
                    fontSize: 12.5,
                    color: "inherit",
                  },
                  "& .MuiAlert-action": {
                    padding: "0 0 0 12px",
                    marginRight: 0,
                    color: bright.dark,
                  },
                  "& .MuiAlert-action .MuiButton-root": {
                    fontWeight: 600,
                    minWidth: 0,
                  },
                };
              }

              // Banner bajo el AppBar: <Alert variant="banner">
              if (ownerState.variant === "banner") {
                return {
                  backgroundColor: c.light,
                  borderBottom: `1px solid ${c.main}`,
                  borderRadius: 0,
                  padding: theme.spacing(0.5, 2),
                  [theme.breakpoints.up("md")]: {
                    paddingInline: theme.spacing(5),
                  },
                  alignItems: "center",
                  color: c.dark,
                  "& .MuiAlert-message": {
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "baseline",
                    columnGap: 14,
                    padding: "6px 0",
                    fontSize: 13,
                    color: theme.palette.text.secondary,
                  },
                  "& .MuiAlertTitle-root": {
                    margin: 0,
                    whiteSpace: "nowrap",
                    color: c.dark,
                  },
                  "& .MuiAlert-action": {
                    color: c.dark,
                    padding: "0 0 0 16px",
                  },
                };
              }

              // En línea (standard): filete izquierdo 2px + fondo tenue
              return {
                backgroundColor: c.light,
                borderLeft: `2px solid ${c.main}`,
                borderRadius: "0 4px 4px 0",
                padding: "10px 16px 12px",
                color: c.dark,
                "& .MuiAlert-message": {
                  minWidth: 0,
                  padding: 0,
                  fontSize: 13.5,
                  lineHeight: 1.55,
                  color: theme.palette.text.secondary,
                  overflowWrap: "anywhere",
                },
                "& .MuiAlertTitle-root, & .MuiAlert-message strong": {
                  color: c.dark,
                },
                "& .MuiAlert-action": {
                  color: c.dark,
                  padding: 0,
                  alignItems: "center",
                },
              };
            },
          },
        },
        MuiAlertTitle: {
          styleOverrides: {
            root: {
              fontSize: 10,
              letterSpacing: ".16em",
              textTransform: "uppercase",
              margin: "0 0 3px",
            },
          },
        },
        MuiSnackbarContent: {
          styleOverrides: {
            root: ({ theme }) => toastSurface(theme.palette.toast),
          },
        },
        MuiPaper: {
          styleOverrides: { root: { backgroundImage: "none" } },
        },
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: {
            root: { borderRadius: 8, textTransform: "none", fontWeight: 600 },
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderRadius: 8,
              backgroundColor: theme.palette.background.surface ?? theme.palette.background.paper,
            }),
          },
        },
        MuiPickersOutlinedInput: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderRadius: 8,
              backgroundColor: theme.palette.background.surface ?? theme.palette.background.paper,
            }),
          },
        },
        MuiCard: {
          defaultProps: { variant: "outlined" },
          styleOverrides: {
            root: ({ theme }) => ({
              borderRadius: 8,
              backgroundColor: theme.palette.background.surface ?? theme.palette.background.paper,
            }),
          },
        },
        MuiChip: {
          styleOverrides: {
            root: { maxWidth: "100%" },
            label: { overflow: "hidden", textOverflow: "ellipsis" },
          },
        },
        MuiLink: {
          defaultProps: { underline: "hover" },
        },
      },
    }),
  );

/**
 * El tema vive en Redux (userConfig). Este hook lo traduce a un tema de MUI
 * y refleja en Redux los cambios hechos en otras pestañas: el evento
 * `storage` no llega a la pestaña que escribió, así que no hay bucle.
 */
export const useThemeConfig = () => {
  const dispatch = useDispatch();
  const { mode, variant } = useThemeSelection();
  const themeKey = `${variant}:${mode}`;
  const prevThemeKeyRef = useRef(themeKey);

  useLayoutEffect(() => {
    if (prevThemeKeyRef.current === themeKey) return undefined;
    prevThemeKeyRef.current = themeKey;

    const root = document.documentElement;
    root.dataset.themeSwitching = "";
    // Fuerza recálculo de estilos antes del pintado para cancelar transiciones previas.
    void window.getComputedStyle(root).opacity;

    let frame2 = 0;
    const frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        delete root.dataset.themeSwitching;
      });
    });

    return () => {
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
      delete root.dataset.themeSwitching;
    };
  }, [themeKey]);

  useEffect(() => {
    function onStorage(e) {
      // e.key === null: otra pestaña hizo localStorage.clear().
      if (e.key === null || e.key === `${STORAGE_PREFIX}userConfig.theme`) {
        const value = readLocal("userConfig.theme", null);
        if (value) dispatch(updateUserConfig({ key: "theme", value, notSave: true }));
      }
      if (e.key === null || e.key === `${STORAGE_PREFIX}userConfig.themeVariant`) {
        const value = readLocal("userConfig.themeVariant", "default");
        dispatch(updateUserConfig({ key: "themeVariant", value, notSave: true }));
      }
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [dispatch]);

  // Memoizado por semántica: el ThemeProvider necesita un tema con identidad
  // estable; un objeto nuevo en cada render re-estilaría toda la app.
  return useMemo(() => createAppTheme(variant, mode), [variant, mode]);
};
