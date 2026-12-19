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
import FormControl from "@mui/material/FormControl";
import IconButton from "@mui/material/IconButton";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import PowerSettingsNewOutlinedIcon from "@mui/icons-material/PowerSettingsNewOutlined";

/**
 * Components
 */
import EmptyState from "../../../components/ui/EmptyState";
import LoadError from "../../../components/ui/LoadError";

/**
 * Module
 */
import { useGetConceptosQuery, useUpdateConceptoMutation } from "../finanzasApi";
import { NIVEL_EDUCATIVO_LABELS, TIPO_CONCEPTO_LABELS, formatMonto } from "../finanzasLabels";
import ConceptoDialog from "./ConceptoDialog";

const TH_SX = {
  fontSize: "11.5px",
  fontWeight: 600,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "text.secondary",
  borderBottom: 1,
  borderColor: "text.primary",
  px: 1.5,
  py: 1.25,
  whiteSpace: "nowrap",
};

const TD_SX = {
  px: 1.5,
  py: 1.4,
  borderBottom: 1,
  borderColor: "divider",
  verticalAlign: "middle",
};

export default function ConceptosSection() {
  const [search, setSearch] = useState("");
  const [tipo, setTipo] = useState("");
  const [activo, setActivo] = useState("");
  const [dialog, setDialog] = useState({ open: false, concepto: null, openKey: 0 });

  const { data: conceptos = [], isLoading, isError, refetch } = useGetConceptosQuery({ search, tipo, activo });
  const [updateConcepto, { isLoading: isToggling }] = useUpdateConceptoMutation();

  const openNew = () => setDialog((prev) => ({ open: true, concepto: null, openKey: prev.openKey + 1 }));
  const openEdit = (concepto) => setDialog((prev) => ({ open: true, concepto, openKey: prev.openKey + 1 }));
  const closeDialog = () => setDialog((prev) => ({ ...prev, open: false }));

  const toggleActivo = (row) => {
    updateConcepto({ id: row.id, body: { activo: !row.activo } });
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={1.5}
        sx={{ alignItems: { xs: "stretch", md: "center" }, justifyContent: "space-between" }}
      >
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ flexWrap: "wrap", minWidth: 0 }}>
          <TextField
            size="small"
            placeholder="Buscar concepto..."
            aria-label="Buscar concepto"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: "100%", sm: 220 } }}
          />
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 160 } }}>
            <InputLabel id="conceptos-filtro-tipo">Tipo</InputLabel>
            <Select labelId="conceptos-filtro-tipo" label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <MenuItem value="">Todos</MenuItem>
              {Object.entries(TIPO_CONCEPTO_LABELS).map(([k, label]) => (
                <MenuItem key={k} value={k}>{label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 150 } }}>
            <InputLabel id="conceptos-filtro-estado">Estado</InputLabel>
            <Select labelId="conceptos-filtro-estado" label="Estado" value={activo} onChange={(e) => setActivo(e.target.value)}>
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="true">Activos</MenuItem>
              <MenuItem value="false">Inactivos</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        <Button variant="contained" startIcon={<AddIcon />} onClick={openNew} sx={{ flexShrink: 0 }}>
          Nuevo concepto
        </Button>
      </Stack>

      {isLoading ? (
        <Skeleton variant="rounded" height={220} />
      ) : isError ? (
        <LoadError title="No se pudieron cargar los conceptos de cobro" onRetry={refetch} />
      ) : conceptos.length === 0 ? (
        <EmptyState
          title="No hay conceptos registrados"
          text="Crea tarifas de mensualidad, inscripción u otros cobros para reutilizarlas en lotes y deudas."
        />
      ) : (
        <Box sx={{ overflowX: "auto" }}>
          <Box component="table" aria-label="Conceptos de cobro y tarifas" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <Box component="thead">
              <Box component="tr">
                <Box component="th" sx={TH_SX}>Concepto</Box>
                <Box component="th" sx={TH_SX}>Tipo</Box>
                <Box component="th" sx={TH_SX}>Tarifa</Box>
                <Box component="th" sx={TH_SX}>Alcance</Box>
                <Box component="th" sx={TH_SX}>Becados</Box>
                <Box component="th" sx={TH_SX}>Estado</Box>
                <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acciones</Box>
              </Box>
            </Box>
            <Box component="tbody">
              {conceptos.map((row) => (
                <Box component="tr" key={row.id} sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                  <Box component="td" sx={{ ...TD_SX, fontWeight: 500, overflowWrap: "anywhere" }}>{row.nombre}</Box>
                  <Box component="td" sx={TD_SX}>
                    <Chip size="small" variant="outlined" label={TIPO_CONCEPTO_LABELS[row.tipo] ?? row.tipo} />
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, fontFamily: "monospace", fontWeight: 600, whiteSpace: "nowrap" }}>
                    {formatMonto(row.monto, row.moneda)}
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, color: "text.secondary" }}>
                    {row.plan_estudio?.nombre ?? (row.nivel ? NIVEL_EDUCATIVO_LABELS[row.nivel] ?? row.nivel : "General")}
                  </Box>
                  <Box component="td" sx={TD_SX}>{row.aplica_becados ? "Cobra" : "Omite"}</Box>
                  <Box component="td" sx={TD_SX}>
                    <Chip size="small" color={row.activo ? "success" : "default"} variant="outlined" label={row.activo ? "Activo" : "Inactivo"} />
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                    <Tooltip title="Editar concepto">
                      <IconButton size="small" aria-label={`Editar ${row.nombre}`} onClick={() => openEdit(row)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={row.activo ? "Desactivar" : "Activar"}>
                      <IconButton
                        size="small"
                        disabled={isToggling}
                        aria-label={`${row.activo ? "Desactivar" : "Activar"} ${row.nombre}`}
                        onClick={() => toggleActivo(row)}
                      >
                        <PowerSettingsNewOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      )}

      <ConceptoDialog
        key={`concepto-${dialog.openKey}`}
        open={dialog.open}
        concepto={dialog.concepto}
        onClose={closeDialog}
      />
    </Stack>
  );
}
