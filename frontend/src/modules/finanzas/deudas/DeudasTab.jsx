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
import Chip from "@mui/material/Chip";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import AddIcon from "@mui/icons-material/Add";

/**
 * Components
 */
import DateInput from "../../../components/form/inputs/DateInput";
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";
import PaginationBar from "../../../components/ui/PaginationBar";
import { INVALID_DATE } from "../../../components/utils/dayjs";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useGetDeudasQuery } from "../finanzasApi";
import { ESTADO_DEUDA_META, TIPO_CONCEPTO_LABELS } from "../finanzasLabels";
import DeudaDetalleDialog from "./DeudaDetalleDialog";
import DeudasTable from "./DeudasTable";
import NuevaDeudaDialog from "./NuevaDeudaDialog";

/**
 * Pestaña de listado, filtros y gestión individual de deudas.
 */
export default function DeudasTab({ periodoId, periodos, onPeriodoChange }) {
  const can = useCanAccess();
  const canCreate = can({ permission: "finanzas.deuda.create" });
  const [searchParams, setSearchParams] = useSearchParams();

  const estudianteIdParam = searchParams.get("estudiante_id") ?? "";
  const representanteIdParam = searchParams.get("representante_id") ?? "";

  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("");
  const [tipo, setTipo] = useState("");
  const [mes, setMes] = useState("");
  const [soloVencidas, setSoloVencidas] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  const [nuevaDlg, setNuevaDlg] = useState({ open: false, openKey: 0 });
  const [detalleDlg, setDetalleDlg] = useState({ open: false, openKey: 0, id: null });

  const { data, isLoading, isError, error, refetch } = useGetDeudasQuery({
    page,
    per_page: perPage,
    search: search.trim() || undefined,
    estado: estado || undefined,
    tipo: tipo || undefined,
    periodo_escolar_id: periodoId || undefined,
    mes_correspondiente: mes && mes !== INVALID_DATE ? mes : undefined,
    vencidas: soloVencidas ? "true" : undefined,
    estudiante_id: estudianteIdParam || undefined,
    representante_id: representanteIdParam || undefined,
  });

  const items = data?.items ?? [];

  const removeDeepFilter = (key) => {
    const next = new URLSearchParams(searchParams);
    next.delete(key);
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  return (
    <Stack spacing={2.5}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "2fr 1fr 1fr 1fr 1fr",
          },
          gap: 1.5,
          alignItems: "center",
        }}
      >
        <TextField
          label="Buscar"
          size="small"
          placeholder="Estudiante, cédula, responsable o concepto…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <FormControl size="small" fullWidth>
          <InputLabel id="deudas-estado-label">Estado</InputLabel>
          <Select
            labelId="deudas-estado-label"
            label="Estado"
            value={estado}
            onChange={(e) => {
              setEstado(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ESTADO_DEUDA_META).map(([value, meta]) => (
              <MenuItem key={value} value={value}>{meta.label}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel id="deudas-tipo-label">Tipo</InputLabel>
          <Select
            labelId="deudas-tipo-label"
            label="Tipo"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value);
              setPage(1);
            }}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(TIPO_CONCEPTO_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>{label}</MenuItem>
            ))}
          </Select>
        </FormControl>

        {periodos.length > 0 && (
          <FormControl size="small" fullWidth>
            <InputLabel id="deudas-periodo-label">Periodo escolar</InputLabel>
            <Select
              labelId="deudas-periodo-label"
              label="Periodo escolar"
              value={periodoId}
              onChange={(e) => {
                onPeriodoChange(e.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="">Todos</MenuItem>
              {periodos.map((p) => (
                <MenuItem key={p.id} value={String(p.id)}>{p.nombre}</MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <DateInput
          label="Mes"
          size="small"
          fullWidth
          month
          value={mes}
          onChange={(next) => {
            setMes(next);
            setPage(1);
          }}
        />
      </Box>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.5}
        sx={{ justifyContent: "space-between", alignItems: { sm: "center" } }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}>
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={soloVencidas}
                onChange={(e) => {
                  setSoloVencidas(e.target.checked);
                  setPage(1);
                }}
              />
            }
            label="Solo vencidas"
          />
          {estudianteIdParam && (
            <Chip
              size="small"
              label={`Estudiante #${estudianteIdParam}`}
              onDelete={() => removeDeepFilter("estudiante_id")}
            />
          )}
          {representanteIdParam && (
            <Chip
              size="small"
              label={`Representante #${representanteIdParam}`}
              onDelete={() => removeDeepFilter("representante_id")}
            />
          )}
        </Stack>

        {canCreate && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setNuevaDlg((prev) => ({ open: true, openKey: prev.openKey + 1 }))}
            sx={{ alignSelf: { xs: "stretch", sm: "auto" } }}
          >
            Nueva deuda
          </Button>
        )}
      </Stack>

      {isLoading && <Skeleton variant="rounded" height={240} />}
      {isError && <LoadError error={error} onRetry={refetch} />}
      {!isLoading && !isError && items.length === 0 && (
        <EmptyState
          title="Sin deudas registradas"
          text="Ajusta los filtros o crea una nueva deuda individual para comenzar."
        />
      )}
      {!isLoading && !isError && items.length > 0 && (
        <>
          <DeudasTable
            items={items}
            onSelect={(row) => setDetalleDlg((prev) => ({ open: true, openKey: prev.openKey + 1, id: row.id }))}
          />
          <PaginationBar
            meta={data?.meta}
            page={page}
            perPage={perPage}
            noun="deudas"
            selectId="deudas-per-page"
            onPageChange={setPage}
            onPerPageChange={(next) => {
              setPerPage(next);
              setPage(1);
            }}
          />
        </>
      )}

      <NuevaDeudaDialog
        key={`nueva-${nuevaDlg.openKey}`}
        open={nuevaDlg.open}
        onClose={() => setNuevaDlg((prev) => ({ ...prev, open: false }))}
      />

      <DeudaDetalleDialog
        key={`detalle-${detalleDlg.openKey}`}
        open={detalleDlg.open}
        deudaId={detalleDlg.id}
        onClose={() => setDetalleDlg((prev) => ({ ...prev, open: false }))}
      />
    </Stack>
  );
}
