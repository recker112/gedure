/**
 * React
 */
import { useState } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * MUI
 */
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import SectionLabel from "../../../components/ui/SectionLabel";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";
import useTitleHook from "../../../hooks/utils/useTitleHook";

/**
 * Module
 */
import { useGetMonederosQuery } from "../finanzasApi";
import MonederoDetalleDialog from "./MonederoDetalleDialog";
import MonederosTable from "./MonederosTable";
import TransferirMonederoDialog from "./TransferirMonederoDialog";

/**
 * Pantalla Monederos (`/gedure/finanzas/monederos`).
 */
export default function MonederosPage() {
  useTitleHook("Monederos");
  const can = useCanAccess();
  const canTransferir = can({ permission: "finanzas.monedero.transferir" });
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [conSaldo, setConSaldo] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const [detalleDlg, setDetalleDlg] = useState({ open: false, openKey: 0, userId: null });
  const [transfDlg, setTransfDlg] = useState({ open: false, openKey: 0, origen: null });

  const { data, isLoading, isError, error, refetch } = useGetMonederosQuery({
    page,
    per_page: perPage,
    search: search.trim() || undefined,
    con_saldo: conSaldo || undefined,
  });

  const items = data?.items ?? [];

  const handleTransferFrom = (cuenta) => {
    setDetalleDlg((prev) => ({ ...prev, open: false }));
    setTransfDlg((prev) => ({ open: true, openKey: prev.openKey + 1, origen: cuenta }));
  };

  return (
    <Box>
      <Box>
        <SectionLabel sx={{ mb: 0.5 }}>Administración · Finanzas</SectionLabel>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, md: 32 }, lineHeight: 1.15 }}>
          Monederos
        </Typography>
        <Typography color="textSecondary" sx={{ mt: 0.5, fontSize: 15 }}>
          Consulta el saldo en USD referencial, el historial inmutable de recargas con su tasa BCV original y gestiona ajustes o transferencias.
        </Typography>
      </Box>

      <Divider sx={{ my: 3, borderColor: "text.primary" }} />

      <Stack spacing={2.5}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.5}
          sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "2fr 1fr" },
              gap: 1.5,
              flex: 1,
            }}
          >
            <TextField
              label="Buscar cuenta"
              size="small"
              placeholder="Nombre, cédula o correo…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />

            <FormControl size="small" fullWidth>
              <InputLabel id="monederos-saldo-label">Saldo</InputLabel>
              <Select
                labelId="monederos-saldo-label"
                label="Saldo"
                value={conSaldo}
                onChange={(e) => {
                  setConSaldo(e.target.value);
                  setPage(1);
                }}
              >
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="true">Con saldo positivo</MenuItem>
                <MenuItem value="false">En cero</MenuItem>
              </Select>
            </FormControl>
          </Box>

          {canTransferir && (
            <Button
              variant="contained"
              startIcon={<SwapHorizIcon />}
              onClick={() => setTransfDlg((prev) => ({ open: true, openKey: prev.openKey + 1, origen: null }))}
              sx={{ alignSelf: { xs: "stretch", md: "center" }, flexShrink: 0 }}
            >
              Transferir saldo
            </Button>
          )}
        </Stack>

        {isLoading && <Skeleton variant="rounded" height={240} />}
        {isError && <LoadError error={error} onRetry={refetch} />}
        {!isLoading && !isError && items.length === 0 && (
          <EmptyState
            title="Sin cuentas encontradas"
            text="Ajusta los filtros de búsqueda para localizar una cuenta."
          />
        )}
        {!isLoading && !isError && items.length > 0 && (
          <>
            <MonederosTable
              items={items}
              onSelect={(row) => setDetalleDlg((prev) => ({ open: true, openKey: prev.openKey + 1, userId: row.user_id }))}
            />
            <PaginationBar
              meta={data?.meta}
              page={page}
              perPage={perPage}
              noun="cuentas"
              selectId="monederos-per-page"
              onPageChange={setPage}
              onPerPageChange={(next) => {
                setPerPage(next);
                setPage(1);
              }}
            />
          </>
        )}
      </Stack>

      <MonederoDetalleDialog
        key={`detalle-${detalleDlg.openKey}`}
        open={detalleDlg.open}
        userId={detalleDlg.userId}
        onClose={() => setDetalleDlg((prev) => ({ ...prev, open: false }))}
        onTransferFrom={handleTransferFrom}
      />

      <TransferirMonederoDialog
        key={`transf-${transfDlg.openKey}`}
        open={transfDlg.open}
        initialOrigen={transfDlg.origen}
        onClose={() => setTransfDlg((prev) => ({ ...prev, open: false }))}
      />
    </Box>
  );
}
