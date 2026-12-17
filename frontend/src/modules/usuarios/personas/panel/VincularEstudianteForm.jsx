/**
 * React
 */
import { useState } from "react";

/**
 * MUI
 */
import Autocomplete from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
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
import SectionLabel from "../../../../components/ui/SectionLabel";

/**
 * Module
 */
import { useGetEstudiantesQuery, useVincularRepresentanteMutation } from "../../usuariosApi";
import { PARENTESCO_OPTIONS, fullNameOf } from "../../estudiantes/estudianteLabels";

/**
 * Formulario de alta de vínculo representante ↔ estudiante dentro de la ficha
 * de una persona (`UsuarioEstudiantesTab`).
 */
export default function VincularEstudianteForm({ usuarioId, linkedIds, disabled = false }) {
  const [searchQ, setSearchQ] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [selectedEst, setSelectedEst] = useState(null);
  const [parentesco, setParentesco] = useState("madre");
  const [principal, setPrincipal] = useState(false);

  const { data: searchData, isFetching: isSearching } = useGetEstudiantesQuery({
    q: searchQ.trim() || undefined,
    estado: "activo",
    per_page: 10,
  });

  const [vincular, { isLoading: isLinking }] = useVincularRepresentanteMutation();

  const options = (searchData?.items ?? []).filter((e) => !linkedIds.has(e.id));
  const busy = disabled || isLinking;

  const handleLink = async () => {
    if (!selectedEst) return;
    try {
      await vincular({
        estudianteId: selectedEst.id,
        body: { user_id: usuarioId, parentesco, principal },
      }).unwrap();
      setSelectedEst(null);
      setInputValue("");
      setSearchQ("");
      setPrincipal(false);
    } catch {
      // Ya notificado.
    }
  };

  return (
    <Box sx={{ borderTop: 1, borderColor: "divider", pt: 2.5 }}>
      <SectionLabel>Vincular estudiante</SectionLabel>
      <Stack spacing={2} sx={{ mt: 1.5 }}>
        <Autocomplete
          size="small"
          options={options}
          value={selectedEst}
          inputValue={inputValue}
          loading={isSearching}
          filterOptions={(x) => x}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          getOptionLabel={(opt) => `${fullNameOf(opt)} (${opt.nacionalidad}-${opt.cedula})`}
          noOptionsText="Sin estudiantes disponibles"
          onChange={(_, val) => setSelectedEst(val)}
          onInputChange={(_, val, reason) => {
            setInputValue(val);
            if (reason === "input" || reason === "clear") setSearchQ(val);
          }}
          renderInput={(params) => (
            <TextField {...params} required label="Buscar estudiante" placeholder="Nombre, apellido o cédula…" />
          )}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <FormControl size="small" required sx={{ minWidth: 160 }}>
            <InputLabel id="usuario-vincular-est-parentesco-label">Parentesco</InputLabel>
            <Select
              labelId="usuario-vincular-est-parentesco-label"
              label="Parentesco"
              value={parentesco}
              disabled={busy}
              onChange={(e) => setParentesco(e.target.value)}
            >
              {PARENTESCO_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={principal}
                disabled={busy}
                onChange={(e) => setPrincipal(e.target.checked)}
              />
            }
            label="Principal"
            sx={{ m: 0 }}
          />

          <Button
            type="button"
            variant="contained"
            size="small"
            disabled={!selectedEst || busy}
            loading={isLinking}
            onClick={handleLink}
            sx={{ ml: { sm: "auto" } }}
          >
            Vincular
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
