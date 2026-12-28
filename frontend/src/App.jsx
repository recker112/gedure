/**
 * MUI
 */
import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";

/**
 * Redux
 */
import { Provider } from "react-redux";
import store from "./store";

/**
 * Sonner (avisos: components/notify/notify.jsx)
 */
import { Toaster } from "sonner";

/**
 * Components
 */
import PwaInstallProvider from "./hooks/pwa/PwaInstallProvider";
import { useThemeConfig } from "./hooks/theme/useThemeConfig";
import Router from "./Router";

/**
 * Margen inferior de Sonner: suma la altura publicada por `PanelBottomNav` en
 * `--gd-bottom-nav-offset` (56px + zona segura en móvil, 0 en escritorio o
 * fuera del panel) para que los avisos nunca tapen la barra inferior.
 */
const TOAST_BOTTOM_OFFSET = {
  desktop: "calc(24px + var(--gd-bottom-nav-offset, 0px))",
  mobile: "calc(16px + var(--gd-bottom-nav-offset, 0px))",
};

/**
 * El tema sale del store, así que tiene que renderizarse dentro del Provider.
 * El <Toaster /> va aquí para que los avisos (MUI Alert) usen el tema.
 */
function ThemedApp({ children }) {
  const themeConfig = useThemeConfig();

  return (
    <ThemeProvider theme={themeConfig}>
      <CssBaseline enableColorScheme />
      <Toaster
        position="bottom-right"
        visibleToasts={3}
        duration={5000}
        offset={{ bottom: TOAST_BOTTOM_OFFSET.desktop }}
        mobileOffset={{ bottom: TOAST_BOTTOM_OFFSET.mobile }}
        containerAriaLabel="Avisos"
      />
      {children}
    </ThemeProvider>
  );
}

/**
 * Proveedores globales (store + tema). Los tests los usan con un router en
 * memoria en lugar del de navegador.
 */
export function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <PwaInstallProvider>
        <ThemedApp>{children}</ThemedApp>
      </PwaInstallProvider>
    </Provider>
  );
}

export default function App() {
  return (
    <AppProviders>
      <Router />
    </AppProviders>
  );
}
