/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

/**
 * Components
 */
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useDestroyExencionMutation, useGetMorosidadQuery } from "../finanzasApi";
import { ALCANCE_BLOQUEO_LABELS } from "../finanzasLabels";
import ExencionDialog from "./ExencionDialog";
import MorosidadTable from "./MorosidadTable";

const POLICY_SX = {
  p: 2,
  border: 1,
  borderColor: "divider",
  borderRadius: 1.5,
  bgcolor: "background.surface",
};

/**
 * Pantalla Morosidad (`/gedure/finanzas/morosidad`).
 */
export default function MorosidadPage() {
  useTitleHook("Morosidad");
  const can = useCanAccess();
  const canUpdate = can({ permission: "finanzas.deuda.update" });

  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const [exencionDlg, setExencionDlg] = useState({ open: false, openKey: 0, estudiante: null });
  const [revocarDlg, setRevocarDlg] = useState({ open: false, openKey: 0, row: null });

  const { data, isLoading, isError, error, refetch } = useGetMorosidadQuery({
    page,
    per_page: perPage,
    search: search.trim() || undefined,
    estado: estado || undefined,
  });
  const [destroyExencion, { isLoading: isRevoking }] = useDestroyExencionMutation();

  const politica = data?.politica ?? null;
  const items = data?.items ?? [];

  const handleConfirmRevocar = async () => {
    const exencionId = revocarDlg.row?.exencion_activa?.id;
    if (!exencionId) return;
    const res = await destroyExencion({ id: exencionId });
    if (!res.error) setRevocarDlg((prev) => ({ ...prev, open: false }));
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Finanzas</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Morosidad
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Supervisa estudiantes con deudas vencidas, retención de boletas/notas y exenciones temporales por convenio de pago.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={2.5}>
        {politica && (
          <Box sx={POLICY_SX}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", flexWrap: "wrap" }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Retención automática:
                </Typography>
                <Chip
                  size="small"
                  label={politica.bloquear_boletas_por_mora ? "Activa" : "Desactivada"}
                  color={politica.bloquear_boletas_por_mora ? "error" : "default"}
                  variant="outlined"
                />
              </Stack>
              <Typography variant="caption" color="textSecondary" sx={{ overflowWrap: "anywhere" }}>
                Umbral: ≥ {politica.umbral_deudas_vencidas_bloqueo}{" "}
                {politica.umbral_deudas_vencidas_bloqueo === 1 ? "deuda vencida" : "deudas vencidas"} ·{" "}
                Gracia: {politica.dias_gracia_mora} días ·{" "}
                {ALCANCE_BLOQUEO_LABELS[politica.bloquear_alcance] ?? politica.bloquear_alcance}
              </Typography>
            </Stack>
          </Box>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "2fr 1fr" },
            gap: 1.5,
          }}
        >
          <TextField
            label="Buscar estudiante"
            size="small"
            placeholder="Nombre, apellido o cédula…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <FormControl size="small" fullWidth>
            <InputLabel id="morosidad-estado-label">Estado</InputLabel>
            <Select
              labelId="morosidad-estado-label"
              label="Estado"
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="retenida">Retenida</MenuItem>
              <MenuItem value="exenta">Exenta</MenuItem>
            </Select>
          </FormControl>
        </Box>

        {isLoading && <Skeleton variant="rounded" height={240} />}
        {isError && <LoadError error={error} onRetry={refetch} />}
        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title="Sin estudiantes en morosidad"
            text="No se encontraron estudiantes con deudas vencidas para los filtros seleccionados."
          />
        )}
        {!isLoading && !isError && items.length > 0 && (
          <>
            <MorosidadTable
              items={items}
              alcance={politica?.bloquear_alcance}
              canUpdate={canUpdate}
              onOtorgar={(row) => setExencionDlg((prev) => ({ open: true, openKey: prev.openKey + 1, estudiante: row }))}
              onRevocar={(row) => setRevocarDlg((prev) => ({ open: true, openKey: prev.openKey + 1, row }))}
            />
            <PaginationBar
              meta={data?.meta}
              page={page}
              perPage={perPage}
              noun="estudiantes"
              selectId="morosidad-per-page"
              onPageChange={setPage}
              onPerPageChange={(next) => {
                setPerPage(next);
                setPage(1);
              }}
            />
          </>
        )}
      </Stack>

      <ExencionDialog
        key={`exencion-${exencionDlg.openKey}`}
        open={exencionDlg.open}
        estudiante={exencionDlg.estudiante}
        onClose={() => setExencionDlg((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmDialog
        key={`revocar-${revocarDlg.openKey}`}
        open={revocarDlg.open}
        title="Revocar exención de morosidad"
        text={
          revocarDlg.row
            ? `¿Seguro que deseas revocar la exención activa de ${revocarDlg.row.nombre}? Si mantiene deudas vencidas sobre el umbral, volverá a quedar retenido.`
            : ""
        }
        confirmLabel="Revocar exención"
        color="warning"
        loading={isRevoking}
        onConfirm={handleConfirmRevocar}
        onClose={() => setRevocarDlg((prev) => ({ ...prev, open: false }))}
      />
    </Box>
  );
}
