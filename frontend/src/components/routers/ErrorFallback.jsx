/**
 * React
 */
import { useEffect, useState } from "react";
import { useRouteError } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";

/**
 * Components
 */
import Fallback from "./Fallback";
import { buildReport, describeError } from "../utils/errorReport";
import { isChunkLoadError, isOfflineError } from "../utils/networkError";

/**
 * Pantalla genérica de recarga: texto principal, aviso y un botón que hace
 * `window.location.reload()`.
 */
function ReloadScreen({ title, message, actionLabel }) {
  return (
    <Fallback text={title}>
      <Typography
        variant="body2"
        color="textSecondary"
        sx={{ textAlign: "center", px: 5 }}
      >
        {message}
      </Typography>
      <Button
        variant="contained"
        color="primary"
        sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
        onClick={() => window.location.reload()}
      >
        {actionLabel}
      </Button>
    </Fallback>
  );
}

/**
 * Pantalla para `OfflineError` (la comprobación de sesión no llegó al
 * servidor). "Reintentar" recarga la página en vez de usar
 * `useRevalidator().revalidate()` porque las rutas raíz con
 * `shouldRevalidate: () => false` bloquean también la revalidación manual.
 * La recarga repite el flujo inicial completo y mantiene el token guardado.
 */
function OfflineScreen() {
  return (
    <ReloadScreen
      title="No se pudo conectar con el servidor"
      message="Revisa tu conexión a internet o inténtalo de nuevo en unos minutos. Tu sesión sigue guardada."
      actionLabel="Reintentar"
    />
  );
}

/**
 * Pantalla para `ChunkLoadError` (`lazyPage` no pudo bajar el chunk de la
 * página: se desplegó una versión nueva). Sin recarga automática: el usuario
 * decide cuándo con el botón.
 */
function NewVersionScreen() {
  return (
    <ReloadScreen
      title="Hay una nueva versión de Gedure"
      message="Recarga la página para continuar con la versión más reciente. Tu sesión sigue guardada."
      actionLabel="Recargar"
    />
  );
}

export default function ErrorFallback() {
  const error = useRouteError();

  if (isOfflineError(error)) return <OfflineScreen />;
  if (isChunkLoadError(error)) {
    // Sin red el chunk falla igual: no es una versión nueva, es "sin conexión".
    return navigator.onLine === false ? <OfflineScreen /> : <NewVersionScreen />;
  }
  return <GenericError error={error} />;
}

function GenericError({ error }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  /**
   * Lo único que hay que fijar es el instante: si se leyera el reloj en cada
   * render, abrir el detalle o copiar le pondrían una marca de tiempo
   * distinta al mismo fallo. El inicializador perezoso de useState corre una
   * sola vez por montaje y su valor no se descarta nunca. Describir y
   * formatear son puros y baratos, así que van en el render sin envolver.
   */
  const [occurredAt] = useState(() => new Date().toISOString());

  const { title, body } = describeError(error);
  const report = buildReport({ title, body }, occurredAt);

  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles (o contexto no seguro): al menos que el
      // texto quede seleccionable a mano abriendo el detalle.
      setOpen(true);
    }
  };

  return (
    <Fallback text="Error interno en la aplicación" homeButton>
      <Stack spacing={1} sx={{ alignItems: "center", width: "100%", px: 2 }}>
        <Typography
          sx={{
            textAlign: "center",
            fontFamily: "monospace",
            wordBreak: "break-word",
            opacity: 0.7,
            maxWidth: 450,
          }}
          noWrap
        >
          {title}
        </Typography>

        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", justifyContent: "center" }}>
          <Button
            size="small"
            variant="text"
            color="inherit"
            startIcon={open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            onClick={() => setOpen((prev) => !prev)}
          >
            {open ? "Ocultar detalles" : "Ver detalles"}
          </Button>

          <Button
            size="small"
            variant="text"
            color="inherit"
            startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
            onClick={handleCopy}
          >
            {copied ? "Copiado" : "Copiar para soporte"}
          </Button>
        </Box>

        <Collapse in={open} sx={{ width: "100%", maxWidth: 720 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              maxHeight: 320,
              overflow: "auto",
              bgcolor: "background.default",
              textAlign: "left",
            }}
          >
            <Typography
              component="pre"
              variant="caption"
              sx={{
                m: 0,
                fontFamily: "monospace",
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
              }}
            >
              {report}
            </Typography>
          </Paper>
        </Collapse>
      </Stack>
    </Fallback>
  );
}
