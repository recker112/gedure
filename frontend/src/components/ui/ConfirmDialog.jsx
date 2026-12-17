/**
 * MUI
 */
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";

/**
 * Components
 */
import ResponsiveDialog from "./ResponsiveDialog";

/**
 * Confirmación de una acción que no se deshace igual (suspender, eliminar,
 * revocar, descartar cambios). `children` añade contenido bajo el texto. En
 * móvil es una hoja inferior compacta.
 */
export default function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = "Confirmar",
  color = "primary",
  loading = false,
  onConfirm,
  onClose,
  children,
}) {
  return (
    <ResponsiveDialog
      open={open}
      onClose={loading ? undefined : onClose}
      aria-labelledby="confirm-dialog-title"
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle id="confirm-dialog-title">{title}</DialogTitle>
      <DialogContent>
        {text && <DialogContentText>{text}</DialogContentText>}
        {children}
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onClose} disabled={loading}>
          Cancelar
        </Button>
        <Button variant="contained" color={color} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </ResponsiveDialog>
  );
}
