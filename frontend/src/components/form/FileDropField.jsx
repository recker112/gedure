/**
 * React
 */
import { useId, useRef, useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";

const formatBytes = (bytes) => {
  if (typeof bytes !== "number" || Number.isNaN(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const matchesExtension = (file, extensions) => {
  if (!extensions || extensions.length === 0) return true;
  const lower = (file?.name ?? "").toLowerCase();
  return extensions.some((ext) => lower.endsWith(ext.toLowerCase()));
};

/**
 * Campo reutilizable de selección y arrastre de archivo (`components/form/`,
 * docs/fases/fase-1-usuarios.md §5.6). Valida extensión y tamaño máximo en el
 * cliente y delega el archivo elegido vía `onChange(file | null)`.
 */
export default function FileDropField({
  value = null,
  onChange,
  accept = ".csv,.xlsx",
  extensions = [".csv", ".xlsx"],
  maxSizeBytes = 5 * 1024 * 1024,
  label = "Arrastra tu archivo aquí o selecciónalo desde tu equipo",
  helperText = "Formatos admitidos: Excel (.xlsx) o CSV (.csv). Máximo 5 MB.",
  error = null,
  disabled = false,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState(null);

  const visibleError = error || localError;

  const pickFile = (file) => {
    if (!file) return;
    if (!matchesExtension(file, extensions)) {
      setLocalError(`Formato no admitido. Usa ${extensions.join(" o ")}.`);
      return;
    }
    if (maxSizeBytes && file.size > maxSizeBytes) {
      setLocalError(`El archivo supera el máximo permitido (${formatBytes(maxSizeBytes)}).`);
      return;
    }
    setLocalError(null);
    onChange?.(file);
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    if (file) pickFile(file);
    // Permite volver a elegir el mismo archivo si el usuario lo quita
    event.target.value = "";
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer?.files?.[0] ?? null;
    if (file) pickFile(file);
  };

  const handleClear = (event) => {
    event.stopPropagation();
    setLocalError(null);
    onChange?.(null);
  };

  return (
    <Box>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={handleInputChange}
        style={{ display: "none" }}
        aria-label="Seleccionar archivo"
      />

      <Box
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        sx={{
          border: "1.5px dashed",
          borderColor: visibleError
            ? "error.main"
            : dragging
              ? "primary.main"
              : value
                ? "text.primary"
                : "divider",
          borderRadius: 1.5,
          px: 2.5,
          py: value ? 2 : 3.5,
          textAlign: value ? "left" : "center",
          bgcolor: dragging ? "action.hover" : "background.paper",
          cursor: disabled ? "default" : "pointer",
          opacity: disabled ? 0.6 : 1,
          transition: "border-color 140ms ease, background-color 140ms ease",
          "&:hover": disabled ? undefined : { borderColor: visibleError ? "error.main" : "text.primary" },
          "&:focus-visible": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 2,
          },
        }}
      >
        {value ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", justifyContent: "space-between" }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
              <InsertDriveFileOutlinedIcon color="primary" />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {value.name}
                </Typography>
                <Typography variant="caption" color="textSecondary">
                  {formatBytes(value.size)}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
              <Button
                type="button"
                size="small"
                variant="text"
                disabled={disabled}
                onClick={(event) => {
                  event.stopPropagation();
                  inputRef.current?.click();
                }}
              >
                Cambiar
              </Button>
              <IconButton
                size="small"
                aria-label="Quitar archivo"
                disabled={disabled}
                onClick={handleClear}
              >
                <DeleteOutlinedIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
        ) : (
          <Stack spacing={1} sx={{ alignItems: "center" }}>
            <CloudUploadOutlinedIcon sx={{ fontSize: 32, color: dragging ? "primary.main" : "text.secondary" }} />
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {label}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {helperText}
            </Typography>
          </Stack>
        )}
      </Box>

      {visibleError && (
        <Typography variant="caption" color="error" sx={{ display: "block", mt: 0.75 }}>
          {visibleError}
        </Typography>
      )}
    </Box>
  );
}
