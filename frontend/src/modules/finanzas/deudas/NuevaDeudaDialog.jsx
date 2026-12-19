/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

/**
 * Components
 */
import DateInput from "../../../components/form/inputs/DateInput";
import ResponsiveDialog from "../../../components/ui/ResponsiveDialog";
import { todayIsoDate } from "../../../components/utils/dates";
import { INVALID_DATE } from "../../../components/utils/dayjs";
import { useCanAccess } from "../../../hooks/auth/useCanAccess";

/**
 * Module
 */
import { useGetPeriodosQuery } from "../../academico/academicoApi";
import EstudianteSearchField from "../../documentos/oficiales/EstudianteSearchField";
import {
  useGetConceptosQuery,
  useGetRepresentantesDeudaQuery,
  useStoreDeudaMutation,
} from "../finanzasApi";
import { MONEDA_LABELS, TIPO_CONCEPTO_LABELS } from "../finanzasLabels";

const GRID_2_SX = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
  gap: 2,
};

/**
 * Diálogo para registrar una deuda individual (asociada a estudiante o representante).
 */
export default function NuevaDeudaDialog({ open, onClose }) {
  const can = useCanAccess();
  const canPeriodos = can({ permission: "academico.periodo.show" });
  const canEstudiantes = can({ permission: "usuarios.estudiante.show" });
  const canBuscarRepresentantes = can({ permission: "finanzas.deuda.create" });

  const { data: conceptos = [] } = useGetConceptosQuery({ activo: "true" }, { skip: !open });
  const { data: periodos = [] } = useGetPeriodosQuery(undefined, { skip: !open || !canPeriodos });
  const [storeDeuda, { isLoading: isSaving }] = useStoreDeudaMutation();

  const [estudiante, setEstudiante] = useState(null);
  const [representante, setRepresentante] = useState(null);
  const [representanteInput, setRepresentanteInput] = useState("");
  const [representanteSearch, setRepresentanteSearch] = useState("");
  const [conceptoId, setConceptoId] = useState("");
  const [periodoId, setPeriodoId] = useState("");
  const [tipo, setTipo] = useState("mensualidad");
  const [mesCorrespondiente, setMesCorrespondiente] = useState(() => todayIsoDate().slice(0, 7));
  const [descripcion, setDescripcion] = useState("");
  const [moneda, setMoneda] = useState("USD");
  const [monto, setMonto] = useState("");
  const [descuento, setDescuento] = useState("");
  const [motivoAjuste, setMotivoAjuste] = useState("");
  const [fechaEmision, setFechaEmision] = useState(todayIsoDate);
  const [fechaVencimiento, setFechaVencimiento] = useState(todayIsoDate);
  const [autoCobrar, setAutoCobrar] = useState(false);

  const queryRepresentantes = representanteSearch.trim();
  const { data: representantes = [], isFetching: isBuscandoRepresentantes } = useGetRepresentantesDeudaQuery(
    { q: queryRepresentantes },
    {
      skip: !open || !canBuscarRepresentantes || Boolean(estudiante) || queryRepresentantes.length < 2,
    },
  );

  const handleEstudianteChange = (next) => {
    setEstudiante(next);
    if (next) {
      setRepresentante(null);
      setRepresentanteInput("");
      setRepresentanteSearch("");
    }
  };

  const handleConceptoChange = (nextId) => {
    setConceptoId(nextId);
    const encontrado = conceptos.find((c) => String(c.id) === String(nextId));
    if (encontrado) {
      setTipo(encontrado.tipo);
      setDescripcion(encontrado.nombre);
      setMoneda(encontrado.moneda);
      setMonto(encontrado.monto);
    }
  };

  const hasDescuento = descuento.trim() !== "" && Number(descuento.replace(",", ".")) > 0;
  const sinDestinatario = !estudiante && !representante;
  const fechaInvalida = !fechaEmision || fechaEmision === INVALID_DATE || !fechaVencimiento || fechaVencimiento === INVALID_DATE;
  const mesInvalido = tipo === "mensualidad" && mesCorrespondiente === INVALID_DATE;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (fechaInvalida || mesInvalido) return;
    const body = {
      concepto_id: conceptoId ? Number(conceptoId) : null,
      periodo_escolar_id: periodoId ? Number(periodoId) : null,
      estudiante_id: estudiante?.id ?? null,
      representante_id: !estudiante ? representante?.id ?? null : null,
      tipo,
      descripcion: descripcion.trim(),
      mes_correspondiente: tipo === "mensualidad" && mesCorrespondiente ? mesCorrespondiente : null,
      moneda,
      monto: monto.trim(),
      descuento: descuento.trim() || null,
      motivo_ajuste: motivoAjuste.trim() || null,
      fecha_emision: fechaEmision,
      fecha_vencimiento: fechaVencimiento,
      auto_cobrar_monedero: autoCobrar,
    };

    const res = await storeDeuda({ body });
    if (!res.error) onClose();
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={isSaving ? undefined : onClose}
      variant="fullScreen"
      fullWidth
      maxWidth="sm"
    >
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>Nueva deuda individual</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            {canEstudiantes ? (
              <EstudianteSearchField
                value={estudiante}
                onChange={handleEstudianteChange}
                required={false}
                label="Estudiante (opcional si indicas representante)"
              />
            ) : (
              <Alert severity="info">
                No tienes permiso para buscar estudiantes. Busca al representante responsable por nombre o cédula.
              </Alert>
            )}

            {estudiante ? (
              <Alert severity="info">
                El cargo se asignará automáticamente al representante principal de este estudiante.
              </Alert>
            ) : (
              <Autocomplete
                size="small"
                options={representantes}
                value={representante}
                inputValue={representanteInput}
                loading={isBuscandoRepresentantes}
                disabled={!canBuscarRepresentantes || isSaving}
                filterOptions={(options) => options}
                isOptionEqualToValue={(option, value) => option.id === value.id}
                getOptionLabel={(option) => `${option.name} · ${option.username}`}
                noOptionsText={
                  queryRepresentantes.length < 2
                    ? "Escribe al menos 2 caracteres"
                    : "No se encontraron representantes"
                }
                onChange={(_event, next) => setRepresentante(next)}
                onInputChange={(_event, nextInput, reason) => {
                  setRepresentanteInput(nextInput);
                  if (reason === "input" || reason === "clear") {
                    setRepresentanteSearch(nextInput);
                    if (reason === "input") setRepresentante(null);
                  }
                }}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Representante responsable"
                    placeholder="Busca por nombre o cédula…"
                    required={sinDestinatario}
                  />
                )}
              />
            )}

            <Box sx={GRID_2_SX}>
              <FormControl size="small" fullWidth>
                <InputLabel id="nueva-deuda-concepto-label">Concepto (opcional)</InputLabel>
                <Select
                  labelId="nueva-deuda-concepto-label"
                  label="Concepto (opcional)"
                  value={conceptoId}
                  onChange={(e) => handleConceptoChange(e.target.value)}
                >
                  <MenuItem value="">Cargo libre</MenuItem>
                  {conceptos.map((c) => (
                    <MenuItem key={c.id} value={String(c.id)}>
                      {c.nombre}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {canPeriodos && (
                <FormControl size="small" fullWidth>
                  <InputLabel id="nueva-deuda-periodo-label">Periodo escolar</InputLabel>
                  <Select
                    labelId="nueva-deuda-periodo-label"
                    label="Periodo escolar"
                    value={periodoId}
                    onChange={(e) => setPeriodoId(e.target.value)}
                  >
                    <MenuItem value="">Sin periodo</MenuItem>
                    {periodos.map((p) => (
                      <MenuItem key={p.id} value={String(p.id)}>
                        {p.nombre}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Box>

            <Box sx={GRID_2_SX}>
              <FormControl size="small" fullWidth>
                <InputLabel id="nueva-deuda-tipo-label">Tipo</InputLabel>
                <Select
                  labelId="nueva-deuda-tipo-label"
                  label="Tipo"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                >
                  {Object.entries(TIPO_CONCEPTO_LABELS).map(([value, label]) => (
                    <MenuItem key={value} value={value}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              {tipo === "mensualidad" && (
                <DateInput
                  label="Mes correspondiente"
                  size="small"
                  fullWidth
                  month
                  value={mesCorrespondiente}
                  onChange={setMesCorrespondiente}
                />
              )}
            </Box>

            <TextField
              label="Descripción"
              size="small"
              required
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
            />

            <Box sx={GRID_2_SX}>
              <FormControl size="small" fullWidth>
                <InputLabel id="nueva-deuda-moneda-label">Moneda</InputLabel>
                <Select
                  labelId="nueva-deuda-moneda-label"
                  label="Moneda"
                  value={moneda}
                  onChange={(e) => setMoneda(e.target.value)}
                >
                  {Object.entries(MONEDA_LABELS).map(([value, label]) => (
                    <MenuItem key={value} value={value}>{label}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Monto"
                size="small"
                required
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
              />
            </Box>

            <Box sx={GRID_2_SX}>
              <TextField
                label="Descuento (opcional)"
                size="small"
                value={descuento}
                onChange={(e) => setDescuento(e.target.value)}
                slotProps={{ htmlInput: { inputMode: "decimal" } }}
              />
              <TextField
                label="Motivo del descuento"
                size="small"
                required={hasDescuento}
                disabled={!hasDescuento && !motivoAjuste}
                value={motivoAjuste}
                onChange={(e) => setMotivoAjuste(e.target.value)}
              />
            </Box>

            <Box sx={GRID_2_SX}>
              <DateInput
                label="Fecha de emisión"
                size="small"
                fullWidth
                required
                value={fechaEmision}
                onChange={setFechaEmision}
              />
              <DateInput
                label="Fecha de vencimiento"
                size="small"
                fullWidth
                required
                minDate={fechaEmision}
                value={fechaVencimiento}
                onChange={setFechaVencimiento}
              />
            </Box>

            <FormControlLabel
              control={
                <Checkbox
                  checked={autoCobrar}
                  onChange={(e) => setAutoCobrar(e.target.checked)}
                />
              }
              label="Aplicar saldo disponible del monedero automáticamente"
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={isSaving || sinDestinatario || !descripcion.trim() || !monto.trim() || fechaInvalida || mesInvalido}
          >
            Crear deuda
          </Button>
        </DialogActions>
      </Box>
    </ResponsiveDialog>
  );
}
