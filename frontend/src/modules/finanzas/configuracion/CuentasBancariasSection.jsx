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
import Typography from "@mui/material/Typography";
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
import { useGetCuentasBancariasQuery, useUpdateCuentaBancariaMutation } from "../finanzasApi";
import { FORMATO_ESTADO_CUENTA_LABELS } from "../finanzasLabels";
import CuentaBancariaDialog from "./CuentaBancariaDialog";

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

export default function CuentasBancariasSection() {
  const [search, setSearch] = useState("");
  const [activa, setActiva] = useState("");
  const [dialog, setDialog] = useState({ open: false, cuenta: null, openKey: 0 });

  const { data: cuentas = [], isLoading, isError, refetch } = useGetCuentasBancariasQuery({ search, activa });
  const [updateCuenta, { isLoading: isToggling }] = useUpdateCuentaBancariaMutation();

  const openNew = () => setDialog((prev) => ({ open: true, cuenta: null, openKey: prev.openKey + 1 }));
  const openEdit = (cuenta) => setDialog((prev) => ({ open: true, cuenta, openKey: prev.openKey + 1 }));
  const closeDialog = () => setDialog((prev) => ({ ...prev, open: false }));

  const toggleActiva = (row) => {
    updateCuenta({
      id: row.id,
      body: {
        banco_codigo: row.banco_codigo,
        banco_nombre: row.banco_nombre,
        titular: row.titular,
        rif_titular: row.rif_titular,
        acepta_transferencia: Boolean(row.acepta_transferencia),
        numero_cuenta: row.numero_cuenta,
        tipo_cuenta: row.tipo_cuenta,
        acepta_pago_movil: Boolean(row.acepta_pago_movil),
        pago_movil_telefono: row.pago_movil_telefono,
        pago_movil_documento: row.pago_movil_documento,
        parser_formato: row.parser_formato,
        parser_config: row.parser_config,
        instrucciones: row.instrucciones,
        activa: !row.activa,
      },
    });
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
            placeholder="Buscar banco o cuenta..."
            aria-label="Buscar cuenta bancaria"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: { xs: "100%", sm: 230 } }}
          />
          <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 150 } }}>
            <InputLabel id="cuentas-filtro-estado">Estado</InputLabel>
            <Select labelId="cuentas-filtro-estado" label="Estado" value={activa} onChange={(e) => setActiva(e.target.value)}>
              <MenuItem value="">Todas</MenuItem>
              <MenuItem value="true">Activas</MenuItem>
              <MenuItem value="false">Inactivas</MenuItem>
            </Select>
          </FormControl>
        </Stack>

        <Button variant="contained" startIcon={<AddIcon />} onClick={openNew} sx={{ flexShrink: 0 }}>
          Nueva cuenta bancaria
        </Button>
      </Stack>

      {isLoading ? (
        <Skeleton variant="rounded" height={200} />
      ) : isError ? (
        <LoadError title="No se pudieron cargar las cuentas bancarias" onRetry={refetch} />
      ) : cuentas.length === 0 ? (
        <EmptyState
          title="No hay cuentas bancarias registradas"
          text="Agrega al menos una cuenta receptora para que los representantes reporten pagos y puedas conciliar estados de cuenta."
        />
      ) : (
        <Box sx={{ overflowX: "auto" }}>
          <Box component="table" aria-label="Cuentas bancarias receptoras" sx={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <Box component="thead">
              <Box component="tr">
                <Box component="th" sx={TH_SX}>Banco / Titular</Box>
                <Box component="th" sx={TH_SX}>Métodos</Box>
                <Box component="th" sx={TH_SX}>Estado de cuenta</Box>
                <Box component="th" sx={TH_SX}>Estado</Box>
                <Box component="th" sx={{ ...TH_SX, textAlign: "right" }}>Acciones</Box>
              </Box>
            </Box>
            <Box component="tbody">
              {cuentas.map((row) => (
                <Box component="tr" key={row.id} sx={{ "&:hover": { bgcolor: "action.hover" } }}>
                  <Box component="td" sx={TD_SX}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{row.banco_codigo} · {row.banco_nombre}</Typography>
                    <Typography variant="caption" color="textSecondary" sx={{ display: "block" }}>
                      {row.titular} · {row.rif_titular}
                    </Typography>
                  </Box>
                  <Box component="td" sx={TD_SX}>
                    <Stack direction="row" spacing={0.5} sx={{ flexWrap: "wrap", rowGap: 0.5 }}>
                      {row.acepta_transferencia && <Chip size="small" variant="outlined" label="Transferencia" />}
                      {row.acepta_pago_movil && <Chip size="small" variant="outlined" label="Pago Móvil" />}
                    </Stack>
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, color: "text.secondary" }}>
                    {FORMATO_ESTADO_CUENTA_LABELS[row.parser_formato] ?? row.parser_formato}
                  </Box>
                  <Box component="td" sx={TD_SX}>
                    <Chip size="small" color={row.activa ? "success" : "default"} variant="outlined" label={row.activa ? "Activa" : "Inactiva"} />
                  </Box>
                  <Box component="td" sx={{ ...TD_SX, textAlign: "right", whiteSpace: "nowrap" }}>
                    <Tooltip title="Editar cuenta">
                      <IconButton size="small" aria-label={`Editar ${row.banco_nombre}`} onClick={() => openEdit(row)}>
                        <EditOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={row.activa ? "Desactivar" : "Activar"}>
                      <IconButton
                        size="small"
                        disabled={isToggling}
                        aria-label={`${row.activa ? "Desactivar" : "Activar"} ${row.banco_nombre}`}
                        onClick={() => toggleActiva(row)}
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

      <CuentaBancariaDialog
        key={`cuenta-${dialog.openKey}`}
        open={dialog.open}
        cuenta={dialog.cuenta}
        onClose={closeDialog}
      />
    </Stack>
  );
}
