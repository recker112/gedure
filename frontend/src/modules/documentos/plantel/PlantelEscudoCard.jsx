/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import UploadOutlinedIcon from "@mui/icons-material/UploadOutlined";

/**
 * Components
 */
import FileDropField from "../../../components/form/FileDropField";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import SectionLabel from "../../../components/ui/SectionLabel";

/**
 * Module
 */
import {
  useGetEscudoPlantelQuery,
  useRestaurarEscudoPlantelMutation,
  useSubirEscudoPlantelMutation,
} from "../documentosApi";

/**
 * Tarjeta lateral de vista previa, carga y restauración del escudo institucional.
 */
export default function PlantelEscudoCard({ plantel }) {
  const [archivo, setArchivo] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const { data: escudoUrl, isLoading: loadingEscudo } = useGetEscudoPlantelQuery(undefined, {
    skip: !plantel?.tiene_escudo,
  });
  const [subirEscudo, { isLoading: subiendo }] = useSubirEscudoPlantelMutation();
  const [restaurarEscudo, { isLoading: restaurando }] = useRestaurarEscudoPlantelMutation();

  const handleUpload = async () => {
    if (!archivo) return;
    const res = await subirEscudo({ archivo });
    if (!res.error) setArchivo(null);
  };

  const handleConfirmRestore = async () => {
    const res = await restaurarEscudo();
    if (!res.error) {
      setConfirmOpen(false);
      setArchivo(null);
    }
  };

  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        bgcolor: "background.surface",
        p: { xs: 2.5, sm: 3 },
      }}
    >
      <Stack spacing={2.5}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
          <SectionLabel>Escudo institucional</SectionLabel>
          <Chip
            size="small"
            label={plantel.tiene_escudo_personalizado ? "Personalizado" : "Escudo base"}
            color={plantel.tiene_escudo_personalizado ? "primary" : "default"}
            variant={plantel.tiene_escudo_personalizado ? "filled" : "outlined"}
          />
        </Stack>

        <Box
          sx={{
            width: 128,
            height: 128,
            mx: "auto",
            p: 1.5,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "background.default",
            border: 1,
            borderColor: "divider",
            borderRadius: 1.5,
          }}
        >
          {loadingEscudo ? (
            <Skeleton variant="rounded" width={96} height={96} />
          ) : escudoUrl ? (
            <Box
              component="img"
              src={escudoUrl}
              alt="Escudo del plantel"
              sx={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
            />
          ) : (
            <SchoolOutlinedIcon sx={{ fontSize: 48, color: "text.secondary" }} />
          )}
        </Box>

        <Typography variant="caption" color="textSecondary" sx={{ textAlign: "center" }}>
          La imagen se optimiza automáticamente a PNG para los encabezados de boletas y reportes.
        </Typography>

        <FileDropField
          value={archivo}
          onChange={setArchivo}
          accept=".png,.jpg,.jpeg,.webp"
          extensions={[".png", ".jpg", ".jpeg", ".webp"]}
          maxSizeBytes={2 * 1024 * 1024}
          label="Arrastra el escudo o selecciónalo"
          helperText="PNG, JPG o WebP. Máximo 2 MB."
          disabled={subiendo || restaurando}
        />

        <Stack spacing={1}>
          <Button
            variant="contained"
            size="small"
            fullWidth
            startIcon={<UploadOutlinedIcon />}
            disabled={!archivo || restaurando}
            loading={subiendo}
            onClick={handleUpload}
          >
            Subir escudo
          </Button>

          {plantel.tiene_escudo_personalizado && (
            <Button
              variant="outlined"
              color="warning"
              size="small"
              fullWidth
              startIcon={<RestoreOutlinedIcon />}
              disabled={subiendo}
              onClick={() => setConfirmOpen(true)}
            >
              Restaurar escudo base
            </Button>
          )}
        </Stack>
      </Stack>

      <ConfirmDialog
        open={confirmOpen}
        title="Restaurar escudo base"
        text="Se eliminará el escudo personalizado y volverá a mostrarse el escudo institucional por defecto en los nuevos documentos."
        confirmLabel="Restaurar escudo base"
        color="warning"
        loading={restaurando}
        onConfirm={handleConfirmRestore}
        onClose={() => setConfirmOpen(false)}
      />
    </Box>
  );
}
