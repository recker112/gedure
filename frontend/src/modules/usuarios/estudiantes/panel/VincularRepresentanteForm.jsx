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
import { useGetUsuariosQuery, useVincularRepresentanteMutation } from "../../usuariosApi";
import { PARENTESCO_OPTIONS } from "../estudianteLabels";

/**
 * Formulario de alta de vínculo estudiante ↔ representante con buscador sobre
 * personas con rol `representante`.
 */
export default function VincularRepresentanteForm({ estudianteId, linkedIds, disabled = false }) {
  const [searchQ, setSearchQ] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [selectedRep, setSelectedRep] = useState(null);
  const [parentesco, setParentesco] = useState("madre");
  const [principal, setPrincipal] = useState(false);

  const { data: candidatesData, isFetching: isSearching } = useGetUsuariosQuery({
    q: searchQ.trim() || undefined,
    rol: "representante",
    estado: "actuales",
    per_page: 10,
  });

  const [vincular, { isLoading: isLinking }] = useVincularRepresentanteMutation();

  const options = (candidatesData?.items ?? []).filter((u) => !linkedIds.has(u.id));
  const busy = disabled || isLinking;

  const handleLink = async () => {
    if (!selectedRep) return;
    try {
      await vincular({
        estudianteId,
        body: { user_id: selectedRep.id, parentesco, principal },
      }).unwrap();
      setSelectedRep(null);
      setInputValue("");
      setSearchQ("");
      setPrincipal(false);
    } catch {
      // `vincularRepresentante` ya notificó el error.
    }
  };

  return (
    <Box sx={{ borderTop: 1, borderColor: "divider", pt: 2.5 }}>
      <SectionLabel>Vincular representante</SectionLabel>
      <Stack spacing={2} sx={{ mt: 1.5 }}>
        <Autocomplete
          size="small"
          options={options}
          value={selectedRep}
          inputValue={inputValue}
          loading={isSearching}
          filterOptions={(x) => x}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          getOptionLabel={(opt) => `${opt.name} (${opt.username})`}
          noOptionsText="Sin representantes disponibles"
          onChange={(_, val) => setSelectedRep(val)}
          onInputChange={(_, val, reason) => {
            setInputValue(val);
            if (reason === "input" || reason === "clear") setSearchQ(val);
          }}
          renderInput={(params) => (
            <TextField {...params} required label="Buscar representante" placeholder="Nombre, cédula o correo…" />
          )}
        />

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { sm: "center" } }}>
          <FormControl size="small" required sx={{ minWidth: 160 }}>
            <InputLabel id="vincular-rep-parentesco-label">Parentesco</InputLabel>
            <Select
              labelId="vincular-rep-parentesco-label"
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
            disabled={!selectedRep || busy}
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
