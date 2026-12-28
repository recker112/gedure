/**
 * MUI
 */
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { esES } from "@mui/x-date-pickers/locales";

/**
 * Components
 */
import "../../utils/dayjs";

const LOCALE_TEXT = esES.components.MuiLocalizationProvider.defaultProps.localeText;

/**
 * Configuración de los pickers de `@mui/x-date-pickers`: dayjs en español y
 * textos del calendario traducidos.
 */
export default function DateProvider({ children }) {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es" localeText={LOCALE_TEXT}>
      {children}
    </LocalizationProvider>
  );
}
