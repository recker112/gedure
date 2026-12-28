/**
 * React
 */
import { useRef, useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Collapse from "@mui/material/Collapse";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import HelpOutlinedIcon from "@mui/icons-material/HelpOutlined";
import LinkIcon from "@mui/icons-material/Link";
import TitleIcon from "@mui/icons-material/Title";

/**
 * Components
 */
import MarkdownView from "./MarkdownView";

const LINE_PREFIXES = {
  h2: { prefix: "## ", placeholder: "Título de sección" },
  h3: { prefix: "### ", placeholder: "Subtítulo" },
  ul: { prefix: "- ", placeholder: "Elemento de lista" },
  ol: { prefix: "1. ", placeholder: "Primer paso" },
  quote: { prefix: "> ", placeholder: "Nota o cita destacada" },
};

const TOOLBAR_ACTIONS = [
  { key: "h2", label: "Encabezado", Icon: TitleIcon, sx: { fontSize: 19 } },
  { key: "h3", label: "Subtítulo", Icon: TitleIcon, sx: { fontSize: 15 } },
  { key: "bold", label: "Negrita", Icon: FormatBoldIcon },
  { key: "italic", label: "Cursiva", Icon: FormatItalicIcon },
  { key: "ul", label: "Lista con viñetas", Icon: FormatListBulletedIcon },
  { key: "ol", label: "Lista numerada", Icon: FormatListNumberedIcon },
  { key: "quote", label: "Cita", Icon: FormatQuoteIcon },
  { key: "link", label: "Enlace", Icon: LinkIcon },
];

const DEFAULT_HELPER = "Usa los botones de arriba para dar formato o abre «Guía de formato» para ver qué se admite.";

/**
 * Aplica una acción de formato Markdown sobre la selección actual y devuelve el
 * nuevo texto junto con el rango de selección resultante.
 */
function applyMarkdownFormat(text, start, end, action) {
  const safeText = String(text ?? "");
  const from = Math.max(0, Math.min(start ?? safeText.length, safeText.length));
  const to = Math.max(from, Math.min(end ?? from, safeText.length));
  const selected = safeText.slice(from, to);

  if (action in LINE_PREFIXES) {
    const { prefix, placeholder } = LINE_PREFIXES[action];
    if (!selected) {
      const before = safeText.slice(0, from);
      const after = safeText.slice(to);
      const needsLeadingNewline = before.length > 0 && !before.endsWith("\n");
      const inserted = `${needsLeadingNewline ? "\n" : ""}${prefix}${placeholder}`;
      const nextStart = from + (needsLeadingNewline ? 1 : 0) + prefix.length;
      return {
        nextValue: `${before}${inserted}${after}`,
        nextStart,
        nextEnd: nextStart + placeholder.length,
      };
    }

    const lineStart = safeText.lastIndexOf("\n", from - 1) + 1;
    const rawLineEnd = safeText.indexOf("\n", to);
    const lineEnd = rawLineEnd === -1 ? safeText.length : rawLineEnd;
    const block = safeText.slice(lineStart, lineEnd);
    const formatted = block
      .split("\n")
      .map((line) => (line.trim() === "" ? line : `${prefix}${line}`))
      .join("\n");

    return {
      nextValue: `${safeText.slice(0, lineStart)}${formatted}${safeText.slice(lineEnd)}`,
      nextStart: lineStart,
      nextEnd: lineStart + formatted.length,
    };
  }

  if (action === "bold" || action === "italic") {
    const marker = action === "bold" ? "**" : "*";
    const inner = selected || (action === "bold" ? "texto en negrita" : "texto en cursiva");
    const inserted = `${marker}${inner}${marker}`;
    const nextStart = from + marker.length;
    return {
      nextValue: `${safeText.slice(0, from)}${inserted}${safeText.slice(to)}`,
      nextStart,
      nextEnd: nextStart + inner.length,
    };
  }

  if (action === "link") {
    const isUrl = /^(https?:\/\/|\/)/i.test(selected.trim());
    const label = isUrl ? "texto del enlace" : selected || "texto del enlace";
    const url = isUrl ? selected.trim() : "https://ejemplo.com";
    const inserted = `[${label}](${url})`;
    const nextStart = isUrl ? from + 1 : from + label.length + 3;
    const nextEnd = nextStart + (isUrl ? label.length : url.length);
    return {
      nextValue: `${safeText.slice(0, from)}${inserted}${safeText.slice(to)}`,
      nextStart,
      nextEnd,
    };
  }

  return { nextValue: safeText, nextStart: from, nextEnd: to };
}

/**
 * Editor de Markdown básico con barra de formato visual, guía desplegable en
 * lenguaje claro (qué sí y qué no se admite) y pestañas Editar / Vista previa.
 */
export default function MarkdownEditor({
  value = "",
  onChange,
  onBlur,
  inputRef,
  label = "Contenido",
  required = false,
  disabled = false,
  minRows = 7,
  error = false,
  helperText = "",
  imageHint = null,
}) {
  const [tab, setTab] = useState("edit");
  const [helpOpen, setHelpOpen] = useState(false);
  const localRef = useRef(null);

  const assignRef = (node) => {
    localRef.current = node;
    if (typeof inputRef === "function") inputRef(node);
  };

  const handleFormat = (action) => {
    if (disabled) return;
    const el = localRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const { nextValue, nextStart, nextEnd } = applyMarkdownFormat(value, start, end, action);

    onChange?.(nextValue);

    window.requestAnimationFrame(() => {
      const target = localRef.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange?.(nextStart, nextEnd);
    });
  };

  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: 1,
          borderColor: "divider",
          mb: 1.25,
          flexWrap: "wrap",
          rowGap: 0.5,
        }}
      >
        <Tabs value={tab} onChange={(_e, next) => setTab(next)} sx={{ minHeight: 40 }}>
          <Tab value="edit" label="Editar" sx={{ minHeight: 40, py: 0.75 }} />
          <Tab value="preview" label="Vista previa" sx={{ minHeight: 40, py: 0.75 }} />
        </Tabs>

        <Button
          type="button"
          size="small"
          color="inherit"
          startIcon={<HelpOutlinedIcon fontSize="small" />}
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen((prev) => !prev)}
          sx={{ mb: 0.5, textTransform: "none" }}
        >
          Guía de formato
        </Button>
      </Stack>

      <Collapse in={helpOpen} unmountOnExit>
        <Box
          sx={{
            p: 2,
            mb: 1.5,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            bgcolor: "background.surface",
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
              Qué puedes usar
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.25, display: "flex", flexDirection: "column", gap: 0.4 }}>
              <Typography component="li" variant="caption" color="textSecondary">
                <strong>Títulos y subtítulos:</strong> <code>## Título</code> y <code>### Subtítulo</code> al inicio de una línea.
              </Typography>
              <Typography component="li" variant="caption" color="textSecondary">
                <strong>Negrita y cursiva:</strong> <code>**negrita**</code> y <code>*cursiva*</code>.
              </Typography>
              <Typography component="li" variant="caption" color="textSecondary">
                <strong>Listas:</strong> guion <code>- elemento</code> para viñetas o <code>1. paso</code> para listas numeradas.
              </Typography>
              <Typography component="li" variant="caption" color="textSecondary">
                <strong>Citas y texto resaltado:</strong> <code>&gt; nota destacada</code> y <code>`código corto`</code>.
              </Typography>
              <Typography component="li" variant="caption" color="textSecondary">
                <strong>Enlaces:</strong> <code>[Ver más](https://ejemplo.com)</code> o rutas internas como <code>/noticias</code>.
              </Typography>
              <Typography component="li" variant="caption" color="textSecondary">
                <strong>Párrafos:</strong> deja una línea en blanco para separar un párrafo del siguiente.
              </Typography>
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
              Qué no se admite
            </Typography>
            <Typography variant="caption" color="textSecondary" component="p">
              No se permite código HTML (<code>&lt;b&gt;</code>, <code>&lt;br&gt;</code>, <code>&lt;iframe&gt;</code>), tablas, colores o tamaños de letra personalizados, ni imágenes pegadas dentro del texto.
            </Typography>
            {imageHint && (
              <Typography variant="caption" color="textPrimary" component="p" sx={{ mt: 0.5, fontWeight: 500 }}>
                {imageHint}
              </Typography>
            )}
          </Box>
        </Box>
      </Collapse>

      {tab === "edit" ? (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Stack
            direction="row"
            spacing={0.25}
            role="toolbar"
            aria-label="Herramientas de formato"
            sx={{
              px: 1,
              py: 0.5,
              border: 1,
              borderColor: "divider",
              borderRadius: 1,
              bgcolor: "background.surface",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            {TOOLBAR_ACTIONS.map(({ key, label: actionLabel, Icon, sx }) => (
              <Tooltip key={key} title={actionLabel}>
                <span>
                  <IconButton
                    type="button"
                    size="small"
                    aria-label={actionLabel}
                    disabled={disabled}
                    onClick={() => handleFormat(key)}
                  >
                    <Icon fontSize="small" sx={sx} />
                  </IconButton>
                </span>
              </Tooltip>
            ))}
          </Stack>

          <TextField
            inputRef={assignRef}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            onBlur={onBlur}
            label={label}
            required={required}
            disabled={disabled}
            fullWidth
            multiline
            minRows={minRows}
            error={error}
            helperText={helperText || DEFAULT_HELPER}
          />
        </Box>
      ) : (
        <Box
          sx={{
            p: 2,
            minHeight: 168,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
            bgcolor: "background.surface",
          }}
        >
          {String(value ?? "").trim() ? (
            <MarkdownView content={value} />
          ) : (
            <Typography variant="body2" color="textSecondary">
              Aún no hay contenido para previsualizar.
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
}
