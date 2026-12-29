import { afterEach, describe, expect, test } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { ThemeProvider } from "@mui/material/styles";

import store from "../../store";
import themes from "../../themes";
import { updateUserConfig } from "../../store/reducers/user/configReducer";
import { useThemeConfig } from "../../hooks/theme/useThemeConfig";
import NotifyAlert from "./NotifyAlert";

function Themed() {
  const theme = useThemeConfig();
  return (
    <ThemeProvider theme={theme}>
      <NotifyAlert severity="success" message="Guardado" onClose={() => {}} />
    </ThemeProvider>
  );
}

const setConfig = (key, value) =>
  act(() => {
    store.dispatch(updateUserConfig({ key, value }));
  });

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
};

describe("NotifyAlert: diseño de toasts del tema activo", () => {
  afterEach(() => {
    setConfig("theme", "light");
    setConfig("themeVariant", "default");
    window.localStorage.clear();
  });

  test.each(Object.keys(themes).flatMap((variant) => ["light", "dark"].map((mode) => [variant, mode])))(
    "%s en modo %s usa la superficie `toast` de su paleta",
    (variant, mode) => {
      setConfig("theme", mode);
      setConfig("themeVariant", variant);
      render(
        <Provider store={store}>
          <Themed />
        </Provider>,
      );

      const { toast } = themes[variant][mode];
      const style = getComputedStyle(screen.getByRole("alert"));
      expect(style.backgroundColor).toBe(rgb(toast.background));
      expect(style.color).toBe(rgb(toast.text));
    },
  );
});
