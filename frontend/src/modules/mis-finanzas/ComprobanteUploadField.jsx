/**
 * React Hook Form
 */
import { Controller, useFormContext } from "react-hook-form";

/**
 * MUI
 */
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";

const MAX_COMPROBANTE_BYTES = 5 * 1024 * 1024;

/**
 * Campo para adjuntar y validar el comprobante de pago dentro de ReportarPagoPanel.
 */
export default function ComprobanteUploadField({ disabled = false }) {
  const {
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useFormContext();

  return (
    <Controller
      name="comprobante"
      control={control}
      render={({ field }) => (
        <Stack spacing={0.75}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
            <Button component="label" variant="outlined" size="small" startIcon={<UploadFileOutlinedIcon />} disabled={disabled}>
              {field.value ? field.value.name : "Adjuntar comprobante (opcional)"}
              <input
                hidden
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                aria-label="Comprobante de pago"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  clearErrors("comprobante");
                  if (file && file.size > MAX_COMPROBANTE_BYTES) {
                    field.onChange(null);
                    setError("comprobante", { message: "El comprobante no puede superar 5 MB." });
                    e.target.value = "";
                    return;
                  }
                  field.onChange(file);
                }}
              />
            </Button>
            {field.value && (
              <Button
                size="small"
                color="inherit"
                disabled={disabled}
                onClick={() => {
                  field.onChange(null);
                  clearErrors("comprobante");
                }}
              >
                Quitar
              </Button>
            )}
          </Stack>
          <Typography variant="caption" color={errors.comprobante ? "error" : "textSecondary"}>
            {errors.comprobante?.message || "Formatos admitidos: JPG, PNG, WebP o PDF (máx. 5 MB)."}
          </Typography>
        </Stack>
      )}
    />
  );
}
