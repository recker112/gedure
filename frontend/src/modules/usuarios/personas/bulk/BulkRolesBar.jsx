/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";

/**
 * Barra contextual para acciones en bloque sobre las personas seleccionadas
 * en la página actual, y resumen de fallos parciales tras enviar.
 */
export default function BulkRolesBar({
  selectedCount,
  failures = [],
  usersById = {},
  onOpenDialog,
  onClear,
  onDismissFailures,
}) {
  if (selectedCount === 0 && failures.length === 0) return null;

  return (
    <Stack spacing={1.5} sx={{ mb: 2 }}>
      {selectedCount > 0 && (
        <Stack
          role="region"
          aria-label="Acciones en bloque"
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          sx={{
            px: 2,
            py: 1.25,
            border: 1,
            borderColor: "primary.main",
            borderLeftWidth: 3,
            borderRadius: 1,
            bgcolor: "primary.light",
            alignItems: { xs: "stretch", sm: "center" },
            justifyContent: "space-between",
          }}
        >
          <Typography variant="body2" sx={{ fontWeight: 600, color: "primary.dark" }}>
            {selectedCount === 1 ? "1 persona seleccionada" : `${selectedCount} personas seleccionadas`}
          </Typography>

          <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button size="small" variant="text" color="inherit" onClick={onClear}>
              Limpiar selección
            </Button>
            <Button
              size="small"
              variant="contained"
              startIcon={<ManageAccountsOutlinedIcon fontSize="small" />}
              onClick={onOpenDialog}
            >
              Cambiar roles
            </Button>
          </Stack>
        </Stack>
      )}

      {failures.length > 0 && (
        <Alert severity="warning" variant="standard" onClose={onDismissFailures}>
          <AlertTitle>
            {failures.length === 1
              ? "1 persona no se pudo actualizar"
              : `${failures.length} personas no se pudieron actualizar`}
          </AlertTitle>
          <Box component="ul" sx={{ m: 0, pl: 2 }}>
            {failures.map((item) => {
              const name = usersById[item.id]?.name ?? `Usuario #${item.id}`;
              return (
                <li key={item.id}>
                  <Typography variant="caption" component="span">
                    <strong>{name}:</strong> {item.msg}
                  </Typography>
                </li>
              );
            })}
          </Box>
        </Alert>
      )}
    </Stack>
  );
}
